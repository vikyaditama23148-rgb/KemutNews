import Link from "next/link";
import { ShieldCheck, CheckCircle2, FileText, BookOpen } from "lucide-react";

export const metadata = {
  title: "Pedoman Pemberitaan & Kode Etik Redaksi",
  description:
    "Standar jurnalistik, prinsip independensi, akurasi berita, dan tata cara verifikasi di KEMUTNEWS.",
};

export default function PedomanPemberitaanPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8 md:py-12">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Pedoman Pemberitaan</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <ShieldCheck size={14} /> Standar Jurnalistik KEMUTNEWS
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Pedoman Pemberitaan &amp; Editorial Redaksi
        </h1>
        <p className="mt-2 text-sm text-brand-secondary">
          Acuan kerja redaksi, jurnalis, dan kontributor dalam menjaga akurasi, keadilan, dan integritas informasi.
        </p>
      </header>

      <div className="space-y-6 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 text-sm leading-relaxed text-brand-ink md:p-8">
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
            <CheckCircle2 size={18} className="text-brand-primary" /> 1. Akurasi, Verifikasi &amp; Keberimbangan
          </h2>
          <p className="text-brand-secondary">
            Setiap laporan berita faktual wajib memuat unsur informasi dasar (5W+1H), mencantumkan identitas narasumber yang jelas, dan memverifikasi data atau angka sebelum diterbitkan. Bila terdapat pihak yang disebut dalam suatu isu kontroversial atau sengketa, redaksi berupaya memberikan ruang konfirmasi yang berimbang.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
            <FileText size={18} className="text-brand-primary" /> 2. Pemisahan Fakta Berita dan Opini
          </h2>
          <p className="text-brand-secondary">
            KEMUTNEWS memisahkan secara tegas antara artikel berita faktual (Newsroom), liputan mendalam (Feature &amp; Investigasi), dokumentasi referensi (Knowledge Center), dengan tulisan opini atau tajuk rencana (<Link href="/opini" className="font-semibold text-brand-primary hover:underline">Opini &amp; Editorial</Link>). Setiap tulisan opini diberi label terbuka agar pembaca tidak menafsirkannya sebagai laporan fakta langsung.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
            <BookOpen size={18} className="text-brand-primary" /> 3. Atribusi Sumber, Kutipan &amp; Visual
          </h2>
          <p className="text-brand-secondary">
            Kutipan langsung harus sesuai pernyataan asli narasumber. Penggunaan foto, grafik, maupun dokumen rujukan wajib disertai keterangan konteks (caption) dan kredit pemilik/fotografer yang sah. Kami menolak plagiarisme maupun rekayasa narasumber.
          </p>
        </section>

        <section className="rounded-xl border border-brand-outlineVariant/40 bg-brand-surfaceLow p-4 text-xs text-brand-secondary">
          Lihat juga dokumen terkait:{" "}
          <Link href="/cek-fakta" className="font-semibold text-brand-primary hover:underline">Kebijakan Cek Fakta</Link>{" · "}
          <Link href="/koreksi-dan-hak-jawab" className="font-semibold text-brand-primary hover:underline">Koreksi &amp; Hak Jawab</Link>{" · "}
          <Link href="/kebijakan-ai" className="font-semibold text-brand-primary hover:underline">Penggunaan AI</Link>{" · "}
          <Link href="/kebijakan-iklan" className="font-semibold text-brand-primary hover:underline">Iklan &amp; Sponsor</Link>
        </section>
      </div>
    </div>
  );
}
