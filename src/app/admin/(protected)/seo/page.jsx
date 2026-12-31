import Link from "next/link";
import { ArrowRightLeft, AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { getAdminRedirects } from "@/lib/admin/data";
import { createRedirectAction, deleteRedirectAction } from "@/lib/admin/actions";
import DeleteItemButton from "@/components/admin/DeleteItemButton";

export const metadata = { title: "SEO & Redirect Manager — Admin" };

export default async function AdminSeoManagerPage({ searchParams }) {
  const { data: redirects, migrationRequired } = await getAdminRedirects();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">SEO Manager, Sitemap &amp; Redirect 301</h1>
        <p className="mt-1 text-sm text-stone">
          Kelola pengalihan URL permanen (301/302) agar URL lama tidak menjadi 404 saat struktur atau slug diperbarui, serta pantau endpoint sitemap resmi.
        </p>
      </div>

      {migrationRequired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>
            Tabel <code>redirects</code> belum dibuat di Supabase. Jalankan <code>supabase/migrations/20261214_ecosystem_2_0_expansion.sql</code> di Supabase SQL Editor untuk mengaktifkan manajemen Redirect 301 dinamis.
          </p>
        </div>
      )}

      {searchParams?.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
          {searchParams.error}
        </div>
      )}
      {searchParams?.saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> Aturan redirect berhasil disimpan.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form
          action={createRedirectAction}
          className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <ArrowRightLeft size={17} className="text-gold-deep" /> Tambah Aturan Redirect
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Path Lama (Source) *</label>
            <input
              name="source_path"
              required
              placeholder="/artikel/slug-lama"
              className="w-full rounded-xl border border-cream-line px-3 py-2 font-mono text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Path / URL Tujuan (Target) *</label>
            <input
              name="target_path"
              required
              placeholder="/artikel/slug-baru"
              className="w-full rounded-xl border border-cream-line px-3 py-2 font-mono text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Kode HTTP</label>
            <select
              name="status_code"
              defaultValue="301"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            >
              <option value="301">301 Moved Permanently (Rekomendasi SEO)</option>
              <option value="302">302 Found (Sementara)</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-cream hover:bg-gold hover:text-ink"
          >
            Simpan Redirect
          </button>
        </form>

        <div className="space-y-6">
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">
              Daftar Redirect Aktif ({redirects.length})
            </h2>
            {redirects.length === 0 ? (
              <p className="text-xs text-stone">Belum ada aturan redirect yang dikonfigurasi.</p>
            ) : (
              <div className="divide-y divide-cream-line">
                {redirects.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2 font-mono">
                      <span className="rounded bg-cream-soft px-2 py-0.5 font-bold text-ink">{r.status_code}</span>
                      <span className="text-ink">{r.source_path}</span>
                      <span className="text-stone">→</span>
                      <span className="font-semibold text-gold-deep">{r.target_path}</span>
                    </div>
                    <DeleteItemButton id={r.id} action={deleteRedirectAction} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h2 className="mb-3 font-display text-lg font-bold text-ink">Endpoint Sitemap &amp; Crawling</h2>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "XML Sitemap Utama", href: "/sitemap.xml" },
                { label: "Google News Sitemap (48j)", href: "/news-sitemap.xml" },
                { label: "Alias /sitemap-news.xml", href: "/sitemap-news.xml" },
                { label: "Robots.txt", href: "/robots.txt" },
                { label: "RSS Feed", href: "/rss.xml" },
                { label: "LLMs.txt", href: "/llm.txt" },
              ].map((ep) => (
                <Link
                  key={ep.href}
                  href={ep.href}
                  target="_blank"
                  className="flex items-center justify-between rounded-xl border border-cream-line px-3.5 py-2.5 text-xs font-semibold text-ink hover:border-gold"
                >
                  <span>{ep.label}</span>
                  <ExternalLink size={12} />
                </Link>
              ))}
            </div>
            <div className="mt-3 border-t border-cream-line pt-3 text-xs">
              <Link href="/admin/analitik" className="font-bold text-gold-deep hover:underline">
                Buka Dashboard Skor &amp; Audit KEMUT SEO Intelligence →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
