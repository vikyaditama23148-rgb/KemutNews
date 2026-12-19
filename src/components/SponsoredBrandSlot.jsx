"use client";

import Link from "next/link";
import { ExternalLink, Megaphone } from "lucide-react";
import { sanitizeAdUrl } from "@/lib/adsConfig";

function trackAdClick(adId) {
  if (!adId || typeof window === "undefined") return;
  try {
    const payload = JSON.stringify({ id: adId });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/ads/click", payload);
      return;
    }
    fetch("/api/ads/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore tracking error
  }
}

export default function SponsoredBrandSlot({ ad, variant = "sidebar" }) {
  if (!ad) return null;
  const href = sanitizeAdUrl(ad.target_url);
  if (!href) return null;

  const isExternal = /^https?:\/\//i.test(href);
  const badgeLabel = ad.badge_label || "Mitra Brand";
  const ctaText = ad.cta_text || "Kunjungi Mitra";

  const linkProps = isExternal
    ? {
        href,
        target: "_blank",
        rel: "sponsored noopener noreferrer",
      }
    : { href };

  if (variant === "inline") {
    return (
      <aside
        aria-label={`Sponsor oleh ${ad.brand_name}`}
        className="w-full"
      >
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-outlineVariant/45 bg-brand-surfaceLowest p-4 shadow-sm transition hover:border-brand-primary/35 sm:flex-row sm:items-center sm:p-5">
            <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
              {ad.image_url && (
                <a
                  {...linkProps}
                  onClick={() => trackAdClick(ad.id)}
                  className="hidden aspect-[16/10] w-36 shrink-0 overflow-hidden rounded-xl border border-brand-outlineVariant/30 bg-brand-surfaceContainer sm:block md:w-44"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ad.image_url}
                    alt={ad.brand_name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                </a>
              )}

              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-primary">
                    <Megaphone size={10} />
                    {badgeLabel}
                  </span>
                  <span className="text-xs font-bold text-brand-secondary">
                    {ad.brand_name}
                  </span>
                  <Link
                    href="/kebijakan-iklan"
                    className="text-[10px] text-brand-secondary/75 underline-offset-2 hover:text-brand-primary hover:underline"
                  >
                    Info Iklan
                  </Link>
                </div>

                <a
                  {...linkProps}
                  onClick={() => trackAdClick(ad.id)}
                  className="block font-headline text-base font-extrabold leading-snug text-brand-ink transition-colors hover:text-brand-primary sm:text-lg"
                >
                  {ad.title}
                </a>

                {ad.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-secondary">
                    {ad.description}
                  </p>
                )}
              </div>
            </div>

            <div className="shrink-0">
              <a
                {...linkProps}
                onClick={() => trackAdClick(ad.id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-primaryContainer"
              >
                {ctaText}
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <div className="rounded-2xl border border-brand-outlineVariant/45 bg-brand-surfaceLowest p-5 shadow-sm transition hover:border-brand-primary/35">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-primary">
          <Megaphone size={10} />
          {badgeLabel}
        </span>
        <span className="truncate text-[11px] font-semibold text-brand-secondary">
          {ad.brand_name}
        </span>
      </div>

      {ad.image_url && (
        <a
          {...linkProps}
          onClick={() => trackAdClick(ad.id)}
          className="mb-3 block aspect-[16/10] w-full overflow-hidden rounded-xl border border-brand-outlineVariant/30 bg-brand-surfaceContainer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.image_url}
            alt={ad.brand_name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 hover:scale-105"
          />
        </a>
      )}

      <a
        {...linkProps}
        onClick={() => trackAdClick(ad.id)}
        className="block font-headline text-sm font-extrabold leading-snug text-brand-ink transition-colors hover:text-brand-primary"
      >
        {ad.title}
      </a>

      {ad.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-secondary">
          {ad.description}
        </p>
      )}

      <div className="mt-3.5 flex items-center justify-between border-t border-brand-outlineVariant/30 pt-2.5">
        <a
          {...linkProps}
          onClick={() => trackAdClick(ad.id)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-primary hover:underline"
        >
          {ctaText}
          <ExternalLink size={11} />
        </a>
        <Link
          href="/kebijakan-iklan"
          className="text-[10px] text-brand-secondary/80 hover:text-brand-primary hover:underline"
        >
          Info Iklan
        </Link>
      </div>
    </div>
  );
}
