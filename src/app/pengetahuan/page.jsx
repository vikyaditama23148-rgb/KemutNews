import Link from "next/link";
import { BookOpen, Compass, Layers, ArrowRight } from "lucide-react";
import {
  getArticlesByDivision,
  getPublicTopics,
  getPublicEntities,
} from "@/lib/data";
import { KNOWLEDGE_DOMAINS, getEntityTypeLabel } from "@/lib/editorial/ecosystemConfig";
import NewsCard from "@/components/NewsCard";
import RevealOnScroll from "@/components/RevealOnScroll";

export const metadata = {
  title: "KEMUT Knowledge Center — Pusat Pengetahuan & Dokumentasi",
  description:
    "Pusat dokumentasi pengetahuan KEMUTNEWS: Ensiklopedia Madura, Sejarah Indonesia, Kebudayaan Nusantara, Pendidikan, Teknologi Digital, Sains, dan Panduan Terverifikasi.",
};

export default async function KnowledgeCenterPage() {
  const [articles, topics, entities] = await Promise.all([
    getArticlesByDivision("knowledge", 24),
    getPublicTopics(),
    getPublicEntities(),
  ]);

  const knowledgeTopics = topics.filter((t) => t.division === "knowledge" || t.division === "feature");

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Knowledge Center</span>
      </nav>

      {/* Hero Knowledge Center */}
      <header className="mb-10 rounded-3xl border border-brand-outlineVariant/30 bg-brand-night p-7 text-white shadow-xl md:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-primary/20 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-brand-onPrimaryContainer">
          <BookOpen size={13} /> KEMUT Knowledge Center
        </div>
        <h1 className="mt-3 max-w-3xl font-headline text-3xl font-black leading-tight md:text-4xl">
          Pusat Pengetahuan, Dokumentasi Sejarah, Budaya &amp; Referensi Terverifikasi
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">
          Berbeda dari berita harian langsung, KEMUT Knowledge Center menghimpun artikel referensi mendalam, ensiklopedia daerah, dokumentasi budaya Nusantara, panduan pendidikan, dan literasi teknologi berbasis sumber primer.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold">
          <Link href="/topik" className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-5 py-2.5 text-white hover:bg-brand-primaryContainer">
            Jelajahi Topik Utama <ArrowRight size={13} />
          </Link>
          <Link href="/entitas" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-white hover:bg-white/10">
            Indeks Entitas Pengetahuan
          </Link>
          <Link href="/cek-fakta" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-white/80 hover:bg-white/10">
            Standar Verifikasi Sumber
          </Link>
        </div>
      </header>

      {/* 10 Domain Knowledge */}
      <section className="mb-12">
        <RevealOnScroll variant="fade-up">
          <div className="mb-5 flex items-center justify-between border-b border-brand-outlineVariant/40 pb-3">
            <h2 className="flex items-center gap-2 font-headline text-xl font-bold text-brand-ink">
              <Compass size={18} className="text-brand-primary" /> Bidang Pengetahuan
            </h2>
            <span className="text-xs font-semibold text-brand-secondary">10 Fokus Dokumentasi</span>
          </div>
        </RevealOnScroll>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {KNOWLEDGE_DOMAINS.map((dom, idx) => (
            <RevealOnScroll key={dom.slug} variant="stagger" delay={(idx % 5) * 75} className="h-full">
              <Link
                href={`/cari?q=${encodeURIComponent(dom.name)}`}
                className="group block h-full rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-4 shadow-sm transition hover:border-brand-primary/40"
              >
                <h3 className="font-headline text-sm font-bold text-brand-ink group-hover:text-brand-primary">
                  {dom.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-brand-secondary">{dom.summary}</p>
              </Link>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {/* Topic Clusters */}
      {knowledgeTopics.length > 0 && (
        <section className="mb-12">
          <RevealOnScroll variant="fade-up">
            <div className="mb-5 flex items-center justify-between border-b border-brand-outlineVariant/40 pb-3">
              <h2 className="flex items-center gap-2 font-headline text-xl font-bold text-brand-ink">
                <Layers size={18} className="text-brand-primary" /> Klaster Topik Terstruktur
              </h2>
              <Link href="/topik" className="text-xs font-bold text-brand-primary hover:underline">
                Lihat Semua Topik →
              </Link>
            </div>
          </RevealOnScroll>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {knowledgeTopics.map((topic, idx) => (
              <RevealOnScroll key={topic.slug} variant="stagger" delay={(idx % 3) * 90} className="h-full">
                <Link
                  href={`/topik/${topic.slug}`}
                  className="block h-full rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-5 shadow-sm transition hover:border-brand-primary/40"
                >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-headline text-base font-bold text-brand-ink">{topic.name}</h3>
                  <span className="rounded-full bg-brand-surfaceLow px-2.5 py-0.5 text-[10px] font-bold text-brand-primary">
                    {topic.articleCount} Artikel
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-brand-secondary">{topic.description}</p>
                {topic.subtopics?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {topic.subtopics.slice(0, 4).map((sub) => (
                      <span key={sub} className="rounded-full bg-brand-surfaceLow px-2 py-0.5 text-[10px] font-medium text-brand-secondary">
                        {sub}
                      </span>
                    ))}
                  </div>
                )}
                </Link>
              </RevealOnScroll>
            ))}
          </div>
        </section>
      )}

      {/* Artikel Knowledge Center */}
      <section className="mb-12">
        <RevealOnScroll variant="fade-up">
          <div className="mb-5 flex items-center justify-between border-b border-brand-outlineVariant/40 pb-3">
            <h2 className="font-headline text-xl font-bold text-brand-ink">
              Artikel Referensi, Dokumentasi &amp; Explainer
            </h2>
            <span className="text-xs font-semibold text-brand-secondary">{articles.length} Artikel</span>
          </div>
        </RevealOnScroll>

        {articles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-brand-outlineVariant/50 bg-brand-surfaceLowest p-8 text-center text-sm text-brand-secondary">
            Belum ada artikel yang ditandai dalam divisi Knowledge Center. Editor dapat memilih divisi <strong>KEMUT Knowledge Center</strong> saat menyusun artikel baru.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, idx) => (
              <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 3) * 95}>
                <NewsCard article={article} />
              </RevealOnScroll>
            ))}
          </div>
        )}
      </section>

      {/* Entities Quick Links */}
      {entities.length > 0 && (
        <RevealOnScroll variant="scale">
          <section className="rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLow p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-brand-ink">Entitas Terkait</h2>
            <Link href="/entitas" className="text-xs font-bold text-brand-primary hover:underline">
              Semua Entitas →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {entities.map((ent) => (
              <Link
                key={ent.slug}
                href={`/entitas/${ent.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-brand-outlineVariant/40 bg-brand-surfaceLowest px-3.5 py-1.5 text-xs font-semibold text-brand-ink hover:border-brand-primary hover:text-brand-primary"
              >
                <span>{ent.name}</span>
                <span className="text-[10px] text-brand-secondary">({getEntityTypeLabel(ent.entity_type)})</span>
              </Link>
            ))}
          </div>
          </section>
        </RevealOnScroll>
      )}
    </div>
  );
}
