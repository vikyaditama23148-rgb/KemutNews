import Link from "next/link";
import { Download, History, ArrowRight } from "lucide-react";
import { getPressExports } from "@/lib/press/pressData";
import { formatDate } from "@/lib/format";
import PressNav, { PressMigrationNotice } from "@/components/admin/press/PressNav";

export const metadata = { title: "Export History — KEMUT PRESS" };

const FORMAT_LABELS = {
  print_pdf: "Print PDF (Cetak)",
  digital_pdf: "Digital PDF (WhatsApp/Web)",
  ig_feed: "Instagram Feed (4:5)",
  ig_square: "Instagram Square (1:1)",
  ig_story: "IG Story / WA Status (9:16)",
  fb_landscape: "Facebook Landscape",
  fb_portrait: "Facebook Portrait",
  page_image: "Gambar Halaman PNG",
};

export default async function KemutPressExportsPage() {
  const { data: exports, migrationRequired } = await getPressExports(80);

  return (
    <div>
      <PressNav
        title="Export History — Riwayat PDF & Gambar Sosial Media"
        subtitle="Catatan seluruh berkas PDF dan materi promosi media sosial yang telah dibuat melalui Studio Editor KEMUT PRESS."
      />

      {migrationRequired && <PressMigrationNotice />}

      {exports.length === 0 ? (
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-10 text-center">
          <History size={28} className="mx-auto text-stone" />
          <p className="mt-3 text-sm font-semibold text-ink">Belum ada riwayat ekspor.</p>
          <p className="mt-1 text-xs text-stone">
            Buka publikasi di Studio Editor lalu jalankan ekspor Print PDF, Digital PDF, atau gambar Instagram/Facebook.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-cream-line bg-brand-surfaceLowest shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-cream-line bg-cream-soft text-left text-xs font-semibold uppercase tracking-wide text-stone">
                <th className="px-5 py-3">Publikasi &amp; Berkas</th>
                <th className="px-5 py-3">Format</th>
                <th className="hidden px-5 py-3 md:table-cell">Ukuran / Halaman</th>
                <th className="hidden px-5 py-3 md:table-cell">Tanggal</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {exports.map((exp) => (
                <tr key={exp.id} className="border-b border-cream-line last:border-0">
                  <td className="px-5 py-3">
                    <p className="font-headline font-bold text-ink">{exp.publication_title}</p>
                    <p className="text-[11px] font-mono text-stone">
                      {exp.file_name}
                      {exp.file_size_bytes ? ` (${Math.max(1, Math.round(exp.file_size_bytes / 1024))} KB)` : ""}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-primary">
                      {FORMAT_LABELS[exp.format] || exp.format}
                    </span>
                  </td>
                  <td className="hidden px-5 py-3 text-xs text-stone md:table-cell">
                    {exp.paper_size || "-"} · {exp.page_count} hal
                  </td>
                  <td className="hidden px-5 py-3 text-xs text-stone md:table-cell">
                    {formatDate(exp.created_at)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {exp.storage_url && (
                        <a
                          href={exp.storage_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-primaryContainer"
                        >
                          <Download size={12} /> Unduh
                        </a>
                      )}
                      {exp.publication_id && (
                        <Link
                          href={`/admin/kemut-press/editor/${exp.publication_id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-cream-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand-primary"
                        >
                          Studio <ArrowRight size={12} />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
