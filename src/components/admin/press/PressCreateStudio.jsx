"use client";

import { useMemo, useState } from "react";
import {
  Newspaper,
  BookCopy,
  Search,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Trash2,
  Check,
  FileText,
  Image as ImageIcon,
  Quote,
} from "lucide-react";
import {
  LAYOUT_ARCHETYPES,
  PAPER_SIZES,
  getArchetypeMeta,
} from "@/lib/press/templateRegistry";
import {
  createSingleNewspaperAction,
  createEditionAction,
} from "@/lib/press/pressActions";

export default function PressCreateStudio({
  articles = [],
  templates = [],
  settings = {},
  initialMode = "single",
  initialArticleId = "",
  errorMessage = "",
}) {
  const [mode, setMode] = useState(initialMode === "edition" ? "edition" : "single");
  const [search, setSearch] = useState("");

  // Mode A state
  const [selectedSingleId, setSelectedSingleId] = useState(
    initialArticleId || articles[0]?.id || ""
  );
  const [singlePaperSize, setSinglePaperSize] = useState(settings.defaultPaperSize || "A4");
  const [singleOrientation, setSingleOrientation] = useState(settings.defaultOrientation || "portrait");
  const [singleTemplateKey, setSingleTemplateKey] = useState("modern_editorial");
  const [singleArchetype, setSingleArchetype] = useState("auto");

  // Mode B state
  const [editionTitle, setEditionTitle] = useState("Edisi Spesial KEMUTNEWS");
  const [editionNumber, setEditionNumber] = useState("Edisi No. 01");
  const [volumeLabel, setVolumeLabel] = useState("Surat Kabar Komunitas");
  const [publicationDate, setPublicationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [editionPaperSize, setEditionPaperSize] = useState(settings.defaultPaperSize || "A4");
  const [editionOrientation, setEditionOrientation] = useState("portrait");
  const [editionTemplateKey, setEditionTemplateKey] = useState("broadsheet_front");
  const [editionQueueIds, setEditionQueueIds] = useState(() =>
    articles.slice(0, Math.min(3, articles.length)).map((a) => a.id)
  );
  const [headlineArticleId, setHeadlineArticleId] = useState(
    articles[0]?.id || ""
  );

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        String(a.title || "").toLowerCase().includes(q) ||
        String(a.categories?.name || "").toLowerCase().includes(q) ||
        String(a.authors?.name || "").toLowerCase().includes(q)
    );
  }, [articles, search]);

  const selectedSingleArticle = useMemo(
    () => articles.find((a) => a.id === selectedSingleId) || articles[0] || null,
    [articles, selectedSingleId]
  );

  const articleMap = useMemo(
    () => new Map(articles.map((a) => [a.id, a])),
    [articles]
  );

  function toggleEditionArticle(id) {
    setEditionQueueIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id);
        if (headlineArticleId === id) {
          setHeadlineArticleId(next[0] || "");
        }
        return next;
      }
      const next = [...prev, id];
      if (!headlineArticleId) setHeadlineArticleId(id);
      return next;
    });
  }

  function moveEditionArticle(idx, dir) {
    setEditionQueueIds((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMessage}
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode("single")}
          className={`flex items-start gap-4 rounded-2xl border p-5 text-left transition ${
            mode === "single"
              ? "border-brand-primary bg-brand-primary/5 shadow-sm ring-1 ring-brand-primary/30"
              : "border-cream-line bg-brand-surfaceLowest hover:border-gold"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-night text-white">
            <Newspaper size={20} />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-brand-primary">
              Mode A
            </div>
            <h2 className="font-display text-lg font-bold text-ink">
              Single Article Newspaper
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone">
              Ubah 1 artikel KEMUTNEWS menjadi publikasi koran mandiri multi-kolom dengan analisis tata letak otomatis.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode("edition")}
          className={`flex items-start gap-4 rounded-2xl border p-5 text-left transition ${
            mode === "edition"
              ? "border-brand-primary bg-brand-primary/5 shadow-sm ring-1 ring-brand-primary/30"
              : "border-cream-line bg-brand-surfaceLowest hover:border-gold"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white">
            <BookCopy size={20} />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-brand-primary">
              Mode B
            </div>
            <h2 className="font-display text-lg font-bold text-ink">
              Newspaper Edition (Multi-Artikel)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone">
              Gabungkan beberapa artikel pilihan menjadi 1 edisi koran lengkap dengan halaman muka, berita pendukung, dan rubrik internal.
            </p>
          </div>
        </button>
      </div>

      {/* Mode A: Single Article Newspaper */}
      {mode === "single" ? (
        <form action={createSingleNewspaperAction} className="grid gap-6 lg:grid-cols-[1.2fr_420px]">
          <input type="hidden" name="article_id" value={selectedSingleId} />
          <input type="hidden" name="paper_size" value={singlePaperSize} />
          <input type="hidden" name="orientation" value={singleOrientation} />
          <input type="hidden" name="template_key" value={singleTemplateKey} />
          <input type="hidden" name="archetype" value={singleArchetype} />

          {/* Left: Article Picker */}
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  1. Pilih Artikel Sumber dari CMS
                </h3>
                <p className="text-xs text-stone">
                  Artikel asli di database CMS tetap aman dan tidak akan berubah.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-cream-line bg-brand-surfaceLow px-3 py-1.5">
                <Search size={14} className="text-stone" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari judul / kategori..."
                  className="w-48 bg-transparent text-xs text-ink focus:outline-none"
                />
              </div>
            </div>

            {filteredArticles.length === 0 ? (
              <p className="py-10 text-center text-xs text-stone">
                Tidak ada artikel yang cocok dengan pencarian Anda.
              </p>
            ) : (
              <div className="scroll-thin max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {filteredArticles.map((art) => {
                  const active = art.id === selectedSingleId;
                  const aMeta = getArchetypeMeta(art.analysis?.recommendedArchetype);
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setSelectedSingleId(art.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        active
                          ? "border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary/25"
                          : "border-cream-line bg-brand-surfaceLowest hover:border-gold"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                          <span>{art.categories?.name || "Umum"}</span>
                          <span className="text-stone">· {art.analysis?.wordCount || 0} kata</span>
                          <span className="text-stone">· {art.analysis?.imageCount || 0} foto</span>
                          <span className="rounded bg-brand-surfaceLow px-1.5 py-0.5 text-[9px] text-ink">
                            Rekomendasi: {aMeta.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 font-headline text-sm font-bold text-ink">
                          {art.title}
                        </p>
                        <p className="mt-1 text-[11px] text-stone">
                          Oleh {art.authors?.name || "Redaksi KEMUTNEWS"}
                        </p>
                      </div>
                      <span
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-brand-primary bg-brand-primary text-white"
                            : "border-cream-line"
                        }`}
                      >
                        {active && <Check size={12} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Live Content Analysis & Format Config */}
          <div className="space-y-4">
            {selectedSingleArticle && (
              <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
                <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                  <Sparkles size={14} /> Analisis Konten Otomatis
                </div>
                <p className="line-clamp-2 font-headline text-sm font-bold text-ink">
                  {selectedSingleArticle.title}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-brand-surfaceLow p-2.5">
                    <FileText size={14} className="mx-auto text-brand-primary" />
                    <div className="mt-1 text-sm font-extrabold text-ink">
                      {selectedSingleArticle.analysis?.wordCount || 0}
                    </div>
                    <div className="text-[10px] text-stone">Kata</div>
                  </div>
                  <div className="rounded-xl bg-brand-surfaceLow p-2.5">
                    <ImageIcon size={14} className="mx-auto text-brand-primary" />
                    <div className="mt-1 text-sm font-extrabold text-ink">
                      {selectedSingleArticle.analysis?.imageCount || 0}
                    </div>
                    <div className="text-[10px] text-stone">Foto</div>
                  </div>
                  <div className="rounded-xl bg-brand-surfaceLow p-2.5">
                    <Quote size={14} className="mx-auto text-brand-primary" />
                    <div className="mt-1 text-sm font-extrabold text-ink">
                      {selectedSingleArticle.analysis?.blockquoteCount || 0}
                    </div>
                    <div className="text-[10px] text-stone">Kutipan</div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-brand-primary/20 bg-brand-primary/5 p-3 text-xs text-ink">
                  Arsitektur disarankan:{" "}
                  <strong>
                    {getArchetypeMeta(selectedSingleArticle.analysis?.recommendedArchetype).name}
                  </strong>{" "}
                  ({selectedSingleArticle.analysis?.recommendedColumns} kolom).
                </div>
              </div>
            )}

            <div className="space-y-3.5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
              <h3 className="font-display text-base font-bold text-ink">
                2. Pengaturan Cetak &amp; Template
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Ukuran Kertas
                  </label>
                  <select
                    value={singlePaperSize}
                    onChange={(e) => setSinglePaperSize(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  >
                    {Object.values(PAPER_SIZES).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Orientasi
                  </label>
                  <select
                    value={singleOrientation}
                    onChange={(e) => setSingleOrientation(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  >
                    <option value="portrait">Portrait (Vertikal)</option>
                    <option value="landscape">Landscape (Mendatar)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                  Gaya Tata Letak (Archetype)
                </label>
                <select
                  value={singleArchetype}
                  onChange={(e) => setSingleArchetype(e.target.value)}
                  className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                >
                  {LAYOUT_ARCHETYPES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                  Template Editorial
                </label>
                <select
                  value={singleTemplateKey}
                  onChange={(e) => setSingleTemplateKey(e.target.value)}
                  className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                >
                  {templates.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Nomor Terbitan
                  </label>
                  <input
                    name="edition_number"
                    defaultValue="Edisi Khusus"
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Tanggal Terbit
                  </label>
                  <input
                    type="date"
                    name="publication_date"
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!selectedSingleId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer disabled:opacity-50"
              >
                <Sparkles size={15} /> Generate Newspaper di Studio
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Mode B: Newspaper Edition */
        <form action={createEditionAction} className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
          <input type="hidden" name="article_ids_json" value={JSON.stringify(editionQueueIds)} />
          <input type="hidden" name="headline_article_id" value={headlineArticleId} />
          <input type="hidden" name="paper_size" value={editionPaperSize} />
          <input type="hidden" name="orientation" value={editionOrientation} />
          <input type="hidden" name="template_key" value={editionTemplateKey} />

          {/* Left: Select multiple articles */}
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  1. Pilih Artikel untuk Edisi ({editionQueueIds.length} dipilih)
                </h3>
                <p className="text-xs text-stone">
                  Centang beberapa artikel untuk dimasukkan ke dalam satu terbitan koran.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-cream-line bg-brand-surfaceLow px-3 py-1.5">
                <Search size={14} className="text-stone" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari artikel..."
                  className="w-44 bg-transparent text-xs text-ink focus:outline-none"
                />
              </div>
            </div>

            <div className="scroll-thin max-h-[470px] space-y-2 overflow-y-auto pr-1">
              {filteredArticles.map((art) => {
                const checked = editionQueueIds.includes(art.id);
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => toggleEditionArticle(art.id)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      checked
                        ? "border-brand-primary bg-brand-primary/5"
                        : "border-cream-line bg-brand-surfaceLowest hover:border-gold"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                        {art.categories?.name || "Umum"} · {art.analysis?.wordCount || 0} kata
                      </span>
                      <p className="mt-0.5 line-clamp-1 font-headline text-sm font-bold text-ink">
                        {art.title}
                      </p>
                    </div>
                    <span
                      className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? "border-brand-primary bg-brand-primary text-white"
                          : "border-cream-line"
                      }`}
                    >
                      {checked && <Check size={12} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Edition Metadata & Article Order */}
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
              <h3 className="font-display text-base font-bold text-ink">
                2. Identitas &amp; Format Edisi
              </h3>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                  Judul Edisi *
                </label>
                <input
                  name="edition_title"
                  required
                  value={editionTitle}
                  onChange={(e) => setEditionTitle(e.target.value)}
                  className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    No. Edisi
                  </label>
                  <input
                    name="edition_number"
                    value={editionNumber}
                    onChange={(e) => setEditionNumber(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Label Volume
                  </label>
                  <input
                    name="volume_label"
                    value={volumeLabel}
                    onChange={(e) => setVolumeLabel(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    name="publication_date"
                    value={publicationDate}
                    onChange={(e) => setPublicationDate(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Kertas
                  </label>
                  <select
                    value={editionPaperSize}
                    onChange={(e) => setEditionPaperSize(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                  >
                    <option value="A4">A4</option>
                    <option value="A3">A3 Broadsheet</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Orientasi
                  </label>
                  <select
                    value={editionOrientation}
                    onChange={(e) => setEditionOrientation(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-stone">
                    Template
                  </label>
                  <select
                    value={editionTemplateKey}
                    onChange={(e) => setEditionTemplateKey(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                  >
                    {templates.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
              <h3 className="mb-2 font-display text-sm font-bold text-ink">
                3. Urutan &amp; Penentuan Headline Utama
              </h3>
              {editionQueueIds.length === 0 ? (
                <p className="py-4 text-center text-xs text-stone">
                  Pilih artikel di daftar sebelah kiri.
                </p>
              ) : (
                <div className="scroll-thin max-h-56 space-y-2 overflow-y-auto pr-1">
                  {editionQueueIds.map((id, idx) => {
                    const art = articleMap.get(id);
                    if (!art) return null;
                    const isMain = headlineArticleId === id;
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-cream-line bg-brand-surfaceLow/60 p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-stone">#{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => setHeadlineArticleId(id)}
                              className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                                isMain
                                  ? "bg-brand-primary text-white"
                                  : "border border-cream-line bg-brand-surfaceLowest text-stone hover:text-ink"
                              }`}
                            >
                              {isMain ? "Headline Utama" : "Jadikan Headline"}
                            </button>
                          </div>
                          <p className="mt-1 truncate text-xs font-bold text-ink">{art.title}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveEditionArticle(idx, -1)}
                            disabled={idx === 0}
                            className="rounded border border-cream-line p-1 text-stone hover:text-ink disabled:opacity-30"
                            aria-label="Naikkan"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveEditionArticle(idx, 1)}
                            disabled={idx === editionQueueIds.length - 1}
                            className="rounded border border-cream-line p-1 text-stone hover:text-ink disabled:opacity-30"
                            aria-label="Turunkan"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleEditionArticle(id)}
                            className="rounded border border-cream-line p-1 text-red-600 hover:bg-red-50 dark:text-red-300"
                            aria-label="Hapus dari edisi"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="submit"
                disabled={editionQueueIds.length === 0}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer disabled:opacity-50"
              >
                <BookCopy size={15} /> Buat &amp; Susun Edisi Surat Kabar
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
