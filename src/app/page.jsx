import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import HomeProfileSection from "@/components/HomeProfileSection";
import HeroNews from "@/components/HeroNews";
import LatestEditorialSection from "@/components/LatestEditorialSection";
import CategoryDigestGrid from "@/components/CategoryDigestGrid";
import EditorialSidebar from "@/components/EditorialSidebar";
import EditorialSpotlightBand from "@/components/EditorialSpotlightBand";
import CommunitySpotlight from "@/components/CommunitySpotlight";
import TokohSection from "@/components/TokohSection";
import GallerySection from "@/components/GallerySection";
import VideoSection from "@/components/VideoSection";
import AgendaSection from "@/components/AgendaSection";
import NewsletterCTA from "@/components/NewsletterCTA";
import SponsoredBrandSlot from "@/components/SponsoredBrandSlot";
import RevealOnScroll from "@/components/RevealOnScroll";
import { pickAdForSlot } from "@/lib/adsConfig";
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
  getCategories,
  getArticlesByCategory,
  getTokohList,
  getGalleryItems,
  getVideos,
  getAgendaItems,
  getPublicTopics,
  getActiveAds,
} from "@/lib/data";

function dedupeArticles(list = []) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (item?.slug && !seen.has(item.slug)) {
      seen.add(item.slug);
      out.push(item);
    }
  }
  return out;
}

export default async function HomePage() {
  const [
    { featured, supporting, latest, mostRead },
    categories,
    kegiatan,
    tokoh,
    gallery,
    videos,
    agenda,
    topics,
    activeAds,
  ] = await Promise.all([
    getHomepageFeed(),
    getCategories(),
    getArticlesByCategory("kegiatan"),
    getTokohList(),
    getGalleryItems(),
    getVideos(),
    getAgendaItems(),
    getPublicTopics(),
    getActiveAds(),
  ]);

  const inlineAd = pickAdForSlot(activeAds, "homepage_inline");

  const safeLatest = Array.isArray(latest) ? latest : [];
  const safeSupporting = Array.isArray(supporting) ? supporting : [];
  const safeKegiatan = Array.isArray(kegiatan) ? kegiatan : [];

  const latestFeed =
    safeLatest.length > 5 && featured?.slug
      ? safeLatest.filter((a) => a.slug !== featured.slug)
      : safeLatest;

  const mergedDigestArticles = dedupeArticles([
    ...safeLatest,
    ...safeKegiatan,
    ...safeSupporting,
  ]);

  const sidebarPicks = dedupeArticles([...safeSupporting, ...safeLatest]);

  const spotlightPool = dedupeArticles([
    ...safeLatest.filter(
      (a) =>
        a.category?.slug === "cerita" ||
        a.category?.slug === "opini" ||
        a.category?.slug === "romansa"
    ),
    ...safeKegiatan,
    ...safeLatest,
  ]);

  const spotlight =
    safeLatest.find((a) => a.category?.slug === "cerita") ||
    safeLatest[1] ||
    featured;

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

      {/* BAGIAN UTAMA PORTAL BERITA (GRID 2:1 + SIDEBAR REDAKSI) */}
      <section
        id="pemberitaan"
        className="scroll-mt-24 bg-brand-surfaceLow/45 py-10 md:py-12 dark:bg-brand-surfaceLowest"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Kolom Kiri Utama (8/12) */}
            <div className="flex min-w-0 flex-col gap-8 lg:col-span-8">
              <HeroNews
                featured={featured}
                supporting={safeSupporting}
                latest={safeLatest}
              />

              <RevealOnScroll delay={80}>
                <LatestEditorialSection articles={latestFeed} />
              </RevealOnScroll>

              <CategoryDigestGrid
                articles={mergedDigestArticles}
                categories={categories}
              />
            </div>

            {/* Kolom Kanan Sidebar Editorial (4/12) */}
            <EditorialSidebar
              picks={sidebarPicks}
              mostRead={mostRead}
              topics={topics}
              ads={activeAds}
            />
          </div>
        </div>
      </section>

      {/* SLOT MITRA BRAND RAMPING (NON-INTRUSIF) */}
      <RevealOnScroll delay={60}>
        <SponsoredBrandSlot ad={inlineAd} variant="inline" />
      </RevealOnScroll>

      {/* BAND SOROTAN KHUSUS KEMUT (DARK SPOTLIGHT) */}
      <RevealOnScroll delay={80}>
        <EditorialSpotlightBand articles={spotlightPool} />
      </RevealOnScroll>

      {/* DOKUMENTASI, TOKOH, GALERI, VIDEO & AGENDA */}
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <RevealOnScroll delay={60}>
          <CommunitySpotlight article={spotlight} />
        </RevealOnScroll>
        <RevealOnScroll delay={80}>
          <TokohSection tokoh={tokoh} />
        </RevealOnScroll>
        <RevealOnScroll delay={80}>
          <GallerySection items={gallery} />
        </RevealOnScroll>
        <RevealOnScroll delay={80}>
          <VideoSection videos={videos} />
        </RevealOnScroll>
        <RevealOnScroll delay={80}>
          <AgendaSection items={agenda} />
        </RevealOnScroll>
      </div>

      {/* KEMUT Knowledge Center & Klaster Topik */}
      {topics.length > 0 && (
        <section className="border-t border-brand-outlineVariant/30 bg-brand-surfaceLow/70 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealOnScroll>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-brand-primary">
                    KNOWLEDGE CENTER &amp; TOPIK UTAMA
                  </p>
                  <h2 className="mt-1 font-headline text-2xl font-extrabold text-brand-ink">
                    Pusat Pengetahuan &amp; Klaster Informasi
                  </h2>
                </div>
                <div className="flex gap-3 text-xs font-bold">
                  <Link href="/pengetahuan" className="text-brand-primary hover:underline">
                    Buka Knowledge Center →
                  </Link>
                  <Link href="/opini" className="text-brand-secondary hover:text-brand-primary">
                    Kanal Opini →
                  </Link>
                </div>
              </div>
            </RevealOnScroll>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {topics.slice(0, 4).map((t, idx) => (
                <RevealOnScroll key={t.slug} delay={idx * 90}>
                  <Link
                    href={`/topik/${t.slug}`}
                    className="group block h-full rounded-2xl border border-brand-outlineVariant/35 bg-brand-surfaceLowest p-5 shadow-sm transition hover:border-brand-primary/40"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                      Topik · {t.articleCount} Artikel
                    </span>
                    <h3 className="mt-1.5 font-headline text-base font-bold text-brand-ink group-hover:text-brand-primary">
                      {t.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-secondary">
                      {t.description}
                    </p>
                  </Link>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Kolaborasi / Kirim Kabar */}
      <RevealOnScroll delay={80}>
        <section className="px-4 py-12 sm:px-6 lg:px-8">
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
      </RevealOnScroll>

      <RevealOnScroll delay={80}>
        <NewsletterCTA />
      </RevealOnScroll>
    </>
  );
}
