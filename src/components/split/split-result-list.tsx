import { formatQuantity, formatRupiah } from "@/lib/format"
import type { SplitResult } from "@/lib/split-calculator"

type SplitResultListProps = {
  results: SplitResult[]
  hasExtraCharges: boolean
}

export function SplitResultList({
  results,
  hasExtraCharges,
}: SplitResultListProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-medium text-foreground">
          Tagihan per peserta
        </h3>
        {hasExtraCharges && (
          <p className="text-xs text-ink-muted">
            Pajak, service, dan diskon mengikuti porsi pesanan tiap orang
          </p>
        )}
      </div>

      {results.length === 0 ? (
        <p className="rounded-lg border border-dashed border-foreground/20 bg-secondary/40 p-4 text-sm text-muted-foreground">
          Belum ada peserta ditambahkan
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((result) => {
            const hasTax = Math.round(result.taxShare) !== 0
            const hasService = Math.round(result.serviceShare) !== 0
            const hasDiscount = Math.round(result.discountShare) !== 0

            return (
              <div
                key={result.participant.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-4"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium text-foreground">
                      {result.participant.name}
                    </p>
                    <p className="font-mono text-lg font-semibold text-primary tabular-nums">
                      {formatRupiah(result.total)}
                    </p>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-dashed border-foreground/15 pt-3 text-sm">
                    {result.items.length === 0 ? (
                      <p className="text-xs text-ink-muted">Belum ada item</p>
                    ) : (
                      result.items.map((item, idx) => (
                        <div
                          key={`${idx}-${item.name}`}
                          className="flex justify-between gap-2 text-muted-foreground"
                        >
                          <span className="truncate">
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              {formatQuantity(item.quantity)}×
                            </span>{" "}
                            {item.name}
                          </span>
                          <span className="shrink-0 font-mono text-xs text-foreground tabular-nums">
                            {formatRupiah(item.amount)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {(hasTax || hasService || hasDiscount) && (
                  <div className="mt-3 space-y-1 border-t border-dashed border-foreground/15 pt-2.5 text-xs text-ink-muted">
                    {hasTax && (
                      <div className="flex justify-between">
                        <span>Pajak</span>
                        <span className="font-mono tabular-nums">
                          {formatRupiah(result.taxShare)}
                        </span>
                      </div>
                    )}
                    {hasService && (
                      <div className="flex justify-between">
                        <span>Service</span>
                        <span className="font-mono tabular-nums">
                          {formatRupiah(result.serviceShare)}
                        </span>
                      </div>
                    )}
                    {hasDiscount && (
                      <div className="flex justify-between">
                        <span>Diskon</span>
                        <span className="font-mono tabular-nums">
                          -{formatRupiah(result.discountShare)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
