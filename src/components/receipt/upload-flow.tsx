"use client"

import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
} from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import {
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from "lucide-react"
import { FlowSteps } from "@/components/layout/site-header"
import { ReceiptReview } from "@/components/receipt/receipt-review"
import type { SplitDraftState } from "@/components/split/split-bill"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { prepareReceiptFile } from "@/lib/image-compress"
import {
  MAX_RECEIPT_SIZE_MB,
  RECEIPT_ACCEPT_ATTR,
} from "@/lib/receipt-constants"
import { useSessionDraft } from "@/lib/session-draft"
import { cn } from "@/lib/utils"
import type { ConfirmedReceipt, ReceiptScanResult } from "@/types/receipt"

const SplitBill = dynamic(
  () => import("@/components/split/split-bill").then((mod) => mod.SplitBill),
  {
    loading: () => (
      <Card>
        <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Menyiapkan pembagian tagihan
        </CardContent>
      </Card>
    ),
  }
)

const STORAGE_KEY = "splitnota:upload-draft:v1"

type StoredUploadDraft = {
  fileName: string | null
  scanResult: ReceiptScanResult | null
  confirmedReceipt: ConfirmedReceipt | null
  splitDraft?: SplitDraftState
}

function confirmedToScanResult(
  confirmed: ConfirmedReceipt,
  base?: ReceiptScanResult | null
): ReceiptScanResult {
  return {
    is_receipt: true,
    receipt_confidence: base?.receipt_confidence ?? 1,
    transaction_date: base?.transaction_date,
    notes: base?.notes,
    merchant_name: confirmed.merchant_name,
    items: confirmed.items,
    subtotal: confirmed.subtotal,
    tax: confirmed.tax,
    service_charge: confirmed.service_charge,
    discount: confirmed.discount,
    grand_total: confirmed.grand_total,
  }
}

export function UploadFlow() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [wasCompressed, setWasCompressed] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [storedDraft, setStoredDraft] =
    useSessionDraft<StoredUploadDraft>(STORAGE_KEY)

  const fileName = file?.name ?? storedDraft?.fileName ?? null
  const scanResult = storedDraft?.scanResult ?? null
  const confirmedReceipt = storedDraft?.confirmedReceipt ?? null
  const splitDraft = storedDraft?.splitDraft

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      abortControllerRef.current?.abort()
    }
  }, [previewUrl])

  const handleSplitDraftChange = useCallback(
    (nextDraft: SplitDraftState) => {
      setStoredDraft((prev) => {
        if (!prev) return prev
        return { ...prev, splitDraft: nextDraft }
      })
    },
    [setStoredDraft]
  )

  async function selectFile(rawFile: File | null) {
    if (!rawFile || loading) return

    setError("")
    const prepared = await prepareReceiptFile(rawFile)

    if (!prepared.ok) {
      setError(prepared.message)
      return
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)

    const nextPreview = prepared.file.type.startsWith("image/")
      ? URL.createObjectURL(prepared.file)
      : null

    setFile(prepared.file)
    setPreviewUrl(nextPreview)
    setWasCompressed(prepared.compressed)
    setStoredDraft(null)
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
    if (loading) return
    const droppedFile = event.dataTransfer.files?.[0] ?? null
    void selectFile(droppedFile)
  }

  function handleCancelScan() {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    setLoading(false)
  }

  function handleResetAll() {
    if (loading) return
    const hasProgress = Boolean(
      confirmedReceipt ||
        (splitDraft && splitDraft.participants.length > 0) ||
        scanResult
    )
    if (
      hasProgress &&
      !window.confirm(
        "Ganti dengan nota baru? Hitungan yang sudah dibuat akan hilang."
      )
    ) {
      return
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(null)
    setPreviewUrl(null)
    setWasCompressed(false)
    setStoredDraft(null)
    setError("")
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!file) {
      setError("Pilih foto atau file nota dulu")
      return
    }

    setLoading(true)
    setError("")
    setStoredDraft(null)

    const controller = new AbortController()
    abortControllerRef.current = controller

    const formData = new FormData()
    formData.append("receipt", file)

    try {
      const response = await fetch("/api/ai/scan-receipt", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      })

      const text = await response.text()
      let data: {
        success?: boolean
        message?: string
        data?: ReceiptScanResult
      } = {}

      try {
        data = text ? JSON.parse(text) : {}
      } catch {
        data = {}
      }

      if (!response.ok || !data.success || !data.data) {
        if (response.status === 413) {
          setError(
            `Ukuran file terlalu besar. Pastikan file di bawah ${MAX_RECEIPT_SIZE_MB} MB`
          )
        } else {
          setError(data.message || "Nota belum bisa dibaca. Coba lagi")
        }
        return
      }

      setStoredDraft({
        fileName: file.name,
        scanResult: data.data,
        confirmedReceipt: null,
        splitDraft: undefined,
      })
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError("Scan dibatalkan")
        return
      }
      setError("Gagal terhubung ke server saat mengirim file. Coba lagi")
    } finally {
      abortControllerRef.current = null
      setLoading(false)
    }
  }

  const currentStep: 1 | 2 | 3 = confirmedReceipt ? 3 : scanResult ? 2 : 1

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FlowSteps currentStep={currentStep} mode="upload" />

        {scanResult && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetAll}
          >
            <RotateCcw className="size-3.5" strokeWidth={1.5} />
            Mulai nota baru
          </Button>
        )}
      </div>

      {!scanResult ? (
        <Card>
          <CardHeader>
            <CardTitle>Upload foto nota</CardTitle>
            <p className="text-sm text-muted-foreground">
              Format JPG, PNG, WEBP, atau PDF maksimal {MAX_RECEIPT_SIZE_MB} MB.
              Foto kamera berukuran besar otomatis dikecilkan sebelum dikirim
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <label
                htmlFor="receipt-file"
                onDragOver={(event) => {
                  event.preventDefault()
                  if (!loading) setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors duration-150",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-foreground/25 bg-background/70 hover:border-foreground/40",
                  loading && "pointer-events-none opacity-60"
                )}
              >
                <input
                  ref={fileInputRef}
                  id="receipt-file"
                  type="file"
                  disabled={loading}
                  accept={RECEIPT_ACCEPT_ATTR}
                  className="sr-only"
                  onChange={(event) => {
                    const selected = event.target.files?.[0] ?? null
                    void selectFile(selected)
                  }}
                />

                {previewUrl ? (
                  <div className="w-full space-y-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Pratinjau foto nota"
                      className="mx-auto max-h-64 rounded-lg border border-border object-contain"
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{fileName}</span>
                      {file && (
                        <span className="font-mono tabular-nums">
                          ({(file.size / 1024).toFixed(0)} KB
                          {wasCompressed ? ", sudah dikecilkan" : ""})
                        </span>
                      )}
                      <span className="text-primary underline-offset-4 hover:underline">
                        Ganti foto
                      </span>
                    </div>
                  </div>
                ) : file ? (
                  <div className="space-y-2">
                    <FileText
                      className="mx-auto size-8 text-primary"
                      strokeWidth={1.5}
                    />
                    <p className="font-mono text-sm text-foreground">
                      {fileName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ketuk di sini untuk mengganti file
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload
                      className="mx-auto size-7 text-muted-foreground"
                      strokeWidth={1.5}
                    />
                    <p className="text-sm font-medium text-foreground">
                      Pilih foto nota atau tarik file ke sini
                    </p>
                    <p className="text-xs text-ink-muted">
                      Pastikan tulisan item dan harga terlihat terang dan fokus
                    </p>
                  </div>
                )}
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  {error}
                </div>
              )}

              <div className="flex gap-2.5">
                <Button
                  type="submit"
                  size="lg"
                  className="flex-1"
                  disabled={loading || !file}
                >
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Membaca isi nota
                    </>
                  ) : (
                    "Scan nota sekarang"
                  )}
                </Button>

                {loading && (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleCancelScan}
                  >
                    <X className="size-4" strokeWidth={1.5} />
                    Batal
                  </Button>
                )}
              </div>
            </form>

            <div className="mt-5 flex items-center justify-between border-t border-dashed border-foreground/15 pt-4 text-sm text-muted-foreground">
              <span>Tidak ada foto struk?</span>
              <Link
                href="/manual"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Input manual saja
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText
              className="size-4 shrink-0 text-primary"
              strokeWidth={1.5}
            />
            <span className="truncate font-mono text-xs text-foreground sm:text-sm">
              {fileName || "Nota hasil scan"}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetAll}
          >
            <RefreshCw className="size-3.5" strokeWidth={1.5} />
            Ganti nota
          </Button>
        </div>
      )}

      {scanResult !== null && confirmedReceipt === null && (
        <ReceiptReview
          key={`${scanResult.merchant_name}-${scanResult.items.length}-${scanResult.grand_total}`}
          initialData={scanResult}
          previewUrl={previewUrl}
          onConfirm={(data) => {
            setStoredDraft((prev) => ({
              fileName: prev?.fileName ?? fileName,
              scanResult: confirmedToScanResult(data, prev?.scanResult),
              confirmedReceipt: data,
              splitDraft: prev?.splitDraft,
            }))
          }}
        />
      )}

      {confirmedReceipt !== null && (
        <SplitBill
          receipt={confirmedReceipt}
          initialDraft={splitDraft}
          onDraftChange={handleSplitDraftChange}
          onEditReceipt={() => {
            setStoredDraft((prev) =>
              prev ? { ...prev, confirmedReceipt: null } : prev
            )
          }}
        />
      )}
    </div>
  )
}
