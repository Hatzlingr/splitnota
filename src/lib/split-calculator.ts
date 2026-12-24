import type { ConfirmedReceipt, ReceiptItem } from "../types/receipt.ts"
import { formatQuantity, formatRupiah } from "./format.ts"

export const QUANTITY_EPSILON = 1e-6

export type Participant = {
  id: string
  name: string
}

export type AssignmentMap = Record<number, Record<string, number>>

export type ParticipantItemBreakdown = {
  name: string
  quantity: number
  amount: number
}

export type SplitResult = {
  participant: Participant
  items: ParticipantItemBreakdown[]
  itemTotal: number
  taxShare: number
  serviceShare: number
  discountShare: number
  total: number
}

export type SplitValidationIssue = {
  itemIndex: number
  name: string
  expected: number
  assigned: number
  difference: number
}

export type SplitValidation = {
  unassignedItems: SplitValidationIssue[]
  overAssignedItems: SplitValidationIssue[]
  isComplete: boolean
}

export function getSafeItemQuantity(quantity: number): number {
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 1
}

export function getTotalAssignedQuantity(
  assignments: AssignmentMap,
  itemIndex: number
): number {
  const itemAssignments = assignments[itemIndex]
  if (!itemAssignments) return 0

  return Object.values(itemAssignments).reduce(
    (sum, quantity) => sum + (Number.isFinite(quantity) ? quantity : 0),
    0
  )
}

export function calculateSplitResults(
  receipt: ConfirmedReceipt,
  participants: Participant[],
  assignments: AssignmentMap
): SplitResult[] {
  const itemTotals: Record<string, number> = {}
  const itemBreakdowns: Record<string, ParticipantItemBreakdown[]> = {}

  for (const participant of participants) {
    itemTotals[participant.id] = 0
    itemBreakdowns[participant.id] = []
  }

  receipt.items.forEach((item, itemIndex) => {
    const itemQuantity = getSafeItemQuantity(Number(item.quantity))
    const itemSubtotal = Number.isFinite(Number(item.subtotal))
      ? Number(item.subtotal)
      : 0
    const pricePerUnit = itemSubtotal / itemQuantity
    const itemAssignments = assignments[itemIndex]
    if (!itemAssignments) return

    for (const [participantId, rawQty] of Object.entries(itemAssignments)) {
      const qty = Number(rawQty)
      if (!Number.isFinite(qty) || qty <= 0) continue
      if (!(participantId in itemTotals)) continue

      const amount = pricePerUnit * qty
      itemTotals[participantId] += amount
      itemBreakdowns[participantId].push({
        name: item.name,
        quantity: qty,
        amount,
      })
    }
  })

  const totalAssignedItem = Object.values(itemTotals).reduce(
    (sum, value) => sum + value,
    0
  )

  return participants.map((participant) => {
    const itemTotal = itemTotals[participant.id] ?? 0
    const proportion =
      totalAssignedItem > 0 ? itemTotal / totalAssignedItem : 0

    const taxShare = receipt.tax * proportion
    const serviceShare = receipt.service_charge * proportion
    const discountShare = receipt.discount * proportion
    const total = itemTotal + taxShare + serviceShare - discountShare

    return {
      participant,
      items: itemBreakdowns[participant.id] ?? [],
      itemTotal,
      taxShare,
      serviceShare,
      discountShare,
      total,
    }
  })
}

export function validateSplitAssignments(
  items: ReceiptItem[],
  assignments: AssignmentMap
): SplitValidation {
  const unassignedItems: SplitValidationIssue[] = []
  const overAssignedItems: SplitValidationIssue[] = []

  items.forEach((item, itemIndex) => {
    const expected = getSafeItemQuantity(Number(item.quantity))
    const assigned = getTotalAssignedQuantity(assignments, itemIndex)
    const diff = assigned - expected

    if (diff < -QUANTITY_EPSILON) {
      unassignedItems.push({
        itemIndex,
        name: item.name || `Item ${itemIndex + 1}`,
        expected,
        assigned,
        difference: Math.abs(diff),
      })
    } else if (diff > QUANTITY_EPSILON) {
      overAssignedItems.push({
        itemIndex,
        name: item.name || `Item ${itemIndex + 1}`,
        expected,
        assigned,
        difference: diff,
      })
    }
  })

  return {
    unassignedItems,
    overAssignedItems,
    isComplete:
      items.length > 0 &&
      unassignedItems.length === 0 &&
      overAssignedItems.length === 0,
  }
}

export function splitItemEqually(
  itemQuantity: number,
  participantIds: string[]
): Record<string, number> {
  if (participantIds.length === 0 || !Number.isFinite(itemQuantity) || itemQuantity <= 0) {
    return {}
  }

  const perPerson = itemQuantity / participantIds.length
  const result: Record<string, number> = {}
  for (const id of participantIds) {
    result[id] = perPerson
  }
  return result
}

export function formatSplitResultText(
  receipt: ConfirmedReceipt,
  results: SplitResult[],
  paymentNote?: string
): string {
  const lines: Array<string | null> = [
    "Hasil Split Bill",
    receipt.merchant_name ? `Merchant: ${receipt.merchant_name}` : null,
    `Total Nota: ${formatRupiah(receipt.grand_total)}`,
    "",
    ...results.map(
      (result) => `${result.participant.name}: ${formatRupiah(result.total)}`
    ),
    "",
    "Detail:",
    ...results.map((result) => {
      const detailLines = [result.participant.name]

      for (const item of result.items) {
        detailLines.push(
          `- ${formatQuantity(item.quantity)}× ${item.name} (${formatRupiah(item.amount)})`
        )
      }

      if (Math.round(result.taxShare) !== 0) {
        detailLines.push(`- Pajak: ${formatRupiah(result.taxShare)}`)
      }
      if (Math.round(result.serviceShare) !== 0) {
        detailLines.push(`- Service: ${formatRupiah(result.serviceShare)}`)
      }
      if (Math.round(result.discountShare) !== 0) {
        detailLines.push(`- Diskon: -${formatRupiah(result.discountShare)}`)
      }

      return detailLines.join("\n")
    }),
  ]

  const trimmedNote = paymentNote?.trim()
  if (trimmedNote) {
    lines.push("", "Pembayaran:", trimmedNote)
  }

  return lines.filter((line): line is string => line !== null).join("\n")
}

export function validateReceiptForConfirm(items: ReceiptItem[]): string | null {
  if (items.length === 0) {
    return "Tambahkan minimal 1 item sebelum melanjutkan."
  }

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]
    if (!item.name || !item.name.trim()) {
      return `Nama item baris ${i + 1} belum diisi.`
    }
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      return `Qty untuk "${item.name.trim()}" harus lebih dari 0.`
    }
    if (!Number.isFinite(item.unit_price) || item.unit_price < 0) {
      return `Harga satuan untuk "${item.name.trim()}" tidak boleh negatif.`
    }
    if (!Number.isFinite(item.subtotal) || item.subtotal < 0) {
      return `Subtotal untuk "${item.name.trim()}" tidak boleh negatif.`
    }
  }

  return null
}
