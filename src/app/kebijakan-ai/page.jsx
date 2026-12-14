import Link from "next/link";
import { Sparkles, UserCheck } from "lucide-react";

export const metadata = {
  title: "Kebijakan Penggunaan AI & Pengungkapan Editorial",
  description:
    "Keterbukaan penggunaan alat bantu kecerdasan buatan (AI) dan peran mutlak editor manusia di ruang redaksi KEMUTNEWS.",
};

export default function KebijakanAiPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8 md:py-12">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Kebijakan Penggunaan AI</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Sparkles size={14} /> AI Usage &amp; Editorial Disclosure
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Kebijakan Penggunaan AI &amp; Pengungkapan Editorial
        </h1>
        <p className="mt-2 text-sm text-brand-secondary">
          Standar etika pemanfaatan kecerdasan buatan dalam proses penyuntingan berita dan pengetahuan di KEMUTNEWS.
        </p>
      </header>

      <div className="space-y-6 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 text-sm leading-relaxed text-brand-ink md:p-8">
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-headline text-xl font-bold">
            <UserCheck size={18} className="text-brand-primary" /> Manusia Sebagai Penentu Editorial Penuh
          </h2>
          <p className="text-brand-secondary">
            KEMUTNEWS tidak mengizinkan sistem kecerdasan buatan (AI) untuk menerbitkan berita secara otomatis tanpa pengawasan manusia. Seluruh artikel, judul, kutipan, fakta, dan keputusan publikasi berada di bawah tanggung jawab penulis dan editor manusia.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline text-xl font-bold">Batasan Ketat Alat Bantu AI Redaksi</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-brand-secondary">
            <li>AI hanya digunakan sebagai asisten editorial (saran kejelasan kalimat, struktur subjudul, pemeriksaan ejaan, dan pemeriksaan kelengkapan teknis).</li>
            <li>AI dilarang keras mengarang fakta, angka statistik, narasumber, kutipan wawancara, ataupun sumber rujukan fiktif.</li>
            <li>Kami tidak memproduksi halaman otomatis massal berbasis AI atau terjemahan mentah tanpa tinjauan editor.</li>
            <li>Apabila suatu naskah memanfaatkan bantuan alat digital secara khusus, redaksi mencantumkan catatan keterbukaan pada bagian pengungkapan artikel.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
