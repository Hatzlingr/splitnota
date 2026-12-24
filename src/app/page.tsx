import Link from "next/link"
import { ArrowRight, Check, Camera, Keyboard } from "lucide-react"
import { SiteHeader } from "@/components/layout/site-header"
import { Button } from "@/components/ui/button"

const steps = [
  {
    number: "01",
    title: "Foto struk atau ketik manual",
    description:
      "Upload foto nota makanan atau PDF. Kalau tidak ada struknya, langsung catat item di halaman input manual.",
  },
  {
    number: "02",
    title: "Cocokkan item dan total",
    description:
      "Item yang buram otomatis ditandai supaya mudah dicek, lengkap dengan peringatan kalau jumlahnya beda dari total di struk.",
  },
  {
    number: "03",
    title: "Tap nama teman per menu",
    description:
      "Menu patungan cukup tap beberapa nama agar terbagi rata. Pajak, service, dan diskon otomatis mengikuti porsi masing-masing.",
  },
  {
    number: "04",
    title: "Salin atau kirim ke WhatsApp",
    description:
      "Tiap orang langsung mendapat daftar menunya sendiri beserta nomor rekening kalau diisi, siap kirim ke grup.",
  },
]

const highlights = [
  "Tanpa login atau buat akun",
  "Foto kamera besar otomatis dikecilkan sebelum di-scan",
  "Item yang ragu dan selisih total struk langsung ditandai",
  "Menu patungan terbagi rata cukup dengan tap nama",
  "Pajak, service, dan diskon mengikuti porsi pesanan tiap orang",
  "Daftar menu per orang dan nomor rekening ikut tersalin ke WhatsApp",
]

const previewItems = [
  { name: "Nasi Goreng Kampung", qty: "1×", owner: "Andi", price: "Rp 34.000" },
  { name: "Mie Goreng Jawa", qty: "1×", owner: "Budi", price: "Rp 30.000" },
  { name: "Ayam Sambal Matah", qty: "1×", owner: "Citra", price: "Rp 36.000" },
  {
    name: "Kentang Goreng",
    qty: "1×",
    owner: "Andi, Budi, Citra",
    price: "Rp 30.000",
  },
]

const previewSplits = [
  { name: "Andi", note: "Nasi Goreng + ⅓ Kentang + pajak", total: "Rp 48.400" },
  { name: "Budi", note: "Mie Goreng + ⅓ Kentang + pajak", total: "Rp 44.000" },
  {
    name: "Citra",
    note: "Ayam Sambal + ⅓ Kentang + pajak",
    total: "Rp 50.600",
  },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader active="home" />

      <main>
        {/* Asymmetric split hero */}
        <section className="mx-auto max-w-5xl px-4 pt-12 pb-16 sm:px-6 md:pt-20 md:pb-24">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="space-y-6">
              <h1 className="max-w-xl text-4xl leading-[1.06] font-medium tracking-[-0.025em] text-foreground sm:text-5xl">
                Bagi tagihan makan bareng langsung dari foto nota
              </h1>

              <p className="max-w-lg text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                Upload foto struk restoran, pilih pesanan tiap teman termasuk
                lauk patungan, lalu kirim rinciannya ke grup WhatsApp.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/upload">
                    <Camera className="size-4" strokeWidth={1.5} />
                    Scan foto nota
                  </Link>
                </Button>

                <Button asChild variant="outline" size="lg">
                  <Link href="/manual">
                    <Keyboard className="size-4" strokeWidth={1.5} />
                    Input manual
                  </Link>
                </Button>
              </div>

              <p className="text-sm text-ink-muted">
                Tanpa login, langsung pakai di HP saat masih di meja makan
              </p>
            </div>

            {/* Product preview moment: realistic receipt + per-person split */}
            <div
              aria-label="Contoh hasil pembagian tagihan SplitNota"
              className="rounded-xl bg-card p-5 ring-1 ring-border shadow-[0_8px_24px_rgba(31,27,22,0.06)] sm:p-6"
            >
              <div className="flex items-baseline justify-between gap-4 pb-4">
                <div>
                  <p className="font-medium text-foreground">
                    Kedai Kopi Nusantara
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-ink-muted">
                    4 item · Pajak 10%
                  </p>
                </div>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  Total Rp 143.000
                </span>
              </div>

              <div className="space-y-2.5 border-y border-dashed border-foreground/20 py-4 text-sm">
                {previewItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-baseline justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-foreground">
                        <span className="font-mono text-xs text-ink-muted tabular-nums">
                          {item.qty}
                        </span>{" "}
                        {item.name}
                      </p>
                      <p className="text-xs text-ink-muted">{item.owner}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-foreground tabular-nums">
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Hasil per orang
                </p>

                <div className="space-y-2">
                  {previewSplits.map((person) => (
                    <div
                      key={person.name}
                      className="flex items-baseline justify-between gap-3 rounded-lg bg-secondary/55 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {person.name}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {person.note}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold text-primary tabular-nums">
                        {person.total}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cara kerja */}
        <section
          id="cara-kerja"
          className="border-t border-border bg-card/60 py-16 md:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="max-w-xl">
              <h2 className="text-2xl font-medium tracking-[-0.02em] text-foreground sm:text-3xl">
                Cara kerja SplitNota
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Empat langkah dari foto struk sampai siap transfer
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {steps.map((step) => (
                <div
                  key={step.number}
                  className="flex gap-4 rounded-xl bg-card p-5 ring-1 ring-border"
                >
                  <span className="font-mono text-sm font-medium text-primary tabular-nums">
                    {step.number}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-medium text-foreground">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Kenapa praktis */}
        <section className="py-16 md:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <div className="space-y-4">
                <h2 className="text-2xl font-medium tracking-[-0.02em] text-foreground sm:text-3xl">
                  Tidak perlu hitung patungan satu per satu
                </h2>
                <p className="text-sm leading-7 text-muted-foreground sm:text-base">
                  Saat makan bareng, pesanan tiap orang hampir selalu beda. Ada
                  makanan utama, lauk yang dimakan bersama, lalu ditambah pajak
                  restoran atau potongan diskon. SplitNota menghitung bagian
                  masing-masing sesuai pesanannya supaya tidak ada salah hitung.
                </p>
              </div>

              <div className="rounded-xl bg-card p-5 ring-1 ring-border sm:p-6">
                <ul className="divide-y divide-dashed divide-foreground/15">
                  {highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 py-3 text-sm text-foreground first:pt-0 last:pb-0"
                    >
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        strokeWidth={1.75}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-dashed border-foreground/25 bg-card p-6 sm:p-8 md:flex-row md:items-center">
            <div className="space-y-1.5">
              <h2 className="text-xl font-medium tracking-[-0.015em] text-foreground sm:text-2xl">
                Ada struk yang mau dibagi sekarang?
              </h2>
              <p className="text-sm text-muted-foreground">
                Ambil foto nota dari galeri atau catat itemnya satu per satu
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/upload">
                  Mulai scan nota
                  <ArrowRight className="size-4" strokeWidth={1.5} />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card/50 py-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-muted sm:flex-row sm:px-6">
          <p>
            SplitNota <span className="font-mono">v0.2.0</span>, bantu bagi
            tagihan dari foto nota
          </p>
          <div className="flex items-center gap-4">
            <Link href="/upload" className="hover:text-foreground">
              Scan nota
            </Link>
            <Link href="/manual" className="hover:text-foreground">
              Input manual
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
