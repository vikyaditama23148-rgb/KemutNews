import Link from "next/link";
import { Layers, AlertCircle, CheckCircle2 } from "lucide-react";
import { getAdminTopics } from "@/lib/admin/data";
import { upsertTopicAction, deleteTopicAction } from "@/lib/admin/actions";
import { EDITORIAL_DIVISIONS, DEFAULT_TOPIC_CLUSTERS } from "@/lib/editorial/ecosystemConfig";
import DeleteItemButton from "@/components/admin/DeleteItemButton";

export const metadata = { title: "Topic Cluster Manager — Admin" };

export default async function AdminTopicsPage({ searchParams }) {
  const { data: topics, migrationRequired } = await getAdminTopics();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Topic Cluster Manager</h1>
          <p className="mt-1 text-sm text-stone">
            Kelola topik utama, subtopik, dan peta topical authority untuk menghubungkan berita dan Knowledge Center.
          </p>
        </div>
        <Link
          href="/topik"
          target="_blank"
          className="rounded-full border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-semibold text-ink hover:border-gold"
        >
          Lihat Halaman Publik ↗
        </Link>
      </div>

      {migrationRequired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Tabel Database <code>topics</code> Belum Dibuat</p>
            <p className="mt-1">
              Jalankan file migrasi <code>supabase/migrations/20261214_ecosystem_2_0_expansion.sql</code> di Supabase SQL Editor untuk menyimpan topik kustom secara permanen. Saat ini halaman publik menampilkan {DEFAULT_TOPIC_CLUSTERS.length} klaster topik bawaan.
            </p>
          </div>
        </div>
      )}

      {searchParams?.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
          {searchParams.error}
        </div>
      )}
      {searchParams?.saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> Topik berhasil disimpan.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form
          action={upsertTopicAction}
          className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Layers size={17} className="text-gold-deep" /> Tambah / Perbarui Topik
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Nama Topik *</label>
            <input
              name="name"
              required
              placeholder="Mis. Pendidikan Indonesia"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Slug URL</label>
            <input
              name="slug"
              placeholder="otomatis-dari-nama"
              className="w-full rounded-xl border border-cream-line px-3 py-2 font-mono text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Divisi</label>
            <select
              name="division"
              defaultValue="knowledge"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            >
              {EDITORIAL_DIVISIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Subtopik (pisahkan koma)</label>
            <input
              name="subtopics"
              placeholder="Kurikulum, Guru, Pendidikan Tinggi"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Deskripsi Editorial</label>
            <textarea
              name="description"
              rows={3}
              placeholder="Ringkasan cakupan topik..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Custom SEO Title (Opsional)</label>
            <input
              name="seo_title"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Meta Description (Opsional)</label>
            <textarea
              name="meta_description"
              rows={2}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-cream hover:bg-gold hover:text-ink"
          >
            Simpan Topik
          </button>
        </form>

        <div className="space-y-3">
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">
              Daftar Topik Tersimpan ({topics.length})
            </h2>
            {topics.length === 0 ? (
              <p className="text-xs text-stone">
                Belum ada topik kustom di database. Isi form di sebelah kiri untuk menambahkan (setelah migrasi SQL dijalankan).
              </p>
            ) : (
              <div className="divide-y divide-cream-line">
                {topics.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link href={`/topik/${t.slug}`} target="_blank" className="text-sm font-bold text-ink hover:underline">
                          {t.name}
                        </Link>
                        <span className="rounded-full bg-cream-soft px-2 py-0.5 font-mono text-[10px] text-stone">
                          /{t.slug}
                        </span>
                      </div>
                      {t.description && <p className="mt-1 text-xs text-stone">{t.description}</p>}
                      {Array.isArray(t.subtopics) && t.subtopics.length > 0 && (
                        <p className="mt-1 text-[11px] text-gold-deep">
                          Subtopik: {t.subtopics.join(", ")}
                        </p>
                      )}
                    </div>
                    <DeleteItemButton id={t.id} action={deleteTopicAction} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
