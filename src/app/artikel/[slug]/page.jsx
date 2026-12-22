import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChevronRight,
  Clock,
  Calendar,
  ArrowRight,
  Quote,
  MessageCircle,
  TrendingUp,
  BookOpen,
  History,
  Users,
} from "lucide-react";
import {
  getArticleBySlug,
  getRelatedArticles,
  getHomepageFeed,
  getApprovedComments,
  getReactionCounts,
  getActiveAds,
} from "@/lib/data";
import { formatDate, formatDateLong, formatReadingTime } from "@/lib/format";
import { extractArticleHeadings } from "@/lib/headings";
import { extractArticleHeadingsFromBlocks } from "@/lib/editorial/articleCodec";
import { sanitizeUrl } from "@/lib/editorial/blockSchema";
import { buildNewsreaderScript } from "@/lib/audio/newsreaderScript";
import { getDivisionMeta, getArticleTypeMeta } from "@/lib/editorial/ecosystemConfig";
import { slugifyText } from "@/lib/editorial/ecosystemConfig";
import ShareBar from "@/components/ShareBar";
import CommentForm from "@/components/CommentForm";
import CommentList from "@/components/CommentList";
import ViewTracker from "@/components/ViewTracker";
import LiveViewCount from "@/components/LiveViewCount";
import ArticleReactions from "@/components/ArticleReactions";
import ArticleBody from "@/components/ArticleBody";
import BlockRenderer from "@/components/editorial/BlockRenderer";
import ArticleToc from "@/components/ArticleToc";
import SidebarNewsletter from "@/components/SidebarNewsletter";
import SponsoredBrandSlot from "@/components/SponsoredBrandSlot";
import ArticleAudioPlayer from "@/components/ArticleAudioPlayer";
import RevealOnScroll from "@/components/RevealOnScroll";
import { pickAdForSlot } from "@/lib/adsConfig";
import JsonLd from "@/components/JsonLd";
import VerifiedName, { isVerifiedAuthor } from "@/components/VerifiedBadge";
import { SITE_URL, SITE_NAME, LOGO_URL, SITE_LANGUAGE, EDITOR_IN_CHIEF } from "@/lib/siteConfig";

export async function generateMetadata({ params }) {
  const article = await getArticleBySlug(params.slug);
  if (!article) return {};

  const url = `/artikel/${article.slug}`;
  const seoTitle = article.seo_title || article.title;
  const metaDesc = article.meta_description || article.excerpt;
  const canonical = article.canonical_url || url;
  const isNoIndex = String(article.robots_directive || "").includes("noindex");
  const currentLang = article.language === "en" ? "en" : "id";
  const hasVerifiedTranslation =
    Boolean(article.translation_slug?.trim()) && Boolean(article.translation_lang?.trim());

  const alternates = {
    canonical,
    ...(hasVerifiedTranslation
      ? {
          languages: {
            [currentLang]: url,
            [article.translation_lang]: `/artikel/${article.translation_slug.trim()}`,
          },
        }
      : {}),
  };

  return {
    title: seoTitle,
    description: metaDesc,
    alternates,
    ...(isNoIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: seoTitle,
      description: metaDesc,
      url,
      locale: currentLang === "en" ? "en_US" : "id_ID",
      type: "article",
      publishedTime: article.published_at,
      ...(article.updated_at ? { modifiedTime: article.updated_at } : {}),
      authors: [
        article.author?.name,
        ...(Array.isArray(article.collaborators) ? article.collaborators.map((c) => c.name) : []),
      ].filter(Boolean),
      tags: Array.isArray(article.tags) && article.tags.length > 0 ? article.tags : undefined,
      images: article.cover_image_url ? [{ url: article.cover_image_url }] : undefined,
      siteName: "KEMUTNEWS",
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: metaDesc,
      images: article.cover_image_url ? [article.cover_image_url] : undefined,
    },
  };
}

