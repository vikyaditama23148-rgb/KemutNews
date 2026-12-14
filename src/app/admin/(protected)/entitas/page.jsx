import Link from "next/link";
import { Network, AlertCircle, CheckCircle2 } from "lucide-react";
import { getAdminEntities } from "@/lib/admin/data";
import { upsertEntityAction, deleteEntityAction } from "@/lib/admin/actions";
import { ENTITY_TYPES, DEFAULT_ENTITIES, getEntityTypeLabel } from "@/lib/editorial/ecosystemConfig";
import DeleteItemButton from "@/components/admin/DeleteItemButton";

export const metadata = { title: "Entity Knowledge Graph — Admin" };

export default async function AdminEntitiesPage({ searchParams }) {
  const { data: entities, migrationRequired } = await getAdminEntities();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Knowledge Graph &amp; Entitas</h1>
          <p className="mt-1 text-sm text-stone">
            Kelola entitas Tokoh, Organisasi, Lokasi, Institusi, Peristiwa, Produk, dan Warisan Budaya untuk tautan semantik lintas artikel.
          </p>
        </div>
        <Link
          href="/entitas"
          target="_blank"
          className="rounded-full border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-semibold text-ink hover:border-gold"
        >
          Lihat Indeks Entitas ↗
        </Link>
      </div>

      {migrationRequired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Tabel Database <code>entities</code> Belum Dibuat</p>
            <p className="mt-1">
              Jalankan <code>supabase/migrations/20261214_ecosystem_2_0_expansion.sql</code> di Supabase SQL Editor untuk mengelola entitas di database. Saat ini halaman publik memakai {DEFAULT_ENTITIES.length} entitas bawaan.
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
          <CheckCircle2 size={14} /> Entitas berhasil disimpan.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form
          action={upsertEntityAction}
          className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Network size={17} className="text-gold-deep" /> Tambah / Perbarui Entitas
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Nama Entitas *</label>
            <input
              name="name"
              required
              placeholder="Mis. Kabupaten Sumenep"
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
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Jenis Entitas</label>
            <select
              name="entity_type"
              defaultValue="concept"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            >
              {ENTITY_TYPES.map((et) => (
                <option key={et.id} value={et.id}>
                  {et.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Ringkasan Definisi</label>
            <textarea
              name="summary"
              rows={2}
              placeholder="Definisi singkat 1–2 kalimat..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Penjelasan Lengkap</label>
            <textarea
              name="description"
              rows={3}
              placeholder="Penjelasan konteks berbasis sumber faktual..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-cream hover:bg-gold hover:text-ink"
          >
            Simpan Entitas
          </button>
        </form>

        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">
            Entitas Terdaftar ({entities.length})
          </h2>
          {entities.length === 0 ? (
            <p className="text-xs text-stone">Belum ada entitas kustom di database.</p>
          ) : (
            <div className="divide-y divide-cream-line">
              {entities.map((ent) => (
                <div key={ent.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link href={`/entitas/${ent.slug}`} target="_blank" className="text-sm font-bold text-ink hover:underline">
                        {ent.name}
                      </Link>
                      <span className="rounded-full bg-cream-soft px-2 py-0.5 text-[10px] font-bold text-gold-deep">
                        {getEntityTypeLabel(ent.entity_type)}
                      </span>
                    </div>
                    {ent.summary && <p className="mt-1 text-xs text-stone">{ent.summary}</p>}
                  </div>
                  <DeleteItemButton id={ent.id} action={deleteEntityAction} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
