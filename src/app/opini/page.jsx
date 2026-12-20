import Link from "next/link";
import { MessageSquareQuote, Info } from "lucide-react";
import { getArticlesByDivision } from "@/lib/data";
import NewsCard from "@/components/NewsCard";
import RevealOnScroll from "@/components/RevealOnScroll";

export const metadata = {
  title: "Opini, Editorial & Kolom Perspektif",
  description:
    "Kumpulan tulisan opini kontributor, editorial redaksi, dan kolom ahli di KEMUTNEWS — dipisahkan secara jelas dari berita faktual.",
};

export default async function OpiniPage() {
  const articles = await getArticlesByDivision("opinion", 30);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Opini &amp; Editorial</span>
      </nav>

      <header className="mb-6 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <MessageSquareQuote size={14} /> Opini &amp; Perspektif
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Opini, Editorial Redaksi &amp; Kolom Ahli
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-secondary">
          Ruang gagasan, analisis kebijakan, dan refleksi pendidikan, teknologi, serta kebudayaan.
        </p>
      </header>

      <RevealOnScroll variant="slide-left">
        <div className="mb-8 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-brand-ink">
          <Info size={16} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300" />
          <p>
            <strong>Pemisahan Fakta &amp; Opini:</strong> Seluruh naskah di kanal ini merupakan pandangan penulis atau sikap editorial redaksi, dan secara sadar dipisahkan dari laporan berita faktual di ruang pemberitaan utama.
          </p>
        </div>
      </RevealOnScroll>

      {articles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-outlineVariant/50 bg-brand-surfaceLowest p-10 text-center text-sm text-brand-secondary">
          Belum ada tulisan opini atau editorial yang diterbitkan saat ini.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, idx) => (
            <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 3) * 95}>
              <NewsCard article={article} />
            </RevealOnScroll>
          ))}
        </div>
      )}
    </div>
  );
}
