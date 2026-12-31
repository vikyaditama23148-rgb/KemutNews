import { supabase, isSupabaseConfigured } from "./supabaseClient";
import { hydrateArticleEditorialData } from "./editorial/articleCodec";
import { prepareSitemapArticles, DEFAULT_PRODUCTION_SITE_URL } from "./seo/sitemapBuilder";
import {
  resolveAuthorPresentation,
  normalizeCollaborators,
  EDITORIAL_TEAM,
} from "./editorial/editorialTeam";
import {
  DEFAULT_TOPIC_CLUSTERS,
  DEFAULT_ENTITIES,
  slugifyText,
} from "./editorial/ecosystemConfig";
import {
  articles as mockArticles,
  categories as mockCategories,
  tokohList as mockTokoh,
  galleryItems as mockGallery,
  videos as mockVideos,
  agendaItems as mockAgenda,
} from "@/data/mockData";

const CATEGORY_MAP = Object.fromEntries(mockCategories.map((c) => [c.slug, c]));

function isPublicArticleVisible(article) {
  if (!article) return false;
  const st = article.editorial_status;
  if (st && st !== "published" && st !== "scheduled") return false;
  if (st === "scheduled") {
    if (!article.scheduled_at) return false;
    return new Date(article.scheduled_at).getTime() <= Date.now();
  }
  return true;
}

function normalizeMockArticle(a) {
  return {
    slug: a.slug,
    title: a.title,
    subheadline: a.subheadline || "",
    excerpt: a.excerpt,
    content: a.content,
    cover_image_url: a.cover_image_url,
    image_caption: a.image_caption || "",
    image_credit: a.image_credit || "",
    tags: a.tags || [],
    seo_title: a.seo_title || "",
    meta_description: a.meta_description || "",
    canonical_url: a.canonical_url || "",
    editorial_status: "published",
    division: a.division || "newsroom",
    article_type: a.article_type || "straight_news",
    focus_keyword: a.focus_keyword || "",
    language: a.language || "id",
    robots_directive: a.robots_directive || "index, follow",
    topic_slugs: a.topic_slugs || [],
    entity_slugs: a.entity_slugs || [],
    translation_slug: a.translation_slug || "",
    translation_lang: a.translation_lang || "",
    sources: a.sources || [],
    update_history: a.update_history || [],
    blocks: a.blocks || [],
    category: CATEGORY_MAP[a.category_slug] || null,
    author: a.author
      ? resolveAuthorPresentation({
          name: a.author.name,
          role: a.author.role,
          avatar_url: a.author.avatar_url,
          authorType: a.author.authorType,
          affiliation: a.author.affiliation,
        })
      : resolveAuthorPresentation({ name: "Redaksi KEMUTNEWS" }),
    collaborators: normalizeCollaborators(a.collaborators || []),
    reading_time_minutes: a.reading_time_minutes,
    is_featured: a.is_featured,
    is_breaking: a.is_breaking,
    view_count: a.view_count,
    published_at: a.published_at,
    updated_at: a.updated_at || null,
  };
}

