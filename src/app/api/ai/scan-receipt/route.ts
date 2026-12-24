import { NextResponse } from "next/server"
import {
  getGeminiClient,
  getGeminiModelCandidates,
  isRetryableModelError,
} from "@/lib/gemini"
import { createRateLimiter } from "@/lib/rate-limit"
import {
  MAX_RECEIPT_SIZE_BYTES,
  MAX_RECEIPT_SIZE_MB,
  detectReceiptMimeType,
  isAllowedReceiptType,
} from "@/lib/receipt-constants"
import {
  receiptResponseJsonSchema,
  sanitizeReceiptScanResult,
} from "@/lib/receipt-validation"

export const runtime = "nodejs"

const checkScanRateLimit = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
})

const SCAN_TIMEOUT_MS = 30_000

const RECEIPT_PROMPT = `
Kamu adalah sistem validasi dan ekstraksi nota makanan/minuman untuk aplikasi split bill.

Tugas pertama:
Tentukan apakah file yang diberikan benar-benar berisi nota/struk pembayaran, invoice makanan/minuman, atau bukti transaksi yang memiliki item pembelian dan total pembayaran.

File dianggap TIDAK VALID jika berisi:
- foto orang, selfie, hewan, pemandangan, atau benda biasa
- screenshot chat atau gambar random
- dokumen yang bukan nota/transaksi
- gambar makanan atau foto restoran tanpa struk
- gambar yang terlalu blur sehingga isi nota tidak terbaca

Jika file BUKAN nota/struk pembayaran, jangan ekstrak item. Kembalikan is_receipt=false, items=[], dan rejection_reason singkat dalam bahasa Indonesia.

Jika file adalah nota/struk pembayaran, ekstrak informasinya ke JSON.

Aturan:
- Jangan mengarang data jika tidak terbaca.
- Semua nominal gunakan angka integer tanpa titik/koma.
- Jika quantity tidak jelas, gunakan 1.
- Jika subtotal item tidak jelas, hitung dari quantity * unit_price jika memungkinkan.
- receipt_confidence dan item confidence bernilai 0.0 sampai 1.0.
`.trim()

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown"
}

export async function POST(request: Request) {
  const rateLimit = checkScanRateLimit(getClientIp(request))
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        code: "RATE_LIMITED",
        message: "Scan terlalu sering. Tunggu sebentar lalu coba lagi.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    )
  }

  try {
    const formData = await request.formData()
    const file = formData.get("receipt")

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "File nota tidak ditemukan.",
        },
        { status: 400 }
      )
    }

    if (file.size <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "File nota kosong.",
        },
        { status: 400 }
      )
    }

    if (file.size > MAX_RECEIPT_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: `Ukuran file maksimal ${MAX_RECEIPT_SIZE_MB} MB.`,
        },
        { status: 400 }
      )
    }

    if (!isAllowedReceiptType(file.type)) {
      return NextResponse.json(
        {
          success: false,
          message: "Format file harus JPG, PNG, WEBP, atau PDF.",
        },
        { status: 400 }
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const bytes = new Uint8Array(arrayBuffer)
    const detectedMimeType = detectReceiptMimeType(bytes)

    if (!detectedMimeType) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Isi file tidak sesuai format JPG, PNG, WEBP, atau PDF yang valid.",
        },
        { status: 400 }
      )
    }

    const base64File = Buffer.from(bytes).toString("base64")
    const gemini = getGeminiClient()
    const models = getGeminiModelCandidates()
    const deadlineSignal = AbortSignal.timeout(SCAN_TIMEOUT_MS)

    let response: Awaited<ReturnType<typeof gemini.models.generateContent>> | null =
      null
    let lastError: unknown = null

    for (const model of models) {
      try {
        response = await gemini.models.generateContent({
          model,
          contents: [
            { text: RECEIPT_PROMPT },
            {
              inlineData: {
                mimeType: detectedMimeType,
                data: base64File,
              },
            },
          ],
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: receiptResponseJsonSchema,
            abortSignal: deadlineSignal,
          },
        })
        break
      } catch (err) {
        lastError = err
        if (!isRetryableModelError(err) || deadlineSignal.aborted) {
          throw err
        }
        console.warn(`SCAN RECEIPT FALLBACK: ${model} unavailable, trying next model`)
      }
    }

    if (!response) {
      throw lastError ?? new Error("Semua model Gemini tidak tersedia.")
    }

    const rawText = (response.text ?? "").trim()
    let parsedJson: unknown

    try {
      parsedJson = JSON.parse(rawText)
    } catch {
      console.error("SCAN RECEIPT PARSE ERROR: invalid JSON from model")
      return NextResponse.json(
        {
          success: false,
          message: "Isi nota belum bisa dibaca. Coba upload ulang fotonya.",
        },
        { status: 502 }
      )
    }

    const sanitized = sanitizeReceiptScanResult(parsedJson)
    if (!sanitized) {
      return NextResponse.json(
        {
          success: false,
          message: "Hasil baca nota kurang lengkap. Coba upload ulang fotonya.",
        },
        { status: 502 }
      )
    }

    if (!sanitized.is_receipt) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_RECEIPT_IMAGE",
          message:
            sanitized.rejection_reason ||
            "File ini tidak terbaca sebagai struk atau nota pembayaran.",
        },
        { status: 422 }
      )
    }

    if (sanitized.receipt_confidence < 0.5 || sanitized.items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          code: "LOW_CONFIDENCE_RECEIPT",
          message:
            "Nota tidak terbaca jelas. Upload foto yang lebih terang dan fokus.",
        },
        { status: 422 }
      )
    }

    return NextResponse.json({
      success: true,
      data: sanitized,
    })
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        {
          success: false,
          code: "SCAN_TIMEOUT",
          message: "Waktu scan habis. Coba ulangi sebentar lagi.",
        },
        { status: 504 }
      )
    }

    if (isRetryableModelError(error)) {
      console.error("SCAN RECEIPT UNAVAILABLE:", error)
      return NextResponse.json(
        {
          success: false,
          code: "AI_SERVICE_BUSY",
          message:
            "Server AI sedang sibuk sementara. Tunggu beberapa detik lalu coba scan lagi.",
        },
        { status: 503 }
      )
    }

    console.error("SCAN RECEIPT ERROR:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Nota belum bisa dibaca saat ini. Coba lagi sebentar lagi.",
      },
      { status: 500 }
    )
  }
}
