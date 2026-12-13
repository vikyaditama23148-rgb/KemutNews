import Link from "next/link";
import { getAdminAnalyticsSummary } from "@/lib/admin/data";
import { Eye, Newspaper, MessageCircle, Heart, ExternalLink, Info } from "lucide-react";

export const metadata = { title: "Analitik & SEO Redaksi" };

export default async function AdminAnalyticsPage() {
  const stats = await getAdminAnalyticsSummary();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Analitik Aktual &amp; Distribusi SEO</h1>
        <p className="mt-1 text-sm text-stone">
          Data di bawah dihitung langsung dari database Supabase aktual (bukan angka simulasi).
        </p>
      </div>

      {/* Real Database Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
          <Newspaper size={18} className="text-gold-deep" />
          <p className="mt-3 font-display text-3xl font-bold text-ink">{stats.totalArticles}</p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone">Total Artikel</p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
          <Eye size={18} className="text-gold-deep" />
          <p className="mt-3 font-display text-3xl font-bold text-ink">
            {stats.totalViews.toLocaleString("id-ID")}
          </p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone">Total Pembacaan</p>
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

      {/* Honest External Analytics Status */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 p-5 text-xs text-amber-900 dark:text-amber-200">
        <Info size={16} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-bold">Metrik Pengunjung Unik &amp; Sumber Trafik Eksternal Belum Tersedia</p>
          <p className="mt-1 leading-relaxed">
            Pelacakan pengunjung unik (unique visitors), sumber rujukan (traffic source), dan durasi keterlibatan rata-rata memerlukan integrasi penyedia analitik eksternal (misalnya Google Analytics 4 atau Plausible) yang belum dikonfigurasi pada project ini.
          </p>
        </div>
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