function normalizeDbArticle(row) {
  const hydrated = hydrateArticleEditorialData(row) || {};
  return {
    slug: row.slug,
    title: row.title,
    subheadline: hydrated.subheadline || "",
    excerpt: row.excerpt,
    content: hydrated.cleanContent ?? row.content,
    cover_image_url: row.cover_image_url,
    image_caption: hydrated.image_caption || "",
    image_credit: hydrated.image_credit || "",
    tags: hydrated.tags || [],
    seo_title: hydrated.seo_title || "",
    meta_description: hydrated.meta_description || "",
    canonical_url: hydrated.canonical_url || "",
    editorial_status: hydrated.editorial_status || "published",
    template_key: hydrated.template_key || "",
    division: hydrated.division || "newsroom",
    article_type: hydrated.article_type || "straight_news",
    focus_keyword: hydrated.focus_keyword || "",
    language: hydrated.language || "id",
    robots_directive: hydrated.robots_directive || "index, follow",
    topic_slugs: hydrated.topic_slugs || [],
    entity_slugs: hydrated.entity_slugs || [],
    translation_slug: hydrated.translation_slug || "",
    translation_lang: hydrated.translation_lang || "",
    audio_url: hydrated.audio_url || "",
    sources: hydrated.sources || [],
    update_history: hydrated.update_history || [],
    scheduled_at: hydrated.scheduled_at || null,
    updated_at: hydrated.updated_at || null,
    blocks: hydrated.blocks || [],
    category: row.categories
      ? { slug: row.categories.slug, name: row.categories.name }
      : null,
    author: row.authors
      ? resolveAuthorPresentation({
          name: row.authors.name,
          role: hydrated.author_role || row.authors.role,
          avatar_url: row.authors.avatar_url,
          authorType: hydrated.author_type,
          affiliation: hydrated.author_affiliation,
        })
      : resolveAuthorPresentation({ name: "Redaksi KEMUTNEWS" }),
    collaborators: normalizeCollaborators(hydrated.collaborators || []),
    reading_time_minutes: row.reading_time_minutes,
    is_featured: row.is_featured,
    is_breaking: row.is_breaking,
    view_count: row.view_count,
    published_at: row.published_at,
  };
}

const ARTICLE_SELECT_CORE = `
  slug, title, excerpt, content, cover_image_url, reading_time_minutes,
  is_featured, is_breaking, view_count, published_at,
  categories ( slug, name ),
  authors ( name, role, avatar_url )
`;

const ARTICLE_SELECT_EXT = `
  slug, title, subheadline, excerpt, content, cover_image_url, image_caption, image_credit,
  reading_time_minutes, is_featured, is_breaking, view_count, published_at, updated_at,
  tags, seo_title, meta_description, canonical_url, editorial_status, template_key,
  blocks, sources, update_history, scheduled_at,
  categories ( slug, name ),
  authors ( name, role, avatar_url )
`;

async function queryArticlesWithFallback(runQuery) {
  const extRes = await runQuery(ARTICLE_SELECT_EXT);
  if (!extRes.error) return extRes;
  if (/column|schema cache/i.test(extRes.error.message || "")) {
    return await runQuery(ARTICLE_SELECT_CORE);
  }
  return extRes;
}

function getArticleRecencyMs(article) {
  const updatedMs = article?.updated_at ? Date.parse(article.updated_at) || 0 : 0;
  const publishedMs = article?.published_at ? Date.parse(article.published_at) || 0 : 0;
  return Math.max(updatedMs, publishedMs);
}

function pickLatestBreaking(articles, limit = 5) {
  return [...(articles || [])]
    .filter((a) => a?.is_breaking)
    .sort((a, b) => getArticleRecencyMs(b) - getArticleRecencyMs(a))
    .slice(0, limit);
}

// ---------------------------------------------------------------------
// ARTICLES
// ---------------------------------------------------------------------

