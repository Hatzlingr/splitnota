import type { Metadata } from "next"
import { SiteHeader } from "@/components/layout/site-header"
import { ManualFlow } from "@/components/receipt/manual-flow"

export const metadata: Metadata = {
  title: "Input Nota Manual",
  description:
    "Catat item, harga, pajak, service, dan diskon secara manual, lalu kirim rincian split bill ke WhatsApp.",
}

export default function ManualReceiptPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader active="manual" />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ManualFlow />
      </main>
    </div>
  )
}
