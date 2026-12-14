import { Shield, AlertCircle, CheckCircle2 } from "lucide-react";
import { getAdminNewsroomRoles, getCurrentAdminPermissions } from "@/lib/admin/data";
import { upsertNewsroomRoleAction, deleteNewsroomRoleAction } from "@/lib/admin/actions";
import { NEWSROOM_ROLE_LEVELS, getNewsroomRoleMeta } from "@/lib/editorial/ecosystemConfig";
import DeleteItemButton from "@/components/admin/DeleteItemButton";

export const metadata = { title: "Users & Roles Redaksi — Admin" };

export default async function AdminUsersRolesPage({ searchParams }) {
  const [{ data: roles, migrationRequired }, currentPerms] = await Promise.all([
    getAdminNewsroomRoles(),
    getCurrentAdminPermissions(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Users &amp; Role Permissions Redaksi</h1>
        <p className="mt-1 text-sm text-stone">
          Atur hak akses penerbitan untuk Super Administrator, Editor-in-Chief, Managing Editor, Editor, Journalist, dan Contributor.
        </p>
      </div>

      <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 text-xs">
        <span className="font-bold text-ink">Akun Aktif Saat Ini:</span>{" "}
        <span className="font-mono text-stone">{currentPerms.email}</span> ·{" "}
        <span className="rounded-full bg-cream-soft px-2.5 py-0.5 font-bold text-gold-deep">
          {getNewsroomRoleMeta(currentPerms.roleKey).label}
        </span>{" "}
        · {currentPerms.canPublish ? "Memiliki izin publikasi" : "Hanya Draft / In Review"}
      </div>

      {migrationRequired && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>
            Tabel <code>newsroom_roles</code> belum dibuat di Supabase. Jalankan <code>supabase/migrations/20261214_ecosystem_2_0_expansion.sql</code> untuk mengaktifkan pembatasan hak terbit berbasis peran.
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
          <CheckCircle2 size={14} /> Peran redaksi berhasil diperbarui.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form
          action={upsertNewsroomRoleAction}
          className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Shield size={17} className="text-gold-deep" /> Tetapkan Peran Akun
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Email Akun Supabase Auth *</label>
            <input
              type="email"
              name="email"
              required
              placeholder="jurnalis@kemutnews.id"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Nama Tampilan</label>
            <input
              name="display_name"
              placeholder="Nama lengkap anggota tim"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Peran Editorial</label>
            <select
              name="role_key"
              defaultValue="editor"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm focus:border-gold focus:outline-none"
            >
              {NEWSROOM_ROLE_LEVELS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-ink">
            <input type="checkbox" name="can_publish" defaultChecked className="h-4 w-4 accent-gold-deep" />
            Izinkan menerbitkan / menjadwalkan artikel langsung
          </label>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">Catatan</label>
            <input
              name="notes"
              placeholder="Desk atau catatan tugas..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-cream hover:bg-gold hover:text-ink"
          >
            Simpan Hak Akses
          </button>
        </form>

        <div className="space-y-5">
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h2 className="mb-3 font-display text-lg font-bold text-ink">
              Daftar Peran Terdaftar ({roles.length})
            </h2>
            {roles.length === 0 ? (
              <p className="text-xs text-stone">
                Belum ada pembatasan khusus. Seluruh akun login aktif saat ini memiliki akses administrator penuh.
              </p>
            ) : (
              <div className="divide-y divide-cream-line">
                {roles.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-bold text-ink">
                        {r.display_name || r.email}{" "}
                        <span className="font-mono font-normal text-stone">({r.email})</span>
                      </p>
                      <p className="mt-0.5 text-gold-deep font-semibold">
                        {getNewsroomRoleMeta(r.role_key).label} ·{" "}
                        {r.can_publish ? "Dapat Terbit Langsung" : "Hanya Draft / Review"}
                      </p>
                    </div>
                    <DeleteItemButton id={r.id} action={deleteNewsroomRoleAction} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h3 className="mb-3 font-display text-base font-bold text-ink">Referensi Tingkat Akses</h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {NEWSROOM_ROLE_LEVELS.map((lvl) => (
                <div key={lvl.key} className="rounded-xl bg-cream-soft p-3 text-xs">
                  <p className="font-bold text-ink">{lvl.label}</p>
                  <p className="mt-0.5 text-[11px] text-stone">{lvl.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