export async function getHomepageFeed() {
  if (!isSupabaseConfigured) {
    const normalizedMock = [...mockArticles]
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
      .map(normalizeMockArticle);
    return {
      featured: normalizedMock.find((a) => a.is_featured) || normalizedMock[0],
      supporting: normalizedMock.filter((a) => !a.is_featured).slice(0, 3),
      breaking: pickLatestBreaking(normalizedMock, 5),
      latest: normalizedMock,
      mostRead: [...normalizedMock].sort((a, b) => b.view_count - a.view_count).slice(0, 5),
    };
  }

  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .order("published_at", { ascending: false })
      .limit(30)
  );

  if (error) console.error("[KEMUTNEWS] getHomepageFeed error:", error);
  if (error || !data || data.length === 0) {
    return getHomepageFeed.__fallback();
  }

  const normalized = data.map(normalizeDbArticle).filter(isPublicArticleVisible);
  if (normalized.length === 0) return getHomepageFeed.__fallback();

  return {
    featured: normalized.find((a) => a.is_featured) || normalized[0],
    supporting: normalized.filter((a) => !a.is_featured).slice(0, 3),
    breaking: pickLatestBreaking(normalized, 5),
    latest: normalized,
    mostRead: [...normalized].sort((a, b) => (b.view_count || 0) - (a.view_count || 0)).slice(0, 5),
  };
}
// small helper so we can reuse the mock branch above from within the try/catch shape
getHomepageFeed.__fallback = () => {
  const normalizedMock = [...mockArticles]
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
    .map(normalizeMockArticle);
  return {
    featured: normalizedMock.find((a) => a.is_featured) || normalizedMock[0],
    supporting: normalizedMock.filter((a) => !a.is_featured).slice(0, 3),
    breaking: pickLatestBreaking(normalizedMock, 5),
    latest: normalizedMock,
    mostRead: [...normalizedMock].sort((a, b) => b.view_count - a.view_count).slice(0, 5),
  };
};

export async function getArticleBySlug(slug) {
  if (!isSupabaseConfigured) {
    const found = mockArticles.find((a) => a.slug === slug);
    return found ? normalizeMockArticle(found) : null;
  }
  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .eq("slug", slug)
      .single()
  );
  if (error) console.error("[KEMUTNEWS] getArticleBySlug error:", error);
  if (error || !data) {
    const found = mockArticles.find((a) => a.slug === slug);
    return found ? normalizeMockArticle(found) : null;
  }
  const normalized = normalizeDbArticle(data);
  if (!isPublicArticleVisible(normalized)) return null;
  return normalized;
}

export async function getArticlesByCategory(categorySlug) {
  if (!isSupabaseConfigured) {
    return mockArticles
      .filter((a) => a.category_slug === categorySlug)
      .map(normalizeMockArticle);
  }
  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .order("published_at", { ascending: false })
  );
  if (error) console.error("[KEMUTNEWS] getArticlesByCategory error:", error);
  if (error || !data) {
    return mockArticles.filter((a) => a.category_slug === categorySlug).map(normalizeMockArticle);
  }
  return data
    .map(normalizeDbArticle)
    .filter(isPublicArticleVisible)
    .filter((a) => a.category && a.category.slug === categorySlug);
}

export async function searchArticles(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return [];

  if (!isSupabaseConfigured) {
    return mockArticles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q)
      )
      .map(normalizeMockArticle);
  }

  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .or(`title.ilike.%${q}%,excerpt.ilike.%${q}%`)
      .order("published_at", { ascending: false })
  );

  if (error) console.error("[KEMUTNEWS] searchArticles error:", error);
  if (error || !data) {
    return mockArticles
      .filter((a) => a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q))
      .map(normalizeMockArticle);
  }
  return data.map(normalizeDbArticle).filter(isPublicArticleVisible);
}

export async function getRelatedArticles(categorySlug, excludeSlug, limit = 3) {
  const list = await getArticlesByCategory(categorySlug);
  return list.filter((a) => a.slug !== excludeSlug).slice(0, limit);
}

// ---------------------------------------------------------------------
// CATEGORIES
// ---------------------------------------------------------------------

export async function getCategories() {
  if (!isSupabaseConfigured) return mockCategories;
  const ext = await supabase
    .from("categories")
    .select("slug, name, description, seo_title, meta_description, division");
  if (!ext.error && Array.isArray(ext.data) && ext.data.length > 0) {
    return ext.data;
  }
  const { data, error } = await supabase.from("categories").select("slug, name, description");
  if (error) console.error("[KEMUTNEWS] getCategories error:", error);
  if (error || !data || data.length === 0) return mockCategories;
  return data;
}

