import Link from "next/link";
import {
  Newspaper,
  BookCopy,
  PlusCircle,
  CheckCircle2,
  FileEdit,
  Download,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { getPressDashboardData } from "@/lib/press/pressData";
import { formatDate } from "@/lib/format";
import PressNav, { PressMigrationNotice } from "@/components/admin/press/PressNav";

export const metadata = { title: "KEMUT PRESS Studio — Overview" };

export default async function KemutPressOverviewPage() {
  const { migrationRequired, stats, recentPublications, recentExports } =
    await getPressDashboardData();

  return (
    <div>
      <PressNav
        title="KEMUT PRESS — Studio Penerbitan Surat Kabar"
        subtitle="Ubah artikel KEMUTNEWS menjadi publikasi koran modern (Mode A: Artikel Tunggal & Mode B: Edisi Multi-Artikel) siap cetak A4/A3 maupun poster media sosial."
        actionSlot={
          <>
            <Link
              href="/admin/kemut-press/create?mode=single"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer"
            >
              <PlusCircle size={14} /> Buat Koran Artikel
            </Link>
            <Link
              href="/admin/kemut-press/create?mode=edition"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition hover:border-gold"
            >
              <BookCopy size={14} /> Buat Edisi Baru
            </Link>
          </>
        }
      />

      {migrationRequired && <PressMigrationNotice />}

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone">
            <Newspaper size={14} className="text-brand-primary" /> Koran Artikel
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{stats.totalSingle}</p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone">
            <BookCopy size={14} className="text-brand-primary" /> Edisi Koran
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{stats.totalEditions}</p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone">
            <CheckCircle2 size={14} className="text-emerald-600" /> Terbit
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{stats.publishedCount}</p>
        </div>
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone">
            <FileEdit size={14} className="text-amber-600" /> Draf
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{stats.draftCount}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm lg:col-span-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-stone">
            <Download size={14} className="text-brand-primary" /> Total Ekspor
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-ink">{stats.totalExports}</p>
        </div>
      </div>

      {/* Mode Cards + Recent Work */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Publikasi Terbaru</h2>
            <Link
              href="/admin/kemut-press/newspapers"
              className="text-xs font-bold text-brand-primary hover:underline"
            >
              Lihat Semua →
            </Link>
          </div>

          {recentPublications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cream-line p-6 text-center text-xs text-stone">
              Belum ada publikasi surat kabar. Mulai dari tombol{" "}
              <Link href="/admin/kemut-press/create" className="font-bold text-brand-primary underline">
                Create Newspaper
              </Link>
              .
            </div>
          ) : (
            <ul className="divide-y divide-cream-line">
              {recentPublications.map((pub) => (
                <li key={pub.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-brand-primary">
                        {pub.mode === "edition" ? "Edisi" : "Artikel Tunggal"}
                      </span>
                      <span className="text-stone">· {pub.paper_size}</span>
                      <span className="text-stone">· {pub.status}</span>
                    </div>
                    <Link
                      href={`/admin/kemut-press/editor/${pub.id}`}
                      className="mt-0.5 block truncate font-headline text-sm font-bold text-ink hover:text-brand-primary"
                    >
                      {pub.edition_title || pub.title}
                    </Link>
                  </div>
                  <Link
                    href={`/admin/kemut-press/editor/${pub.id}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cream-line px-3 py-1.5 text-[11px] font-bold text-ink hover:border-brand-primary"
                  >
                    Buka Studio <ArrowRight size={12} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Riwayat Ekspor Terakhir</h2>
            <Link
              href="/admin/kemut-press/exports"
              className="text-xs font-bold text-brand-primary hover:underline"
            >
              Semua Riwayat →
            </Link>
          </div>

          {recentExports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cream-line p-6 text-center text-xs text-stone">
              Belum ada ekspor PDF atau gambar media sosial. Ekspor dari halaman Studio Editor akan otomatis tercatat di sini.
            </div>
          ) : (
            <ul className="divide-y divide-cream-line">
              {recentExports.map((exp) => (
                <li key={exp.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <span className="rounded bg-brand-surfaceLow px-2 py-0.5 text-[10px] font-bold uppercase text-brand-primary">
                      {exp.format}
                    </span>
                    <p className="mt-1 truncate text-xs font-bold text-ink">
                      {exp.publication_title}
                    </p>
                    <p className="text-[11px] text-stone">
                      {exp.paper_size || "-"} · {exp.page_count} hal · {formatDate(exp.created_at)}
                    </p>
                  </div>
                  {exp.storage_url && (
                    <a
                      href={exp.storage_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-surfaceLow px-3 py-1.5 text-[11px] font-bold text-brand-primary hover:bg-brand-primary hover:text-white"
                    >
                      Unduh <Download size={12} />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Studio Highlights */}
      <div className="mt-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-night p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-brand-onPrimaryContainer">
              <Sparkles size={12} /> Adaptive Editorial Engine
            </div>
            <h3 className="font-headline text-lg font-bold">
              Satu Artikel atau Multi-Artikel Menjadi Koran Siap Cetak &amp; Sosial Media
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-white/70">
              KEMUT PRESS menganalisis panjang judul, jumlah kata, foto, dan kutipan asli artikel tanpa pernah mengubah teks asli atau merusak data CMS Anda.
            </p>
          </div>
          <Link
            href="/admin/kemut-press/create"
            className="rounded-full bg-brand-primary px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer"
          >
            Mulai Terbitan →
          </Link>
        </div>
      </div>
    </div>
  );
}
