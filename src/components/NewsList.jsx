import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { formatDate, formatReadingTime } from "@/lib/format";

export default function NewsList({ articles }) {
  if (!articles || articles.length === 0) return null;

  return (
    <section className="w-full pt-4">
      <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
            PEMBARUAN TERBARU
          </div>
          <h2 className="font-headline text-2xl font-extrabold leading-tight text-brand-ink sm:text-3xl">
            Berita Terbaru &amp; Liputan
          </h2>
        </div>
        <Link
          href="/kategori/kabar-kemut"
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:underline"
        >
          Lihat Semua Artikel
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {articles.slice(0, 6).map((article) => (
          <Link
            key={article.slug}
            href={`/artikel/${article.slug}`}
            className="group flex flex-col"
          >
            <div className="relative mb-4 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-brand-surfaceContainer shadow-sm">
              <Image
                src={article.cover_image_url}
                alt={article.title}
                fill
                sizes="(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {article.category && (
                <span className="absolute bottom-3 left-3 rounded-full bg-brand-surfaceLowest/95 px-3 py-1 text-[10px] font-bold text-brand-ink shadow-sm backdrop-blur">
                  {article.category.name}
                </span>
              )}
            </div>

            <h3 className="mb-2 line-clamp-2 font-headline text-[17px] font-bold leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
              {article.title}
            </h3>

            <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-brand-secondary">
              {article.excerpt}
            </p>

            <div className="mt-auto flex items-center justify-between pt-1">
              <span className="text-[11px] text-brand-secondary">
                {formatDate(article.published_at)} · {formatReadingTime(article.reading_time_minutes)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
                Baca Selengkapnya
                <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