export async function getCategoryBySlug(slug) {
  const cats = await getCategories();
  return cats.find((c) => c.slug === slug) || null;
}

// ---------------------------------------------------------------------
// TOKOH
// ---------------------------------------------------------------------

export async function getTokohList() {
  if (!isSupabaseConfigured) return mockTokoh;
  const { data, error } = await supabase
    .from("tokoh")
    .select("slug, name, role, photo_url, short_description, full_bio")
    .order("created_at", { ascending: true });
  if (error) console.error("[KEMUTNEWS] getTokohList error:", error);
  if (error || !data || data.length === 0) return mockTokoh;
  return data;
}

export async function getTokohBySlug(slug) {
  if (!isSupabaseConfigured) return mockTokoh.find((t) => t.slug === slug) || null;
  const { data, error } = await supabase
    .from("tokoh")
    .select("slug, name, role, photo_url, short_description, full_bio")
    .eq("slug", slug)
    .single();
  if (error) console.error("[KEMUTNEWS] getTokohBySlug error:", error);
  if (error || !data) return mockTokoh.find((t) => t.slug === slug) || null;
  return data;
}

// ---------------------------------------------------------------------
// GALLERY
// ---------------------------------------------------------------------

export async function getGalleryItems() {
  if (!isSupabaseConfigured) return mockGallery;
  const { data, error } = await supabase
    .from("gallery_items")
    .select("image_url, caption, event_name, taken_at")
    .order("taken_at", { ascending: false });
  if (error) console.error("[KEMUTNEWS] getGalleryItems error:", error);
  if (error || !data || data.length === 0) return mockGallery;
  return data;
}

// ---------------------------------------------------------------------
// VIDEOS
// ---------------------------------------------------------------------

export async function getVideos() {
  if (!isSupabaseConfigured) return mockVideos;
  const { data, error } = await supabase
    .from("videos")
    .select("title, thumbnail_url, video_url, category, duration_seconds, is_featured, published_at")
    .order("published_at", { ascending: false });
  if (error) console.error("[KEMUTNEWS] getVideos error:", error);
  if (error || !data || data.length === 0) return mockVideos;
  return data;
}

// ---------------------------------------------------------------------
// AGENDA
// ---------------------------------------------------------------------

export async function getAgendaItems() {
  if (!isSupabaseConfigured) return mockAgenda;
  const { data, error } = await supabase
    .from("agenda_items")
    .select("title, event_date, event_time, location, description")
    .order("event_date", { ascending: true });
  if (error) console.error("[KEMUTNEWS] getAgendaItems error:", error);
  if (error || !data || data.length === 0) return mockAgenda;
  return data;
}

// ---------------------------------------------------------------------
// COMMENTS
// ---------------------------------------------------------------------

export async function getApprovedComments(articleSlug) {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from("comments")
    .select("id, name, website, content, created_at")
    .eq("article_slug", articleSlug)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[KEMUTNEWS] getApprovedComments error:", error);
    return [];
  }
  return data || [];
}

// ---------------------------------------------------------------------
// REAKSI EMOJI
// ---------------------------------------------------------------------

export async function getReactionCounts(articleSlug) {
  if (!isSupabaseConfigured) return {};
  const { data, error } = await supabase
    .from("article_reactions")
    .select("emoji")
    .eq("article_slug", articleSlug);

  if (error) {
    console.error("[KEMUTNEWS] getReactionCounts error:", error);
    return {};
  }

  const counts = {};
  for (const row of data || []) {
    counts[row.emoji] = (counts[row.emoji] || 0) + 1;
  }
  return counts;
}
// ---------------------------------------------------------------------
// SITEMAP
// ---------------------------------------------------------------------

