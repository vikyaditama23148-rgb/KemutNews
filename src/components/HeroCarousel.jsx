"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { formatDate, formatReadingTime } from "@/lib/format";
import VerifiedName from "@/components/VerifiedBadge";

export default function HeroCarousel({ slides = [] }) {
  const validSlides = slides.filter(Boolean).slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = validSlides.length;

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || paused) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (prefersReduced) return;

    const timer = setInterval(goNext, 6500);
    return () => clearInterval(timer);
  }, [total, paused, goNext]);

  if (total === 0) return null;

  const current = validSlides[activeIndex] || validSlides[0];

  return (
    <div
      className="flex flex-col gap-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Main 16:9 Interactive Showcase */}
      <article className="group relative overflow-hidden rounded-2xl border border-brand-outlineVariant/40 bg-brand-night shadow-lg">
        <div className="relative aspect-[16/10] w-full overflow-hidden sm:aspect-[16/9]">
          <Image
            src={current.cover_image_url}
            alt={current.title}
            fill
            priority
            sizes="(min-width: 1024px) 840px, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />

          {/* Editorial dark gradient scrim for crisp text legibility */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(10,15,29,0.38) 0%, rgba(10,15,29,0.18) 38%, rgba(10,15,29,0.88) 78%, rgba(10,15,29,0.97) 100%)",
            }}
          />

          {/* Top Bar inside frame */}
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {current.category && (
                <Link
                  href={`/kategori/${current.category.slug}`}
                  className="rounded-full bg-brand-primary px-3.5 py-1 text-[10px] font-black uppercase tracking-widest text-white shadow-sm transition hover:bg-brand-primaryContainer"
                >
                  {current.category.name}
                </Link>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-md">
                <Clock size={11} />
                {formatReadingTime(current.reading_time_minutes)}
              </span>
            </div>

            {total > 1 && (
              <div className="flex items-center gap-1.5">
                <span className="mr-1 hidden rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white/85 backdrop-blur-md sm:inline-block">
                  0{activeIndex + 1} / 0{total}
                </span>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Berita utama sebelumnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition hover:border-brand-primary hover:bg-brand-primary"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Berita utama berikutnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition hover:border-brand-primary hover:bg-brand-primary"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Content Overlay */}
          <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-6 md:p-7">
            <Link href={`/artikel/${current.slug}`} className="block">
              <h2 className="font-headline text-xl font-black leading-snug tracking-tight text-white transition-colors hover:text-brand-onPrimaryContainer sm:text-2xl md:text-[32px] md:leading-[1.18]">
                {current.title}
              </h2>
              {current.excerpt && (
                <p className="mt-2.5 hidden max-w-2xl line-clamp-2 font-broadsheet text-sm leading-relaxed text-white/80 sm:block">
                  {current.excerpt}
                </p>
              )}
            </Link>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3.5 text-xs text-white/85">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Oleh{" "}
                  <VerifiedName
                    name={current.author?.name || "Redaksi KEMUTNEWS"}
                    size={13}
                    className="font-bold text-white"
                  />
                  {current.author?.role ? (
                    <span className="ml-1 text-[11px] text-white/65">
                      ({current.author.role})
                    </span>
                  ) : null}
                </span>

                {Array.isArray(current.collaborators) && current.collaborators.length > 0 && (
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    + Kolaborasi {current.collaborators.map((c) => c.name).join(", ")}
                  </span>
                )}

                <span className="text-white/40">•</span>
                <span className="text-[11px] text-white/75">
                  {formatDate(current.published_at)}
                </span>
              </div>

              <Link
                href={`/artikel/${current.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm transition hover:bg-brand-primary"
              >
                Baca Laporan
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* Slide Selector Thumb Strip */}
      {total > 1 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {validSlides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.slug}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                  isActive
                    ? "border-brand-primary bg-brand-surfaceLowest shadow-sm ring-1 ring-brand-primary/30"
                    : "border-brand-outlineVariant/40 bg-brand-surfaceLowest/70 opacity-80 hover:border-brand-primary/40 hover:opacity-100"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-1">
                  <span
                    className={`text-[9px] font-black uppercase tracking-wider ${
                      isActive ? "text-brand-primary" : "text-brand-secondary"
                    }`}
                  >
                    {slide.category?.name || "Utama"}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? "bg-brand-primary" : "bg-brand-outlineVariant"
                    }`}
                  />
                </div>
                <p className="line-clamp-2 font-headline text-[11px] font-bold leading-snug text-brand-ink group-hover:text-brand-primary">
                  {slide.title}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
