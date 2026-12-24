"use client"

import { useState } from "react"
import { Check, Minus, Plus, SlidersHorizontal, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatQuantity, formatRupiah } from "@/lib/format"
import {
  QUANTITY_EPSILON,
  getSafeItemQuantity,
  splitItemEqually,
  type Participant,
} from "@/lib/split-calculator"
import { cn } from "@/lib/utils"
import type { ReceiptItem } from "@/types/receipt"

type ItemAssignmentCardProps = {
  item: ReceiptItem
  itemIndex: number
  participants: Participant[]
  itemAssignments: Record<string, number> | undefined
  assignedQuantity: number
  onSetItemAssignments: (
    itemIndex: number,
    nextAssignments: Record<string, number>
  ) => void
  onUpdateAssignmentQuantity: (
    itemIndex: number,
    participantId: string,
    value: string
  ) => void
}

export function ItemAssignmentCard({
  item,
  itemIndex,
  participants,
  itemAssignments,
  assignedQuantity,
  onSetItemAssignments,
  onUpdateAssignmentQuantity,
}: ItemAssignmentCardProps) {
  const [showManualQty, setShowManualQty] = useState(false)
  const itemQuantity = getSafeItemQuantity(Number(item.quantity))
  const diff = assignedQuantity - itemQuantity
  const isComplete = Math.abs(diff) <= QUANTITY_EPSILON
  const isOverAssigned = diff > QUANTITY_EPSILON
  const remainingQuantity = Math.max(0, itemQuantity - assignedQuantity)

  const activeIds = participants
    .filter((p) => (itemAssignments?.[p.id] ?? 0) > 0)
    .map((p) => p.id)

  function handleToggleParticipant(participantId: string) {
    const isSelected = activeIds.includes(participantId)
    const nextIds = isSelected
      ? activeIds.filter((id) => id !== participantId)
      : [...activeIds, participantId]

    onSetItemAssignments(itemIndex, splitItemEqually(itemQuantity, nextIds))
  }

  function handleSplitAll() {
    const allIds = participants.map((p) => p.id)
    onSetItemAssignments(itemIndex, splitItemEqually(itemQuantity, allIds))
  }

  function handleStep(participantId: string, delta: number) {
    const current = itemAssignments?.[participantId] ?? 0
    const next = Math.max(0, Math.round((current + delta) * 100) / 100)
    onUpdateAssignmentQuantity(itemIndex, participantId, String(next))
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium text-foreground">{item.name}</p>
          <p className="mt-0.5 font-mono text-xs text-ink-muted tabular-nums">
            {formatQuantity(itemQuantity)} × {formatRupiah(item.unit_price)}
          </p>
        </div>

        <div className="text-right">
          <p className="font-mono font-medium text-foreground tabular-nums">
            {formatRupiah(item.subtotal)}
          </p>
          <p
            className={cn(
              "mt-0.5 font-mono text-xs tabular-nums",
              isComplete && "text-emerald-700",
              isOverAssigned && "text-destructive",
              !isComplete && !isOverAssigned && "text-amber-700"
            )}
          >
            {isComplete
              ? "Pas"
              : isOverAssigned
                ? `Lebih ${formatQuantity(diff)}`
                : `Sisa ${formatQuantity(remainingQuantity)}`}
          </p>
        </div>
      </div>

      {participants.length === 0 ? (
        <p className="mt-4 border-t border-dashed border-foreground/15 pt-3 text-sm text-muted-foreground">
          Tambahkan peserta dulu untuk membagi item ini
        </p>
      ) : (
        <div className="mt-4 space-y-3 border-t border-dashed border-foreground/15 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              Tap nama untuk bagi rata
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleSplitAll}
              >
                <Users className="size-3.5" strokeWidth={1.5} />
                Bagi semua
              </Button>

              <Button
                type="button"
                variant={showManualQty ? "secondary" : "ghost"}
                size="xs"
                onClick={() => setShowManualQty((prev) => !prev)}
              >
                <SlidersHorizontal className="size-3.5" strokeWidth={1.5} />
                Atur qty
              </Button>
            </div>
          </div>

          {/* 1-tap participant chips */}
          <div className="flex flex-wrap gap-2">
            {participants.map((participant) => {
              const qty = itemAssignments?.[participant.id] ?? 0
              const isSelected = qty > 0

              return (
                <button
                  key={participant.id}
                  type="button"
                  onClick={() => handleToggleParticipant(participant.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98]",
                    isSelected
                      ? "border-primary bg-primary/10 font-medium text-foreground"
                      : "border-border bg-background text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                  )}
                >
                  {isSelected && (
                    <Check
                      className="size-3.5 text-primary"
                      strokeWidth={2}
                    />
                  )}
                  <span>{participant.name}</span>
                  {isSelected && (
                    <span className="font-mono text-xs text-primary tabular-nums">
                      {formatQuantity(qty)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {isOverAssigned && (
            <p className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              Jumlah pembagian melebihi qty di nota
            </p>
          )}

          {/* Optional manual quantity stepper + direct input */}
          {showManualQty && (
            <div className="grid gap-2.5 pt-1 sm:grid-cols-2 md:grid-cols-3">
              {participants.map((participant) => {
                const qty = itemAssignments?.[participant.id] ?? 0
                const inputId = `assign-${itemIndex}-${participant.id}`

                return (
                  <div
                    key={participant.id}
                    className="space-y-1.5 rounded-lg border border-border bg-background/70 p-2.5"
                  >
                    <Label htmlFor={inputId} className="text-xs">
                      {participant.name}
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Kurangi qty ${participant.name}`}
                        onClick={() => handleStep(participant.id, -0.5)}
                      >
                        <Minus className="size-3.5" strokeWidth={1.5} />
                      </Button>

                      <Input
                        id={inputId}
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        className="h-8 text-center font-mono tabular-nums"
                        value={qty === 0 ? "" : formatQuantity(qty)}
                        onChange={(event) =>
                          onUpdateAssignmentQuantity(
                            itemIndex,
                            participant.id,
                            event.target.value
                          )
                        }
                      />

                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Tambah qty ${participant.name}`}
                        onClick={() => handleStep(participant.id, 0.5)}
                      >
                        <Plus className="size-3.5" strokeWidth={1.5} />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
