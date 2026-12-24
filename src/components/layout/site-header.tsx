import Link from "next/link"
import { ReceiptText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type SiteHeaderProps = {
  active?: "home" | "upload" | "manual"
}

export function SiteHeader({ active = "home" }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-base font-semibold tracking-tight text-foreground"
        >
          <ReceiptText className="size-4 text-primary" strokeWidth={1.75} />
          <span>SplitNota</span>
        </Link>

        <nav aria-label="Navigasi utama" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/upload"
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm transition-colors duration-150",
              active === "upload"
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Scan nota
          </Link>

          <Link
            href="/manual"
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm transition-colors duration-150",
              active === "manual"
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Input manual
          </Link>

          {active === "home" && (
            <Button asChild size="sm" className="ml-1 hidden sm:inline-flex">
              <Link href="/upload">Mulai scan</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  )
}

type FlowStepsProps = {
  currentStep: 1 | 2 | 3
  mode: "upload" | "manual"
}

export function FlowSteps({ currentStep, mode }: FlowStepsProps) {
  const steps =
    mode === "upload"
      ? [
          { num: 1, label: "Upload nota" },
          { num: 2, label: "Cek hasil" },
          { num: 3, label: "Bagi tagihan" },
        ]
      : [
          { num: 2, label: "Isi nota" },
          { num: 3, label: "Bagi tagihan" },
        ]

  return (
    <ol
      aria-label="Langkah split bill"
      className="flex flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm"
    >
      {steps.map((step, index) => {
        const isActive = step.num === currentStep
        const isDone = step.num < currentStep
        const displayIndex = index + 1

        return (
          <li key={step.label} className="flex items-center gap-2">
            {index > 0 && (
              <span
                aria-hidden="true"
                className="h-px w-4 border-t border-dashed border-foreground/25 sm:w-6"
              />
            )}
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-2 py-1 transition-colors duration-150",
                isActive && "bg-card font-medium text-foreground ring-1 ring-border",
                isDone && "text-foreground",
                !isActive && !isDone && "text-ink-muted"
              )}
            >
              <span
                className={cn(
                  "font-mono text-xs tabular-nums",
                  isActive ? "text-primary font-medium" : "text-ink-muted"
                )}
              >
                0{displayIndex}
              </span>
              <span>{step.label}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
