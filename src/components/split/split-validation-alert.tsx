import { AlertCircle } from "lucide-react"
import { formatQuantity } from "@/lib/format"
import type { SplitValidation } from "@/lib/split-calculator"

type SplitValidationAlertProps = {
  validation: SplitValidation
}

export function SplitValidationAlert({ validation }: SplitValidationAlertProps) {
  if (validation.isComplete) {
    return null
  }

  return (
    <div
      role="status"
      className="space-y-1.5 rounded-lg border border-amber-600/25 bg-amber-50/75 p-3.5 text-sm text-amber-950"
    >
      {validation.unassignedItems.length > 0 && (
        <div className="flex items-start gap-2">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-amber-700"
            strokeWidth={1.5}
          />
          <p>
            Belum selesai dibagi:{" "}
            {validation.unassignedItems
              .map(
                (item) => `${item.name} (sisa ${formatQuantity(item.difference)})`
              )
              .join(", ")}
          </p>
        </div>
      )}

      {validation.overAssignedItems.length > 0 && (
        <div className="flex items-start gap-2">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-destructive"
            strokeWidth={1.5}
          />
          <p>
            Melebihi qty nota:{" "}
            {validation.overAssignedItems
              .map(
                (item) =>
                  `${item.name} (lebih ${formatQuantity(item.difference)})`
              )
              .join(", ")}
          </p>
        </div>
      )}
    </div>
  )
}
