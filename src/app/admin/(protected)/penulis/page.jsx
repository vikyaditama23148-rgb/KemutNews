import Link from "next/link";
import { Users, CheckCircle2, AlertCircle } from "lucide-react";
import { getAdminAuthors } from "@/lib/admin/data";
import { upsertAuthorProfileAction } from "@/lib/admin/actions";
import { EDITORIAL_TEAM, findEditorialMember } from "@/lib/editorial/editorialTeam";
import { slugifyText } from "@/lib/editorial/ecosystemConfig";
import VerifiedName from "@/components/VerifiedBadge";
import DeleteAuthorButton from "@/components/admin/DeleteAuthorButton";

export const metadata = { title: "Manajemen Profil Penulis — Admin" };

export default async function AdminAuthorsPage({ searchParams }) {
  const { data: authors, extendedColumnsReady } = await getAdminAuthors();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Manajemen Penulis &amp; Otoritas</h1>
          <p className="mt-1 text-sm text-stone">
            Kelola profil penulis, biografi, bidang keahlian, afiliasi, dan foto profil yang tampil di halaman artikel &amp; /penulis.
          </p>
        </div>
        <Link
          href="/penulis"
          target="_blank"
          className="rounded-full border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-semibold text-ink hover:border-gold"
        >
          Lihat Direktori Penulis ↗
        </Link>
      </div>

      {!extendedColumnsReady && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>
            Kolom profil lanjutan (<code>expertise</code>, <code>affiliation</code>, <code>credentials</code>) akan aktif penuh setelah migrasi <code>20261214_ecosystem_2_0_expansion.sql</code> dijalankan. Nama, jabatan, bio, dan avatar tetap bisa disimpan langsung saat ini.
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
          <CheckCircle2 size={14} /> Profil penulis berhasil diperbarui.
        </div>
      )}
      {searchParams?.deleted && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> Profil penulis <strong>{searchParams.deleted}</strong> berhasil dihapus dari database.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <form
          action={upsertAuthorProfileAction}
          className="space-y-3.5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Users size={17} className="text-gold-deep" /> Tambah / Edit Profil Penulis
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Nama Lengkap *</label>
            <input
              name="name"
              required
              list="kemut-team-names"
              placeholder="Contoh: Viky Aditama"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            />
            <datalist id="kemut-team-names">
              {EDITORIAL_TEAM.map((m) => (
                <option key={m.name} value={m.name} />
              ))}
            </datalist>
            <p className="mt-1 text-[11px] text-stone">
              Anggota Tim Redaksi resmi otomatis disinkronkan jabatannya.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Jabatan / Peran</label>
            <input
              name="role"
              placeholder="Otomatis untuk Tim Redaksi, atau isi jabatan..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Bidang Keahlian</label>
            <input
              name="expertise"
              placeholder="Mis. Pendidikan, Teknologi, Budaya Madura"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Afiliasi / Institusi</label>
            <input
              name="affiliation"
              placeholder="Mis. KEMUTNEWS atau instansi eksternal"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">URL Foto Profil (Opsional)</label>
            <input
              name="avatar_url"
              placeholder="https://..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Biografi Singkat</label>
            <textarea
              name="bio"
              rows={3}
              placeholder="Latar belakang dan rekam jejak kepenulisan..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-cream hover:bg-gold hover:text-ink"
          >
            Simpan Profil Penulis
          </button>
        </form>

        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">
            Daftar Penulis di Database ({authors.length})
          </h2>
          <div className="divide-y divide-cream-line">
            {authors.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone">
                Belum ada data penulis tersimpan di database.
              </p>
            ) : (
              authors.map((a) => {
                const slug = a.slug || slugifyText(a.name);
                const href = a.name === "Viky Aditama" ? "/redaksi/pimpinan-redaksi" : `/penulis/${slug}`;
                const isEditorialCore = Boolean(findEditorialMember(a.name));
                return (
                  <div key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink">
                          <VerifiedName name={a.name} size={14} />
                        </span>
                        <span className="rounded-full bg-cream-soft px-2.5 py-0.5 text-[10px] font-bold text-gold-deep">
                          {a.role || "Penulis"}
                        </span>
                        <span className="text-[10px] font-semibold text-stone">
                          {a.articleCount || 0} artikel
                        </span>
                      </div>
                      {(a.expertise || a.affiliation) && (
                        <p className="mt-1 text-[11px] text-stone">
                          {[a.expertise, a.affiliation].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {a.bio && <p className="mt-1 text-xs text-stone">{a.bio}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={href}
                        target="_blank"
                        className="rounded-full border border-cream-line px-3 py-1 text-[11px] font-semibold text-ink hover:border-gold"
                      >
                        Profil ↗
                      </Link>
                      <DeleteAuthorButton
                        id={a.id}
                        name={a.name}
                        role={a.role}
                        articleCount={a.articleCount || 0}
                        isEditorialCore={isEditorialCore}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
