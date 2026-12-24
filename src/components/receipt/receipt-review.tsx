"use client"

import { useId, useState } from "react"
import {
  AlertTriangle,
  Eye,
  Plus,
  Trash2,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatRupiah, generateId } from "@/lib/format"
import { validateReceiptForConfirm } from "@/lib/split-calculator"
import type {
  ConfirmedReceipt,
  ReceiptItem,
  ReceiptScanResult,
} from "@/types/receipt"

type EditableRow = {
  id: string
  name: string
  quantity: string
  unitPrice: string
  subtotal: string
  confidence?: number
}

type ReceiptReviewProps = {
  initialData: ReceiptScanResult
  onConfirm: (data: ConfirmedReceipt) => void
  title?: string
  confirmLabel?: string
  previewUrl?: string | null
  startWithEmptyRow?: boolean
}

function toNumericString(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return ""
  return value === 0 ? "" : String(value)
}

function parseNumber(value: string): number {
  const normalized = value.replace(",", ".").trim()
  if (!normalized) return 0
  const num = Number(normalized)
  return Number.isFinite(num) ? num : 0
}

function buildInitialRows(
  items: ReceiptItem[],
  startWithEmptyRow: boolean
): EditableRow[] {
  if (items.length > 0) {
    return items.map((item) => ({
      id: generateId(),
      name: item.name || "",
      quantity: String(item.quantity || 1),
      unitPrice: toNumericString(item.unit_price),
      subtotal: toNumericString(item.subtotal),
      confidence: item.confidence,
    }))
  }

  if (startWithEmptyRow) {
    return [
      {
        id: generateId(),
        name: "",
        quantity: "1",
        unitPrice: "",
        subtotal: "",
      },
    ]
  }

  return []
}