export default async function ArticlePage({ params }) {
  const article = await getArticleBySlug(params.slug);
  if (!article) notFound();

  const [related, { mostRead }, comments, reactionCounts, activeAds] = await Promise.all([
    getRelatedArticles(article.category?.slug, article.slug, 3),
    getHomepageFeed(),
    getApprovedComments(article.slug),
    getReactionCounts(article.slug),
    getActiveAds(),
  ]);

  const articleSidebarAd = pickAdForSlot(activeAds, "article_sidebar");
  const articleBottomAd = pickAdForSlot(activeAds, "article_bottom");

  // Data terstruktur NewsArticle + BreadcrumbList: memberi tahu Google & mesin AI
  // dengan pasti bahwa ini artikel berita — judul, tanggal terbit, penulis, gambar,
  // dan penerbitnya — tanpa harus menebak dari teks halaman.
  const articleUrl = `${SITE_URL}/artikel/${article.slug}`;
  const authorName = article.author?.name || "Redaksi KEMUTNEWS";
  const authorRole = article.author?.role || "Penulis Eksternal";
  const isEditorialAuthor = Boolean(article.author?.isEditorialTeam);
  const authorAffiliation = article.author?.affiliation || "";
  const authorHref = isVerifiedAuthor(authorName)
    ? EDITOR_IN_CHIEF.path
    : article.author?.profileHref || (article.author?.name ? `/penulis/${slugifyText(authorName)}` : null);
  const divisionMeta = getDivisionMeta(article.division);
  const articleTypeMeta = getArticleTypeMeta(article.article_type);
  const isOpinionArticle =
    article.division === "opinion" || ["opinion", "editorial"].includes(article.article_type);
  const isKnowledgeArticle =
    article.division === "knowledge" ||
    ["explainer", "reference_article", "biography", "historical_documentation", "tutorial"].includes(
      article.article_type
    );
  const topicSlugs = Array.isArray(article.topic_slugs) ? article.topic_slugs : [];
  const entitySlugs = Array.isArray(article.entity_slugs) ? article.entity_slugs : [];
  const collaborators = Array.isArray(article.collaborators) ? article.collaborators : [];
  const getInitials = (nameStr) =>
    String(nameStr || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  const authorInitials = getInitials(authorName);

  const jsonLdAuthors = [];
  if (article.author?.name) {
    jsonLdAuthors.push({
      "@type": "Person",
      name: article.author.name,
      ...(authorRole ? { jobTitle: authorRole } : {}),
      ...(article.author.name === EDITOR_IN_CHIEF.name
        ? { url: `${SITE_URL}${EDITOR_IN_CHIEF.path}` }
        : {}),
    });
  }
  for (const collab of collaborators) {
    jsonLdAuthors.push({
      "@type": "Person",
      name: collab.name,
      ...(collab.role ? { jobTitle: collab.role } : {}),
      ...(collab.affiliation
        ? { affiliation: { "@type": "Organization", name: collab.affiliation } }
        : {}),
    });
  }

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${articleUrl}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
        headline: article.title,
        ...(article.subheadline ? { alternativeHeadline: article.subheadline } : {}),
        description: article.meta_description || article.excerpt,
        inLanguage: SITE_LANGUAGE,
        datePublished: article.published_at,
        ...(article.updated_at ? { dateModified: article.updated_at } : {}),
        ...(Array.isArray(article.tags) && article.tags.length > 0 ? { keywords: article.tags.join(", ") } : {}),
        ...(article.cover_image_url ? { image: [article.cover_image_url] } : {}),
        ...(article.category?.name ? { articleSection: article.category.name } : {}),
        author:
          jsonLdAuthors.length > 1
            ? jsonLdAuthors
            : jsonLdAuthors.length === 1
              ? jsonLdAuthors[0]
              : { "@type": "Organization", name: SITE_NAME },
        publisher: {
          "@type": "NewsMediaOrganization",
          "@id": `${SITE_URL}/#organization`,
          name: SITE_NAME,
          logo: { "@type": "ImageObject", url: LOGO_URL },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          ...(article.category
            ? [
                {
                  "@type": "ListItem",
                  position: 2,
                  name: article.category.name,
                  item: `${SITE_URL}/kategori/${article.category.slug}`,
                },
              ]
            : []),
          {
            "@type": "ListItem",
            position: article.category ? 3 : 2,
            name: article.title,
            item: articleUrl,
          },
        ],
      },
    ],
  };

  // Ekstrak heading untuk Daftar Isi (mendukung blok dinamis maupun Markdown lama)
  const hasStructuredBlocks =
    Array.isArray(article.blocks) && article.blocks.some((b) => b?.settings?.visible !== false);

  const audioEmbedBlock = hasStructuredBlocks
    ? article.blocks.find((b) => b?.type === "audio_embed" && b?.settings?.visible !== false && sanitizeUrl(b?.data?.url))
    : null;
  const resolvedAudioUrl = sanitizeUrl(article.audio_url) || sanitizeUrl(audioEmbedBlock?.data?.url) || "";
  const spokenSegments = resolvedAudioUrl
    ? []
    : buildNewsreaderScript({
        title: article.title,
        subheadline: article.subheadline,
        categoryName: article.category?.name || "",
        authorName,
        blocks: hasStructuredBlocks ? article.blocks : [],
        content: hasStructuredBlocks ? "" : article.content,
        language: article.language,
      });
  const extractedHeadings = hasStructuredBlocks
    ? extractArticleHeadingsFromBlocks(article.blocks)
    : extractArticleHeadings(article.content);
  const tocItems =
    extractedHeadings.length > 0
      ? extractedHeadings
      : [
          { id: "isi-berita", text: "Isi Berita", level: 2 },
          { id: "reaksi-pembaca", text: "Reaksi Pembaca", level: 2 },
          { id: "comments-section", text: "Diskusi & Komentar", level: 2 },
        ];

  // Lengkapi artikel terkait bila kategori hanya punya sedikit artikel
  const sidebarRelated = [...related];
  if (sidebarRelated.length < 3 && Array.isArray(mostRead)) {
    const existingSlugs = new Set([article.slug, ...sidebarRelated.map((a) => a.slug)]);
    for (const item of mostRead) {
      if (sidebarRelated.length >= 3) break;
      if (!existingSlugs.has(item.slug)) {
        sidebarRelated.push(item);
        existingSlugs.add(item.slug);
      }
    }
  }

  return (
    <article className="bg-brand-surface">
      <JsonLd data={articleJsonLd} />
      <ViewTracker slug={article.slug} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-secondary"
        >
          <Link href="/" className="transition hover:text-brand-primary">
            Beranda
          </Link>
          {article.category && (
            <>
              <ChevronRight size={12} className="shrink-0 text-brand-secondary/50" />
              <Link
                href={`/kategori/${article.category.slug}`}
                className="transition hover:text-brand-primary"
              >
                {article.category.name}
              </Link>
            </>
          )}
          <ChevronRight size={12} className="shrink-0 text-brand-secondary/50" />
          <span className="line-clamp-1 text-brand-ink">{article.title}</span>
        </nav>

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-12">
          {/* LEFT COLUMN: ARTICLE CONTENT */}
          <div className="min-w-0 lg:col-span-2">
            {/* Featured Image */}
            {article.cover_image_url && (
              <RevealOnScroll variant="image">
                <figure className="mb-6">
                <div className="relative overflow-hidden rounded-2xl bg-brand-night shadow-md">
                  {/* Latar blur halus agar foto potret tetap tampil utuh & estetis */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={article.cover_image_url}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                  <div className="relative z-10 flex w-full items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={article.cover_image_url}
                      alt={article.title}
                      className="h-auto max-h-[560px] w-full object-contain"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                  </div>
                  {article.category && (
                    <Link
                      href={`/kategori/${article.category.slug}`}
                      className="absolute left-4 top-4 z-20 rounded-full bg-brand-surfaceLowest/95 px-4 py-1.5 text-[11px] font-bold text-brand-ink shadow-sm backdrop-blur transition hover:text-brand-primary sm:left-6 sm:top-6"
                    >
                      {article.category.name}
                    </Link>
                  )}
                </div>
                {(article.image_caption || article.image_credit) && (
                  <figcaption className="mt-2 text-center text-xs text-brand-secondary">
                    {article.image_caption && <span className="italic">{article.image_caption}</span>}
                    {article.image_caption && article.image_credit && <span> · </span>}
                    {article.image_credit && <span className="font-semibold">Foto: {article.image_credit}</span>}
                  </figcaption>
                )}
                </figure>
              </RevealOnScroll>
            )}

            {/* Article Header */}
            <header className="mb-8">
              {!article.cover_image_url && article.category && (
                <div className="mb-3">
                  <Link
                    href={`/kategori/${article.category.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-brand-primary/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-primary"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
                    {article.category.name}
                  </Link>
                </div>
              )}

              {/* Author & Meta & Share */}
              <div className="mb-6 space-y-3 border-b border-brand-outlineVariant/30 pb-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-surfaceContainer text-xs font-bold text-brand-secondary">
                      {article.author?.avatar_url ? (
                        <Image
                          src={article.author.avatar_url}
                          alt={authorName}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        authorInitials
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold text-brand-ink">
                          {authorHref ? (
                            <Link href={authorHref} className="hover:text-brand-primary hover:underline">
                              <VerifiedName name={authorName} size={14} />
                            </Link>
                          ) : (
                            <VerifiedName name={authorName} size={14} />
                          )}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isEditorialAuthor
                              ? "bg-brand-primary/15 text-brand-primary"
                              : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          {isEditorialAuthor ? "Tim Redaksi" : "Penulis Eksternal"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-brand-secondary">
                        {authorRole}
                        {!isEditorialAuthor && authorAffiliation ? ` · ${authorAffiliation}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-brand-secondary">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={12} />
                      {formatDateLong(article.published_at)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} />
                      {formatReadingTime(article.reading_time_minutes)}
                    </span>
                    <LiveViewCount slug={article.slug} initialCount={article.view_count} />
                  </div>

                  <ShareBar title={article.title} excerpt={article.excerpt} />
                </div>

                {collaborators.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                      <Users size={11} />
                      Kolaborasi Penulis
                    </span>
                    <span className="text-brand-secondary">
                      Bersama{" "}
                      {collaborators.map((collab, idx) => (
                        <span key={`${collab.name}-${idx}`}>
                          {idx > 0 ? ", " : ""}
                          <strong className="text-brand-ink">
                            {collab.href ? (
                              <Link href={collab.href} className="hover:text-brand-primary hover:underline">
                                <VerifiedName name={collab.name} size={13} />
                              </Link>
                            ) : (
                              <VerifiedName name={collab.name} size={13} />
                            )}
                          </strong>{" "}
                          <span className="text-[11px] text-brand-secondary">
                            (
                            {collab.isEditorialTeam
                              ? `Tim Redaksi · ${collab.role}`
                              : collab.affiliation
                                ? `Luar Tim KEMUTNEWS · ${collab.affiliation}`
                                : `Luar Tim KEMUTNEWS · ${collab.role}`}
                            )
                          </span>
                        </span>
                      ))}
                    </span>
                  </div>
                )}
              </div>

              {/* Division / Article Type / Translation Banner */}
              {(isOpinionArticle || isKnowledgeArticle || article.translation_slug) && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-outlineVariant/35 bg-brand-surfaceLow px-3.5 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-brand-primary/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                      {divisionMeta.shortLabel} · {articleTypeMeta.label}
                    </span>
                    {isOpinionArticle && (
                      <span className="text-brand-secondary">
                        Opini / perspektif penulis — dipisahkan secara sadar dari laporan berita faktual.
                      </span>
                    )}
                    {isKnowledgeArticle && (
                      <span className="text-brand-secondary">
                        Dokumentasi KEMUT Knowledge Center berbasis referensi tepercaya.
                      </span>
                    )}
                  </div>
                  {article.translation_slug && (
                    <Link
                      href={`/artikel/${article.translation_slug}`}
                      className="rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-3 py-1 text-[11px] font-bold text-brand-ink hover:border-brand-primary hover:text-brand-primary"
                    >
                      {article.translation_lang === "en" ? "Read in English ↗" : "Baca Bahasa Indonesia ↗"}
                    </Link>
                  )}
                </div>
              )}

              {/* Title & Subheadline */}
              <h1 className="mb-3 font-headline text-2xl font-black leading-tight tracking-tight text-brand-ink sm:text-3xl md:text-4xl">
                {article.title}
              </h1>
              {article.subheadline && (
                <p className="mb-4 text-base font-semibold leading-snug text-brand-primary sm:text-lg">
                  {article.subheadline}
                </p>
              )}

              {/* Excerpt */}
              {article.excerpt && (
                <p className="text-[15px] leading-relaxed text-brand-secondary sm:text-base">
                  {article.excerpt}
                </p>
              )}
              {article.updated_at && (
                <p className="mt-2.5 text-[11px] text-brand-secondary/80">
                  Diperbarui: {formatDateLong(article.updated_at)}
                </p>
              )}

              {/* Subtle Editorial Audio Player */}
              <ArticleAudioPlayer
                audioUrl={resolvedAudioUrl}
                title={article.title}
                spokenSegments={spokenSegments}
                readingTimeMinutes={article.reading_time_minutes}
                language={article.language}
              />
            </header>

            {/* Article Body: Structured Blocks or Legacy Markdown */}
            <div id="isi-berita" className="scroll-mt-28">
              {hasStructuredBlocks ? (
                <BlockRenderer blocks={article.blocks} />
              ) : (
                <ArticleBody content={article.content} />
              )}
            </div>

            {/* Sources & References */}
            {Array.isArray(article.sources) && article.sources.length > 0 && (
              <RevealOnScroll variant="fade-up">
                <section className="mt-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/60 p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-ink">
                  <BookOpen size={14} className="text-brand-primary" />
                  <span>Sumber &amp; Referensi</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm">
                  {article.sources.filter((s) => s?.label?.trim()).map((s, idx) => {
                    const href = sanitizeUrl(s.url);
                    return (
                      <li key={idx} className="flex items-start gap-2 text-brand-ink/85">
                        <span className="font-bold text-brand-primary">[{idx + 1}]</span>
                        <div>
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-brand-primary hover:underline"
                            >
                              {s.label}
                            </a>
                          ) : (
                            <span className="font-semibold text-brand-ink">{s.label}</span>
                          )}
                          {s.note && <span className="text-brand-secondary"> — {s.note}</span>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                </section>
              </RevealOnScroll>
            )}

            {/* Update / Correction Disclosure */}
            {Array.isArray(article.update_history) && article.update_history.length > 0 && (
              <RevealOnScroll variant="fade-up">
                <section className="mt-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-4 text-xs">
                <div className="mb-2 flex items-center gap-1.5 font-bold text-brand-ink">
                  <History size={13} className="text-brand-primary" />
                  <span>Riwayat Pembaruan &amp; Koreksi</span>
                </div>
                <ul className="space-y-1 text-brand-secondary">
                  {article.update_history.filter((u) => u?.note?.trim()).map((u, idx) => (
                    <li key={idx}>
                      <strong className="text-brand-ink">{u.date}:</strong> {u.note}
                    </li>
                  ))}
                </ul>
                </section>
              </RevealOnScroll>
            )}

            {/* Reactions */}
            <RevealOnScroll variant="scale">
              <div id="reaksi-pembaca" className="mt-8 scroll-mt-28">
                <ArticleReactions slug={article.slug} initialCounts={reactionCounts} />
              </div>
            </RevealOnScroll>

            {/* Tags & Share */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-brand-outlineVariant/40 pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-bold text-brand-ink">Tag:</span>
                  {article.category && (
                    <Link
                      href={`/kategori/${article.category.slug}`}
                      className="rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
                    >
                      {article.category.name}
                    </Link>
                  )}
                  {topicSlugs.map((tSlug) => (
                    <Link
                      key={`topic-${tSlug}`}
                      href={`/topik/${tSlug}`}
                      className="rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLow px-3 py-1 text-[11px] font-semibold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
                    >
                      Topik: {tSlug}
                    </Link>
                  ))}
                  {entitySlugs.map((eSlug) => (
                    <Link
                      key={`ent-${eSlug}`}
                      href={`/entitas/${eSlug}`}
                      className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-300 transition hover:bg-amber-500/20"
                    >
                      Entitas: {eSlug}
                    </Link>
                  ))}
                  {Array.isArray(article.tags) && article.tags.length > 0 ? (
                  article.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/cari?q=${encodeURIComponent(tag)}`}
                      className="rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
                    >
                      {tag}
                    </Link>
                  ))
                ) : (
                  <>
                    <Link
                      href="/"
                      className="rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
                    >
                      KEMUTNEWS
                    </Link>
                    <Link
                      href="/cari"
                      className="rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
                    >
                      Berita Komunitas
                    </Link>
                  </>
                )}
              </div>

              <ShareBar title={article.title} excerpt={article.excerpt} showLabel />
            </div>

            {/* Author Info Card & Collaborators */}
            <RevealOnScroll variant="slide-left">
              <div className="mt-8 space-y-4 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-5 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-surfaceContainer text-sm font-bold text-brand-secondary">
                  {article.author?.avatar_url ? (
                    <Image
                      src={article.author.avatar_url}
                      alt={authorName}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  ) : (
                    authorInitials
                  )}
                </div>
                <div className="min-w-0 flex-1 text-[13px] leading-snug">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-brand-secondary">Ditulis oleh</span>
                    {authorHref ? (
                      <Link
                        href={authorHref}
                        className="font-bold text-brand-ink hover:text-brand-primary hover:underline"
                      >
                        <VerifiedName name={authorName} size={15} />
                      </Link>
                    ) : (
                      <span className="font-bold text-brand-ink">
                        <VerifiedName name={authorName} size={15} />
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        isEditorialAuthor
                          ? "bg-brand-primary/15 text-brand-primary"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {isEditorialAuthor ? "Tim Redaksi KEMUTNEWS" : "Penulis Eksternal (Luar Tim)"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-brand-secondary">
                    {authorRole}
                    {!isEditorialAuthor && authorAffiliation ? ` · ${authorAffiliation}` : ""}
                  </p>
                </div>
              </div>

              {collaborators.length > 0 && (
                <div className="border-t border-brand-outlineVariant/30 pt-4">
                  <p className="mb-3 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-secondary">
                    <Users size={13} className="text-brand-primary" />
                    Kolaborasi Penulis ({collaborators.length})
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {collaborators.map((collab, idx) => (
                      <div
                        key={`${collab.name}-${idx}`}
                        className={`flex items-center gap-3 rounded-xl border p-3 ${
                          collab.isEditorialTeam
                            ? "border-brand-primary/20 bg-brand-primary/5"
                            : "border-amber-500/30 bg-amber-500/5"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            collab.isEditorialTeam
                              ? "bg-brand-primary/15 text-brand-primary"
                              : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                          }`}
                        >
                          {getInitials(collab.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {collab.href ? (
                              <Link
                                href={collab.href}
                                className="text-xs font-bold text-brand-ink hover:text-brand-primary hover:underline"
                              >
                                <VerifiedName name={collab.name} size={13} />
                              </Link>
                            ) : (
                              <span className="text-xs font-bold text-brand-ink">
                                <VerifiedName name={collab.name} size={13} />
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                                collab.isEditorialTeam
                                  ? "bg-brand-primary/15 text-brand-primary"
                                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                              }`}
                            >
                              {collab.isEditorialTeam ? "Tim Redaksi" : "Luar Tim KEMUTNEWS"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-brand-secondary">
                            {collab.role}
                            {collab.affiliation && collab.affiliation !== "KEMUTNEWS"
                              ? ` · ${collab.affiliation}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              </div>
            </RevealOnScroll>
          </div>

          {/* RIGHT COLUMN: SIDEBAR */}
          <aside className="space-y-8 lg:col-span-1">
            {/* 1. Daftar Isi */}
            <ArticleToc items={tocItems} />

            {/* 2. Promo / Agenda Card */}
            <RevealOnScroll variant="scale" delay={60}>
              <div className="relative overflow-hidden rounded-2xl bg-brand-night p-6 text-white shadow-lg">
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at top right, #b91c1c, transparent 60%), radial-gradient(circle at bottom left, #763300, transparent 60%)",
                }}
              />
              <div className="relative z-10">
                <div className="mb-2.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-brand-onPrimaryContainer">
                  <span className="h-2 w-2 rounded-full bg-brand-primaryContainer" />
                  AGENDA &amp; KEGIATAN
                </div>
                <h3 className="mb-2.5 font-headline text-lg font-bold leading-snug">
                  Jadi Bagian dari Setiap Kegiatan KEMUT
                </h3>
                <p className="mb-6 text-xs leading-relaxed text-white/75">
                  Ikuti jadwal acara, liputan terkini, dan kebersamaan keluarga besar KEMUT.
                </p>
                <Link
                  href="/agenda"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-primaryContainer"
                >
                  Lihat Agenda
                  <ArrowRight size={13} />
                </Link>
              </div>
              </div>
            </RevealOnScroll>

            {/* 3. Artikel Terkait */}
            {sidebarRelated.length > 0 && (
              <RevealOnScroll variant="fade-up" delay={80}>
                <div className="rounded-2xl border border-[#d6def2] bg-[#eef2fb] p-6 shadow-sm dark:border-brand-outlineVariant/50 dark:bg-brand-surfaceLowest">
                <h3 className="mb-5 font-headline text-base font-bold text-brand-ink">
                  Artikel Terkait
                </h3>
                <div className="space-y-4">
                  {sidebarRelated.map((item) => (
                    <Link
                      key={item.slug}
                      href={`/artikel/${item.slug}`}
                      className="group -mx-2 flex gap-3.5 rounded-xl p-2 transition hover:bg-white/75 dark:hover:bg-white/5"
                    >
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-surfaceContainer">
                        {item.cover_image_url && (
                          <Image
                            src={item.cover_image_url}
                            alt={item.title}
                            fill
                            sizes="80px"
                            className="object-cover transition duration-300 group-hover:scale-110"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="line-clamp-2 text-xs font-bold leading-snug text-brand-ink transition group-hover:text-brand-primary">
                          {item.title}
                        </h4>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-brand-secondary">
                          <span>{formatDate(item.published_at)}</span>
                          <span className="flex items-center gap-1">
                            <Clock size={10} />
                            {formatReadingTime(item.reading_time_minutes)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
                </div>
              </RevealOnScroll>
            )}

            {/* 4. Paling Dibaca */}
            {mostRead && mostRead.length > 0 && (
              <RevealOnScroll variant="fade-up" delay={95}>
                <div className="rounded-2xl border border-[#d6def2] bg-[#eef2fb] p-6 shadow-sm dark:border-brand-outlineVariant/50 dark:bg-brand-surfaceLowest">
                <div className="mb-5 flex items-center gap-2">
                  <TrendingUp size={16} className="text-brand-primary" />
                  <h3 className="font-headline text-base font-bold text-brand-ink">
                    Paling Dibaca
                  </h3>
                </div>
                <ol className="space-y-4">
                  {mostRead.map((item, idx) => (
                    <li key={item.slug}>
                      <Link
                        href={`/artikel/${item.slug}`}
                        className="group flex items-start gap-3"
                      >
                        <span className="font-headline text-lg font-light leading-none text-brand-outlineVariant transition group-hover:text-brand-primary">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <h4 className="line-clamp-2 pt-0.5 text-xs font-bold leading-snug text-brand-ink transition group-hover:text-brand-primary">
                          {item.title}
                        </h4>
                      </Link>
                    </li>
                  ))}
                </ol>
                </div>
              </RevealOnScroll>
            )}

            {/* 5. Newsletter */}
            <RevealOnScroll variant="scale" delay={110}>
              <SidebarNewsletter />
            </RevealOnScroll>

            {/* 5b. Mitra Brand Non-Intrusif */}
            <RevealOnScroll variant="scale" delay={120}>
              <SponsoredBrandSlot ad={articleSidebarAd} variant="sidebar" />
            </RevealOnScroll>

            {/* 6. Editorial Quote Box */}
            <RevealOnScroll variant="slide-right" delay={130}>
              <div className="relative rounded-2xl border border-brand-primary/25 border-l-4 border-l-brand-primary bg-[#fdf2f2] p-6 shadow-sm dark:border-brand-outlineVariant/50 dark:border-l-brand-primary dark:bg-brand-surfaceLow">
              <Quote
                size={26}
                className="pointer-events-none absolute left-4 top-4 text-brand-primary/15"
                aria-hidden="true"
              />
              <p className="relative z-10 mb-4 pl-4 pt-3 text-xs italic leading-relaxed text-brand-secondary">
                &ldquo;Setiap cerita kebersamaan adalah arsip berharga yang menjaga keluarga besar KEMUT tetap terhubung lintas generasi.&rdquo;
              </p>
              <div className="mb-2 ml-4 h-0.5 w-8 bg-brand-primary" />
              <div className="ml-4 text-[10px] font-bold uppercase tracking-widest text-brand-primary">
                REDAKSI KEMUTNEWS
              </div>
              </div>
            </RevealOnScroll>
          </aside>
        </div>

        {/* SLOT MITRA BRAND AKHIR ARTIKEL (NON-INTRUSIF) */}
        {articleBottomAd && (
          <RevealOnScroll variant="scale" delay={60}>
            <div className="mt-10">
              <SponsoredBrandSlot ad={articleBottomAd} variant="inline" />
            </div>
          </RevealOnScroll>
        )}

        {/* FULL-WIDTH COMMENTS SECTION */}
        <section
          id="comments-section"
          className="mt-14 scroll-mt-28 border-t border-brand-outlineVariant/40 pt-10"
        >
          <RevealOnScroll variant="fade-up">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <h2 className="font-headline text-xl font-extrabold text-brand-ink sm:text-2xl">
                Komentar{" "}
                <span className="text-brand-primary">({comments.length})</span>
              </h2>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Comments list */}
            <div className="lg:col-span-2">
              <RevealOnScroll variant="fade-up" delay={60}>
                <CommentList comments={comments} />
              </RevealOnScroll>
            </div>

            {/* Sticky CTA + Comment Form */}
            <div className="lg:col-span-1">
              <RevealOnScroll variant="scale" delay={90} className="lg:sticky lg:top-28">
                <div className="space-y-4">
                  <div className="comment-cta-card relative overflow-hidden rounded-2xl p-5 text-white shadow-lg">
                    <div className="comment-cta-glow" />
                    <div className="relative z-10 flex items-center gap-3">
                      <div className="comment-cta-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15">
                        <MessageCircle size={20} />
                      </div>
                      <div>
                        <div className="text-sm font-bold leading-tight">Apa pendapatmu?</div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-white/85">
                          Yuk tulis komentar, pendapatmu bisa memberi inspirasi bagi pembaca lain!
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm">
                    <h3 className="mb-4 font-headline text-base font-bold text-brand-ink">
                      Tulis Komentar
                    </h3>
                    <CommentForm articleSlug={article.slug} />
                  </div>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </section>
      </div>
    </article>
  );
}
