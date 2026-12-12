"use client";

import { useState } from "react";
import { ChevronDown, MapPin, ExternalLink } from "lucide-react";
import { sanitizeUrl } from "@/lib/editorial/blockSchema";

export function ImageComparisonBlock({ data }) {
  const [pos, setPos] = useState(50);
  const beforeUrl = sanitizeUrl(data?.beforeUrl);
  const afterUrl = sanitizeUrl(data?.afterUrl);
  if (!beforeUrl || !afterUrl) return null;

  return (
    <figure className="my-8">
      {data?.title && (
        <h3 className="mb-3 font-headline text-base font-bold text-brand-ink">{data.title}</h3>
      )}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceContainer shadow-md select-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={data?.afterLabel || "Sesudah"}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeUrl}
            alt={data?.beforeLabel || "Sebelum"}
            className="h-full w-full object-cover"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          style={{ left: `${pos}%` }}
        />
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[10px] font-bold text-white">
          {data?.beforeLabel || "Sebelum"}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-[10px] font-bold text-white">
          {data?.afterLabel || "Sesudah"}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Geser perbandingan gambar"
        className="mt-2.5 w-full accent-brand-primary"
      />
      {data?.caption && (
        <figcaption className="mt-1 text-center text-xs italic text-brand-secondary">
          {data.caption}
        </figcaption>
      )}
    </figure>
  );
}

export function ExpandableDetailsBlock({ data }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="my-6 overflow-hidden rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold text-brand-ink transition hover:bg-brand-surfaceLow/60"
      >
        <span>{data?.title || "Detail Tambahan"}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-brand-primary transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="border-t border-brand-outlineVariant/30 px-5 py-4 text-sm leading-relaxed text-brand-secondary whitespace-pre-line">
          {data?.body}
        </div>
      )}
    </div>
  );
}

export function FaqBlock({ data }) {
  const [openIdx, setOpenIdx] = useState(0);
  const items = Array.isArray(data?.items) ? data.items : [];

  return (
    <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {data?.title && (
        <h3 className="mb-4 font-headline text-base font-bold text-brand-ink sm:text-lg">
          {data.title}
        </h3>
      )}
      <div className="divide-y divide-brand-outlineVariant/30">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-3 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-brand-ink"
              >
                <span>{item.question}</span>
                <ChevronDown
                  size={15}
                  className={`shrink-0 text-brand-primary transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
              {isOpen && (
                <p className="mt-2 text-xs leading-relaxed text-brand-secondary sm:text-sm">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function InteractiveMapBlock({ data }) {
  const lat = Number(data?.lat);
  const lng = Number(data?.lng);
  const zoom = Math.min(18, Math.max(4, Number(data?.zoom) || 13));
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

  const delta = 0.02 * Math.pow(2, 13 - zoom);
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`;
  const osmEmbed = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat},${lng}`;
  const osmLink = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${zoom}/${lat}/${lng}`;

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest shadow-sm">
      <div className="flex items-center justify-between border-b border-brand-outlineVariant/30 px-5 py-3">
        <span className="flex items-center gap-2 text-xs font-bold text-brand-ink">
          <MapPin size={14} className="text-brand-primary" />
          {data?.title || "Peta Lokasi"}
        </span>
        <a
          href={osmLink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-primary hover:underline"
        >
          Buka Peta <ExternalLink size={11} />
        </a>
      </div>
      <div className="relative h-64 w-full bg-brand-surfaceContainer sm:h-72">
        <iframe
          title={data?.title || "Peta Lokasi"}
          src={osmEmbed}
          loading="lazy"
          className="h-full w-full border-0"
        />
      </div>
      {data?.caption && (
        <p className="px-5 py-2.5 text-xs italic text-brand-secondary">{data.caption}</p>
      )}
    </div>
  );
}
