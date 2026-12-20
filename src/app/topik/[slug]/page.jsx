import Link from "next/link";
import { notFound } from "next/navigation";
import { Layers } from "lucide-react";
import { getTopicBySlug, getPublicEntities } from "@/lib/data";
import { SITE_URL, SITE_NAME } from "@/lib/siteConfig";
import NewsCard from "@/components/NewsCard";
import JsonLd from "@/components/JsonLd";
import RevealOnScroll from "@/components/RevealOnScroll";

export async function generateMetadata({ params }) {
  const result = await getTopicBySlug(params.slug);
  if (!result) return {};
  const { topic } = result;
  return {
    title: topic.seo_title || `${topic.name} — Topik Utama`,
    description: topic.meta_description || topic.description,
    alternates: { canonical: `${SITE_URL}/topik/${topic.slug}` },
  };
}

export default async function TopicDetailPage({ params }) {
  const [result, entities] = await Promise.all([
    getTopicBySlug(params.slug),
    getPublicEntities(),
  ]);
  if (!result) notFound();

  const { topic, articles } = result;
  const pageUrl = `${SITE_URL}/topik/${topic.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: topic.name,
    description: topic.description,
    url: pageUrl,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <JsonLd data={jsonLd} />

      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <Link href="/topik" className="hover:text-brand-primary">Topik Utama</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">{topic.name}</span>
      </nav>

      <header className="mb-8 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm md:p-8">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Layers size={14} /> Klaster Topik
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black text-brand-ink md:text-4xl">
          {topic.name}
        </h1>
        {topic.description && (
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-brand-secondary">
            {topic.description}
          </p>
        )}
        {topic.subtopics?.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase text-brand-secondary">Subtopik:</span>
            {topic.subtopics.map((sub) => (
              <Link
                key={sub}
                href={`/cari?q=${encodeURIComponent(sub)}`}
                className="rounded-full bg-brand-surfaceLow px-3 py-1 text-xs font-semibold text-brand-ink hover:text-brand-primary"
              >
                {sub}
              </Link>
            ))}
          </div>
        )}
      </header>

      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between border-b border-brand-outlineVariant/40 pb-2">
          <h2 className="font-headline text-lg font-bold text-brand-ink">Artikel Terkait Topik</h2>
          <span className="text-xs font-semibold text-brand-secondary">{articles.length} Artikel</span>
        </div>
        {articles.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-brand-outlineVariant/40 bg-brand-surfaceLowest p-8 text-center text-sm text-brand-secondary">
            Belum ada artikel yang terhubung ke topik ini.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, idx) => (
              <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 3) * 95}>
                <NewsCard article={article} />
              </RevealOnScroll>
            ))}
          </div>
        )}
      </section>

      {entities.length > 0 && (
        <section className="rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLow p-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-secondary">
            Jelajahi Entitas Pengetahuan
          </h3>
          <div className="flex flex-wrap gap-2">
            {entities.map((ent) => (
              <Link
                key={ent.slug}
                href={`/entitas/${ent.slug}`}
                className="rounded-full bg-brand-surfaceLowest px-3.5 py-1.5 text-xs font-semibold text-brand-ink hover:text-brand-primary"
              >
                {ent.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
