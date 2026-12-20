import Link from "next/link";
import { Layers, ArrowRight } from "lucide-react";
import { getPublicTopics } from "@/lib/data";
import { getDivisionMeta } from "@/lib/editorial/ecosystemConfig";
import RevealOnScroll from "@/components/RevealOnScroll";

export const metadata = {
  title: "Topik Utama & Klaster Pengetahuan",
  description:
    "Peta topik utama KEMUTNEWS yang menghubungkan berita aktual, pengetahuan, subtopik, dan arsip artikel secara tematik.",
};

export default async function TopicsDirectoryPage() {
  const topics = await getPublicTopics();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Topik Utama</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Layers size={14} /> Topic Cluster Directory
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black leading-tight text-brand-ink md:text-4xl">
          Klaster Topik KEMUTNEWS
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-secondary">
          Telusuri kumpulan artikel terstruktur berdasarkan topik besar, subtopik, dan keterkaitan pembahasan.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        {topics.map((topic, idx) => {
          const divMeta = getDivisionMeta(topic.division);
          return (
            <RevealOnScroll key={topic.slug} variant="stagger" delay={(idx % 2) * 95} className="h-full">
              <Link
                href={`/topik/${topic.slug}`}
                className="group flex h-full flex-col justify-between rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm transition hover:border-brand-primary/40"
              >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                    {divMeta.shortLabel}
                  </span>
                  <span className="text-xs font-semibold text-brand-secondary">
                    {topic.articleCount} Artikel Terhubung
                  </span>
                </div>
                <h2 className="font-headline text-xl font-bold text-brand-ink group-hover:text-brand-primary">
                  {topic.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-brand-secondary">
                  {topic.description}
                </p>
                {topic.subtopics?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {topic.subtopics.map((sub) => (
                      <span key={sub} className="rounded-full bg-brand-surfaceLow px-2.5 py-1 text-[11px] font-medium text-brand-ink">
                        {sub}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="mt-5 flex items-center gap-1.5 text-xs font-bold text-brand-primary">
                Buka Halaman Topik <ArrowRight size={13} />
              </div>
              </Link>
            </RevealOnScroll>
          );
        })}
      </div>
    </div>
  );
}
