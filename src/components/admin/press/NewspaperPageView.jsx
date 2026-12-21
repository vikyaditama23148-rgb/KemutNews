"use client";

import { EDITORIAL_PALETTE } from "@/lib/press/templateRegistry";

function formatIdDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function renderColumnBlock(block, idx, fontScale = 1) {
  if (!block) return null;

  switch (block.type) {
    case "heading":
      return (
        <h4
          key={idx}
          className="mt-2.5 mb-1 font-headline font-extrabold leading-snug text-[#141b2b]"
          style={{ fontSize: `${Math.round(14 * fontScale)}px` }}
        >
          {block.text}
        </h4>
      );

    case "subheading":
      return (
        <h5
          key={idx}
          className="mt-2 mb-1 font-broadsheet font-bold uppercase tracking-wide text-[#93000b]"
          style={{ fontSize: `${Math.round(11.5 * fontScale)}px` }}
        >
          {block.text}
        </h5>
      );

    case "paragraph":
      return (
        <p
          key={idx}
          className={`mb-2 font-headline text-[#141b2b] leading-[1.54] ${
            block.isFirstParagraph
              ? "first-letter:float-left first-letter:mr-2 first-letter:mt-0.5 first-letter:font-headline first-letter:text-[2.6em] first-letter:font-black first-letter:leading-[0.82] first-letter:text-[#93000b]"
              : ""
          }`}
          style={{ fontSize: `${(11.6 * fontScale).toFixed(1)}px`, textAlign: "justify" }}
        >
          {block.text}
        </p>
      );

    case "list_item":
      return (
        <div
          key={idx}
          className="mb-1.5 flex gap-1.5 font-headline text-[#141b2b] leading-[1.5]"
          style={{ fontSize: `${(11.4 * fontScale).toFixed(1)}px` }}
        >
          <span className="shrink-0 font-bold text-[#93000b]">{block.bullet}</span>
          <span>{block.text}</span>
        </div>
      );

    case "pull_quote":
      return (
        <blockquote
          key={idx}
          className="my-2.5 border-l-[3px] border-[#93000b] bg-[#f4f1ea] py-2 pl-3 pr-2"
        >
          <p
            className="font-headline font-bold italic leading-[1.4] text-[#141b2b]"
            style={{ fontSize: `${Math.round(13 * fontScale)}px` }}
          >
            &ldquo;{block.quote}&rdquo;
          </p>
          {block.attribution && (
            <footer className="mt-1 font-broadsheet text-[8.5px] font-bold uppercase tracking-wider text-[#64748b]">
              — {block.attribution}
            </footer>
          )}
        </blockquote>
      );

    case "callout":
      return (
        <div
          key={idx}
          className="my-2.5 border-l-[3px] border-[#93000b] bg-[#f4f1ea] p-2.5"
        >
          <div className="mb-1 font-broadsheet text-[9px] font-extrabold uppercase tracking-wider text-[#93000b]">
            {block.title || "Catatan"}
          </div>
          <p
            className="whitespace-pre-line font-broadsheet leading-[1.4] text-[#141b2b]"
            style={{ fontSize: `${Math.round(10.5 * fontScale)}px` }}
          >
            {block.text}
          </p>
        </div>
      );

    case "inline_image":
      if (!block.image?.url) return null;
      return (
        <figure key={idx} className="my-2.5 break-inside-avoid">
          <div
            className="w-full overflow-hidden bg-[#e8e3d9]"
            style={{
              aspectRatio: String(
                Math.max(0.75, Math.min(2.1, Number(block.image.aspectRatio) || 1.55))
              ),
              maxHeight: "180px",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={block.image.url}
              alt={block.image.caption || "Dokumentasi"}
              className="h-full w-full object-cover"
            />
          </div>
          {(block.image.caption || block.image.credit) && (
            <figcaption className="mt-1 font-broadsheet text-[8.5px] leading-tight text-[#475569]">
              {block.image.caption}
              {block.image.caption && block.image.credit ? " · " : ""}
              {block.image.credit ? `Foto: ${block.image.credit}` : ""}
            </figcaption>
          )}
        </figure>
      );

    case "photo_grid":
      if (!Array.isArray(block.images) || block.images.length === 0) return null;
      return (
        <div key={idx} className="my-2.5 grid grid-cols-2 gap-2 break-inside-avoid">
          {block.images.slice(0, 4).map((img, i) => (
            <figure key={i}>
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#e8e3d9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.caption || "Foto"} className="h-full w-full object-cover" />
              </div>
              {img.caption && (
                <figcaption className="mt-0.5 line-clamp-2 font-broadsheet text-[8px] text-[#475569]">
                  {img.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      );

    case "sources_box":
      if (!Array.isArray(block.sources) || block.sources.length === 0) return null;
      return (
        <div key={idx} className="mt-2.5 border-t border-[#d8d3c8] pt-2">
          <div className="mb-1 font-broadsheet text-[8.5px] font-extrabold uppercase tracking-wider text-[#93000b]">
            Sumber &amp; Referensi
          </div>
          <ul className="space-y-0.5 font-broadsheet text-[8.5px] text-[#475569]">
            {block.sources.slice(0, 5).map((s, sIdx) => (
              <li key={sIdx}>
                [{sIdx + 1}] {s.label}
              </li>
            ))}
          </ul>
        </div>
      );

    default:
      return null;
  }
}

export default function NewspaperPageView({ page, zoom = 0.72, showBleedMarks = false }) {
  if (!page) return null;

  const virtualW = page.paper.px.width;
  const virtualH = page.paper.px.height;
  const fScale = Number(page.fontScale) || 1;
  const m = page.marginPx;
  const bleedVisual = showBleedMarks ? 11 : 0;

  const sh = page.storyHeader;
  const isSideImage = sh && sh.imagePosition === "side" && sh.image?.url;

  return (
    <div
      style={{
        width: `${Math.round((virtualW + bleedVisual * 2) * zoom)}px`,
        height: `${Math.round((virtualH + bleedVisual * 2) * zoom)}px`,
      }}
      className="relative mx-auto shrink-0 select-none"
    >
      <div
        style={{
          width: `${virtualW + bleedVisual * 2}px`,
          height: `${virtualH + bleedVisual * 2}px`,
          transform: `scale(${zoom})`,
          transformOrigin: "top left",
          backgroundColor: EDITORIAL_PALETTE.paperBg,
          padding: bleedVisual ? `${bleedVisual}px` : "0px",
        }}
        className="relative overflow-hidden text-[#141b2b] shadow-2xl ring-1 ring-black/15"
      >
        {/* Commercial Print Crop Marks */}
        {showBleedMarks && (
          <div className="pointer-events-none absolute inset-0 z-20">
            <span className="absolute left-0 top-[11px] h-px w-[8px] bg-black" />
            <span className="absolute left-[11px] top-0 h-[8px] w-px bg-black" />
            <span className="absolute right-0 top-[11px] h-px w-[8px] bg-black" />
            <span className="absolute right-[11px] top-0 h-[8px] w-px bg-black" />
            <span className="absolute bottom-[11px] left-0 h-px w-[8px] bg-black" />
            <span className="absolute bottom-0 left-[11px] h-[8px] w-px bg-black" />
            <span className="absolute bottom-[11px] right-0 h-px w-[8px] bg-black" />
            <span className="absolute bottom-0 right-[11px] h-[8px] w-px bg-black" />
          </div>
        )}

        {/* Actual Printable Sheet */}
        <div
          style={{
            width: `${virtualW}px`,
            height: `${virtualH}px`,
            padding: `${m}px`,
          }}
          className="relative flex flex-col justify-between overflow-hidden"
        >
          <div className="flex min-h-0 flex-1 flex-col">
            {/* 1. Masthead (Page 1) or Running Header (Page 2+) */}
            {page.isFirstPage ? (
              <header className="mb-3 shrink-0">
                <div className="h-[3px] w-full bg-[#141b2b]" />
                <div className="mt-2 flex items-end justify-between gap-4">
                  <div>
                    <div className="font-headline text-[32px] font-black uppercase leading-none tracking-tight text-[#93000b]">
                      {page.masthead?.title || "KEMUT PRESS"}
                    </div>
                    <p className="mt-1 font-broadsheet text-[9px] font-semibold tracking-wide text-[#475569]">
                      {page.masthead?.tagline} · {page.masthead?.city}
                    </p>
                  </div>
                  <div className="text-right font-broadsheet text-[9px] font-bold uppercase tracking-wider text-[#475569]">
                    <div className="text-[#141b2b]">{page.masthead?.editionNumber}</div>
                    <div>{formatIdDate(page.masthead?.publicationDate)}</div>
                  </div>
                </div>
                <div className="mt-2 h-[1.5px] w-full bg-[#141b2b]" />
                <div className="mt-[2px] h-[0.6px] w-full bg-[#141b2b]" />
              </header>
            ) : (
              <header className="mb-2.5 shrink-0 border-b border-[#141b2b] pb-1.5">
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="font-headline font-extrabold uppercase tracking-wide text-[#141b2b]">
                    {page.masthead?.title || "KEMUT PRESS"}
                    {page.masthead?.editionTitle ? ` — ${page.masthead.editionTitle}` : ""}
                  </span>
                  <span className="font-broadsheet font-bold uppercase tracking-wider text-[#475569]">
                    Halaman {page.pageNumber} / {page.totalPages}
                  </span>
                </div>
              </header>
            )}

            {/* 2. Story Header */}
            {sh ? (
              <div className="mb-2.5 shrink-0 border-b border-[#d8d3c8] pb-2.5">
                <div className="mb-1 flex items-center gap-2 font-broadsheet text-[9.5px] font-extrabold uppercase tracking-widest text-[#93000b]">
                  <span className="inline-block h-2 w-2 bg-[#93000b]" />
                  <span>{sh.sectionLabel || sh.categoryName || "Berita"}</span>
                </div>

                <div className={isSideImage ? "grid grid-cols-[1.25fr_1fr] items-start gap-4" : ""}>
                  <div>
                    <h2
                      className="font-headline font-black leading-[1.12] tracking-tight text-[#141b2b]"
                      style={{ fontSize: `${sh.headlineFontSize || 30}px` }}
                    >
                      {sh.headline}
                    </h2>

                    {sh.subheadline && (
                      <p
                        className="mt-1.5 font-broadsheet font-semibold leading-[1.35] text-[#475569]"
                        style={{ fontSize: `${Math.round(12 * fScale)}px` }}
                      >
                        {sh.subheadline}
                      </p>
                    )}

                    <div className="mt-2 font-broadsheet text-[9px] font-bold uppercase tracking-wide text-[#64748b]">
                      Oleh <span className="text-[#141b2b]">{sh.author?.name || "Redaksi KEMUTNEWS"}</span>
                      {sh.author?.role ? ` (${sh.author.role})` : ""}
                      {Array.isArray(sh.collaborators) && sh.collaborators.length > 0
                        ? ` · Kolaborasi: ${sh.collaborators.map((c) => c.name).join(", ")}`
                        : ""}
                      {" · "}
                      {formatIdDate(sh.publishedAt)}
                    </div>
                  </div>

                  {sh.image?.url && (
                    <figure className={isSideImage ? "" : "mt-2.5"}>
                      <div
                        className="w-full overflow-hidden bg-[#e8e3d9]"
                        style={{
                          maxHeight: isSideImage
                            ? "190px"
                            : `${Math.round(virtualH * 0.27)}px`,
                          aspectRatio: String(
                            Math.max(1.25, Math.min(2.1, Number(sh.image.aspectRatio) || 16 / 9))
                          ),
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={sh.image.url}
                          alt={sh.headline}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      {(sh.image.caption || sh.image.credit) && (
                        <figcaption className="mt-1 font-broadsheet text-[8.5px] leading-tight text-[#64748b]">
                          {sh.image.caption}
                          {sh.image.caption && sh.image.credit ? " — " : ""}
                          {sh.image.credit ? `Foto: ${sh.image.credit}` : ""}
                        </figcaption>
                      )}
                    </figure>
                  )}
                </div>
              </div>
            ) : page.continuationLabel ? (
              <div className="mb-2 shrink-0 font-broadsheet text-[9px] font-extrabold uppercase tracking-wider text-[#93000b]">
                Sambungan: {page.continuationLabel}
              </div>
            ) : null}

            {/* 3. Multi-Column Editorial Body */}
            <div
              className="grid min-h-0 flex-1 overflow-hidden"
              style={{
                gridTemplateColumns: `repeat(${page.columns}, minmax(0, 1fr))`,
                gap: `${page.colGap}px`,
              }}
            >
              {page.columnSlots.map((colBlocks, cIdx) => (
                <div
                  key={cIdx}
                  className={
                    cIdx > 0
                      ? "border-l border-[#d8d3c8] pl-[9px] -ml-[9px] overflow-hidden"
                      : "overflow-hidden"
                  }
                >
                  {colBlocks.map((b, bIdx) => renderColumnBlock(b, bIdx, fScale))}
                </div>
              ))}
            </div>

            {/* 4. Edition Supporting Stories Box (Page 1 of Edition) */}
            {page.isFirstPage && page.supportingTeasers?.length > 0 && (
              <div className="mt-2.5 shrink-0 border-t-[1.5px] border-[#141b2b] bg-[#f4f1ea] p-2.5">
                <div className="mb-1.5 font-broadsheet text-[8.5px] font-black uppercase tracking-widest text-[#93000b]">
                  Dalam Edisi Ini
                </div>
                <div
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(
                      3,
                      page.supportingTeasers.length
                    )}, minmax(0, 1fr))`,
                  }}
                >
                  {page.supportingTeasers.slice(0, 3).map((t, i) => (
                    <div key={i} className={i > 0 ? "border-l border-[#d8d3c8] pl-3" : ""}>
                      <div className="font-broadsheet text-[8px] font-bold uppercase tracking-wider text-[#93000b]">
                        {t.sectionLabel || t.categoryName}
                      </div>
                      <div className="mt-0.5 line-clamp-3 font-headline text-[11px] font-extrabold leading-snug text-[#141b2b]">
                        {t.headline}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 5. Footer & Page Numbering */}
          <footer className="mt-2 shrink-0 border-t border-[#141b2b] pt-1.5">
            <div className="flex items-center justify-between font-broadsheet text-[8.5px] text-[#475569]">
              <span>
                {page.masthead?.title || "KEMUT PRESS"} ·{" "}
                {page.masthead?.websiteUrl || "kemut-news.vercel.app"}
              </span>
              <span className="font-bold text-[#141b2b]">
                Halaman {page.pageNumber} dari {page.totalPages}
              </span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
