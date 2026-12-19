import { formatDate } from "@/lib/format";
import HeroCarousel from "./HeroCarousel";

export default function HeroNews({ featured, supporting = [], latest = [] }) {
  const seen = new Set();
  const slides = [];

  for (const item of [featured, ...supporting, ...latest]) {
    if (item?.slug && !seen.has(item.slug)) {
      seen.add(item.slug);
      slides.push(item);
    }
    if (slides.length >= 5) break;
  }

  if (slides.length === 0) return null;

  return (
    <section className="w-full">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-brand-outlineVariant/40 pb-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-brand-primary">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-brand-primary" />
            PANEL HEADLINE UTAMA
          </div>
          <h2 className="font-headline text-2xl font-black leading-tight text-brand-ink sm:text-[28px]">
            Sorotan &amp; Laporan Utama Hari Ini
          </h2>
        </div>
        <span className="rounded-full bg-brand-surfaceLow px-3 py-1 text-[11px] font-semibold text-brand-secondary">
          Edisi {formatDate(new Date().toISOString())}
        </span>
      </div>

      <HeroCarousel slides={slides} />
    </section>
  );
}
