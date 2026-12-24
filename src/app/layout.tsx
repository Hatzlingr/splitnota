import type { Metadata } from "next"
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google"
import "./globals.css"

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "SplitNota - Split Bill Cepat dari Foto Nota",
    template: "%s | SplitNota",
  },
  description:
    "Bagi tagihan makan bareng langsung dari foto nota. Cek hasil scan, pilih pesanan tiap teman, lalu kirim rinciannya ke WhatsApp tanpa login.",
  keywords: [
    "split bill",
    "split nota",
    "bagi tagihan",
    "patungan makan",
    "scan nota",
    "nota AI",
    "hitung bill",
  ],
  authors: [{ name: "SplitNota" }],
  creator: "SplitNota",
  openGraph: {
    title: "SplitNota - Split Bill Cepat dari Foto Nota",
    description:
      "Foto nota, pilih pesanan tiap teman, lalu kirim rincian split bill ke WhatsApp tanpa login.",
    url: "https://splitnota.vercel.app",
    siteName: "SplitNota",
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SplitNota - Split Bill Cepat dari Foto Nota",
    description:
      "Foto nota, pilih pesanan tiap teman, lalu kirim rincian split bill ke WhatsApp tanpa login.",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "gAbnKlENAve-tP63eBdD31NdvzfnvBQsd2fw-7W1Eko",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="id"
      className={`${instrumentSans.variable} ${ibmPlexMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  )
}
