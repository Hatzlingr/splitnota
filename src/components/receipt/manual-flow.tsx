"use client"

import { useCallback, useState } from "react"
import dynamic from "next/dynamic"
import { Loader2, RotateCcw } from "lucide-react"
import { FlowSteps } from "@/components/layout/site-header"
import { ReceiptReview } from "@/components/receipt/receipt-review"
import type { SplitDraftState } from "@/components/split/split-bill"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useSessionDraft } from "@/lib/session-draft"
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

const STORAGE_KEY = "splitnota:manual-draft:v1"

const emptyReceipt: ReceiptScanResult = {
  is_receipt: true,
  receipt_confidence: 1,
  rejection_reason: "",
  merchant_name: "",
  transaction_date: "",
  items: [],
  subtotal: 0,
  tax: 0,
  service_charge: 0,
  discount: 0,
  grand_total: 0,
  notes: [],
}

type StoredManualDraft = {
  draftReceipt: ReceiptScanResult
  confirmedReceipt: ConfirmedReceipt | null
  splitDraft?: SplitDraftState
}

function confirmedToScanResult(confirmed: ConfirmedReceipt): ReceiptScanResult {
  return {
    ...emptyReceipt,
    merchant_name: confirmed.merchant_name,
    items: confirmed.items,
    subtotal: confirmed.subtotal,
    tax: confirmed.tax,
    service_charge: confirmed.service_charge,
    discount: confirmed.discount,
    grand_total: confirmed.grand_total,
  }
}

export function ManualFlow() {
  const [storedDraft, setStoredDraft] =
    useSessionDraft<StoredManualDraft>(STORAGE_KEY)
  const [resetVersion, setResetVersion] = useState(0)

  const draftReceipt = storedDraft?.draftReceipt ?? emptyReceipt
  const confirmedReceipt = storedDraft?.confirmedReceipt ?? null
  const splitDraft = storedDraft?.splitDraft

  const handleSplitDraftChange = useCallback(
    (nextDraft: SplitDraftState) => {
      setStoredDraft((prev) => {
        if (!prev) return prev
        return { ...prev, splitDraft: nextDraft }
      })
    },
    [setStoredDraft]
  )

  function handleReset() {
    if (!window.confirm("Hapus semua isi nota dan mulai dari awal?")) {
      return
    }
    setStoredDraft(null)
    setResetVersion((v) => v + 1)
  }

  const currentStep: 2 | 3 = confirmedReceipt ? 3 : 2
  const reviewKey = `${resetVersion}-${draftReceipt.items.length}-${draftReceipt.grand_total}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FlowSteps currentStep={currentStep} mode="manual" />

        {(confirmedReceipt !== null || draftReceipt.items.length > 0) && (
          <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="size-3.5" strokeWidth={1.5} />
            Mulai ulang
          </Button>
        )}
      </div>

      {confirmedReceipt === null ? (
        <ReceiptReview
          key={reviewKey}
          initialData={draftReceipt}
          startWithEmptyRow
          title="Input nota manual"
          confirmLabel="Lanjut bagi tagihan"
          onConfirm={(data) => {
            setStoredDraft((prev) => ({
              draftReceipt: confirmedToScanResult(data),
              confirmedReceipt: data,
              splitDraft: prev?.splitDraft,
            }))
          }}
        />
      ) : (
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
