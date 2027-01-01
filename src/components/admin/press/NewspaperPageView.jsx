"use client";

import { getPressTheme } from "@/lib/press/templateRegistry";
import { getImageRenderStyles, resolveFramedBoxMetrics } from "@/lib/press/photoFraming";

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

function PressFramedPhoto({
  image,
  alt,
  maxWidthPx,
  maxCapHeightPx,
  palette,
  interactive = false,
  selected = false,
  onSelect,
}) {
  if (!image?.url) return null;
  const { boxW, boxH, offsetX } = resolveFramedBoxMetrics(maxWidthPx, maxCapHeightPx, image);
  const imgStyle = getImageRenderStyles(image);
  const fitMode = image.fitMode || "cover";
  const isContainPaper = fitMode === "contain-paper";
  const isContainBlur = fitMode === "contain-blur";

  return (
    <div
      style={{
        width: `${boxW}px`,
        height: `${boxH}px`,
        marginLeft: offsetX ? `${offsetX}px` : undefined,
        backgroundColor: isContainPaper ? palette.paperTint : "#e8e3d9",
        borderColor: isContainPaper ? palette.ruleLight : undefined,
      }}
      className={`relative overflow-hidden ${isContainPaper ? "border" : ""} ${
        interactive
          ? selected
            ? "cursor-pointer ring-2 ring-[#93000b] ring-offset-1"
            : "cursor-pointer transition hover:ring-2 hover:ring-[#93000b]/60"
          : ""
      }`}
      onClick={interactive ? () => onSelect?.(image) : undefined}
      title={interactive ? "Klik untuk atur posisi, ukuran & fokus foto ini" : undefined}
    >
      {isContainBlur && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={image.url}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-80 blur-md brightness-75"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.url}
        alt={alt || "Dokumentasi"}
        className="relative z-10 h-full w-full"
        style={imgStyle}
      />
    </div>
  );
}

function renderColumnBlock(block, idx, fontScale = 1, colWidth = 220, photoOpts = {}, palette) {
  if (!block) return null;

  switch (block.type) {
    case "heading":
      return (
        <h4
          key={idx}
          className="mt-2.5 mb-1 border-b pb-0.5 font-headline font-extrabold leading-snug"
          style={{
            fontSize: `${Math.round(14 * fontScale)}px`,
            color: palette.ink,
            borderColor: palette.ruleLight,
          }}
        >
          {block.text}
        </h4>
      );

    case "subheading":
      return (
        <h5
          key={idx}
          className="mt-2 mb-1 font-broadsheet font-extrabold uppercase tracking-wider"
          style={{
            fontSize: `${Math.round(11 * fontScale)}px`,
            color: palette.accentCrimson,
          }}
        >
          {block.text}
        </h5>
      );

    case "paragraph":
      return (
        <p
          key={idx}
          className={`mb-2 font-headline leading-[1.54] ${
            block.isFirstParagraph
              ? "first-letter:float-left first-letter:mr-2 first-letter:mt-0.5 first-letter:font-headline first-letter:text-[2.6em] first-letter:font-black first-letter:leading-[0.82]"
              : ""
          }`}
          style={{
            fontSize: `${(11.6 * fontScale).toFixed(1)}px`,
            textAlign: "justify",
            color: palette.ink,
            ...(block.isFirstParagraph ? { ["--tw-text-opacity"]: 1 } : {}),
          }}
        >
          {block.text}
        </p>
      );

    case "list_item":
      return (
        <div
          key={idx}
          className="mb-1.5 flex gap-1.5 font-headline leading-[1.5]"
          style={{ fontSize: `${(11.4 * fontScale).toFixed(1)}px`, color: palette.ink }}
        >
          <span className="shrink-0 font-bold" style={{ color: palette.accentCrimson }}>
            {block.bullet}
          </span>
          <span>{block.text}</span>
        </div>
      );

    case "pull_quote":
      return (
        <blockquote
          key={idx}
          className="my-2.5 border-l-[3px] py-2 pl-3 pr-2.5"
          style={{
            borderColor: palette.accentCrimson,
            backgroundColor: palette.paperTint,
          }}
        >
          <p
            className="font-headline font-bold italic leading-[1.4]"
            style={{ fontSize: `${Math.round(13 * fontScale)}px`, color: palette.ink }}
          >
            &ldquo;{block.quote}&rdquo;
          </p>
          {block.attribution && (
            <footer
              className="mt-1 font-broadsheet text-[8.5px] font-bold uppercase tracking-wider"
              style={{ color: palette.inkSubtle }}
            >
              — {block.attribution}
            </footer>
          )}
        </blockquote>
      );

    case "callout":
      return (
        <div
          key={idx}
          className="my-2.5 border-l-[3px] p-2.5"
          style={{
            borderColor: palette.accentCrimson,
            backgroundColor: palette.paperTint,
          }}
        >
          <div
            className="mb-1 font-broadsheet text-[9px] font-extrabold uppercase tracking-wider"
            style={{ color: palette.accentCrimson }}
          >
            {block.title || "Catatan"}
          </div>
          <p
            className="whitespace-pre-line font-broadsheet leading-[1.4]"
            style={{ fontSize: `${Math.round(10.5 * fontScale)}px`, color: palette.ink }}
          >
            {block.text}
          </p>
        </div>
      );

    case "inline_image":
      if (!block.image?.url) return null;
      return (
        <figure key={idx} className="my-2.5 break-inside-avoid">
          <PressFramedPhoto
            image={block.image}
            alt={block.image.caption || "Dokumentasi"}
            maxWidthPx={colWidth}
            maxCapHeightPx={195}
            palette={palette}
            interactive={Boolean(photoOpts.onSelectPhoto)}
            selected={
              Boolean(photoOpts.activeSlotKey) &&
              (block.image.slotKey === photoOpts.activeSlotKey ||
                `inline:${block.image.url}` === photoOpts.activeSlotKey)
            }
            onSelect={(img) => photoOpts.onSelectPhoto?.(img.slotKey || `inline:${img.url}`)}
          />
          {(block.image.caption || block.image.credit) && (
            <figcaption
              className="mt-1 border-b pb-1 font-broadsheet text-[8.5px] leading-tight"
              style={{ color: palette.inkMuted, borderColor: palette.ruleLight }}
            >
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
          {block.images.slice(0, 4).map((img, i) => {
            const cellW = Math.max(60, Math.floor((colWidth - 8) / 2));
            return (
              <figure key={i}>
                <PressFramedPhoto
                  image={{
                    ...img,
                    aspectRatio:
                      img.aspectPreset && img.aspectPreset !== "auto" ? img.aspectRatio : 4 / 3,
                  }}
                  alt={img.caption || "Foto"}
                  maxWidthPx={cellW}
                  maxCapHeightPx={Math.round(cellW * 1.1)}
                  palette={palette}
                  interactive={Boolean(photoOpts.onSelectPhoto)}
                  selected={
                    Boolean(photoOpts.activeSlotKey) &&
                    (img.slotKey === photoOpts.activeSlotKey ||
                      `inline:${img.url}` === photoOpts.activeSlotKey)
                  }
                  onSelect={(clicked) =>
                    photoOpts.onSelectPhoto?.(clicked.slotKey || `inline:${clicked.url}`)
                  }
                />
                {img.caption && (
                  <figcaption
                    className="mt-0.5 line-clamp-2 font-broadsheet text-[8px]"
                    style={{ color: palette.inkMuted }}
                  >
                    {img.caption}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      );

    case "sources_box":
      if (!Array.isArray(block.sources) || block.sources.length === 0) return null;
      return (
        <div key={idx} className="mt-2.5 border-t pt-2" style={{ borderColor: palette.ruleLight }}>
          <div
            className="mb-1 font-broadsheet text-[8.5px] font-extrabold uppercase tracking-wider"
            style={{ color: palette.accentCrimson }}
          >
            Sumber &amp; Referensi
          </div>
          <ul className="space-y-0.5 font-broadsheet text-[8.5px]" style={{ color: palette.inkMuted }}>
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

export default function NewspaperPageView({
  page,
  zoom = 0.72,
  showBleedMarks = false,
  activePhotoSlotKey = "",
  onSelectPhoto,
}) {
  if (!page) return null;

  const theme = getPressTheme(page.pressTheme);
  const palette = theme.palette;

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
          backgroundColor: palette.paperBg,
          color: palette.ink,
          padding: bleedVisual ? `${bleedVisual}px` : "0px",
        }}
        className="relative overflow-hidden shadow-2xl ring-1 ring-black/15"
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
            {/* 1. Modern Broadsheet Masthead (Page 1) or Running Header (Page 2+) */}
            {page.isFirstPage ? (
              <header className="mb-3 shrink-0">
                {/* Top utility strip */}
                <div
                  className="mb-1.5 flex items-center justify-between border-b pb-1 font-broadsheet text-[8px] font-bold uppercase tracking-[0.14em]"
                  style={{ borderColor: palette.ruleLight, color: palette.inkSubtle }}
                >
                  <span className="flex items-center gap-1.5">
                    <span
                      className="inline-block px-1.5 py-[1px] text-[7.5px] font-black text-white"
                      style={{ backgroundColor: palette.ink }}
                    >
                      KORAN DIGITAL
                    </span>
                    <span>{page.masthead?.city || "Indonesia"}</span>
                  </span>
                  <span>{page.masthead?.websiteUrl || "kemut-news.vercel.app"}</span>
                </div>

                {/* Main masthead banner */}
                <div className="flex items-end justify-between gap-4 py-0.5">
                  <div>
                    <div
                      className="font-headline text-[33px] font-black uppercase leading-none tracking-[-0.02em]"
                      style={{ color: palette.accentCrimson }}
                    >
                      {page.masthead?.title || "KEMUT PRESS"}
                    </div>
                    <p
                      className="mt-1 font-broadsheet text-[9px] font-semibold tracking-wide"
                      style={{ color: palette.inkMuted }}
                    >
                      {page.masthead?.tagline}
                    </p>
                  </div>

                  {/* Edition Badge Box */}
                  <div
                    className="shrink-0 border px-2.5 py-1.5 text-right font-broadsheet"
                    style={{ borderColor: palette.ruleLight, backgroundColor: palette.paperTint }}
                  >
                    <div
                      className="text-[9px] font-black uppercase tracking-wider"
                      style={{ color: palette.ink }}
                    >
                      {page.masthead?.editionNumber || "Edisi Khusus"} · {page.totalPages} Hal
                    </div>
                    <div className="mt-0.5 text-[8.5px] font-semibold" style={{ color: palette.inkMuted }}>
                      {formatIdDate(page.masthead?.publicationDate)}
                    </div>
                  </div>
                </div>

                {/* Signature double editorial rule */}
                <div className="mt-2 h-[2px] w-full" style={{ backgroundColor: palette.ruleDark }} />
                <div className="mt-[2px] h-[0.8px] w-full" style={{ backgroundColor: palette.accentCrimson }} />
              </header>
            ) : (
              <header
                className="mb-2.5 shrink-0 border-b-[1.5px] pb-1.5"
                style={{ borderColor: palette.ruleDark }}
              >
                <div className="flex items-center justify-between text-[9.5px]">
                  <span
                    className="font-headline font-extrabold uppercase tracking-wide"
                    style={{ color: palette.ink }}
                  >
                    {page.masthead?.title || "KEMUT PRESS"}
                    {page.masthead?.editionTitle ? ` — ${page.masthead.editionTitle}` : ""}
                  </span>
                  <span
                    className="px-2 py-0.5 font-broadsheet text-[8.5px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: palette.ink }}
                  >
                    Hal {page.pageNumber} / {page.totalPages}
                  </span>
                </div>
              </header>
            )}

            {/* 2. Modern Story Header */}
            {sh ? (
              <div
                className="mb-2.5 shrink-0 border-b pb-2.5"
                style={{ borderColor: palette.ruleLight }}
              >
                {/* Kicker pill + extending hairline */}
                <div className="mb-1.5 flex items-center gap-2.5">
                  <span
                    className="shrink-0 px-2 py-[2px] font-broadsheet text-[8.5px] font-black uppercase tracking-[0.16em] text-white"
                    style={{ backgroundColor: palette.accentCrimson }}
                  >
                    {sh.sectionLabel || sh.categoryName || "Berita"}
                  </span>
                  <span className="h-px flex-1" style={{ backgroundColor: palette.ruleLight }} />
                </div>

                <div className={isSideImage ? "grid grid-cols-[1.25fr_1fr] items-start gap-4" : ""}>
                  <div>
                    <h2
                      className="font-headline font-black leading-[1.11] tracking-tight"
                      style={{ fontSize: `${sh.headlineFontSize || 30}px`, color: palette.ink }}
                    >
                      {sh.headline}
                    </h2>

                    {sh.subheadline && (
                      <p
                        className="mt-1.5 border-l-2 pl-2.5 font-broadsheet font-semibold leading-[1.35]"
                        style={{
                          fontSize: `${Math.round(12 * fScale)}px`,
                          color: palette.inkMuted,
                          borderColor: palette.accentCrimson,
                        }}
                      >
                        {sh.subheadline}
                      </p>
                    )}

                    <div
                      className="mt-2 flex flex-wrap items-center gap-x-1.5 font-broadsheet text-[9px] font-bold uppercase tracking-wide"
                      style={{ color: palette.inkSubtle }}
                    >
                      <span>Oleh</span>
                      <span style={{ color: palette.ink }}>{sh.author?.name || "Redaksi KEMUTNEWS"}</span>
                      {sh.author?.role ? <span>({sh.author.role})</span> : null}
                      {Array.isArray(sh.collaborators) && sh.collaborators.length > 0 ? (
                        <span>· Bersama {sh.collaborators.map((c) => c.name).join(", ")}</span>
                      ) : null}
                      <span>· {formatIdDate(sh.publishedAt)}</span>
                      {sh.readingTimeMinutes ? <span>· {sh.readingTimeMinutes} mnt baca</span> : null}
                    </div>
                  </div>

                  {sh.image?.url && (
                    <figure className={isSideImage ? "" : "mt-2.5"}>
                      <PressFramedPhoto
                        image={sh.image}
                        alt={sh.headline}
                        maxWidthPx={
                          isSideImage
                            ? Math.round((page.contentWidth - 16) * 0.44)
                            : page.contentWidth
                        }
                        maxCapHeightPx={isSideImage ? 190 : Math.round(virtualH * 0.27)}
                        palette={palette}
                        interactive={Boolean(onSelectPhoto)}
                        selected={
                          Boolean(activePhotoSlotKey) &&
                          (sh.image.slotKey === activePhotoSlotKey ||
                            (page.isFirstPage && activePhotoSlotKey === "lead"))
                        }
                        onSelect={(clicked) => onSelectPhoto?.(clicked.slotKey || "lead")}
                      />
                      {(sh.image.caption || sh.image.credit) && (
                        <figcaption
                          className="mt-1 font-broadsheet text-[8.5px] leading-tight"
                          style={{ color: palette.inkSubtle }}
                        >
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
              <div
                className="mb-2 flex shrink-0 items-center gap-2 font-broadsheet text-[9px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.accentCrimson }}
              >
                <span className="h-2 w-2" style={{ backgroundColor: palette.accentCrimson }} />
                <span>Sambungan: {page.continuationLabel}</span>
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
                  className={cIdx > 0 ? "border-l pl-[9px] -ml-[9px] overflow-hidden" : "overflow-hidden"}
                  style={cIdx > 0 ? { borderColor: palette.ruleLight } : undefined}
                >
                  {colBlocks.map((b, bIdx) =>
                    renderColumnBlock(
                      b,
                      bIdx,
                      fScale,
                      page.colWidth,
                      { activeSlotKey: activePhotoSlotKey, onSelectPhoto },
                      palette
                    )
                  )}
                </div>
              ))}
            </div>

            {/* 4. Edition Supporting Stories Box (Page 1 of Edition) */}
            {page.isFirstPage && page.supportingTeasers?.length > 0 && (
              <div
                className="mt-2.5 shrink-0 border-t-[2px] p-2.5"
                style={{ borderColor: palette.ruleDark, backgroundColor: palette.paperTint }}
              >
                <div className="mb-1.5 flex items-center gap-2">
                  <span
                    className="font-broadsheet text-[8.5px] font-black uppercase tracking-widest"
                    style={{ color: palette.accentCrimson }}
                  >
                    Sorotan Dalam Edisi Ini
                  </span>
                  <span className="h-px flex-1" style={{ backgroundColor: palette.ruleLight }} />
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
                    <div
                      key={i}
                      className={i > 0 ? "border-l pl-3" : ""}
                      style={i > 0 ? { borderColor: palette.ruleLight } : undefined}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono text-[8px] font-extrabold"
                          style={{ color: palette.inkSubtle }}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          className="font-broadsheet text-[8px] font-bold uppercase tracking-wider"
                          style={{ color: palette.accentCrimson }}
                        >
                          {t.sectionLabel || t.categoryName}
                        </span>
                      </div>
                      <div
                        className="mt-0.5 line-clamp-3 font-headline text-[11px] font-extrabold leading-snug"
                        style={{ color: palette.ink }}
                      >
                        {t.headline}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 5. Footer & Page Numbering */}
          <footer className="mt-2 shrink-0 border-t pt-1.5" style={{ borderColor: palette.ruleDark }}>
            <div
              className="flex items-center justify-between font-broadsheet text-[8.5px]"
              style={{ color: palette.inkMuted }}
            >
              <span>
                <strong style={{ color: palette.ink }}>{page.masthead?.title || "KEMUT PRESS"}</strong>
                {" · "}
                {page.masthead?.websiteUrl || "kemut-news.vercel.app"}
              </span>
              <span className="font-bold uppercase tracking-wider" style={{ color: palette.ink }}>
                Halaman {page.pageNumber} dari {page.totalPages}
              </span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
