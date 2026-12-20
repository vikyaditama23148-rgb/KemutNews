"use client";

import { useState } from "react";
import { Monitor, Tablet, Smartphone, Calendar, Clock, ChevronRight, BookOpen, History } from "lucide-react";
import BlockRenderer from "@/components/editorial/BlockRenderer";
import ArticleBody from "@/components/ArticleBody";
import ArticleToc from "@/components/ArticleToc";
import VerifiedName from "@/components/VerifiedBadge";
import { resolveAuthorPresentation, normalizeCollaborators } from "@/lib/editorial/editorialTeam";
import { extractArticleHeadingsFromBlocks } from "@/lib/editorial/articleCodec";
import { extractArticleHeadings } from "@/lib/headings";

export default function ArticlePreviewPane({
  title,
  subheadline,
  excerpt,
  categoryName,
  tags = [],
  authorName,
  authorRole = "",
  authorType = "",
  authorAffiliation = "",
  collaborators = [],
  coverUrl,
  imageCaption,
  imageCredit,
  readingTimeMinutes,
  blocks = [],
  legacyMarkdown = "",
  sources = [],
  updateHistory = [],
}) {
  const [viewport, setViewport] = useState("desktop"); // desktop | tablet | mobile
  const resolvedAuthor = resolveAuthorPresentation({
    name: authorName || "Redaksi KEMUTNEWS",
    role: authorRole,
    authorType,
    affiliation: authorAffiliation,
  });
  const normalizedCollabs = normalizeCollaborators(collaborators);

  const hasBlocks = Array.isArray(blocks) && blocks.some((b) => b?.settings?.visible !== false);
  const tocItems = hasBlocks
    ? extractArticleHeadingsFromBlocks(blocks)
    : extractArticleHeadings(legacyMarkdown);

  const widthClass =
    viewport === "mobile"
      ? "max-w-[390px] mx-auto shadow-2xl border-4 border-ink rounded-[28px]"
      : viewport === "tablet"
        ? "max-w-[768px] mx-auto shadow-xl border border-cream-line rounded-2xl"
        : "w-full border border-cream-line rounded-2xl";

  return (
    <div className="space-y-4">
      {/* Viewport Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-line bg-brand-surfaceLowest px-4 py-2.5">
        <span className="text-xs font-bold text-ink">
          Live Preview (Menggunakan Renderer Publik KEMUTNEWS)
        </span>
        <div className="flex items-center gap-1.5 rounded-full bg-cream-soft p-1">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
              viewport === "desktop" ? "bg-ink text-cream" : "text-stone hover:text-ink"
            }`}
          >
            <Monitor size={13} /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport("tablet")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
              viewport === "tablet" ? "bg-ink text-cream" : "text-stone hover:text-ink"
            }`}
          >
            <Tablet size={13} /> Tablet
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
              viewport === "mobile" ? "bg-ink text-cream" : "text-stone hover:text-ink"
            }`}
          >
            <Smartphone size={13} /> Mobile
          </button>
        </div>
      </div>

      {/* Rendered Preview Frame */}
      <div className={`overflow-hidden bg-brand-surface p-4 transition-all sm:p-6 ${widthClass}`}>
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-secondary">
          <span>Beranda</span>
          <ChevronRight size={12} />
          <span>{categoryName || "Berita"}</span>
          <ChevronRight size={12} />
          <span className="line-clamp-1 text-brand-ink">{title || "Judul Artikel"}</span>
        </div>

        <div className={viewport === "desktop" ? "grid grid-cols-1 gap-8 lg:grid-cols-3" : "space-y-8"}>
          <div className={viewport === "desktop" ? "lg:col-span-2" : ""}>
            {coverUrl && (
              <figure className="mb-6">
                <div className="relative overflow-hidden rounded-2xl bg-brand-night shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl}
                    alt={title || "Sampul"}
                    className="relative z-10 h-auto max-h-[460px] w-full object-contain"
                  />
                  {categoryName && (
                    <span className="absolute left-4 top-4 z-20 rounded-full bg-brand-surfaceLowest/95 px-3.5 py-1 text-[11px] font-bold text-brand-ink shadow-sm">
                      {categoryName}
                    </span>
                  )}
                </div>
                {(imageCaption || imageCredit) && (
                  <figcaption className="mt-2 text-center text-xs text-brand-secondary">
                    {imageCaption && <span className="italic">{imageCaption}</span>}
                    {imageCaption && imageCredit && <span> · </span>}
                    {imageCredit && <span className="font-semibold">Foto: {imageCredit}</span>}
                  </figcaption>
                )}
              </figure>
            )}

            <header className="mb-6 border-b border-brand-outlineVariant/30 pb-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3 text-xs text-brand-secondary">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-brand-ink">
                      <VerifiedName name={resolvedAuthor.name} size={14} />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        resolvedAuthor.isEditorialTeam
                          ? "bg-brand-primary/15 text-brand-primary"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {resolvedAuthor.isEditorialTeam ? "Tim Redaksi" : "Penulis Eksternal"}
                    </span>
                    <span className="text-[11px] font-medium text-brand-secondary">
                      {resolvedAuthor.role}
                      {!resolvedAuthor.isEditorialTeam && resolvedAuthor.affiliation
                        ? ` · ${resolvedAuthor.affiliation}`
                        : ""}
                    </span>
                  </div>
                  {normalizedCollabs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                        Kolaborasi
                      </span>
                      <span>
                        Bersama{" "}
                        {normalizedCollabs.map((c, idx) => (
                          <span key={`${c.name}-${idx}`}>
                            {idx > 0 ? ", " : ""}
                            <strong className="text-brand-ink">
                              <VerifiedName name={c.name} size={12} />
                            </strong>{" "}
                            <span className="text-brand-secondary">
                              (
                              {c.isEditorialTeam
                                ? `Tim Redaksi · ${c.role}`
                                : c.affiliation
                                  ? `Luar Tim · ${c.affiliation}`
                                  : "Luar Tim KEMUTNEWS"}
                              )
                            </span>
                          </span>
                        ))}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1">
                    <Calendar size={12} /> Hari ini
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} /> {readingTimeMinutes || 3} menit baca
                  </span>
                </div>
              </div>
              <h1 className="font-headline text-2xl font-black leading-tight text-brand-ink sm:text-3xl">
                {title || "Judul Artikel Berita"}
              </h1>
              {subheadline && (
                <p className="mt-2 text-base font-semibold text-brand-primary">{subheadline}</p>
              )}
              {excerpt && (
                <p className="mt-3 text-sm leading-relaxed text-brand-secondary sm:text-base">
                  {excerpt}
                </p>
              )}
            </header>

            {hasBlocks ? (
              <BlockRenderer blocks={blocks} animate={false} />
            ) : (
              <ArticleBody content={legacyMarkdown || "Belum ada isi artikel."} animate={false} />
            )}

            {sources.length > 0 && (
              <div className="mt-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/60 p-5">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-ink">
                  <BookOpen size={14} className="text-brand-primary" />
                  <span>Sumber &amp; Referensi</span>
                </div>
                <ul className="space-y-1.5 text-xs text-brand-ink/85">
                  {sources.map((s, i) => (
                    <li key={i}>
                      <strong>[{i + 1}] {s.label}</strong> {s.note ? `— ${s.note}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {updateHistory.length > 0 && (
              <div className="mt-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-4 text-xs">
                <div className="mb-1.5 flex items-center gap-1.5 font-bold text-brand-ink">
                  <History size={13} className="text-brand-primary" />
                  <span>Riwayat Pembaruan</span>
                </div>
                <ul className="space-y-1 text-brand-secondary">
                  {updateHistory.map((u, i) => (
                    <li key={i}>
                      <strong className="text-brand-ink">{u.date}:</strong> {u.note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tags.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-brand-outlineVariant/30 pt-4">
                <span className="text-xs font-bold text-brand-ink">Tag:</span>
                {tags.map((t) => (
                  <span key={t} className="rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {viewport === "desktop" && (
            <aside className="space-y-6 lg:col-span-1">
              <ArticleToc
                items={
                  tocItems.length > 0
                    ? tocItems
                    : [{ id: "preview", text: "Isi Artikel", level: 2 }]
                }
              />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
