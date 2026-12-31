"use client";

import { useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Filter,
  Globe,
  Info,
  KeyRound,
  Link2,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";

const CHECK_BADGE = {
  green: {
    pill: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    dot: "bg-emerald-500",
    label: "Baik",
  },
  yellow: {
    pill: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30",
    dot: "bg-amber-500",
    label: "Peluang",
  },
  red: {
    pill: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
    dot: "bg-red-500",
    label: "Perlu Perhatian",
  },
};

const SCORE_TONE = {
  green: {
    ring: "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    bar: "bg-emerald-500",
  },
  yellow: {
    ring: "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300",
    bar: "bg-amber-500",
  },
  red: {
    ring: "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300",
    bar: "bg-red-500",
  },
};

export default function SeoIntelligencePanel({
  evaluation,
  draftContext,
  focusKeyword,
  onChangeFocusKeyword,
  onApplySeoTitle,
  onApplyMetaDescription,
  onInsertInternalLink,
}) {
  const [filterColor, setFilterColor] = useState("all"); // all | red | yellow | green
  const [expandedId, setExpandedId] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiLoadingAction, setAiLoadingAction] = useState("");
  const [aiResult, setAiResult] = useState(null);

  if (!evaluation) return null;

  const tone = SCORE_TONE[evaluation.color] || SCORE_TONE.yellow;
  const filteredChecks = evaluation.checks.filter((c) =>
    filterColor === "all" ? true : c.status === filterColor
  );

  const previewTitle =
    draftContext.seoTitle?.trim() || draftContext.title?.trim() || "Judul Artikel — KEMUTNEWS";
  const previewMeta =
    draftContext.metaDescription?.trim() ||
    draftContext.excerpt?.trim() ||
    "Cuplikan ringkasan berita akan tampil di sini saat muncul pada hasil pencarian.";
  const previewSlug = draftContext.slug?.trim() || "slug-artikel";

  async function runAiAction(actionKey) {
    setAiOpen(true);
    setAiLoadingAction(actionKey);
    try {
      const res = await fetch("/api/admin/seo-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionKey,
          slug: draftContext.slug || "",
          title: draftContext.seoTitle || draftContext.title || "",
          excerpt: draftContext.metaDescription || draftContext.excerpt || "",
          content: draftContext.content || "",
          categorySlug: draftContext.categorySlug || "",
          categoryName: draftContext.categoryName || "",
          articleTypeLabel: evaluation.profile?.label || "Berita Aktual",
          focusKeyword: focusKeyword || "",
          tags: draftContext.tags || [],
          topicSlugs: draftContext.topicSlugs || [],
          entitySlugs: draftContext.entitySlugs || [],
        }),
      });
      const json = await res.json();
      setAiResult(json);
    } catch {
      setAiResult({
        available: false,
        statusLabel: "Gagal Terhubung",
        action: actionKey,
        message: "Gagal menghubungi server AI Assistant. Mesin Rule-Based SEO tetap berjalan normal.",
      });
    } finally {
      setAiLoadingAction("");
    }
  }

  return (
    <div className="space-y-5">
      {/* A. SEO OVERVIEW & SCORE + SEPARATE TECHNICAL BLOCKERS */}
      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 ${tone.ring}`}
            >
              <span className="font-display text-2xl font-black leading-none">{evaluation.score}</span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-wider opacity-80">
                / 100
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-ink">
                  KEMUT SEO Intelligence — {evaluation.grade}
                </h3>
                <span className="rounded-full border border-cream-line bg-cream-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-deep">
                  Konteks: {evaluation.profile.label}
                </span>
              </div>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-stone">
                {evaluation.profile.note}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {evaluation.counts.green} Baik
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-800 dark:text-amber-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {evaluation.counts.yellow} Peluang
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-red-700 dark:text-red-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  {evaluation.counts.red} Perlu Perhatian
                </span>
              </div>
            </div>
          </div>

          <div className="text-right text-[10px] text-stone">
            <p className="font-mono font-semibold">Rule Engine v{evaluation.version}</p>
            <p className="mt-0.5">Mengacu Google Search Central</p>
          </div>
        </div>

        {/* 9-Bucket Breakdown Progress */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-cream-line pt-4 sm:grid-cols-5">
          {[
            { label: "Judul", val: evaluation.breakdown.seoTitle, max: 15 },
            { label: "Keyword", val: evaluation.breakdown.focusKeyword, max: 15 },
            { label: "Meta Desc", val: evaluation.breakdown.metaDescription, max: 10 },
            { label: "Isi & Heading", val: evaluation.breakdown.contentQuality, max: 20 },
            { label: "Media & Link", val: evaluation.breakdown.imageSeo + evaluation.breakdown.internalLinking, max: 20 },
          ].map((b) => {
            const pct = Math.min(100, Math.round((b.val / b.max) * 100));
            return (
              <div key={b.label} className="rounded-xl bg-cream-soft/70 p-2.5">
                <div className="flex items-center justify-between text-[10px] font-semibold text-stone">
                  <span>{b.label}</span>
                  <span className="font-mono text-ink">
                    {b.val}/{b.max}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-cream-line">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 80 ? "bg-emerald-500" : pct >= 55 ? "bg-amber-500" : "bg-red-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* B. TECHNICAL BLOCKERS (SEPARATE FROM EDITORIAL SCORE) */}
        <div className="mt-4 border-t border-cream-line pt-4">
          {evaluation.technicalBlockers.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>
                Technical Blocker: Tidak ada hambatan crawling/indexing terdeteksi. Siap diproses sesuai status publikasi.
              </span>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-red-700 dark:text-red-300">
                <AlertOctagon size={15} />
                Technical Blocker ({evaluation.technicalBlockers.length}) — Terpisah dari Skor Editorial
              </div>
              <ul className="space-y-1.5 text-xs">
                {evaluation.technicalBlockers.map((blocker) => (
                  <li key={blocker.id} className="rounded-lg bg-brand-surfaceLowest/80 p-2.5 text-ink">
                    <p className="font-bold text-red-700 dark:text-red-300">{blocker.title}</p>
                    <p className="mt-0.5 text-[11px] text-stone">{blocker.description}</p>
                    <p className="mt-1 text-[11px] font-semibold text-ink">Solusi: {blocker.action}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* C. KEYWORD ANALYSIS & D. GOOGLE SEARCH PREVIEW */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Keyword Analysis */}
        <div className="space-y-3 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
              <KeyRound size={15} className="text-gold-deep" /> Analisis Focus Keyword
            </h4>
            <span className="text-[10px] font-semibold text-stone">
              {evaluation.keywordAnalysis.occurrencesInBody}x di teks
            </span>
          </div>
          <input
            value={focusKeyword}
            onChange={(e) => onChangeFocusKeyword(e.target.value)}
            placeholder="Masukkan frasa topik utama, mis. tari muang sangkal sumenep"
            className="w-full rounded-xl border border-cream-line bg-brand-surfaceLow/40 px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {[
              { label: "Judul / SEO Title", ok: evaluation.keywordAnalysis.placement.title },
              { label: "Meta Description", ok: evaluation.keywordAnalysis.placement.metaDescription },
              { label: "Slug URL", ok: evaluation.keywordAnalysis.placement.slug },
              { label: "Paragraf Pembuka", ok: evaluation.keywordAnalysis.placement.openingParagraph },
              { label: "Isi Artikel", ok: evaluation.keywordAnalysis.placement.body },
              { label: "Subjudul (H2/H3)", ok: evaluation.keywordAnalysis.placement.headings },
            ].map((p) => (
              <div
                key={p.label}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium ${
                  !focusKeyword.trim()
                    ? "border-cream-line text-stone"
                    : p.ok
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    !focusKeyword.trim() ? "bg-stone/40" : p.ok ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                <span>{p.label}</span>
              </div>
            ))}
          </div>
          {evaluation.keywordAnalysis.keywordStuffingSuspected && (
            <p className="rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
              Peringatan: Pengulangan kata kunci terlalu padat. Kurangi agar tetap terbaca natural.
            </p>
          )}
          <p className="text-[10px] leading-relaxed text-stone">
            Catatan: Google tidak mewajibkan persentase kepadatan kata kunci tertentu. Utamakan kejelasan konteks bahasa alami.
          </p>
        </div>

        {/* Google Search Preview */}
        <div className="space-y-3 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
              <Globe size={15} className="text-gold-deep" /> Simulasi Google Search Preview
            </h4>
            <span className="text-[10px] font-mono text-stone">
              {previewTitle.length} kar · {previewMeta.length} desc
            </span>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-xl border border-cream-line bg-cream-soft/70 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11px] text-stone">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-night text-[9px] font-black text-white">
                  K
                </span>
                <span className="truncate">
                  kemut-news.vercel.app › artikel › {previewSlug}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-blue-700 dark:text-blue-400">
                {previewTitle}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone">
                {previewMeta}
              </p>
            </div>
            {draftContext.coverUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={draftContext.coverUrl}
                alt={draftContext.imageCaption || previewTitle}
                className="h-16 w-24 shrink-0 rounded-lg border border-cream-line object-cover"
              />
            )}
          </div>

          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-stone">
            <Info size={12} className="mt-0.5 shrink-0 text-gold-deep" />
            <span>
              Tampilan ini hanyalah simulasi. Google Search dapat menyesuaikan judul atau cuplikan sesuai relevansi kueri pencari, serta tidak menjamin urutan peringkat.
            </span>
          </p>
        </div>
      </div>

      {/* E. 15-POINT THREE-COLOR SEO CHECKLIST */}
      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
            <Activity size={15} className="text-gold-deep" /> Checklist Evaluasi SEO ({evaluation.checks.length} Kriteria)
          </h4>
          <div className="flex flex-wrap items-center gap-1">
            <Filter size={12} className="mr-1 text-stone" />
            {[
              { id: "all", label: `Semua (${evaluation.checks.length})` },
              { id: "red", label: `Merah (${evaluation.counts.red})` },
              { id: "yellow", label: `Kuning (${evaluation.counts.yellow})` },
              { id: "green", label: `Hijau (${evaluation.counts.green})` },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilterColor(btn.id)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                  filterColor === btn.id
                    ? "bg-ink text-cream"
                    : "bg-cream-soft text-stone hover:text-ink"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-cream-line">
          {filteredChecks.map((check) => {
            const badge = CHECK_BADGE[check.status] || CHECK_BADGE.yellow;
            const isOpen = expandedId === check.id || check.status !== "green";
            return (
              <div key={check.id} className="py-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setExpandedId(expandedId === check.id ? "" : check.id)}
                  className="flex w-full items-center justify-between gap-2 text-left"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${badge.dot}`} />
                    <span className="truncate font-bold text-ink">{check.name}</span>
                    <span className="hidden rounded bg-cream-soft px-1.5 py-0.5 text-[10px] font-semibold text-stone sm:inline">
                      {check.category}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[10px] text-stone">{check.valueLabel}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.pill}`}>
                      {check.score}/{check.maxScore}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-1.5 space-y-1 pl-4 text-[11px] leading-relaxed">
                    <p className="text-ink">{check.description}</p>
                    <p className="text-stone">
                      <strong>Alasan:</strong> {check.reason}
                    </p>
                    {check.status !== "green" && (
                      <p className="font-semibold text-gold-deep">
                        Rekomendasi ({check.priority === "high" ? "Prioritas Tinggi" : check.priority === "medium" ? "Prioritas Sedang" : "Opsional"}): {check.recommendation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* F. OPTIONAL AI SEO ASSISTANT (STRICTLY ON-DEMAND) */}
      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
              <Sparkles size={15} className="text-gold-deep" /> Asisten AI SEO (Opsional &amp; Atas Permintaan)
            </h4>
            <p className="mt-0.5 text-[11px] text-stone">
              AI hanya dijalankan saat tombol diklik, tidak mengarang fakta/kutipan, dan selalu membutuhkan persetujuan editor sebelum diterapkan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAiOpen((v) => !v)}
            className="rounded-full border border-cream-line px-3 py-1 text-[11px] font-semibold text-ink hover:border-gold"
          >
            {aiOpen ? "Tutup Panel AI" : "Buka Panel AI"}
          </button>
        </div>

        {(aiOpen || aiResult) && (
          <div className="mt-4 space-y-3 border-t border-cream-line pt-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "analyze", label: "Analisis Artikel", icon: Wand2 },
                { id: "suggest_title", label: "Saran Judul SEO", icon: Sparkles },
                { id: "generate_meta", label: "Buat Meta Description", icon: Info },
                { id: "suggest_keywords", label: "Saran Focus Keyword", icon: KeyRound },
                { id: "improve_headings", label: "Struktur Heading", icon: Activity },
                { id: "suggest_internal_links", label: "Rekomendasi Internal Link", icon: Link2 },
              ].map((btn) => {
                const Icon = btn.icon;
                const loading = aiLoadingAction === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    disabled={Boolean(aiLoadingAction)}
                    onClick={() => runAiAction(btn.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cream-line bg-cream-soft px-3 py-1.5 text-[11px] font-bold text-ink transition hover:border-gold hover:bg-brand-surfaceLowest disabled:opacity-50"
                  >
                    {loading ? <Loader2 size={12} className="animate-spin" /> : <Icon size={12} className="text-gold-deep" />}
                    <span>{btn.label}</span>
                  </button>
                );
              })}
            </div>

            {aiResult && (
              <div
                className={`space-y-3 rounded-xl border p-4 text-xs ${
                  aiResult.available
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    {aiResult.available
                      ? `Hasil ${aiResult.provider}`
                      : `Status AI: ${aiResult.statusLabel || "Belum Dikonfigurasi"}`}
                  </span>
                  {aiResult.usage?.totalTokens && (
                    <span className="font-mono text-[10px] text-stone">
                      Token: {aiResult.usage.totalTokens}
                    </span>
                  )}
                </div>

                {!aiResult.available ? (
                  <p className="leading-relaxed">{aiResult.message}</p>
                ) : (
                  <div className="space-y-2.5 text-ink">
                    {aiResult.structured?.searchIntent && (
                      <p>
                        <strong>Search Intent:</strong> {aiResult.structured.searchIntent}
                      </p>
                    )}
                    {aiResult.structured?.semanticSummary && (
                      <p>
                        <strong>Relevansi Semantik:</strong> {aiResult.structured.semanticSummary}
                      </p>
                    )}
                    {aiResult.structured?.readabilityNote && (
                      <p>
                        <strong>Keterbacaan:</strong> {aiResult.structured.readabilityNote}
                      </p>
                    )}
                    {aiResult.structured?.summary && (
                      <p className="text-stone">{aiResult.structured.summary}</p>
                    )}

                    {/* Actionable Primary Keyword Suggestion */}
                    {aiResult.structured?.primaryKeyword && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cream-line bg-brand-surfaceLowest p-2.5">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-stone">Saran Focus Keyword: </span>
                          <span className="font-bold text-ink">{aiResult.structured.primaryKeyword}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onChangeFocusKeyword(aiResult.structured.primaryKeyword)}
                          className="rounded-full bg-ink px-3 py-1 text-[10px] font-bold text-cream hover:bg-gold hover:text-ink"
                        >
                          Terapkan Keyword
                        </button>
                      </div>
                    )}

                    {/* Related Semantic Terms */}
                    {Array.isArray(aiResult.structured?.relatedTerms) && (
                      <div className="space-y-1.5">
                        {aiResult.structured.relatedTerms.map((item, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-cream-line bg-brand-surfaceLowest p-2.5">
                            <div>
                              <p className="font-semibold text-ink">{item.term}</p>
                              <p className="text-[10px] text-stone">{item.reason}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onChangeFocusKeyword(item.term)}
                              className="shrink-0 rounded-full border border-cream-line px-2.5 py-1 text-[10px] font-bold hover:border-gold"
                            >
                              Pakai
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Structured items (Titles, Metas, Headings, Recommendations, Links) */}
                    {Array.isArray(aiResult.structured?.items) &&
                      aiResult.structured.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cream-line bg-brand-surfaceLowest p-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-ink">
                              {item.title || item.description || item.heading || item.anchor || item.url}
                            </p>
                            {item.reason && (
                              <p className="mt-0.5 text-[10px] text-stone">Alasan: {item.reason}</p>
                            )}
                          </div>
                          {item.title && onApplySeoTitle && (
                            <button
                              type="button"
                              onClick={() => onApplySeoTitle(item.title)}
                              className="shrink-0 rounded-full bg-ink px-3 py-1 text-[10px] font-bold text-cream hover:bg-gold hover:text-ink"
                            >
                              Terapkan SEO Title
                            </button>
                          )}
                          {item.description && onApplyMetaDescription && (
                            <button
                              type="button"
                              onClick={() => onApplyMetaDescription(item.description)}
                              className="shrink-0 rounded-full bg-ink px-3 py-1 text-[10px] font-bold text-cream hover:bg-gold hover:text-ink"
                            >
                              Terapkan Meta
                            </button>
                          )}
                          {item.url && onInsertInternalLink && (
                            <button
                              type="button"
                              onClick={() =>
                                onInsertInternalLink({
                                  title: item.anchor || item.url,
                                  url: item.url,
                                  reason: item.reason || "Rekomendasi AI SEO",
                                })
                              }
                              className="shrink-0 rounded-full border border-cream-line px-2.5 py-1 text-[10px] font-bold text-gold-deep hover:border-gold"
                            >
                              + Sisipkan Tautan
                            </button>
                          )}
                        </div>
                      ))}

                    {Array.isArray(aiResult.structured?.recommendations) &&
                      aiResult.structured.recommendations.map((rec, idx) => (
                        <div key={idx} className="rounded-lg border border-cream-line bg-brand-surfaceLowest p-2.5">
                          <p className="font-bold text-ink">{rec.title}</p>
                          <p className="mt-0.5 text-ink">{rec.detail}</p>
                          <p className="mt-0.5 text-[10px] text-stone">Alasan: {rec.reason}</p>
                        </div>
                      ))}

                    {aiResult.structured?.rawText && (
                      <p className="whitespace-pre-line leading-relaxed">{aiResult.structured.rawText}</p>
                    )}
                  </div>
                )}

                {/* Always show verified real DB internal link candidates if available */}
                {Array.isArray(aiResult.internalLinkCandidates) &&
                  aiResult.internalLinkCandidates.length > 0 && (
                    <div className="border-t border-cream-line pt-2.5">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone">
                        Artikel Terbit Terverifikasi dari Database ({aiResult.internalLinkCandidates.length})
                      </p>
                      <div className="space-y-1.5">
                        {aiResult.internalLinkCandidates.slice(0, 4).map((cand) => (
                          <div
                            key={cand.slug}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-surfaceLowest p-2"
                          >
                            <div className="min-w-0 flex-1">
                              <a
                                href={cand.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-ink hover:underline"
                              >
                                <span className="truncate">{cand.title}</span>
                                <ExternalLink size={10} />
                              </a>
                              <p className="text-[10px] text-stone">{cand.reason}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onInsertInternalLink?.(cand)}
                              className="shrink-0 rounded-full border border-cream-line px-2.5 py-1 text-[10px] font-bold text-gold-deep hover:border-gold"
                            >
                              + Sisipkan Tautan
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
