import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPaginatedArticlesByCategory,
  getCategoryBySlug,
  getCategories,
  getHomepageFeed,
  getPublicTopics,
} from "@/lib/data";
import { SITE_URL } from "@/lib/siteConfig";
import NewsCard from "@/components/NewsCard";
import TrendingSidebar from "@/components/TrendingSidebar";
import RevealOnScroll from "@/components/RevealOnScroll";

// Selalu ambil data terbaru — jangan bekukan daftar artikel per kategori
export const dynamic = "force-dynamic";

export async function generateMetadata({ params, searchParams }) {
  const category = await getCategoryBySlug(params.slug);
  if (!category) return {};
  const pageNum = Math.max(1, Number(searchParams?.page) || 1);
  const baseCanonical = `${SITE_URL}/kategori/${category.slug}`;
  const canonical = pageNum > 1 ? `${baseCanonical}?page=${pageNum}` : baseCanonical;

  return {
    title: category.seo_title || (pageNum > 1 ? `${category.name} — Halaman ${pageNum}` : category.name),
    description: category.meta_description || category.description,
    alternates: { canonical },
  };
}

export default async function CategoryPage({ params, searchParams }) {
  const category = await getCategoryBySlug(params.slug);
  if (!category) notFound();

  const currentPage = Math.max(1, Number(searchParams?.page) || 1);

  const [paginated, categories, { mostRead }, topics] = await Promise.all([
    getPaginatedArticlesByCategory(params.slug, currentPage, 12),
    getCategories(),
    getHomepageFeed(),
    getPublicTopics(),
  ]);

  const { articles, total, page, totalPages } = paginated;
  const [featured, ...rest] = articles;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">
          Beranda
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">{category.name}</span>
      </nav>

      {/* Header kategori */}
      <div className="mb-6 flex items-end justify-between gap-4 border-b-2 border-brand-primary pb-4">
        <div>
          <h1 className="font-headline text-[28px] font-black uppercase leading-tight tracking-tight text-brand-ink md:text-[38px]">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-1.5 max-w-xl text-[14px] text-brand-secondary">{category.description}</p>
          )}
        </div>
        <span className="hidden shrink-0 bg-brand-surfaceLow px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-ink sm:block">
          {total} Berita
        </span>
      </div>

      {articles.length === 0 ? (
        <p className="py-16 text-center text-brand-secondary">
          Belum ada artikel pada kategori ini. Nantikan kabar terbaru dari KEMUTNEWS.
        </p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          {/* MAIN COLUMN */}
          <div className="min-w-0">
            {/* Featured pertama (pada halaman 1), lebih besar */}
            {featured && page === 1 && (
              <RevealOnScroll variant="image" className="mb-6">
                <NewsCard article={featured} />
              </RevealOnScroll>
            )}

            {/* Sisanya, grid */}
            {(page === 1 ? rest : articles).length > 0 && (
              <>
                <RevealOnScroll variant="fade-up">
                  <div className="mb-4 border-b border-brand-outlineVariant/40 pb-2">
                    <h2 className="text-[11px] font-bold uppercase tracking-widest text-brand-secondary">
                      {page === 1 ? "Berita Lainnya" : `Arsip Halaman ${page}`}
                    </h2>
                  </div>
                </RevealOnScroll>
                <div className="grid gap-px bg-brand-outlineVariant/30 sm:grid-cols-2">
                  {(page === 1 ? rest : articles).map((article, idx) => (
                    <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 2) * 95}>
                      <NewsCard article={article} />
                    </RevealOnScroll>
                  ))}
                </div>
              </>
            )}

            {/* SEO-Friendly Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Paginasi Kategori" className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-brand-outlineVariant/40 pt-5 text-xs font-semibold">
                <div>
                  {page > 1 ? (
                    <Link
                      href={page === 2 ? `/kategori/${category.slug}` : `/kategori/${category.slug}?page=${page - 1}`}
                      rel="prev"
                      className="rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-4 py-2 text-brand-ink hover:border-brand-primary hover:text-brand-primary"
                    >
                      ← Sebelumnya
                    </Link>
                  ) : (
                    <span className="rounded-full border border-brand-outlineVariant/20 px-4 py-2 text-brand-secondary/50">
                      ← Sebelumnya
                    </span>
                  )}
                </div>

                <span className="text-brand-secondary">
                  Halaman <strong className="text-brand-ink">{page}</strong> dari {totalPages}
                </span>

                <div>
                  {page < totalPages ? (
                    <Link
                      href={`/kategori/${category.slug}?page=${page + 1}`}
                      rel="next"
                      className="rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-4 py-2 text-brand-ink hover:border-brand-primary hover:text-brand-primary"
                    >
                      Berikutnya →
                    </Link>
                  ) : (
                    <span className="rounded-full border border-brand-outlineVariant/20 px-4 py-2 text-brand-secondary/50">
                      Berikutnya →
                    </span>
                  )}
                </div>
              </nav>
            )}
          </div>

          {/* SIDEBAR */}
          <aside className="flex flex-col gap-6">
            <RevealOnScroll variant="slide-right">
              <TrendingSidebar articles={mostRead} />
            </RevealOnScroll>

            {topics.length > 0 && (
              <RevealOnScroll variant="fade-up" delay={90}>
                <div className="bg-brand-surfaceLowest p-5 shadow-sm">
                <h3 className="mb-3 border-b border-brand-outlineVariant/40 pb-3 text-[13px] font-bold uppercase tracking-wide text-brand-ink">
                  Klaster Topik Utama
                </h3>
                <div className="flex flex-wrap gap-2">
                  {topics.slice(0, 6).map((t) => (
                    <Link
                      key={t.slug}
                      href={`/topik/${t.slug}`}
                      className="rounded-full bg-brand-surfaceLow px-3 py-1 text-xs font-semibold text-brand-ink hover:text-brand-primary"
                    >
                      {t.name}
                    </Link>
                  ))}
                </div>
                </div>
              </RevealOnScroll>
            )}

            <RevealOnScroll variant="fade-up" delay={120}>
              <div className="bg-brand-surfaceLowest p-5 shadow-sm">
              <h3 className="mb-3 border-b border-brand-outlineVariant/40 pb-3 text-[13px] font-bold uppercase tracking-wide text-brand-ink">
                Jelajahi Kategori Lain
              </h3>
              <ul className="flex flex-col gap-2">
                {categories
                  .filter((c) => c.slug !== category.slug)
                  .map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/kategori/${c.slug}`}
                        className="flex items-center justify-between py-1.5 text-[13px] font-semibold text-brand-ink transition hover:text-brand-primary"
                      >
                        {c.name}
                        <span className="text-brand-outlineVariant">→</span>
                      </Link>
                    </li>
                  ))}
              </ul>
              </div>
            </RevealOnScroll>
          </aside>
        </div>
      )}
    </div>
  );
}