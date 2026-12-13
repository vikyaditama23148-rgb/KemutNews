import Link from "next/link";
import { getAdminArticles } from "@/lib/admin/data";
import { EDITORIAL_STATUSES } from "@/lib/editorial/templates";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Alur Editorial & Kalender Publikasi" };

export default async function AdminEditorialWorkflowPage() {
  const articles = await getAdminArticles();

  const grouped = EDITORIAL_STATUSES.map((st) => ({
    ...st,
    items: articles.filter((a) => (a.editorial_status || "published") === st.id),
  }));

  const scheduled = articles.filter((a) => a.editorial_status === "scheduled" && a.scheduled_at);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Alur Editorial &amp; Jadwal Publikasi
        </h1>
        <p className="mt-1 text-sm text-stone">
          Pantau seluruh naskah dari tahap Draft, Review, Revisi, Persetujuan, Terjadwal, hingga Terbit.
        </p>
      </div>

      {/* Pipeline Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {grouped.map((g) => (
          <div key={g.id} className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${g.color}`}>
              {g.label}
            </span>
            <p className="mt-3 font-display text-2xl font-bold text-ink">{g.items.length}</p>
          </div>
        ))}
      </div>

      {/* Scheduled Publications */}
      {scheduled.length > 0 && (
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Kalender Terjadwal</h2>
          <div className="space-y-2.5">
            {scheduled.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-4 rounded-xl bg-cream-soft p-3.5 text-sm">
                <div>
                  <p className="font-bold text-ink">{a.title}</p>
                  <p className="text-xs text-stone">
                    Jadwal: {new Date(a.scheduled_at).toLocaleString("id-ID")} · {a.authors?.name || "Redaksi"}
                  </p>
                </div>
                <Link href={`/admin/artikel/${a.id}`} className="text-xs font-semibold text-gold-deep hover:underline">
                  Kelola →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Columns */}
      <div className="grid gap-5 lg:grid-cols-2">
        {grouped.map((g) => (
          <div key={g.id} className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
            <div className="mb-3 flex items-center justify-between border-b border-cream-line pb-2.5">
              <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${g.color}`}>
                {g.label}
              </span>
              <span className="text-xs font-semibold text-stone">{g.items.length} artikel</span>
            </div>
            {g.items.length === 0 ? (
              <p className="py-4 text-center text-xs text-stone-light">Tidak ada naskah pada tahap ini.</p>
            ) : (
              <ul className="divide-y divide-cream-line">
                {g.items.slice(0, 8).map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <Link href={`/admin/artikel/${a.id}`} className="block truncate text-sm font-semibold text-ink hover:text-gold-deep">
                        {a.title}
                      </Link>
                      <p className="text-[11px] text-stone">
                        {a.categories?.name || "Tanpa kategori"} · {formatDate(a.published_at)}
                      </p>
                    </div>
                    <Link
                      href={`/admin/artikel/${a.id}`}
                      className="shrink-0 rounded-full border border-cream-line px-3 py-1 text-[11px] font-semibold text-ink hover:border-gold"
                    >
                      Buka
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
