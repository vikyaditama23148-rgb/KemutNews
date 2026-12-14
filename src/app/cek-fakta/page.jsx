import Link from "next/link";
import { ShieldAlert, CheckSquare } from "lucide-react";

export const metadata = {
  title: "Kebijakan Cek Fakta & Verifikasi",
  description:
    "Metodologi pemeriksaan fakta, verifikasi narasumber, dan verifikasi rujukan informasi di KEMUTNEWS.",
};

export default function CekFaktaPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8 md:py-12">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Kebijakan Cek Fakta</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <CheckSquare size={14} /> Verifikasi &amp; Rujukan
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Kebijakan Cek Fakta (Fact-Checking Policy)
        </h1>
        <p className="mt-2 text-sm text-brand-secondary">
          Prosedur verifikasi klaim publik, angka statistik, dokumen resmi, dan artikel Knowledge Center KEMUTNEWS.
        </p>
      </header>

      <div className="space-y-6 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 text-sm leading-relaxed text-brand-ink md:p-8">
        <section className="space-y-2">
          <h2 className="font-headline text-xl font-bold">Prinsip Verifikasi Berbasis Sumber Primer</h2>
          <p className="text-brand-secondary">
            Setiap klaim faktual pada laporan berita, investigasi, maupun artikel referensi di{" "}
            <Link href="/pengetahuan" className="font-semibold text-brand-primary hover:underline">
              KEMUT Knowledge Center
            </Link>{" "}
            harus ditelusuri ke sumber primer — seperti dokumen resmi, pernyataan langsung narasumber yang berkompeten, data statistik institusi berwenang, atau catatan dokumentasi lapangan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-headline text-xl font-bold">Tahapan Pemeriksaan Sebelum Terbit</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-brand-secondary">
            <li>Pengecekan kecocokan judul, subjudul, dan isi berita agar bebas clickbait menyesatkan.</li>
            <li>Konfirmasi penulisan nama tokoh, gelar, jabatan, lokasi, serta tanggal kejadian.</li>
            <li>Pengecekan sumber eksternal dan pencantuman daftar referensi secara terbuka di bagian bawah artikel.</li>
            <li>Tinjauan ulang oleh editor sebelum naskah dipindahkan dari status <em>In Review</em> ke <em>Published</em>.</li>
          </ol>
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-brand-outlineVariant/40 bg-brand-surfaceLow p-4 text-xs text-brand-secondary">
          <ShieldAlert size={16} className="mt-0.5 shrink-0 text-brand-primary" />
          <p>
            Jika Anda menemukan klaim yang meragukan atau memerlukan klarifikasi fakta, laporkan melalui{" "}
            <Link href="/koreksi-dan-hak-jawab" className="font-semibold text-brand-primary hover:underline">
              halaman Koreksi &amp; Hak Jawab
            </Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
