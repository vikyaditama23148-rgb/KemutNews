import { CheckCircle2, LayoutTemplate, Plus } from "lucide-react";
import { getPressTemplates } from "@/lib/press/pressData";
import { LAYOUT_ARCHETYPES, getArchetypeMeta } from "@/lib/press/templateRegistry";
import { savePressTemplateAction } from "@/lib/press/pressActions";
import PressNav, { PressMigrationNotice } from "@/components/admin/press/PressNav";
import { DeletePressTemplateButton } from "@/components/admin/press/PublicationRowActions";

export const metadata = { title: "Templates — KEMUT PRESS" };

export default async function KemutPressTemplatesPage({ searchParams }) {
  const { systemTemplates, customTemplates, migrationRequired } = await getPressTemplates();

  return (
    <div>
      <PressNav
        title="Templates & Arketipe Surat Kabar"
        subtitle="Kelola standar desain Modern Editorial KEMUT PRESS dan buat template kustom untuk kebutuhan terbitan rutin."
      />

      {migrationRequired && <PressMigrationNotice />}

      {searchParams?.saved && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> Template koran baru berhasil disimpan.
        </div>
      )}
      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {searchParams.error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* System Templates */}
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-ink">
              <LayoutTemplate size={17} className="text-brand-primary" /> Template Sistem (Modern Editorial)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {systemTemplates.map((tpl) => {
                const arch = getArchetypeMeta(tpl.archetype);
                return (
                  <div
                    key={tpl.key}
                    className="rounded-xl border border-cream-line bg-brand-surfaceLow/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-primary">
                        {arch.shortLabel}
                      </span>
                      <span className="text-[10px] font-semibold text-stone">
                        {tpl.config?.columns ? `${tpl.config.columns} Kolom` : "Auto Kolom"}
                      </span>
                    </div>
                    <h3 className="mt-2 font-headline text-sm font-bold text-ink">{tpl.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone">{tpl.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Templates */}
          <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">
              Template Kustom Redaksi ({customTemplates.length})
            </h2>
            {customTemplates.length === 0 ? (
              <p className="text-xs text-stone">
                Belum ada template kustom. Buat template baru menggunakan formulir di sebelah kanan.
              </p>
            ) : (
              <div className="space-y-3">
                {customTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-cream-line p-4"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-brand-primary">
                        {getArchetypeMeta(tpl.archetype).name} · {tpl.config?.columns || 2} Kolom
                      </span>
                      <h3 className="font-headline text-sm font-bold text-ink">{tpl.name}</h3>
                      {tpl.description && <p className="text-xs text-stone">{tpl.description}</p>}
                    </div>
                    <DeletePressTemplateButton id={tpl.id} name={tpl.name} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Add Custom Template */}
        <form
          action={savePressTemplateAction}
          className="h-fit space-y-3.5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <Plus size={16} className="text-brand-primary" /> Buat Template Baru
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Nama Template *
            </label>
            <input
              name="name"
              required
              placeholder="Mis. Edisi Minggu 3 Kolom"
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Deskripsi Singkat
            </label>
            <textarea
              name="description"
              rows={2}
              placeholder="Keterangan kapan template ini dipakai..."
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Arketipe Dasar
            </label>
            <select name="archetype" className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs">
              {LAYOUT_ARCHETYPES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                Kolom
              </label>
              <select name="columns" defaultValue="3" className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs">
                <option value="0">Otomatis</option>
                <option value="2">2 Kolom</option>
                <option value="3">3 Kolom</option>
                <option value="4">4 Kolom</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                Margin (mm)
              </label>
              <input
                type="number"
                name="margins_mm"
                defaultValue="14"
                min="8"
                max="24"
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                Skala Teks
              </label>
              <input
                type="number"
                step="0.05"
                name="font_scale"
                defaultValue="1"
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                Skala Headline
              </label>
              <input
                type="number"
                step="0.05"
                name="headline_scale"
                defaultValue="1"
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="show_drop_cap" defaultChecked className="accent-brand-primary" />
              Drop Cap Pembuka
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="show_pull_quotes" defaultChecked className="accent-brand-primary" />
              Tampilkan Pull Quote
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="show_secondary_images" defaultChecked className="accent-brand-primary" />
              Sertakan Foto Pendukung
            </label>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-brand-primary py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-primaryContainer"
          >
            Simpan Template
          </button>
        </form>
      </div>
    </div>
  );
}
