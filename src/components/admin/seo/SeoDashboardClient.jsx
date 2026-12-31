"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  Award,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileWarning,
  ImageOff,
  Link2Off,
  Pencil,
  Search,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const PAGE_SIZE = 12;

export default function SeoDashboardClient({
  summary,
  categoryDistribution = [],
  filterOptions = { categories: [], authors: [] },
  items = [],
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [authorFilter, setAuthorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [page, setPage] = useState(1);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (q && !String(it.title || "").toLowerCase().includes(q) && !String(it.focusKeyword || "").toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter !== "all" && it.category !== categoryFilter) return false;
      if (authorFilter !== "all" && it.author !== authorFilter) return false;
      if (statusFilter !== "all" && it.status !== statusFilter) return false;

      if (scoreFilter === "excellent" && it.score < 80) return false;
      if (scoreFilter === "good" && (it.score < 65 || it.score >= 80)) return false;
      if (scoreFilter === "needs_work" && it.score >= 65) return false;
      if (scoreFilter === "blocker" && it.blockerCount === 0) return false;

      return true;
    });
  }, [items, search, categoryFilter, authorFilter, statusFilter, scoreFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function updateFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-stone">
            <span>Rata-Rata Skor SEO</span>
            <TrendingUp size={15} className="text-gold-deep" />
          </div>
          <p className="mt-2 font-display text-3xl font-black text-ink">
            {summary.averageScore}
            <span className="text-sm font-semibold text-stone"> / 100</span>
          </p>
          <p className="mt-1 text-[11px] text-stone">
            Dari {summary.totalArticles} artikel aktual di database
          </p>
        </div>

        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-stone">
            <span>Excellent &amp; Good</span>
            <Award size={15} className="text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-black text-emerald-700 dark:text-emerald-300">
            {summary.excellentCount}
            <span className="ml-2 text-sm font-bold text-amber-600 dark:text-amber-300">
              (+{summary.goodCount} Good)
            </span>
          </p>
          <p className="mt-1 text-[11px] text-stone">
            Perlu perbaikan (&lt;65): <strong className="text-ink">{summary.needsImprovementCount}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-stone">
            <span>Technical Blocker</span>
            <AlertOctagon size={15} className="text-red-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-black text-red-700 dark:text-red-300">
            {summary.withBlockerCount}
          </p>
          <p className="mt-1 text-[11px] text-stone">
            Artikel draft/terjadwal, noindex, atau bermasalah teknis
          </p>
        </div>

        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-stone">
            <span>Celah Metadata</span>
            <Sparkles size={15} className="text-gold-deep" />
          </div>
          <div className="mt-2 space-y-1 text-xs">
            <p className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-stone">
                <FileWarning size={12} /> Tanpa Meta Desc:
              </span>
              <strong className="font-mono text-ink">{summary.missingMetaCount}</strong>
            </p>
            <p className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-stone">
                <ImageOff size={12} /> Tanpa Alt / Foto:
              </span>
              <strong className="font-mono text-ink">{summary.missingAltCount}</strong>
            </p>
            <p className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-stone">
                <Link2Off size={12} /> Tanpa Internal Link:
              </span>
              <strong className="font-mono text-ink">{summary.missingInternalLinksCount}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      {categoryDistribution.length > 0 && (
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <h3 className="mb-3 font-display text-base font-bold text-ink">
            Distribusi Kualitas SEO per Kategori
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryDistribution.map((cat) => (
              <div
                key={cat.category}
                className="rounded-xl border border-cream-line bg-cream-soft/60 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">{cat.category}</span>
                  <span className="rounded-full bg-brand-surfaceLowest px-2 py-0.5 font-mono text-[11px] font-bold text-gold-deep">
                    Avg {cat.avgScore}/100
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    {cat.excellent} Excellent
                  </span>
                  <span className="text-amber-700 dark:text-amber-300">{cat.good} Good</span>
                  <span className="text-stone">{cat.needsWork} Perlu Optimasi</span>
                  {cat.blockers > 0 && (
                    <span className="text-red-600 dark:text-red-300">{cat.blockers} Blocker</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Toolbar & Paginated Table */}
      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-ink">
              Daftar Evaluasi Artikel ({filteredItems.length} cocok)
            </h3>
            <p className="text-[11px] text-stone">
              Skor dihitung deterministik per jenis artikel; Technical Blocker ditampilkan terpisah.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-3 top-2.5 text-stone" />
            <input
              value={search}
              onChange={(e) => updateFilter(setSearch, e.target.value)}
              placeholder="Cari judul atau keyword..."
              className="w-full rounded-xl border border-cream-line bg-brand-surfaceLow/40 py-2 pl-8 pr-3 text-xs text-ink focus:border-gold focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => updateFilter(setCategoryFilter, e.target.value)}
            className="rounded-xl border border-cream-line bg-brand-surfaceLow/40 px-3 py-2 text-xs text-ink"
          >
            <option value="all">Semua Kategori</option>
            {filterOptions.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={authorFilter}
            onChange={(e) => updateFilter(setAuthorFilter, e.target.value)}
            className="rounded-xl border border-cream-line bg-brand-surfaceLow/40 px-3 py-2 text-xs text-ink"
          >
            <option value="all">Semua Penulis</option>
            {filterOptions.authors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => updateFilter(setStatusFilter, e.target.value)}
            className="rounded-xl border border-cream-line bg-brand-surfaceLow/40 px-3 py-2 text-xs text-ink"
          >
            <option value="all">Semua Status</option>
            <option value="published">Published (Terbit)</option>
            <option value="scheduled">Scheduled (Terjadwal)</option>
            <option value="in_review">In Review</option>
            <option value="draft">Draft</option>
          </select>

          <select
            value={scoreFilter}
            onChange={(e) => updateFilter(setScoreFilter, e.target.value)}
            className="rounded-xl border border-cream-line bg-brand-surfaceLow/40 px-3 py-2 text-xs text-ink"
          >
            <option value="all">Semua Rentang Skor</option>
            <option value="excellent">Excellent (80–100)</option>
            <option value="good">Good (65–79)</option>
            <option value="needs_work">Perlu Perbaikan (&lt;65)</option>
            <option value="blocker">Memiliki Technical Blocker</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-cream-line bg-cream-soft/70 text-[10px] font-bold uppercase tracking-wider text-stone">
                <th className="px-3 py-2.5">Artikel</th>
                <th className="px-3 py-2.5">Skor SEO</th>
                <th className="hidden px-3 py-2.5 md:table-cell">Status &amp; Blocker</th>
                <th className="hidden px-3 py-2.5 lg:table-cell">Sinyal Kunci</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-line">
              {pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-stone">
                    Tidak ada artikel yang sesuai filter.
                  </td>
                </tr>
              ) : (
                pagedItems.map((it) => (
                  <tr key={it.id} className="hover:bg-cream-soft/40">
                    <td className="px-3 py-3">
                      <Link
                        href={`/admin/artikel/${it.id}`}
                        className="line-clamp-2 font-bold text-ink hover:text-gold-deep hover:underline"
                      >
                        {it.title}
                      </Link>
                      <p className="mt-0.5 text-[10px] text-stone">
                        {it.category} · {it.author} · {it.profileLabel}
                      </p>
                    </td>

                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          it.color === "green"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : it.color === "yellow"
                              ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                              : "bg-red-500/15 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {it.score}/100 · {it.grade}
                      </span>
                    </td>

                    <td className="hidden px-3 py-3 md:table-cell">
                      <div className="space-y-1">
                        <span className="inline-block rounded bg-cream-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-ink">
                          {it.status}
                        </span>
                        {it.blockerCount > 0 ? (
                          <p className="text-[10px] font-semibold text-red-600 dark:text-red-300">
                            {it.blockerCount} Blocker: {it.blockerTitles[0]}
                          </p>
                        ) : (
                          <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                            Indexable / Tanpa Blocker
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="hidden px-3 py-3 text-[10px] text-stone lg:table-cell">
                      <div className="space-y-0.5">
                        <p>Meta Desc: {it.hasMetaDescription ? "Terisi" : "Kosong"}</p>
                        <p>Internal Link: {it.internalLinksCount}</p>
                        <p>
                          Gambar: {it.imageCount} ({it.missingImageAltCount} kurang alt)
                        </p>
                      </div>
                    </td>

                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/artikel/${it.id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-cream-line px-2.5 py-1 text-[10px] font-bold text-ink hover:border-gold"
                        >
                          <Pencil size={11} /> Optimalkan
                        </Link>
                        {it.status === "published" && (
                          <Link
                            href={`/artikel/${it.slug}`}
                            target="_blank"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-cream-line text-stone hover:text-ink"
                            title="Buka halaman publik"
                          >
                            <ExternalLink size={11} />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-cream-line pt-3 text-xs">
            <span className="text-stone">
              Halaman {safePage} dari {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-cream-line text-ink disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-cream-line text-ink disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
