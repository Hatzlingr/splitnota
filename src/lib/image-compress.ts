import {
  MAX_RECEIPT_SIZE_BYTES,
  MAX_RECEIPT_SIZE_MB,
  isAllowedReceiptType,
} from "@/lib/receipt-constants"

const MAX_IMAGE_DIMENSION = 1800
const COMPRESS_THRESHOLD_BYTES = 1.2 * 1024 * 1024

export type PreparedReceiptFile =
  | { ok: true; file: File; compressed: boolean }
  | { ok: false; message: string }

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error("Gagal membaca gambar"))
    }
    img.src = objectUrl
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality)
  })
}

export async function prepareReceiptFile(
  file: File
): Promise<PreparedReceiptFile> {
  const lowerName = file.name.toLowerCase()
  if (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    lowerName.endsWith(".heic") ||
    lowerName.endsWith(".heif")
  ) {
    return {
      ok: false,
      message:
        "Format HEIC belum didukung langsung. Ubah ke JPG atau pakai screenshot nota dulu",
    }
  }

  if (!isAllowedReceiptType(file.type)) {
    return {
      ok: false,
      message: "Format file harus JPG, PNG, WEBP, atau PDF",
    }
  }

  if (file.size <= 0) {
    return { ok: false, message: "File nota kosong" }
  }

  if (file.type === "application/pdf") {
    if (file.size > MAX_RECEIPT_SIZE_BYTES) {
      return {
        ok: false,
        message: `Ukuran PDF maksimal ${MAX_RECEIPT_SIZE_MB} MB`,
      }
    }
    return { ok: true, file, compressed: false }
  }

  if (file.size <= COMPRESS_THRESHOLD_BYTES) {
    return { ok: true, file, compressed: false }
  }

  try {
    const img = await loadImage(file)
    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(img.width, img.height)
    )
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      return file.size <= MAX_RECEIPT_SIZE_BYTES
        ? { ok: true, file, compressed: false }
        : {
            ok: false,
            message: `Ukuran file maksimal ${MAX_RECEIPT_SIZE_MB} MB`,
          }
    }

    ctx.drawImage(img, 0, 0, width, height)

    for (const quality of [0.85, 0.72, 0.6]) {
      const blob = await canvasToBlob(canvas, quality)
      if (blob && blob.size <= MAX_RECEIPT_SIZE_BYTES) {
        const baseName = file.name.replace(/\.[^.]+$/, "") || "nota"
        const compressedFile = new File([blob], `${baseName}.jpg`, {
          type: "image/jpeg",
        })
        return { ok: true, file: compressedFile, compressed: true }
      }
    }

    return {
      ok: false,
      message: `Ukuran gambar masih lewat ${MAX_RECEIPT_SIZE_MB} MB setelah dikecilkan. Coba potong bagian tepinya atau foto ulang lebih dekat`,
    }
  } catch {
    if (file.size <= MAX_RECEIPT_SIZE_BYTES) {
      return { ok: true, file, compressed: false }
    }
    return {
      ok: false,
      message: `Ukuran file maksimal ${MAX_RECEIPT_SIZE_MB} MB`,
    }
  }
}
