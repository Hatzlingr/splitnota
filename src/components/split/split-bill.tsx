"use client"

import { useEffect, useMemo, useState } from "react"
import { Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatRupiah, generateId } from "@/lib/format"
import {
  calculateSplitResults,
  formatSplitResultText,
  validateSplitAssignments,
  type AssignmentMap,
  type Participant,
} from "@/lib/split-calculator"
import type { ConfirmedReceipt } from "@/types/receipt"
import { ItemAssignmentList } from "./item-assignment-list"
import { ParticipantManager } from "./participant-manager"
import { SplitResultList } from "./split-result-list"
import { SplitShareActions } from "./split-share-actions"
import { SplitValidationAlert } from "./split-validation-alert"

export type SplitDraftState = {
  participants: Participant[]
  assignments: AssignmentMap
  paymentNote: string
}

type SplitBillProps = {
  receipt: ConfirmedReceipt
  initialDraft?: SplitDraftState
  onDraftChange?: (draft: SplitDraftState) => void
  onEditReceipt?: () => void
}

type DeletedSnapshot = {
  participant: Participant
  index: number
  previousAssignments: AssignmentMap
}

export function SplitBill({
  receipt,
  initialDraft,
  onDraftChange,
  onEditReceipt,
}: SplitBillProps) {
  const [participantName, setParticipantName] = useState("")
  const [duplicateHint, setDuplicateHint] = useState("")
  const [participants, setParticipants] = useState<Participant[]>(
    () => initialDraft?.participants ?? []
  )
  const [assignments, setAssignments] = useState<AssignmentMap>(
    () => initialDraft?.assignments ?? {}
  )
  const [paymentNote, setPaymentNote] = useState(
    () => initialDraft?.paymentNote ?? ""
  )
  const [deletedSnapshot, setDeletedSnapshot] =
    useState<DeletedSnapshot | null>(null)

  useEffect(() => {
    onDraftChange?.({ participants, assignments, paymentNote })
  }, [participants, assignments, paymentNote, onDraftChange])

  function addParticipant() {
    const name = participantName.trim()
    if (!name) return

    const exists = participants.some(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    )
    if (exists) {
      setDuplicateHint(`Nama "${name}" sudah ada di daftar peserta`)
      return
    }

    setDuplicateHint("")
    setDeletedSnapshot(null)
    setParticipants((current) => [...current, { id: generateId(), name }])
    setParticipantName("")
  }

  function removeParticipant(participantId: string) {
    const index = participants.findIndex((p) => p.id === participantId)
    if (index === -1) return

    const removed = participants[index]
    const hadAssignments = Object.values(assignments).some(
      (itemAssign) => (itemAssign[participantId] ?? 0) > 0
    )

    if (hadAssignments) {
      setDeletedSnapshot({
        participant: removed,
        index,
        previousAssignments: assignments,
      })
    } else {
      setDeletedSnapshot(null)
    }

    setParticipants((current) =>
      current.filter((participant) => participant.id !== participantId)
    )

    setAssignments((current) => {
      const updated: AssignmentMap = { ...current }

      for (const itemKey of Object.keys(updated)) {
        const itemIndex = Number(itemKey)
        const itemAssignments = { ...updated[itemIndex] }
        delete itemAssignments[participantId]

        if (Object.keys(itemAssignments).length === 0) {
          delete updated[itemIndex]
        } else {
          updated[itemIndex] = itemAssignments
        }
      }

      return updated
    })
  }

  function undoRemoveParticipant() {
    if (!deletedSnapshot) return

    setParticipants((current) => {
      const next = [...current]
      next.splice(deletedSnapshot.index, 0, deletedSnapshot.participant)
      return next
    })
    setAssignments(deletedSnapshot.previousAssignments)
    setDeletedSnapshot(null)
  }

  function setItemAssignments(
    itemIndex: number,
    nextItemAssignments: Record<string, number>
  ) {
    setDeletedSnapshot(null)
    setAssignments((current) => {
      const updated: AssignmentMap = { ...current }
      if (Object.keys(nextItemAssignments).length === 0) {
        delete updated[itemIndex]
      } else {
        updated[itemIndex] = nextItemAssignments
      }
      return updated
    })
  }

  function updateAssignmentQuantity(
    itemIndex: number,
    participantId: string,
    value: string
  ) {
    const normalized = value.replace(",", ".").trim()
    const parsedValue = Number(normalized)
    const quantity =
      Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : 0

    setDeletedSnapshot(null)
    setAssignments((current) => {
      const updated: AssignmentMap = { ...current }
      const itemAssignments = { ...(updated[itemIndex] || {}) }

      if (quantity <= 0) {
        delete itemAssignments[participantId]
      } else {
        itemAssignments[participantId] = quantity
      }

      if (Object.keys(itemAssignments).length === 0) {
        delete updated[itemIndex]
      } else {
        updated[itemIndex] = itemAssignments
      }

      return updated
    })
  }

  const splitResults = useMemo(
    () => calculateSplitResults(receipt, participants, assignments),
    [receipt, participants, assignments]
  )

  const splitValidation = useMemo(
    () => validateSplitAssignments(receipt.items, assignments),
    [receipt.items, assignments]
  )

  const resultText = useMemo(
    () => formatSplitResultText(receipt, splitResults, paymentNote),
    [receipt, splitResults, paymentNote]
  )

  const hasExtraCharges =
    receipt.tax > 0 || receipt.service_charge > 0 || receipt.discount > 0

  return (
    <Card>
      <CardHeader className="border-b border-dashed border-foreground/15">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>
              {receipt.merchant_name || "Nota tanpa nama merchant"}
            </CardTitle>
            <p className="mt-1 font-mono text-sm text-muted-foreground tabular-nums">
              Total nota {formatRupiah(receipt.grand_total)}
            </p>
          </div>

          {onEditReceipt && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onEditReceipt}
            >
              <Pencil className="size-3.5" strokeWidth={1.5} />
              Edit nota
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <ParticipantManager
          participantName={participantName}
          participants={participants}
          duplicateHint={duplicateHint}
          deletedParticipantName={deletedSnapshot?.participant.name ?? null}
          onParticipantNameChange={(val) => {
            setParticipantName(val)
            if (duplicateHint) setDuplicateHint("")
          }}
          onAddParticipant={addParticipant}
          onRemoveParticipant={removeParticipant}
          onUndoRemove={undoRemoveParticipant}
        />

        <ItemAssignmentList
          items={receipt.items}
          participants={participants}
          assignments={assignments}
          onSetItemAssignments={setItemAssignments}
          onUpdateAssignmentQuantity={updateAssignmentQuantity}
        />

        <SplitResultList
          results={splitResults}
          hasExtraCharges={hasExtraCharges}
        />

        {splitResults.length > 0 && (
          <div className="space-y-4 border-t border-dashed border-foreground/15 pt-5">
            <SplitValidationAlert validation={splitValidation} />

            <SplitShareActions
              resultText={resultText}
              disabled={!splitValidation.isComplete}
              paymentNote={paymentNote}
              onPaymentNoteChange={setPaymentNote}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
