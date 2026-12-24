import type { Metadata } from "next"
import { SiteHeader } from "@/components/layout/site-header"
import { UploadFlow } from "@/components/receipt/upload-flow"

export const metadata: Metadata = {
  title: "Scan Nota",
  description:
    "Upload foto struk makanan atau PDF untuk dibaca otomatis, lalu bagi tagihannya rata atau per item.",
}

export default function UploadPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader active="upload" />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <UploadFlow />
      </main>
    </div>
  )
}
