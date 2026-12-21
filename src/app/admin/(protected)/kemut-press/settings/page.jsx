import { CheckCircle2, Settings } from "lucide-react";
import { getPressSettings } from "@/lib/press/pressData";
import { savePressSettingsAction } from "@/lib/press/pressActions";
import PressNav from "@/components/admin/press/PressNav";

export const metadata = { title: "Settings — KEMUT PRESS" };

export default async function KemutPressSettingsPage({ searchParams }) {
  const settings = await getPressSettings();

  return (
    <div>
      <PressNav
        title="Settings — Konfigurasi Default Masthead & Percetakan"
        subtitle="Atur identitas kepala koran (masthead), ukuran kertas default, margin standar, serta opsi tanda potong cetak."
      />

      {searchParams?.saved && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> Pengaturan default KEMUT PRESS berhasil disimpan.
        </div>
      )}
      {searchParams?.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {searchParams.error}
        </div>
      )}

      <form
        action={savePressSettingsAction}
        className="max-w-2xl space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm"
      >
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <Settings size={17} className="text-brand-primary" /> Identitas Penerbitan Surat Kabar
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Nama Masthead Default
            </label>
            <input
              name="masthead_title"
              defaultValue={settings.mastheadTitle}
              className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Kota Terbit
            </label>
            <input
              name="publisher_city"
              defaultValue={settings.publisherCity}
              className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-stone">
            Tagline Masthead
          </label>
          <input
            name="masthead_tagline"
            defaultValue={settings.mastheadTagline}
            className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-stone">
            Domain / URL Footer Koran
          </label>
          <input
            name="website_url"
            defaultValue={settings.websiteUrl}
            className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Kertas Default
            </label>
            <select
              name="default_paper_size"
              defaultValue={settings.defaultPaperSize}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
            >
              <option value="A4">A4</option>
              <option value="A3">A3 Broadsheet</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Orientasi Default
            </label>
            <select
              name="default_orientation"
              defaultValue={settings.defaultOrientation}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-stone">
              Margin Default (mm)
            </label>
            <input
              type="number"
              name="default_margins_mm"
              min="8"
              max="28"
              defaultValue={settings.defaultMarginsMm}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-stone">
            Catatan Kaki (Footer Note)
          </label>
          <input
            name="footer_note"
            defaultValue={settings.footerNote}
            className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs font-semibold text-ink">
          <input
            type="checkbox"
            name="default_show_bleed_marks"
            defaultChecked={Boolean(settings.defaultShowBleedMarks)}
            className="accent-brand-primary"
          />
          Aktifkan Bleed (3mm) &amp; Tanda Potong Percetakan secara default pada proyek baru
        </label>

        <button
          type="submit"
          className="rounded-xl bg-brand-primary px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer"
        >
          Simpan Pengaturan Default
        </button>
      </form>
    </div>
  );
}
