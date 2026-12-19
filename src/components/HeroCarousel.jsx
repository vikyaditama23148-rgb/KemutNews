"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react";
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
      className="flex flex-col gap-3.5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Panel Headline Utama: Gambar bersih + Panel teks terpisah di bawahnya */}
      <article className="group overflow-hidden rounded-2xl border border-brand-outlineVariant/45 bg-brand-surfaceLowest shadow-md">
        {/* Top Photo Frame (gambar berita tidak tertutup judul) */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-brand-night">
          <Link href={`/artikel/${current.slug}`} className="block h-full w-full">
            <Image
              src={current.cover_image_url}
              alt={current.title}
              fill
              priority
              sizes="(min-width: 1024px) 840px, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(10,15,29,0.42) 0%, rgba(10,15,29,0) 35%, rgba(10,15,29,0.35) 100%)",
              }}
            />
          </Link>

          {/* Badge Headline & Kontrol Slide di pojok gambar */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="pointer-events-auto flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
                <Sparkles size={10} />
                Headline Utama
              </span>
              {current.category && (
                <Link
                  href={`/kategori/${current.category.slug}`}
                  className="rounded-full bg-black/55 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md transition hover:bg-brand-primary"
                >
                  {current.category.name}
                </Link>
              )}
            </div>

            {total > 1 && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                <span className="rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white/90 backdrop-blur-md">
                  0{activeIndex + 1} / 0{total}
                </span>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Berita utama sebelumnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition hover:border-brand-primary hover:bg-brand-primary"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Berita utama berikutnya"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition hover:border-brand-primary hover:bg-brand-primary"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Indikator Titik Slide di Bawah Gambar */}
          {total > 1 && (
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 backdrop-blur-md">
              {validSlides.map((slide, idx) => (
                <button
                  key={slide.slug}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Pilih headline ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? "w-5 bg-brand-primaryContainer" : "w-1.5 bg-white/50 hover:bg-white"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Dedicated Headline Utama Content Panel (tidak tumpang tindih di atas gambar) */}
        <div className="p-4 sm:p-6">
          <div className="mb-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-brand-secondary">
            {current.category && (
              <Link
                href={`/kategori/${current.category.slug}`}
                className="font-extrabold uppercase tracking-wider text-brand-primary hover:underline"
              >
                {current.category.name}
              </Link>
            )}
            <span className="text-brand-outlineVariant">•</span>
            <span className="inline-flex items-center gap-1">
              <Clock size={12} className="text-brand-primary" />
              {formatReadingTime(current.reading_time_minutes)}
            </span>
            <span className="text-brand-outlineVariant">•</span>
            <span>{formatDate(current.published_at)}</span>
          </div>

          <Link href={`/artikel/${current.slug}`} className="block">
            <h3 className="font-headline text-xl font-black leading-snug tracking-tight text-brand-ink transition-colors group-hover:text-brand-primary sm:text-2xl md:text-[30px] md:leading-[1.22]">
              {current.title}
            </h3>
          </Link>

          {current.excerpt && (
            <p className="mt-2.5 line-clamp-3 font-broadsheet text-sm leading-relaxed text-brand-secondary sm:text-[15px]">
              {current.excerpt}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-brand-outlineVariant/35 pt-3.5 text-xs text-brand-secondary">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Oleh{" "}
                <VerifiedName
                  name={current.author?.name || "Redaksi KEMUTNEWS"}
                  size={13}
                  className="font-bold text-brand-ink"
                />
                {current.author?.role ? (
                  <span className="ml-1 text-[11px] text-brand-secondary">
                    ({current.author.role})
                  </span>
                ) : null}
              </span>

              {Array.isArray(current.collaborators) && current.collaborators.length > 0 && (
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                  + Kolaborasi {current.collaborators.map((c) => c.name).join(", ")}
                </span>
              )}
            </div>

            <Link
              href={`/artikel/${current.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer"
            >
              Baca Laporan Penuh
              <ArrowRight size={13} />
            </Link>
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
                className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                  isActive
                    ? "border-brand-primary bg-brand-surfaceLowest shadow-sm ring-1 ring-brand-primary/30"
                    : "border-brand-outlineVariant/40 bg-brand-surfaceLowest/75 opacity-85 hover:border-brand-primary/40 hover:opacity-100"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-1">
                  <span
                    className={`truncate text-[9px] font-black uppercase tracking-wider ${
                      isActive ? "text-brand-primary" : "text-brand-secondary"
                    }`}
                  >
                    {slide.category?.name || "Utama"}
                  </span>
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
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
