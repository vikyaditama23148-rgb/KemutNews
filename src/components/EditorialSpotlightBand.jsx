import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import { formatDate } from "@/lib/format";
import VerifiedName from "@/components/VerifiedBadge";

export default function EditorialSpotlightBand({ articles = [] }) {
  if (!articles || articles.length === 0) return null;

  const showcase = articles.slice(0, 6);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-brand-night p-6 text-white shadow-xl sm:p-8 lg:p-10">
        {/* Background Accent Glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at top left, rgba(147, 0, 11, 0.42), transparent 48%), radial-gradient(circle at bottom right, rgba(225, 45, 57, 0.2), transparent 50%)",
          }}
        />

        <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-center">
          {/* Statement Column */}
          <div className="shrink-0 lg:w-72">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-brand-primary/30 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-brand-onPrimaryContainer">
              <Sparkles size={11} />
              Sorotan Khusus KEMUT
            </span>
            <h2 className="mt-3 font-headline text-2xl font-black leading-tight sm:text-[26px]">
              Liputan Mendalam, Cerita &amp; Gagasan Keluarga KEMUT
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-white/70 sm:text-[13px]">
              Kumpulan ulasan terpilih, kisah inspiratif, dan dokumentasi tematik yang dikurasi
              langsung oleh tim redaksi KEMUTNEWS.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/pengetahuan"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-primaryContainer"
              >
                Knowledge Center <ArrowRight size={13} />
              </Link>
              <Link
                href="/opini"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-xs font-bold text-white transition hover:border-white hover:bg-white/10"
              >
                Ruang Opini
              </Link>
            </div>
          </div>

          {/* Horizontal Scrollable Card Deck */}
          <div className="scroll-thin flex flex-1 snap-x gap-4 overflow-x-auto pb-2">
            {showcase.map((item) => (
              <Link
                key={item.slug}
                href={`/artikel/${item.slug}`}
                className="group flex w-64 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm transition hover:border-brand-primaryContainer/50 hover:bg-white/10 sm:w-72"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/30">
                  <Image
                    src={item.cover_image_url}
                    alt={item.title}
                    fill
                    sizes="288px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {item.category && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-primary px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                      {item.category.name}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <h3 className="line-clamp-2 font-headline text-sm font-bold leading-snug text-white transition-colors group-hover:text-brand-onPrimaryContainer">
                    {item.title}
                  </h3>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[10px] text-white/65">
                    <span className="truncate font-semibold text-white/85">
                      <VerifiedName name={item.author?.name || "Redaksi KEMUTNEWS"} size={11} className="text-white" />
                    </span>
                    <span className="shrink-0">{formatDate(item.published_at)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