export async function getAllArticlesForSitemap() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_PRODUCTION_SITE_URL;
  if (!isSupabaseConfigured) {
    return prepareSitemapArticles(mockArticles.map(normalizeMockArticle), { siteUrl });
  }
  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .order("published_at", { ascending: false })
  );

  if (error) {
    console.error("[KEMUTNEWS] getAllArticlesForSitemap error:", error);
    return [];
  }
  return prepareSitemapArticles((data || []).map(normalizeDbArticle), { siteUrl });
}
// ---------------------------------------------------------------------
// ARTIKEL PER PENULIS (untuk halaman profil pribadi)
// ---------------------------------------------------------------------

export async function getArticlesByAuthorName(authorName) {
  const target = String(authorName || "").trim().toLowerCase();
  const isWrittenByTarget = (a) =>
    a.author?.name?.toLowerCase() === target ||
    (Array.isArray(a.collaborators) &&
      a.collaborators.some((c) => c.name?.toLowerCase() === target));

  if (!isSupabaseConfigured) {
    return mockArticles
      .map(normalizeMockArticle)
      .filter(isWrittenByTarget);
  }

  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .order("published_at", { ascending: false })
  );

  if (error) {
    console.error("[KEMUTNEWS] getArticlesByAuthorName error:", error);
    return [];
  }

  return (data || [])
    .map(normalizeDbArticle)
    .filter(isPublicArticleVisible)
    .filter(isWrittenByTarget);
}

export async function getRecentNewsForNewsSitemap() {
  const twoDaysAgoIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  if (!isSupabaseConfigured) {
    return mockArticles
      .filter((a) => a.published_at >= twoDaysAgoIso)
      .map(normalizeMockArticle);
  }
  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .gte("published_at", twoDaysAgoIso)
      .order("published_at", { ascending: false })
      .limit(100)
  );
  if (error || !data) return [];
  return data.map(normalizeDbArticle).filter(isPublicArticleVisible);
}

export async function getLatestArticlesForRss(limit = 30) {
  if (!isSupabaseConfigured) {
    return [...mockArticles]
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
      .slice(0, limit)
      .map(normalizeMockArticle);
  }
  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .order("published_at", { ascending: false })
      .limit(limit)
  );
  if (error || !data) return [];
  return data.map(normalizeDbArticle).filter(isPublicArticleVisible);
}

// ---------------------------------------------------------------------
// KEMUT NEWS 2.0 ECOSYSTEM QUERIES (Divisions, Pagination, Topics, Entities, Authors)
// ---------------------------------------------------------------------

export async function getAllPublicArticles(limit = 60) {
  if (!isSupabaseConfigured) {
    return [...mockArticles]
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
      .slice(0, limit)
      .map(normalizeMockArticle);
  }
  const { data, error } = await queryArticlesWithFallback((sel) =>
    supabase
      .from("articles")
      .select(sel)
      .order("published_at", { ascending: false })
      .limit(limit)
  );
  if (error || !data) {
    return mockArticles.slice(0, limit).map(normalizeMockArticle);
  }
  return data.map(normalizeDbArticle).filter(isPublicArticleVisible);
}

export async function getPaginatedArticlesByCategory(categorySlug, page = 1, pageSize = 12) {
  const all = await getArticlesByCategory(categorySlug);
  const safePage = Math.max(1, Number(page) || 1);
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(safePage, totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    articles: all.slice(start, start + pageSize),
    total,
    page: currentPage,
    pageSize,
    totalPages,
  };
}

