import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import HomeProfileSection from "@/components/HomeProfileSection";
import HeroNews from "@/components/HeroNews";
import NewsList from "@/components/NewsList";
import TrendingList from "@/components/TrendingList";
import CategorySection from "@/components/CategorySection";
import CommunitySpotlight from "@/components/CommunitySpotlight";
import TokohSection from "@/components/TokohSection";
import GallerySection from "@/components/GallerySection";
import VideoSection from "@/components/VideoSection";
import AgendaSection from "@/components/AgendaSection";
import NewsletterCTA from "@/components/NewsletterCTA";
import JsonLd from "@/components/JsonLd";
import {
  SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  LOGO_URL,
  SOCIAL_LINKS,
  EDITOR_IN_CHIEF,
} from "@/lib/siteConfig";

import {
  getHomepageFeed,
  getArticlesByCategory,
  getTokohList,
  getGalleryItems,
  getVideos,
  getAgendaItems,
} from "@/lib/data";

export default async function HomePage() {
  const [{ featured, supporting, latest, mostRead }, kegiatan, tokoh, gallery, videos, agenda] =
    await Promise.all([
      getHomepageFeed(),
      getArticlesByCategory("kegiatan"),
      getTokohList(),
      getGalleryItems(),
      getVideos(),
      getAgendaItems(),
    ]);

  const spotlight = latest.find((a) => a.category?.slug === "cerita") || latest[1];

  // Data terstruktur: memperjelas identitas KEMUTNEWS sebagai satu entitas media
  // bagi Google dan mesin AI (nama, logo, deskripsi, pemimpin redaksi, akun resmi).
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        logo: { "@type": "ImageObject", url: LOGO_URL, width: 512, height: 512 },
        inLanguage: SITE_LANGUAGE,
        employee: {
          "@type": "Person",
          name: EDITOR_IN_CHIEF.name,
          jobTitle: EDITOR_IN_CHIEF.role,
          url: `${SITE_URL}${EDITOR_IN_CHIEF.path}`,
        },
        ...(SOCIAL_LINKS.length ? { sameAs: SOCIAL_LINKS } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: SITE_LANGUAGE,
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/cari?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <>
      <JsonLd data={organizationJsonLd} />

      {/* BAGIAN ATAS: PROFIL KEMUTNEWS */}
      <HomeProfileSection featured={featured} />

      {/* BAGIAN BAWAH: PEMBERITAAN & DOKUMENTASI */}
      <section
        id="pemberitaan"
        className="scroll-mt-24 bg-brand-surfaceLowest py-14 md:py-16"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 sm:px-6 lg:px-8">
          <HeroNews featured={featured} supporting={supporting} />
          <NewsList articles={latest} />
        </div>
      </section>

      <TrendingList articles={mostRead} />

      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-12 sm:px-6 lg:px-8">
        <CategorySection title="Kegiatan KEMUT" articles={kegiatan} href="/kategori/kegiatan" />
        <CommunitySpotlight article={spotlight} />
        <TokohSection tokoh={tokoh} />
        <GallerySection items={gallery} />
      </div>

      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <VideoSection videos={videos} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <AgendaSection items={agenda} />
      </div>

      {/* CTA Kolaborasi / Kirim Kabar */}
      <section className="px-4 pb-14 sm:px-6 lg:px-8">
        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-3xl bg-brand-night p-8 text-white shadow-xl sm:p-12 md:flex-row md:items-center md:p-14">
          <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-brand-primary opacity-25 blur-[100px]" />
          <div className="relative z-10 max-w-lg">
            <div className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-onPrimaryContainer">
              KONTRIBUSI &amp; KOLABORASI
            </div>
            <h2 className="mb-3 font-headline text-2xl font-extrabold leading-tight sm:text-3xl md:text-4xl">
              Punya Kabar, Cerita, atau Agenda Kegiatan?
            </h2>
            <p className="text-sm leading-relaxed text-white/70">
              KEMUTNEWS terbuka untuk menerima liputan kegiatan, foto dokumentasi, dan tulisan dari
              keluarga besar KEMUT maupun masyarakat.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3.5">
            <Link
              href="/kontak"
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-primaryContainer"
            >
              Hubungi Redaksi
              <ArrowRight size={15} />
            </Link>
            <Link
              href="/agenda"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 text-sm font-semibold text-white transition hover:border-white hover:bg-white/5"
            >
              <Calendar size={15} />
              Lihat Agenda
            </Link>
          </div>
        </div>
      </section>

      <NewsletterCTA />
    </>
  );
}
