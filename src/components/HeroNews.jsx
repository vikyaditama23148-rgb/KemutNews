import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { formatDate, formatReadingTime } from "@/lib/format";
import VerifiedName from "@/components/VerifiedBadge";

export default function HeroNews({ featured, supporting }) {
  if (!featured) return null;

  return (
    <section className="w-full">
      <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
            PEMBERITAAN UTAMA
          </div>
          <h2 className="font-headline text-2xl font-extrabold leading-tight text-brand-ink sm:text-3xl">
            Laporan Utama Hari Ini
          </h2>
        </div>
        <span className="text-xs font-semibold text-brand-secondary">
          {formatDate(new Date().toISOString())}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main hero */}
        <article className="flex flex-col rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-4 shadow-sm lg:col-span-8 lg:p-6">
          <Link href={`/artikel/${featured.slug}`} className="group block">
            <div className="relative mb-5 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-brand-surfaceHigh">
              <Image
                src={featured.cover_image_url}
                alt={featured.title}
                fill
                priority
                sizes="(min-width: 1024px) 760px, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              {featured.category && (
                <span className="absolute bottom-3 left-3 rounded-full bg-brand-surfaceLowest/95 px-3.5 py-1 text-[11px] font-bold text-brand-ink shadow-sm backdrop-blur">
                  {featured.category.name}
                </span>
              )}
            </div>
            <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-secondary">
              <span className="font-bold uppercase text-brand-primary">
                {featured.category?.name || "Kabar Utama"}
              </span>
              <span>•</span>
              <span>{formatReadingTime(featured.reading_time_minutes)}</span>
              <span>•</span>
              <span>
                Oleh <VerifiedName name={featured.author?.name || "Redaksi KEMUTNEWS"} size={13} />
                {featured.author?.role ? (
                  <span className="ml-1 text-[11px] font-medium text-brand-secondary/80">
                    ({featured.author.role})
                  </span>
                ) : null}
                {Array.isArray(featured.collaborators) && featured.collaborators.length > 0 ? (
                  <span className="ml-1.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                    + Kolaborasi {featured.collaborators.map((c) => c.name).join(", ")}
                  </span>
                ) : null}
              </span>
            </div>
            <h2 className="mb-3 font-headline text-2xl font-black leading-tight tracking-tight text-brand-ink transition-colors group-hover:text-brand-primary sm:text-3xl md:text-[36px] md:leading-[1.18]">
              {featured.title}
            </h2>
            <p className="mb-5 font-broadsheet text-[15px] leading-relaxed text-brand-secondary md:text-[16px]">
              {featured.excerpt}
            </p>
          </Link>
          <div className="mt-auto flex items-center justify-between rounded-xl bg-brand-surfaceLow/80 px-4 py-2.5 text-brand-secondary">
            <span className="text-[11px] font-bold uppercase tracking-wide">
              {formatDate(featured.published_at)}
            </span>
            <Link
              href={`/artikel/${featured.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline"
            >
              Baca Laporan Penuh
              <ArrowRight size={13} />
            </Link>
          </div>
        </article>

        {/* Supporting stories */}
        <aside className="flex flex-col gap-3.5 lg:col-span-4">
          <div className="rounded-xl bg-brand-surfaceLow px-4 py-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-ink">
              Perkembangan Terkini
            </h3>
          </div>
          {supporting.map((item) => (
            <Link
              key={item.slug}
              href={`/artikel/${item.slug}`}
              className="group flex items-start gap-3.5 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-4 shadow-sm transition hover:border-brand-primary/30 hover:bg-brand-surfaceLow/40"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {item.category && (
                  <span className="text-[10px] font-bold uppercase tracking-wide text-brand-primary">
                    {item.category.name}
                  </span>
                )}
                <h4 className="line-clamp-2 font-headline text-[15px] font-bold leading-snug text-brand-ink transition group-hover:text-brand-primary">
                  {item.title}
                </h4>
                <span className="mt-1 text-[11px] text-brand-secondary">
                  {formatDate(item.published_at)}
                </span>
              </div>
              <div className="relative h-[72px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-brand-surfaceContainer">
                <Image
                  src={item.cover_image_url}
                  alt={item.title}
                  fill
                  sizes="92px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
            </Link>
          ))}
        </aside>
      </div>
    </section>
  );
}