export async function getArticlesByDivision(divisionId, limit = 30) {
  const all = await getAllPublicArticles(80);
  const knowledgeCategories = new Set([
    "pengetahuan",
    "ensiklopedia-madura",
    "sejarah-indonesia",
    "kebudayaan-nusantara",
    "pendidikan",
    "teknologi",
    "teknologi-digital",
    "sains-pengetahuan",
    "istilah-definisi",
    "panduan-tutorial",
    "dokumentasi-daerah",
  ]);
  const opinionCategories = new Set(["opini", "editorial", "perspektif"]);
  const featureCategories = new Set(["cerita", "feature", "investigasi", "laporan-khusus"]);

  return all
    .filter((a) => {
      if (a.division === divisionId) return true;
      const catSlug = a.category?.slug || "";
      if (divisionId === "knowledge") {
        return (
          knowledgeCategories.has(catSlug) ||
          ["explainer", "reference_article", "biography", "historical_documentation", "tutorial"].includes(a.article_type)
        );
      }
      if (divisionId === "opinion") {
        return opinionCategories.has(catSlug) || ["opinion", "editorial"].includes(a.article_type);
      }
      if (divisionId === "feature") {
        return (
          featureCategories.has(catSlug) ||
          ["feature", "investigative_report", "interview", "special_report", "analysis"].includes(a.article_type)
        );
      }
      return !a.division || a.division === "newsroom";
    })
    .slice(0, limit);
}

export async function getPublicTopics() {
  let rows = DEFAULT_TOPIC_CLUSTERS;
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("topics")
        .select("slug, name, description, division, subtopics, seo_title, meta_description")
        .order("name", { ascending: true });
      if (!error && Array.isArray(data) && data.length > 0) {
        rows = data;
      }
    } catch {
      // Fallback to default topic clusters when migration hasn't run
    }
  }

  const articles = await getAllPublicArticles(80);
  return rows.map((t) => {
    const tSlug = String(t.slug || "").toLowerCase();
    const tokens = tSlug.split("-").filter((w) => w.length >= 4);
    const matching = articles.filter((a) => {
      if (Array.isArray(a.topic_slugs) && a.topic_slugs.includes(t.slug)) return true;
      const hay = `${a.title} ${a.excerpt} ${(a.tags || []).join(" ")} ${a.category?.name || ""}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
    return {
      ...t,
      subtopics: Array.isArray(t.subtopics) ? t.subtopics : [],
      articleCount: matching.length,
    };
  });
}

export async function getTopicBySlug(slug) {
  const topics = await getPublicTopics();
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) return null;

  const articles = await getAllPublicArticles(80);
  const tokens = String(topic.slug || "").toLowerCase().split("-").filter((w) => w.length >= 4);
  const relatedArticles = articles.filter((a) => {
    if (Array.isArray(a.topic_slugs) && a.topic_slugs.includes(topic.slug)) return true;
    const hay = `${a.title} ${a.excerpt} ${(a.tags || []).join(" ")} ${a.category?.name || ""}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });

  return { topic, articles: relatedArticles };
}

export async function getPublicEntities() {
  let rows = DEFAULT_ENTITIES;
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from("entities")
        .select("slug, name, entity_type, summary, description, metadata")
        .order("name", { ascending: true });
      if (!error && Array.isArray(data) && data.length > 0) {
        rows = data;
      }
    } catch {
      // Fallback to default entities
    }
  }

  const articles = await getAllPublicArticles(80);
  return rows.map((e) => {
    const eName = String(e.name || "").toLowerCase();
    const matching = articles.filter((a) => {
      if (Array.isArray(a.entity_slugs) && a.entity_slugs.includes(e.slug)) return true;
      const hay = `${a.title} ${a.excerpt} ${(a.tags || []).join(" ")}`.toLowerCase();
      return eName.length >= 4 && hay.includes(eName);
    });
    return {
      ...e,
      articleCount: matching.length,
    };
  });
}

export async function getEntityBySlug(slug) {
  const entities = await getPublicEntities();
  const entity = entities.find((e) => e.slug === slug);
  if (!entity) return null;

  const articles = await getAllPublicArticles(80);
  const eName = String(entity.name || "").toLowerCase();
  const relatedArticles = articles.filter((a) => {
    if (Array.isArray(a.entity_slugs) && a.entity_slugs.includes(entity.slug)) return true;
    const hay = `${a.title} ${a.excerpt} ${(a.tags || []).join(" ")}`.toLowerCase();
    return eName.length >= 4 && hay.includes(eName);
  });

  return { entity, articles: relatedArticles };
}

