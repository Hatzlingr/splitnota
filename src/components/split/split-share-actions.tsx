"use client"

import { useId, useState } from "react"
import { Check, Copy, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type SplitShareActionsProps = {
  resultText: string
  disabled: boolean
  paymentNote: string
  onPaymentNoteChange: (value: string) => void
}

export function SplitShareActions({
  resultText,
  disabled,
  paymentNote,
  onPaymentNoteChange,
}: SplitShareActionsProps) {
  const paymentId = useId()
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  )

  async function copyResult() {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard API tidak tersedia")
      }
      await navigator.clipboard.writeText(resultText)
      setCopyStatus("copied")
      window.setTimeout(() => setCopyStatus("idle"), 2000)
    } catch {
      setCopyStatus("error")
      window.setTimeout(() => setCopyStatus("idle"), 3000)
    }
  }

  function shareToWhatsApp() {
    const encodedText = encodeURIComponent(resultText)
    const waUrl = `https://wa.me/?text=${encodedText}`
    window.open(waUrl, "_blank", "noopener,noreferrer")
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={paymentId}>Nomor rekening / e-wallet (opsional)</Label>
        <Input
          id={paymentId}
          value={paymentNote}
          onChange={(event) => onPaymentNoteChange(event.target.value)}
          placeholder="Contoh: BCA 12345678 a.n. Andi atau GoPay 0812..."
        />
      </div>

      {copyStatus === "error" && (
        <p className="text-xs text-destructive">
          Browser ini tidak mengizinkan salin otomatis. Pakai tombol Kirim ke
          WhatsApp saja
        </p>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={copyResult}
          disabled={disabled}
        >
          {copyStatus === "copied" ? (
            <>
              <Check className="size-4 text-emerald-700" strokeWidth={2} />
              Tersalin
            </>
          ) : (
            <>
              <Copy className="size-4" strokeWidth={1.5} />
              Salin rincian
            </>
          )}
        </Button>

        <Button
          type="button"
          size="lg"
          onClick={shareToWhatsApp}
          disabled={disabled}
        >
          <Send className="size-4" strokeWidth={1.5} />
          Kirim ke WhatsApp
        </Button>
      </div>
    </div>
  )
}