export function ReceiptReview({
  initialData,
  onConfirm,
  title = "Cek hasil scan",
  confirmLabel = "Lanjut bagi tagihan",
  previewUrl = null,
  startWithEmptyRow = false,
}: ReceiptReviewProps) {
  const formId = useId()
  const [merchantName, setMerchantName] = useState(
    initialData.merchant_name || ""
  )
  const [rows, setRows] = useState<EditableRow[]>(() =>
    buildInitialRows(initialData.items || [], startWithEmptyRow)
  )
  const [taxInput, setTaxInput] = useState(() =>
    toNumericString(initialData.tax)
  )
  const [serviceInput, setServiceInput] = useState(() =>
    toNumericString(initialData.service_charge)
  )
  const [discountInput, setDiscountInput] = useState(() =>
    toNumericString(initialData.discount)
  )
  const [validationError, setValidationError] = useState("")
  const [showPhotoPreview, setShowPhotoPreview] = useState(false)

  const tax = parseNumber(taxInput)
  const serviceCharge = parseNumber(serviceInput)
  const discount = parseNumber(discountInput)

  const subtotal = rows.reduce((sum, row) => sum + parseNumber(row.subtotal), 0)
  const grandTotal = subtotal + tax + serviceCharge - discount

  const scannedGrandTotal = Number(initialData.grand_total || 0)
  const totalDiff =
    scannedGrandTotal > 0 ? Math.abs(grandTotal - scannedGrandTotal) : 0
  const hasTotalDiscrepancy = scannedGrandTotal > 0 && totalDiff >= 100

  const lowConfidenceCount = rows.filter(
    (row) => row.confidence !== undefined && row.confidence < 0.75
  ).length

  function updateRow(
    rowId: string,
    field: "name" | "quantity" | "unitPrice" | "subtotal",
    value: string
  ) {
    setValidationError("")
    setRows((current) =>
      current.map((row) => {
        if (row.id !== rowId) return row
        const next = { ...row, [field]: value }

        if (field === "quantity" || field === "unitPrice") {
          const qty = parseNumber(next.quantity)
          const unit = parseNumber(next.unitPrice)
          const computed = Math.round(qty * unit)
          next.subtotal = computed > 0 ? String(computed) : ""
        }

        return next
      })
    )
  }

  function addRow() {
    setValidationError("")
    setRows((current) => [
      ...current,
      {
        id: generateId(),
        name: "",
        quantity: "1",
        unitPrice: "",
        subtotal: "",
      },
    ])
  }

  function removeRow(rowId: string) {
    setValidationError("")
    setRows((current) => current.filter((row) => row.id !== rowId))
  }

  function handleConfirm() {
    const parsedItems: ReceiptItem[] = rows.map((row) => ({
      name: row.name.trim(),
      quantity: parseNumber(row.quantity),
      unit_price: parseNumber(row.unitPrice),
      subtotal: parseNumber(row.subtotal),
      confidence: row.confidence,
    }))

    const errorMessage = validateReceiptForConfirm(parsedItems)
    if (errorMessage) {
      setValidationError(errorMessage)
      return
    }

    if (tax < 0 || serviceCharge < 0 || discount < 0) {
      setValidationError("Pajak, service, dan diskon tidak boleh minus")
      return
    }

    onConfirm({
      merchant_name: merchantName.trim(),
      items: parsedItems,
      subtotal,
      tax,
      service_charge: serviceCharge,
      discount,
      grand_total: grandTotal,
    })
  }

  return (
    <Card>
      <CardHeader className="border-b border-dashed border-foreground/15">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>{title}</CardTitle>
            {initialData.transaction_date && (
              <p className="mt-1 font-mono text-xs text-ink-muted">
                Tanggal nota: {initialData.transaction_date}
              </p>
            )}
          </div>

          {previewUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowPhotoPreview((prev) => !prev)}
            >
              <Eye className="size-4" strokeWidth={1.5} />
              {showPhotoPreview ? "Tutup foto nota" : "Lihat foto nota"}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {previewUrl && showPhotoPreview && (
          <div className="relative overflow-hidden rounded-lg border border-border bg-secondary/40 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Foto nota asli
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Tutup pratinjau foto nota"
                onClick={() => setShowPhotoPreview(false)}
              >
                <X className="size-4" strokeWidth={1.5} />
              </Button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Foto nota yang diunggah"
              className="mx-auto max-h-96 rounded-md object-contain"
            />
          </div>
        )}

        {(lowConfidenceCount > 0 || hasTotalDiscrepancy) && (
          <div className="space-y-2 rounded-lg border border-amber-600/25 bg-amber-50/70 p-3.5 text-sm text-amber-950">
            {lowConfidenceCount > 0 && (
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-amber-700"
                  strokeWidth={1.5}
                />
                <p>
                  {lowConfidenceCount} item terbaca kurang jelas dan ditandai{" "}
                  <span className="font-medium">Perlu dicek</span>
                </p>
              </div>
            )}

            {hasTotalDiscrepancy && (
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-amber-700"
                  strokeWidth={1.5}
                />
                <p>
                  Total di struk{" "}
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(scannedGrandTotal)}
                  </span>{" "}
                  selisih{" "}
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(totalDiff)}
                  </span>{" "}
                  dari jumlah item sekarang
                </p>
              </div>
            )}
          </div>
        )}

        {initialData.notes && initialData.notes.length > 0 && (
          <div className="rounded-lg bg-secondary/60 px-4 py-3 text-sm text-muted-foreground">
            <p className="mb-1 text-xs font-medium text-foreground">
              Catatan hasil scan
            </p>
            <ul className="list-disc space-y-1 pl-4">
              {initialData.notes.map((note, idx) => (
                <li key={`${idx}-${note}`}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor={`${formId}-merchant`}>Nama restoran / merchant</Label>
          <Input
            id={`${formId}-merchant`}
            value={merchantName}
            onChange={(event) => setMerchantName(event.target.value)}
            placeholder="Contoh: Ayam Geprek Bang Jago"
          />
        </div>

        {/* Mobile stacked item editor */}
        <div className="space-y-3 md:hidden">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              Daftar item ({rows.length})
            </span>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-foreground/20 p-6 text-center text-sm text-muted-foreground">
              Belum ada item
            </div>
          ) : (
            rows.map((row, index) => {
              const needsCheck =
                row.confidence !== undefined && row.confidence < 0.75
              return (
                <div
                  key={row.id}
                  className="space-y-3 rounded-lg border border-border bg-background/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-ink-muted">
                        #{index + 1}
                      </span>
                      {needsCheck && (
                        <span className="rounded bg-amber-600/15 px-2 py-0.5 text-xs font-medium text-amber-900">
                          Perlu dicek
                        </span>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus item ${row.name || index + 1}`}
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => removeRow(row.id)}
                    >
                      <Trash2 className="size-4" strokeWidth={1.5} />
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formId}-m-name-${row.id}`}>Nama item</Label>
                    <Input
                      id={`${formId}-m-name-${row.id}`}
                      value={row.name}
                      onChange={(event) =>
                        updateRow(row.id, "name", event.target.value)
                      }
                      placeholder="Contoh: Nasi Goreng"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`${formId}-m-qty-${row.id}`}>Qty</Label>
                      <Input
                        id={`${formId}-m-qty-${row.id}`}
                        type="text"
                        inputMode="decimal"
                        className="text-right font-mono tabular-nums"
                        value={row.quantity}
                        onChange={(event) =>
                          updateRow(row.id, "quantity", event.target.value)
                        }
                        placeholder="1"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`${formId}-m-price-${row.id}`}>Harga</Label>
                      <Input
                        id={`${formId}-m-price-${row.id}`}
                        type="text"
                        inputMode="numeric"
                        className="text-right font-mono tabular-nums"
                        value={row.unitPrice}
                        onChange={(event) =>
                          updateRow(row.id, "unitPrice", event.target.value)
                        }
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`${formId}-m-sub-${row.id}`}>Subtotal</Label>
                      <Input
                        id={`${formId}-m-sub-${row.id}`}
                        type="text"
                        inputMode="numeric"
                        className="text-right font-mono tabular-nums"
                        value={row.subtotal}
                        onChange={(event) =>
                          updateRow(row.id, "subtotal", event.target.value)
                        }
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Desktop table editor */}
        <div className="hidden overflow-hidden rounded-lg border border-border md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                <TableHead>Item</TableHead>
                <TableHead className="w-24 text-right">Qty</TableHead>
                <TableHead className="w-36 text-right">Harga</TableHead>
                <TableHead className="w-36 text-right">Subtotal</TableHead>
                <TableHead className="w-16 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((row, index) => {
                const needsCheck =
                  row.confidence !== undefined && row.confidence < 0.75
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={`Nama item ${index + 1}`}
                          value={row.name}
                          onChange={(event) =>
                            updateRow(row.id, "name", event.target.value)
                          }
                          placeholder="Nama item"
                        />
                        {needsCheck && (
                          <span className="shrink-0 rounded bg-amber-600/15 px-2 py-0.5 text-xs font-medium text-amber-900">
                            Perlu dicek
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Input
                        aria-label={`Qty item ${index + 1}`}
                        type="text"
                        inputMode="decimal"
                        className="text-right font-mono tabular-nums"
                        value={row.quantity}
                        onChange={(event) =>
                          updateRow(row.id, "quantity", event.target.value)
                        }
                        placeholder="1"
                      />
                    </TableCell>

                    <TableCell>
                      <Input
                        aria-label={`Harga satuan item ${index + 1}`}
                        type="text"
                        inputMode="numeric"
                        className="text-right font-mono tabular-nums"
                        value={row.unitPrice}
                        onChange={(event) =>
                          updateRow(row.id, "unitPrice", event.target.value)
                        }
                        placeholder="0"
                      />
                    </TableCell>

                    <TableCell>
                      <Input
                        aria-label={`Subtotal item ${index + 1}`}
                        type="text"
                        inputMode="numeric"
                        className="text-right font-mono tabular-nums"
                        value={row.subtotal}
                        onChange={(event) =>
                          updateRow(row.id, "subtotal", event.target.value)
                        }
                        placeholder="0"
                      />
                    </TableCell>

                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Hapus item ${row.name || index + 1}`}
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => removeRow(row.id)}
                      >
                        <Trash2 className="size-4" strokeWidth={1.5} />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}

              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-6 text-center text-muted-foreground"
                  >
                    Belum ada item
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <Button type="button" variant="outline" onClick={addRow}>
          <Plus className="size-4" strokeWidth={1.5} />
          Tambah item
        </Button>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor={`${formId}-tax`}>Pajak (Rp)</Label>
            <Input
              id={`${formId}-tax`}
              type="text"
              inputMode="numeric"
              className="text-right font-mono tabular-nums"
              value={taxInput}
              onChange={(event) => setTaxInput(event.target.value)}
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${formId}-service`}>Service (Rp)</Label>
            <Input
              id={`${formId}-service`}
              type="text"
              inputMode="numeric"
              className="text-right font-mono tabular-nums"
              value={serviceInput}
              onChange={(event) => setServiceInput(event.target.value)}
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${formId}-discount`}>Diskon (Rp)</Label>
            <Input
              id={`${formId}-discount`}
              type="text"
              inputMode="numeric"
              className="text-right font-mono tabular-nums"
              value={discountInput}
              onChange={(event) => setDiscountInput(event.target.value)}
              placeholder="0"
            />
          </div>
        </div>

        {/* Receipt-style total summary */}
        <div className="space-y-2 rounded-lg border border-border bg-secondary/45 p-4 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal item</span>
            <span className="font-mono font-medium text-foreground tabular-nums">
              {formatRupiah(subtotal)}
            </span>
          </div>

          {tax > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>Pajak</span>
              <span className="font-mono tabular-nums">{formatRupiah(tax)}</span>
            </div>
          )}

          {serviceCharge > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>Service</span>
              <span className="font-mono tabular-nums">
                {formatRupiah(serviceCharge)}
              </span>
            </div>
          )}

          {discount > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>Diskon</span>
              <span className="font-mono tabular-nums">
                -{formatRupiah(discount)}
              </span>
            </div>
          )}

          <div className="flex justify-between border-t border-dashed border-foreground/20 pt-3 text-base">
            <span className="font-medium text-foreground">Total akhir</span>
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {formatRupiah(grandTotal)}
            </span>
          </div>
        </div>

        {validationError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {validationError}
          </div>
        )}

        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={handleConfirm}
        >
          {confirmLabel}
        </Button>
      </CardContent>
    </Card>
  )
}
