import Link from "next/link";
import { History, Mail, Scale } from "lucide-react";

export const metadata = {
  title: "Kebijakan Koreksi & Hak Jawab",
  description:
    "Prosedur ralat berita, pencatatan riwayat pembaruan, dan mekanisme pengajuan Hak Jawab di KEMUTNEWS.",
};

export default function KoreksiDanHakJawabPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8 md:py-12">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Koreksi &amp; Hak Jawab</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Scale size={14} /> Akuntabilitas Publik
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Kebijakan Koreksi Berita &amp; Hak Jawab
        </h1>
        <p className="mt-2 text-sm text-brand-secondary">
          Transparansi pembaruan naskah dan mekanisme klarifikasi terbuka bagi narasumber maupun pembaca.
        </p>
      </header>

      <div className="space-y-6 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 text-sm leading-relaxed text-brand-ink md:p-8">
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
            <History size={18} className="text-brand-primary" /> 1. Kebijakan Koreksi &amp; Pembaruan (Correction Policy)
          </h2>
          <p className="text-brand-secondary">
            Bila ditemukan kekeliruan penulisan nama, jabatan, tanggal, angka, atau konteks fakta setelah berita diterbitkan, redaksi segera melakukan perbaikan. Perbaikan substantif dicatat pada bagian <strong>Riwayat Pembaruan &amp; Koreksi</strong> di halaman artikel terkait agar pembaca mengetahui bagian yang telah diralat.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
            <Mail size={18} className="text-brand-primary" /> 2. Mekanisme Hak Jawab &amp; Hak Koreksi (Right of Reply)
          </h2>
          <p className="text-brand-secondary">
            Setiap individu, lembaga, atau komunitas yang merasa dirugikan atau perlu memberikan klarifikasi atas pemberitaan KEMUTNEWS berhak mengajukan Hak Jawab atau Hak Koreksi secara proporsional tanpa dipungut biaya apa pun.
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-brand-secondary">
            <li>Sertakan tautan atau judul artikel yang dimaksud.</li>
            <li>Cantumkan identitas pengaju serta bukti atau keterangan klarifikasi yang relevan.</li>
            <li>Kirimkan permohonan resmi melalui email redaksi{" "}
              <a href="mailto:kemutgroup@gmail.com" className="font-semibold text-brand-primary hover:underline">
                kemutgroup@gmail.com
              </a>{" "}
              atau halaman <Link href="/kontak" className="font-semibold text-brand-primary hover:underline">Kontak Redaksi</Link>.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
