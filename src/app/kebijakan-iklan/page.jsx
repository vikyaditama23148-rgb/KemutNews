import Link from "next/link";
import { Megaphone } from "lucide-react";

export const metadata = {
  title: "Kebijakan Iklan & Konten Sponsor",
  description:
    "Pemisahan tegas antara konten jurnalistik independen dan materi iklan, advertorial, atau sponsor di KEMUTNEWS.",
};

export default function KebijakanIklanPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8 md:py-12">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Kebijakan Iklan &amp; Sponsor</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Megaphone size={14} /> Advertising &amp; Sponsored Content Policy
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Kebijakan Iklan &amp; Konten Bersponsor
        </h1>
        <p className="mt-2 text-sm text-brand-secondary">
          Komitmen independensi ruang redaksi terhadap kerjasama komersial, iklan, dan konten sponsor.
        </p>
      </header>

      <div className="space-y-6 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 text-sm leading-relaxed text-brand-ink md:p-8">
        <section className="space-y-2">
          <h2 className="font-headline text-xl font-bold">1. Pemisahan Tegas Redaksi &amp; Konten Sponsor</h2>
          <p className="text-brand-secondary">
            Setiap materi iklan, kerja sama promosi, maupun konten bersponsor (advertorial) tidak boleh disamarkan seolah-olah berita independen. Apabila KEMUTNEWS menayangkan materi kerja sama, label identitas seperti <strong>Konten Bersponsor</strong> atau <strong>Advertorial</strong> dicantumkan secara terbuka di bagian atas konten.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline text-xl font-bold">2. Independensi Penilaian Berita</h2>
          <p className="text-brand-secondary">
            Mitra sponsor atau pengiklan tidak memiliki kewenangan untuk mengintervensi liputan berita faktual, hasil pengecekan fakta, ataupun opini redaksi. Tautan komersial yang relevan akan diperlakukan sesuai standar keterbukaan atribut relasi tautan (<code>rel=&quot;sponsored&quot;</code>).
          </p>
        </section>

        <section className="space-y-3 rounded-xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/60 p-5">
          <h2 className="font-headline text-lg font-bold">3. Standar Kenyamanan Pembaca &amp; Penawaran Kemitraan Brand</h2>
          <p className="text-brand-secondary">
            KEMUTNEWS menerapkan penayangan iklan <strong>non-intrusif</strong> (tanpa pop-up, tanpa banner menutup layar, dan tanpa gangguan di tengah paragraf berita) melalui slot khusus di sidebar beranda, sisipan antar-seksi, dan area akhir artikel.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/kontak"
              className="inline-flex items-center rounded-full bg-brand-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-primaryContainer"
            >
              Ajukan Kerja Sama Brand →
            </Link>
            <a
              href="mailto:kemutgroup@gmail.com"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              kemutgroup@gmail.com
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
