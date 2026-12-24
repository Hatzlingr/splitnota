import type { ReceiptItem, ReceiptScanResult } from "../types/receipt.ts"

const MAX_ITEMS = 100
const MAX_NOTES = 10

function toNonNegativeNumber(value: unknown, fallback = 0): number {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) return fallback
  return num
}

function toConfidence(value: unknown): number {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.min(1, Math.max(0, num))
}

function toTrimmedString(value: unknown, maxLength = 200): string {
  if (typeof value !== "string") return ""
  return value.trim().slice(0, maxLength)
}

export const receiptResponseJsonSchema = {
  type: "object",
  properties: {
    is_receipt: { type: "boolean" },
    receipt_confidence: { type: "number" },
    rejection_reason: { type: "string" },
    merchant_name: { type: "string" },
    transaction_date: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          quantity: { type: "number" },
          unit_price: { type: "number" },
          subtotal: { type: "number" },
          confidence: { type: "number" },
        },
        required: ["name", "quantity", "unit_price", "subtotal", "confidence"],
      },
    },
    subtotal: { type: "number" },
    tax: { type: "number" },
    service_charge: { type: "number" },
    discount: { type: "number" },
    grand_total: { type: "number" },
    notes: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: [
    "is_receipt",
    "receipt_confidence",
    "rejection_reason",
    "merchant_name",
    "transaction_date",
    "items",
    "subtotal",
    "tax",
    "service_charge",
    "discount",
    "grand_total",
    "notes",
  ],
} as const

export function sanitizeReceiptScanResult(
  raw: unknown
): ReceiptScanResult | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null
  }

  const record = raw as Record<string, unknown>
  const isReceipt = record.is_receipt === true
  const rawItems = Array.isArray(record.items) ? record.items.slice(0, MAX_ITEMS) : []

  const items: ReceiptItem[] = []
  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
      continue
    }
    const itemRecord = rawItem as Record<string, unknown>
    const name = toTrimmedString(itemRecord.name, 160)
    if (!name) continue

    const rawQty = Number(itemRecord.quantity)
    const quantity = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1
    const unitPrice = toNonNegativeNumber(itemRecord.unit_price, 0)
    const rawSubtotal = Number(itemRecord.subtotal)
    const subtotal =
      Number.isFinite(rawSubtotal) && rawSubtotal >= 0
        ? rawSubtotal
        : Math.round(quantity * unitPrice)

    items.push({
      name,
      quantity,
      unit_price: unitPrice,
      subtotal,
      confidence: toConfidence(itemRecord.confidence),
    })
  }

  const computedSubtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
  const subtotal = toNonNegativeNumber(record.subtotal, computedSubtotal)
  const tax = toNonNegativeNumber(record.tax, 0)
  const serviceCharge = toNonNegativeNumber(record.service_charge, 0)
  const discount = toNonNegativeNumber(record.discount, 0)
  const fallbackGrandTotal = Math.max(0, subtotal + tax + serviceCharge - discount)
  const grandTotal = toNonNegativeNumber(record.grand_total, fallbackGrandTotal)

  const notes = Array.isArray(record.notes)
    ? record.notes
        .slice(0, MAX_NOTES)
        .map((note) => toTrimmedString(note, 240))
        .filter(Boolean)
    : []

  return {
    is_receipt: isReceipt,
    receipt_confidence: toConfidence(record.receipt_confidence),
    rejection_reason: toTrimmedString(record.rejection_reason, 240),
    merchant_name: toTrimmedString(record.merchant_name, 160),
    transaction_date: toTrimmedString(record.transaction_date, 80),
    items,
    subtotal,
    tax,
    service_charge: serviceCharge,
    discount,
    grand_total: grandTotal,
    notes,
  }
}
