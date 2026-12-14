import Link from "next/link";
import { Network } from "lucide-react";
import { getPublicEntities } from "@/lib/data";
import { getEntityTypeLabel } from "@/lib/editorial/ecosystemConfig";

export const metadata = {
  title: "Indeks Entitas Pengetahuan",
  description:
    "Basis entitas tokoh, organisasi, lokasi, institusi, peristiwa, dan warisan budaya yang terhubung dengan arsip KEMUTNEWS.",
};

export default async function EntitiesDirectoryPage() {
  const entities = await getPublicEntities();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Entitas Pengetahuan</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Network size={14} /> Knowledge Graph KEMUTNEWS
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black text-brand-ink md:text-4xl">
          Entitas Pengetahuan &amp; Referensi
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-secondary">
          Menghubungkan tokoh, organisasi, lokasi, institusi, dan konsep penting lintas liputan berita maupun dokumentasi pengetahuan.
        </p>
      </header>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {entities.map((ent) => (
          <Link
            key={ent.slug}
            href={`/entitas/${ent.slug}`}
            className="group rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm transition hover:border-brand-primary/40"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-primary">
                {getEntityTypeLabel(ent.entity_type)}
              </span>
              <span className="text-xs font-semibold text-brand-secondary">
                {ent.articleCount} Artikel
              </span>
            </div>
            <h2 className="mt-3 font-headline text-xl font-bold text-brand-ink group-hover:text-brand-primary">
              {ent.name}
            </h2>
            {ent.summary && (
              <p className="mt-2 text-xs leading-relaxed text-brand-secondary">{ent.summary}</p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