export async function getPublicAuthors() {
  const articles = await getAllPublicArticles(100);
  let dbAuthors = [];

  if (isSupabaseConfigured) {
    try {
      const ext = await supabase
        .from("authors")
        .select("id, name, role, avatar_url, bio, slug, expertise, affiliation, credentials, social_links, joined_at");
      if (!ext.error && Array.isArray(ext.data)) {
        dbAuthors = ext.data;
      } else {
        const core = await supabase
          .from("authors")
          .select("id, name, role, avatar_url, bio");
        if (!core.error && Array.isArray(core.data)) {
          dbAuthors = core.data;
        }
      }
    } catch {
      // ignore
    }
  }

  const map = new Map();

  for (const member of EDITORIAL_TEAM) {
    const slug = slugifyText(member.name);
    map.set(member.name.toLowerCase(), {
      slug,
      name: member.name,
      role: member.role,
      bio: member.desc,
      avatar_url: null,
      expertise: member.shortBadge,
      affiliation: "KEMUTNEWS",
      credentials: "Tim Redaksi KEMUTNEWS",
      social_links: {},
      isEditorialTeam: true,
      profileHref: member.href === "/redaksi/pimpinan-redaksi" ? member.href : `/penulis/${slug}`,
    });
  }

  for (const row of dbAuthors) {
    const key = String(row.name || "").trim().toLowerCase();
    if (!key) continue;
    const prev = map.get(key);
    const resolved = resolveAuthorPresentation({
      name: row.name,
      role: row.role,
      avatar_url: row.avatar_url,
      affiliation: row.affiliation,
    });
    const slug = row.slug || prev?.slug || slugifyText(resolved.name);
    map.set(key, {
      ...prev,
      slug,
      name: resolved.name,
      role: resolved.role,
      bio: row.bio || prev?.bio || "",
      avatar_url: row.avatar_url || prev?.avatar_url || null,
      expertise: row.expertise || prev?.expertise || "",
      affiliation: row.affiliation || resolved.affiliation || prev?.affiliation || "",
      credentials: row.credentials || prev?.credentials || "",
      social_links: row.social_links || {},
      joined_at: row.joined_at || null,
      isEditorialTeam: resolved.isEditorialTeam,
      profileHref:
        resolved.name === "Viky Aditama"
          ? "/redaksi/pimpinan-redaksi"
          : `/penulis/${slug}`,
    });
  }

  return Array.from(map.values()).map((author) => {
    const authorArticles = articles.filter(
      (a) =>
        a.author?.name?.toLowerCase() === author.name.toLowerCase() ||
        (Array.isArray(a.collaborators) &&
          a.collaborators.some((c) => c.name?.toLowerCase() === author.name.toLowerCase()))
    );
    return {
      ...author,
      articleCount: authorArticles.length,
    };
  });
}

export async function getPublicAuthorBySlug(slug) {
  const authors = await getPublicAuthors();
  const author = authors.find((a) => a.slug === slug);
  if (!author) return null;
  const articles = await getArticlesByAuthorName(author.name);
  return { author, articles };
}

function getTodayWibDate() {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
}

export async function getActiveAds() {
  if (!isSupabaseConfigured || !supabase) return [];

  try {
    const { data, error } = await supabase
      .from("brand_ads")
      .select(
        "id, brand_name, title, description, badge_label, image_url, target_url, cta_text, placement, priority, start_date, end_date"
      )
      .eq("is_active", true)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !Array.isArray(data)) return [];

    const today = getTodayWibDate();
    return data.filter((ad) => {
      if (ad.start_date && String(ad.start_date) > today) return false;
      if (ad.end_date && String(ad.end_date) < today) return false;
      return Boolean(ad.target_url);
    });
  } catch {
    return [];
  }
}