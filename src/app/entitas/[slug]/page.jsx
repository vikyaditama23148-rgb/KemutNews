import Link from "next/link";
import { notFound } from "next/navigation";
import { Network } from "lucide-react";
import { getEntityBySlug } from "@/lib/data";
import { getEntityTypeLabel } from "@/lib/editorial/ecosystemConfig";
import NewsCard from "@/components/NewsCard";

export async function generateMetadata({ params }) {
  const result = await getEntityBySlug(params.slug);
  if (!result) return {};
  const { entity, articles } = result;
  return {
    title: `${entity.name} — Entitas Pengetahuan`,
    description: entity.summary || entity.description,
    // Hindari mengindeks halaman entitas bila konten & artikelnya masih kosong
    ...(articles.length === 0 && !entity.description ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function EntityDetailPage({ params }) {
  const result = await getEntityBySlug(params.slug);
  if (!result) notFound();

  const { entity, articles } = result;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <Link href="/entitas" className="hover:text-brand-primary">Entitas</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">{entity.name}</span>
      </nav>

      <header className="mb-8 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm md:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Network size={13} /> {getEntityTypeLabel(entity.entity_type)}
        </span>
        <h1 className="mt-3 font-headline text-3xl font-black text-brand-ink md:text-4xl">
          {entity.name}
        </h1>
        {entity.summary && (
          <p className="mt-2 max-w-3xl text-base font-medium text-brand-ink/85">{entity.summary}</p>
        )}
        {entity.description && (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-brand-secondary">
            {entity.description}
          </p>
        )}
      </header>

      <section>
        <div className="mb-4 flex items-center justify-between border-b border-brand-outlineVariant/40 pb-2">
          <h2 className="font-headline text-lg font-bold text-brand-ink">
            Artikel &amp; Dokumentasi Terhubung ({articles.length})
          </h2>
        </div>
        {articles.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-brand-outlineVariant/40 bg-brand-surfaceLowest p-8 text-center text-sm text-brand-secondary">
            Belum ada artikel yang terhubung dengan entitas ini.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <NewsCard key={article.slug} article={article} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
