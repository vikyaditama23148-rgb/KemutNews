import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/format";
import VerifiedName from "@/components/VerifiedBadge";
import RevealOnScroll from "@/components/RevealOnScroll";

export default function CategoryDigestGrid({ articles = [], categories = [] }) {
  if (!articles || articles.length === 0) return null;

  // Kelompokkan artikel berdasarkan slug kategori
  const grouped = new Map();
  for (const article of articles) {
    const slug = article?.category?.slug;
    const name = article?.category?.name;
    if (!slug || !name) continue;
    if (!grouped.has(slug)) {
      grouped.set(slug, { slug, name, items: [] });
    }
    const entry = grouped.get(slug);
    if (!entry.items.some((i) => i.slug === article.slug)) {
      entry.items.push(article);
    }
  }

  // Urutkan mengikuti urutan resmi kategori jika tersedia
  const orderedGroups = [];
  const usedSlugs = new Set();

  for (const cat of categories || []) {
    if (grouped.has(cat.slug)) {
      orderedGroups.push(grouped.get(cat.slug));
      usedSlugs.add(cat.slug);
    }
  }
  for (const [slug, group] of grouped.entries()) {
    if (!usedSlugs.has(slug)) {
      orderedGroups.push(group);
    }
  }

  const displayGroups = orderedGroups.slice(0, 4);
  if (displayGroups.length === 0) return null;

  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {displayGroups.map((group, idx) => {
        const [topStory, ...subStories] = group.items;
        const compactList = subStories.slice(0, 3);

        return (
          <RevealOnScroll key={group.slug} variant="stagger" delay={(idx % 2) * 110} className="h-full">
            <div className="flex h-full flex-col rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
            {/* Header Bar */}
            <div className="mb-4 flex items-center justify-between border-b border-brand-outlineVariant/35 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-4 w-1.5 rounded-full bg-brand-primary" />
                <h3 className="font-headline text-sm font-black uppercase tracking-wider text-brand-ink">
                  {group.name}
                </h3>
              </div>
              <Link
                href={`/kategori/${group.slug}`}
                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-brand-primary hover:underline"
              >
                Semua <ArrowRight size={12} />
              </Link>
            </div>

            {/* Featured Story in Category */}
            {topStory && (
              <Link href={`/artikel/${topStory.slug}`} className="group block">
                <div className="relative mb-3 aspect-[16/10] w-full overflow-hidden rounded-xl bg-brand-surfaceContainer">
                  <Image
                    src={topStory.cover_image_url}
                    alt={topStory.title}
                    fill
                    sizes="(min-width: 768px) 360px, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <h4 className="line-clamp-2 font-headline text-[17px] font-extrabold leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
                  {topStory.title}
                </h4>
                {topStory.excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-secondary">
                    {topStory.excerpt}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-brand-secondary">
                  <span className="font-semibold text-brand-ink">
                    <VerifiedName name={topStory.author?.name || "Redaksi KEMUTNEWS"} size={12} />
                  </span>
                  <span>•</span>
                  <span>{formatDate(topStory.published_at)}</span>
                </div>
              </Link>
            )}

            {/* Sub Stories */}
            {compactList.length > 0 && (
              <div className="mt-4 flex flex-col divide-y divide-brand-outlineVariant/30 border-t border-brand-outlineVariant/30 pt-2">
                {compactList.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/artikel/${item.slug}`}
                    className="group flex items-start gap-3 py-3 first:pt-2 last:pb-0"
                  >
                    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-brand-surfaceContainer">
                      <Image
                        src={item.cover_image_url}
                        alt={item.title}
                        fill
                        sizes="80px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h5 className="line-clamp-2 font-headline text-[13px] font-bold leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
                        {item.title}
                      </h5>
                      <span className="mt-1 block text-[10px] font-medium text-brand-secondary">
                        {formatDate(item.published_at)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            </div>
          </RevealOnScroll>
        );
      })}
    </section>
  );
}
