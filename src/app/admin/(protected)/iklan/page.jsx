import Link from "next/link";
import { Plus, Pencil, Megaphone, MousePointerClick, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";
import { getAdminAdsList } from "@/lib/admin/data";
import { getPlacementMeta } from "@/lib/adsConfig";
import { ToggleAdStatusButton, DeleteAdButton } from "@/components/admin/AdQuickControls";

export const metadata = { title: "Kelola Iklan & Mitra Brand — Admin" };

export default async function AdminIklanPage({ searchParams }) {
  const { data: ads, tableMissing } = await getAdminAdsList();

  const activeCount = ads.filter((a) => a.is_active).length;
  const totalClicks = ads.reduce((sum, a) => sum + (Number(a.click_count) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Iklan &amp; Kemitraan Brand
          </h1>
          <p className="mt-1 text-sm text-stone">
            Kelola penempatan brand partner secara elegan, transparan, dan tidak mengganggu kenyamanan pembaca.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/kebijakan-iklan"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-card border border-cream-line bg-brand-surfaceLowest px-4 py-2.5 text-xs font-semibold text-ink hover:border-gold"
          >
            Kebijakan Iklan <ExternalLink size={13} />
          </Link>
          <Link
            href="/admin/iklan/baru"
            className="inline-flex items-center gap-2 rounded-card bg-ink px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-cream transition hover:bg-gold hover:text-ink"
          >
            <Plus size={15} /> Tambah Mitra / Iklan
          </Link>
        </div>
      </div>

      {searchParams?.saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> Data iklan mitra brand berhasil disimpan.
        </div>
      )}

      {tableMissing && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="mb-1.5 flex items-center gap-2 font-bold">
            <AlertTriangle size={15} />
            Tabel Database <code>brand_ads</code> Belum Dijalankan
          </div>
          <p>
            Agar fitur iklan &amp; mitra brand dapat menyimpan data secara permanen, jalankan file migrasi{" "}
            <code>supabase/migrations/20261220_brand_ads.sql</code> di SQL Editor Supabase Anda.
          </p>
        </div>
      )}

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-card border border-cream-line bg-brand-surfaceLowest p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone">
            <Megaphone size={14} className="text-gold-deep" />
            Total Kampanye
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{ads.length}</p>
        </div>
        <div className="rounded-card border border-cream-line bg-brand-surfaceLowest p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-stone">
            Aktif Tayang
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {activeCount}
          </p>
        </div>
        <div className="col-span-2 rounded-card border border-cream-line bg-brand-surfaceLowest p-4 sm:col-span-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone">
            <MousePointerClick size={14} className="text-gold-deep" />
            Total Klik Mitra
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            {totalClicks.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      {/* Daftar Iklan */}
      {ads.length === 0 ? (
        <div className="rounded-card border border-cream-line bg-brand-surfaceLowest p-8 text-center text-sm text-stone">
          Belum ada mitra brand atau iklan terdaftar. Klik &ldquo;Tambah Mitra / Iklan&rdquo; untuk memulai.
        </div>
      ) : (
        <div className="overflow-hidden rounded-card border border-cream-line bg-brand-surfaceLowest">
          <ul className="divide-y divide-cream-line">
            {ads.map((ad) => {
              const slot = getPlacementMeta(ad.placement);
              return (
                <li
                  key={ad.id}
                  className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    {ad.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={ad.image_url}
                        alt={ad.brand_name}
                        className="h-16 w-24 shrink-0 rounded-xl border border-cream-line object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-cream-line text-stone-light">
                        <Megaphone size={18} />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-brand-primary/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                          {ad.badge_label || "Mitra Brand"}
                        </span>
                        <span className="text-xs font-bold text-ink">{ad.brand_name}</span>
                        <span className="rounded-full border border-cream-line px-2 py-0.5 text-[10px] font-semibold text-stone">
                          Slot: {slot.label}
                        </span>
                      </div>

                      <p className="mt-1 font-display text-base font-bold text-ink">
                        {ad.title}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone">
                        <span>Prioritas: {ad.priority ?? 0}</span>
                        <span>{(ad.click_count || 0).toLocaleString("id-ID")} klik</span>
                        {(ad.start_date || ad.end_date) && (
                          <span>
                            Periode: {ad.start_date || "Sekarang"} s/d {ad.end_date || "Seterusnya"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <ToggleAdStatusButton id={ad.id} isActive={ad.is_active} />
                    <Link
                      href={`/admin/iklan/${ad.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink transition hover:text-gold-deep"
                    >
                      <Pencil size={13} /> Edit
                    </Link>
                    <DeleteAdButton id={ad.id} brandName={ad.brand_name} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
