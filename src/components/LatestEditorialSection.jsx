import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock } from "lucide-react";
import { formatDate, formatReadingTime } from "@/lib/format";
import VerifiedName from "@/components/VerifiedBadge";
import RevealOnScroll from "@/components/RevealOnScroll";

export default function LatestEditorialSection({ articles = [] }) {
  if (!articles || articles.length === 0) return null;

  const [lead, ...rest] = articles;
  const listItems = rest.slice(0, 6);

  return (
    <section className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {/* Section Header */}
      <RevealOnScroll variant="fade-up">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-brand-outlineVariant/35 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-1.5 rounded-full bg-brand-primary" />
          <h2 className="font-headline text-lg font-black uppercase tracking-tight text-brand-ink sm:text-xl">
            Kabar Terbaru
          </h2>
          <span className="hidden rounded-full bg-brand-surfaceLow px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-secondary sm:inline-block">
            Pembaruan Redaksi
          </span>
        </div>
        <Link
          href="/kategori/kabar-kemut"
          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand-primary transition hover:underline"
        >
          Semua Kabar <ArrowRight size={13} />
        </Link>
        </div>
      </RevealOnScroll>

      {/* Lead Article */}
      {lead && (
        <article className="group mb-6 grid gap-5 border-b border-brand-outlineVariant/30 pb-6 sm:grid-cols-[1.1fr_1fr]">
          <RevealOnScroll variant="image">
            <Link
              href={`/artikel/${lead.slug}`}
              className="relative block aspect-[16/10] w-full overflow-hidden rounded-xl bg-brand-surfaceContainer"
            >
              <Image
                src={lead.cover_image_url}
                alt={lead.title}
                fill
                sizes="(min-width: 1024px) 380px, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {lead.category && (
                <span className="absolute left-3 top-3 rounded-full bg-brand-primary px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                  {lead.category.name}
                </span>
              )}
            </Link>
          </RevealOnScroll>

          <RevealOnScroll variant="fade-up" delay={90} className="flex flex-col justify-between">
            <div className="flex h-full flex-col justify-between">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-brand-secondary">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} className="text-brand-primary" />
                  {formatReadingTime(lead.reading_time_minutes)}
                </span>
                <span>•</span>
                <span>{formatDate(lead.published_at)}</span>
              </div>

              <Link href={`/artikel/${lead.slug}`}>
                <h3 className="font-headline text-xl font-black leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
                  {lead.title}
                </h3>
              </Link>

              {lead.excerpt && (
                <p className="mt-2.5 line-clamp-3 font-broadsheet text-sm leading-relaxed text-brand-secondary">
                  {lead.excerpt}
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-brand-secondary">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-brand-ink">
                  <VerifiedName name={lead.author?.name || "Redaksi KEMUTNEWS"} size={12} />
                </span>
                {lead.author?.role && (
                  <span className="text-brand-secondary/80">({lead.author.role})</span>
                )}
                {Array.isArray(lead.collaborators) && lead.collaborators.length > 0 && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                    + Kolaborasi
                  </span>
                )}
              </div>

              <Link
                href={`/artikel/${lead.slug}`}
                className="inline-flex items-center gap-1 font-bold text-brand-primary hover:underline"
              >
                Selengkapnya <ArrowRight size={12} />
              </Link>
            </div>
            </div>
          </RevealOnScroll>
        </article>
      )}

      {/* Compact 2-Column List Grid */}
      {listItems.length > 0 && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {listItems.map((article, idx) => (
            <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 2) * 95}>
              <Link
                href={`/artikel/${article.slug}`}
                className="group flex items-start gap-3.5 rounded-xl p-1.5 transition hover:bg-brand-surfaceLow/60"
              >
                <div className="relative h-[68px] w-[96px] shrink-0 overflow-hidden rounded-lg bg-brand-surfaceContainer">
                  <Image
                    src={article.cover_image_url}
                    alt={article.title}
                    fill
                    sizes="96px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                    <span className="truncate">{article.category?.name || "Kabar"}</span>
                    {Array.isArray(article.collaborators) && article.collaborators.length > 0 && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[9px] text-amber-800 dark:text-amber-300">
                        Kolaborasi
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1 line-clamp-2 font-headline text-[14px] font-bold leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
                    {article.title}
                  </h4>
                  <span className="mt-1 text-[11px] text-brand-secondary">
                    {formatDate(article.published_at)}
                  </span>
                </div>
              </Link>
            </RevealOnScroll>
          ))}
        </div>
      )}
    </section>
  );
}
