import Link from "next/link";
import { getAdminAnalyticsSummary, getTechnicalSeoAudit } from "@/lib/admin/data";
import { fetchSearchConsoleSummary } from "@/lib/seo/searchConsole";
import {
  Eye,
  Newspaper,
  MessageCircle,
  Heart,
  ExternalLink,
  Info,
  AlertTriangle,
  SearchCheck,
  CheckCircle2,
} from "lucide-react";

export const metadata = { title: "Analitik & SEO Intelligence — Admin" };

export default async function AdminAnalyticsPage() {
  const [stats, audit, gsc] = await Promise.all([
    getAdminAnalyticsSummary(),
    getTechnicalSeoAudit(),
    fetchSearchConsoleSummary(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">SEO Intelligence &amp; Analitik Aktual</h1>
        <p className="mt-1 text-sm text-stone">
          Metrik di bawah dihitung langsung dari database Supabase aktual dan API resmi Google Search Console (bukan angka simulasi).
        </p>
      </div>

      {/* Real Database Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
          <Newspaper size={18} className="text-gold-deep" />
          <p className="mt-3 font-display text-3xl font-bold text-ink">{audit.publishedCount}</p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone">
            Artikel Terbit ({audit.draftOrReviewCount} Draft/Review)
          </p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
          <Eye size={18} className="text-gold-deep" />
          <p className="mt-3 font-display text-3xl font-bold text-ink">
            {stats.totalViews.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone">Total Pembacaan (Views)</p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
          <MessageCircle size={18} className="text-gold-deep" />
          <p className="mt-3 font-display text-3xl font-bold text-ink">{stats.totalComments}</p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone">Total Komentar</p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
          <Heart size={18} className="text-gold-deep" />
          <p className="mt-3 font-display text-3xl font-bold text-ink">{stats.totalReactions}</p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone">Total Reaksi</p>
        </div>
      </div>

      {/* Google Search Console Real Integration */}
      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <SearchCheck size={18} className="text-gold-deep" /> Integrasi Google Search Console (28 Hari)
          </h2>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
              gsc.status === "connected"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : gsc.status === "error"
                  ? "bg-red-500/15 text-red-700 dark:text-red-300"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
            }`}
          >
            {gsc.status === "connected"
              ? "Terhubung (Live API)"
              : gsc.status === "error"
                ? "Error Koneksi API"
                : "Belum Terhubung"}
          </span>
        </div>

        {gsc.status === "connected" && gsc.totals ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl bg-cream-soft p-4">
                <p className="text-[11px] font-bold uppercase text-stone">Organic Clicks</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">
                  {gsc.totals.clicks.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-xl bg-cream-soft p-4">
                <p className="text-[11px] font-bold uppercase text-stone">Search Impressions</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">
                  {gsc.totals.impressions.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-xl bg-cream-soft p-4">
                <p className="text-[11px] font-bold uppercase text-stone">Avg CTR</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{gsc.totals.ctr}%</p>
              </div>
              <div className="rounded-xl bg-cream-soft p-4">
                <p className="text-[11px] font-bold uppercase text-stone">Avg Position</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{gsc.totals.position}</p>
              </div>
            </div>

            {gsc.discoverSummary && (
              <p className="text-xs text-stone">
                <strong>Google Discover (28h):</strong> {gsc.discoverSummary.clicks.toLocaleString("id-ID")} klik ·{" "}
                {gsc.discoverSummary.impressions.toLocaleString("id-ID")} tayangan.
              </p>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase text-stone">Top Search Queries</h3>
                <ul className="divide-y divide-cream-line text-xs">
                  {gsc.topQueries.map((q) => (
                    <li key={q.query} className="flex items-center justify-between py-2">
                      <span className="truncate font-semibold text-ink">{q.query}</span>
                      <span className="shrink-0 font-mono text-stone">
                        {q.clicks} klik · {q.impressions} imp · pos {q.position}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase text-stone">Top Pages di Google Search</h3>
                <ul className="divide-y divide-cream-line text-xs">
                  {gsc.topPages.map((p) => (
                    <li key={p.page} className="flex items-center justify-between gap-2 py-2">
                      <span className="truncate font-mono text-ink">{p.page}</span>
                      <span className="shrink-0 font-mono text-stone">
                        {p.clicks} klik · {p.impressions} imp
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            <Info size={16} className="mt-0.5 shrink-0" />
            <div className="space-y-1.5 leading-relaxed">
              <p className="font-bold">Data Search Console Belum Tersedia</p>
              <p>{gsc.message}</p>
              <p>
                Variabel environment server yang diperlukan: <code>GSC_SITE_URL</code>,{" "}
                <code>GSC_CLIENT_EMAIL</code>, dan <code>GSC_PRIVATE_KEY</code> (kredensial hanya dibaca di server Next.js, tidak pernah dikirim ke browser).
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Technical SEO Audit Alerts */}
      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            {audit.alertsCount > 0 ? (
              <AlertTriangle size={18} className="text-amber-600" />
            ) : (
              <CheckCircle2 size={18} className="text-emerald-600" />
            )}
            Audit Teknis SEO Artikel ({audit.alertsCount} perlu perhatian)
          </h2>
          <Link href="/admin/seo" className="text-xs font-semibold text-gold-deep hover:underline">
            Kelola Redirect &amp; Sitemap →
          </Link>
        </div>
        {audit.alerts.length === 0 ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            Seluruh artikel memenuhi kelengkapan teknis dasar (gambar sampul, judul, meta description, dan kategori).
          </p>
        ) : (
          <div className="divide-y divide-cream-line">
            {audit.alerts.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <Link href={`/admin/artikel/${item.id}`} className="font-bold text-ink hover:underline">
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-amber-700 dark:text-amber-300">
                    {item.issues.join(" · ")}
                  </p>
                </div>
                <Link
                  href={`/admin/artikel/${item.id}`}
                  className="shrink-0 rounded-full border border-cream-line px-3 py-1 font-semibold text-ink hover:border-gold"
                >
                  Perbaiki
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Articles */}
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Artikel Paling Banyak Dibaca</h2>
          <ol className="divide-y divide-cream-line text-sm">
            {stats.topArticles.map((a, idx) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="font-mono text-xs font-bold text-gold-deep">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <Link href={`/artikel/${a.slug}`} target="_blank" className="truncate font-semibold text-ink hover:underline">
                    {a.title}
                  </Link>
                </div>
                <span className="shrink-0 font-mono text-xs font-bold text-stone">
                  {(a.view_count || 0).toLocaleString("id-ID")}x
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* Category Performance & SEO Endpoints */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">Performa per Kategori</h2>
            <div className="space-y-3">
              {stats.categoryStats.map((c) => (
                <div key={c.name} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">
                    {c.name} ({c.articles} artikel)
                  </span>
                  <span className="font-mono font-bold text-gold-deep">
                    {c.views.toLocaleString("id-ID")} views
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6">
            <h2 className="mb-3 font-display text-lg font-bold text-ink">Endpoint SEO &amp; Sindikasi</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
              {[
                { label: "Sitemap Utama", href: "/sitemap.xml" },
                { label: "Google News Sitemap (48j)", href: "/news-sitemap.xml" },
                { label: "Sitemap News Alias", href: "/sitemap-news.xml" },
                { label: "RSS Feed", href: "/rss.xml" },
                { label: "Robots.txt", href: "/robots.txt" },
                { label: "LLMs.txt", href: "/llm.txt" },
              ].map((ep) => (
                <a
                  key={ep.href}
                  href={ep.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-cream-line px-3.5 py-2.5 text-ink hover:border-gold"
                >
                  <span>{ep.label}</span>
                  <ExternalLink size={12} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
