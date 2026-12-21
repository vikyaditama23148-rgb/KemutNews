import Link from "next/link";
import { PlusCircle, ArrowRight, BookCopy } from "lucide-react";
import { getPressPublications } from "@/lib/press/pressData";
import { formatDate } from "@/lib/format";
import PressNav, { PressMigrationNotice } from "@/components/admin/press/PressNav";
import { DeletePublicationButton } from "@/components/admin/press/PublicationRowActions";

export const metadata = { title: "Newspaper Editions — KEMUT PRESS" };

export default async function KemutPressEditionsPage() {
  const { data: items, migrationRequired } = await getPressPublications({
    mode: "edition",
    limit: 80,
  });

  return (
    <div>
      <PressNav
        title="Newspaper Editions (Mode B — Multi-Artikel)"
        subtitle="Kelola edisi surat kabar gabungan yang menghimpun beberapa artikel menjadi halaman muka, rubrik pendukung, dan halaman dalam."
        actionSlot={
          <Link
            href="/admin/kemut-press/create?mode=edition"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer"
          >
            <PlusCircle size={14} /> Buat Edisi Baru
          </Link>
        }
      />

      {migrationRequired && <PressMigrationNotice />}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-10 text-center">
          <BookCopy size={28} className="mx-auto text-stone" />
          <p className="mt-3 text-sm font-semibold text-ink">Belum ada edisi surat kabar.</p>
          <p className="mt-1 text-xs text-stone">
            Klik &ldquo;Buat Edisi Baru&rdquo; untuk menggabungkan beberapa berita menjadi satu edisi koran utuh.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-cream-line bg-brand-surfaceLowest shadow-sm">
          <ul className="divide-y divide-cream-line">
            {items.map((pub) => (
              <li
                key={pub.id}
                className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                    <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-brand-primary">
                      {pub.edition_number || "Edisi"}
                    </span>
                    <span className="rounded-full border border-cream-line px-2 py-0.5 text-stone">
                      {pub.paper_size} · {pub.orientation}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        pub.status === "published"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : pub.status === "archived"
                            ? "bg-slate-500/15 text-slate-600"
                            : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {pub.status === "published" ? "Diterbitkan" : pub.status === "archived" ? "Arsip" : "Draf"}
                    </span>
                  </div>
                  <Link
                    href={`/admin/kemut-press/editor/${pub.id}`}
                    className="mt-1.5 block font-headline text-base font-bold text-ink hover:text-brand-primary"
                  >
                    {pub.edition_title || pub.title}
                  </Link>
                  <p className="mt-1 text-xs text-stone">
                    {pub.volume_label} · Terbit {formatDate(pub.publication_date)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <Link
                    href={`/admin/kemut-press/editor/${pub.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-night px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-primary"
                  >
                    Edit &amp; Pratinjau <ArrowRight size={13} />
                  </Link>
                  <DeletePublicationButton id={pub.id} title={pub.edition_title || pub.title} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
