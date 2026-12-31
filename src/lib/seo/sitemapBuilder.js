// KEMUT NEWS — Core Sitemap Filter, Canonical & XML Image Sitemap Builder
// Pure module (no database or browser dependencies) for reliable server rendering & unit tests.

export const DEFAULT_PRODUCTION_SITE_URL = "https://kemut-news.vercel.app";
export const MAX_SITEMAP_URLS = 50000;

export const SITEMAP_STATIC_PAGES = [
  { path: "", priority: 1.0, changeFrequency: "hourly" },
  { path: "/pengetahuan", priority: 0.9, changeFrequency: "daily" },
  { path: "/opini", priority: 0.8, changeFrequency: "daily" },
  { path: "/topik", priority: 0.8, changeFrequency: "weekly" },
  { path: "/entitas", priority: 0.7, changeFrequency: "weekly" },
  { path: "/penulis", priority: 0.6, changeFrequency: "weekly" },
  { path: "/tentang", priority: 0.5, changeFrequency: "monthly" },
  { path: "/redaksi", priority: 0.5, changeFrequency: "monthly" },
  { path: "/redaksi/pimpinan-redaksi", priority: 0.5, changeFrequency: "monthly" },
  { path: "/pedoman-pemberitaan", priority: 0.4, changeFrequency: "monthly" },
  { path: "/cek-fakta", priority: 0.4, changeFrequency: "monthly" },
  { path: "/koreksi-dan-hak-jawab", priority: 0.4, changeFrequency: "monthly" },
  { path: "/kebijakan-ai", priority: 0.3, changeFrequency: "monthly" },
  { path: "/kebijakan-iklan", priority: 0.3, changeFrequency: "monthly" },
  { path: "/kontak", priority: 0.4, changeFrequency: "monthly" },
  { path: "/pengumuman", priority: 0.4, changeFrequency: "weekly" },
  { path: "/privasi", priority: 0.2, changeFrequency: "yearly" },
  { path: "/ketentuan", priority: 0.2, changeFrequency: "yearly" },
  { path: "/tokoh", priority: 0.6, changeFrequency: "weekly" },
  { path: "/galeri", priority: 0.5, changeFrequency: "weekly" },
  { path: "/video", priority: 0.6, changeFrequency: "weekly" },
  { path: "/agenda", priority: 0.6, changeFrequency: "weekly" },
];

/**
 * Strips XML 1.0 illegal control characters and escapes special XML entities.
 */
export function escapeXml(value) {
  const clean = String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  return clean
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Normalizes site base URL (no trailing slash).
 */
export function normalizeSiteUrl(rawSiteUrl) {
  const candidate = String(rawSiteUrl || DEFAULT_PRODUCTION_SITE_URL).trim();
  try {
    const parsed = new URL(candidate);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return DEFAULT_PRODUCTION_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_PRODUCTION_SITE_URL;
  }
}

/**
 * Normalizes pathname consistently without trailing slash (except root "/").
 */
function normalizePathname(pathname) {
  const p = String(pathname || "").trim();
  if (!p || p === "/") return "";
  const ensured = p.startsWith("/") ? p : `/${p}`;
  return ensured.replace(/\/+$/, "");
}

/**
 * Detects any noindex / none directive across case & comma/space variations
 * such as "noindex, follow", "noindex,nofollow", "NOINDEX", or "none".
 */
export function hasNoIndexDirective(robotsDirective) {
  const raw = String(robotsDirective || "").trim().toLowerCase();
  if (!raw) return false;
  const tokens = raw.split(/[\s,;]+/).filter(Boolean);
  return tokens.includes("noindex") || tokens.includes("none");
}

/**
 * Checks article publication visibility & scheduling (identical semantics to public pages).
 */
export function isArticlePublishedAndLive(article, nowMs = Date.now()) {
  if (!article) return false;
  const status = String(article.editorial_status || "").trim().toLowerCase();
  if (status && status !== "published" && status !== "scheduled") {
    return false;
  }
  if (status === "scheduled") {
    if (!article.scheduled_at) return false;
    const scheduledMs = Date.parse(article.scheduled_at);
    if (Number.isNaN(scheduledMs)) return false;
    return scheduledMs <= nowMs;
  }
  return true;
}

/**
 * Validates and converts a timestamp to ISO 8601. Returns null when invalid or missing.
 * Never invents current request time as fallback.
 */
export function resolveValidIsoDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Resolves article lastModified strictly from updated_at or published_at fallback.
 */
export function resolveArticleLastModified(article) {
  if (!article) return null;
  return resolveValidIsoDate(article.updated_at) || resolveValidIsoDate(article.published_at) || null;
}

/**
 * Resolves valid same-origin canonical URL for an article without inconsistent trailing slashes.
 * Returns null when slug is invalid or when canonical points externally/malformed.
 */
export function resolveArticleSitemapUrl(article, siteUrl = DEFAULT_PRODUCTION_SITE_URL) {
  const base = normalizeSiteUrl(siteUrl);
  const rawSlug = String(article?.slug || "").trim().replace(/^\/+|\/+$/g, "");
  if (!rawSlug || /[\s?#]/.test(rawSlug)) {
    return null;
  }

  const encodedSlug = rawSlug
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(decodeURIComponentSafe(seg)))
    .join("/");

  const defaultUrl = `${base}/artikel/${encodedSlug}`;
  const rawCanonical = String(article?.canonical_url || "").trim();
  if (!rawCanonical) {
    return defaultUrl;
  }

  if (rawCanonical.startsWith("/")) {
    const normPath = normalizePathname(rawCanonical);
    return normPath ? `${base}${normPath}` : null;
  }

  if (/^https?:\/\//i.test(rawCanonical)) {
    try {
      const parsed = new URL(rawCanonical);
      const baseParsed = new URL(base);
      // Exclude cross-domain canonical URLs from this site's XML sitemap
      if (parsed.hostname.toLowerCase() !== baseParsed.hostname.toLowerCase()) {
        return null;
      }
      const normPath = normalizePathname(parsed.pathname);
      const search = parsed.search || "";
      return `${baseParsed.origin}${normPath}${search}`;
    } catch {
      return null;
    }
  }

  return null;
}

function decodeURIComponentSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Resolves an absolute, valid HTTP(S) image URL from cover_image_url without guessing.
 */
export function resolveValidImageUrl(rawUrl, siteUrl = DEFAULT_PRODUCTION_SITE_URL) {
  const raw = String(rawUrl || "").trim();
  if (!raw) return null;
  if (/^(?:data|blob|javascript|mailto|tel):/i.test(raw)) return null;

  const base = normalizeSiteUrl(siteUrl);
  const candidate = raw.startsWith("/") ? `${base}${raw}` : raw;

  try {
    const parsed = new URL(candidate);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Determines whether an article qualifies for the public XML sitemap.
 */
export function isArticleEligibleForSitemap(
  article,
  { siteUrl = DEFAULT_PRODUCTION_SITE_URL, nowMs = Date.now() } = {}
) {
  if (!isArticlePublishedAndLive(article, nowMs)) return false;
  if (hasNoIndexDirective(article.robots_directive)) return false;
  const resolvedUrl = resolveArticleSitemapUrl(article, siteUrl);
  return Boolean(resolvedUrl);
}

/**
 * Filters a list of normalized articles into deduplicated sitemap-ready records.
 */
export function prepareSitemapArticles(
  articles = [],
  { siteUrl = DEFAULT_PRODUCTION_SITE_URL, nowMs = Date.now() } = {}
) {
  const seenUrls = new Set();
  const seenSlugs = new Set();
  const result = [];

  for (const article of articles || []) {
    if (!isArticleEligibleForSitemap(article, { siteUrl, nowMs })) continue;

    const url = resolveArticleSitemapUrl(article, siteUrl);
    const slugKey = String(article.slug || "").trim().toLowerCase();
    if (!url || seenUrls.has(url) || seenSlugs.has(slugKey)) continue;

    seenUrls.add(url);
    seenSlugs.add(slugKey);

    const imageUrl = resolveValidImageUrl(article.cover_image_url, siteUrl);
    result.push({
      slug: String(article.slug).trim(),
      url,
      title: String(article.title || "").trim(),
      lastModified: resolveArticleLastModified(article),
      published_at: resolveArticleLastModified(article),
      updated_at: resolveValidIsoDate(article.updated_at),
      categorySlug: article.category?.slug || article.categorySlug || "",
      topic_slugs: Array.isArray(article.topic_slugs) ? article.topic_slugs : [],
      entity_slugs: Array.isArray(article.entity_slugs) ? article.entity_slugs : [],
      imageUrl,
      imageCaption: String(article.image_caption || "").trim(),
    });
  }

  return result;
}

/**
 * Combines static pages, taxonomies, profiles, and articles into deduplicated
 * sitemap entries capped at 50,000 URLs, using genuine timestamps only.
 */
export function buildSitemapEntries({
  siteUrl = DEFAULT_PRODUCTION_SITE_URL,
  articles = [],
  categories = [],
  topics = [],
  entities = [],
  authors = [],
  tokoh = [],
} = {}) {
  const base = normalizeSiteUrl(siteUrl);
  const seenUrls = new Set();
  const entries = [];

  // Latest authentic timestamp across published articles (if available)
  const latestArticleMs = articles.reduce((max, a) => {
    const t = a?.lastModified ? Date.parse(a.lastModified) : 0;
    return Number.isFinite(t) && t > max ? t : max;
  }, 0);
  const latestArticleIso = latestArticleMs > 0 ? new Date(latestArticleMs).toISOString() : null;

  const pushEntry = (entry) => {
    if (entries.length >= MAX_SITEMAP_URLS) return;
    if (!entry?.url || seenUrls.has(entry.url)) return;
    seenUrls.add(entry.url);
    entries.push(entry);
  };

  // 1. Static core & editorial policy pages (only homepage uses real latest article timestamp)
  for (const page of SITEMAP_STATIC_PAGES) {
    const path = normalizePathname(page.path);
    pushEntry({
      url: path ? `${base}${path}` : base,
      lastModified: page.path === "" ? latestArticleIso : null,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    });
  }

  // 2. Categories with real per-category article lastModified when available
  for (const c of categories || []) {
    const slug = String(c?.slug || "").trim().replace(/^\/+|\/+$/g, "");
    if (!slug) continue;
    const catLastMs = articles
      .filter((a) => a.categorySlug === slug && a.lastModified)
      .reduce((max, a) => Math.max(max, Date.parse(a.lastModified) || 0), 0);
    pushEntry({
      url: `${base}/kategori/${encodeURIComponent(slug)}`,
      lastModified: catLastMs > 0 ? new Date(catLastMs).toISOString() : null,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  // 3. Topic hubs
  for (const t of topics || []) {
    const slug = String(t?.slug || "").trim().replace(/^\/+|\/+$/g, "");
    if (!slug) continue;
    const topicLastMs = articles
      .filter((a) => Array.isArray(a.topic_slugs) && a.topic_slugs.includes(slug) && a.lastModified)
      .reduce((max, a) => Math.max(max, Date.parse(a.lastModified) || 0), 0);
    pushEntry({
      url: `${base}/topik/${encodeURIComponent(slug)}`,
      lastModified: topicLastMs > 0 ? new Date(topicLastMs).toISOString() : null,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  // 4. Entities (only meaningful hubs)
  for (const e of entities || []) {
    if (!(e?.articleCount > 0 || e?.description)) continue;
    const slug = String(e.slug || "").trim().replace(/^\/+|\/+$/g, "");
    if (!slug) continue;
    pushEntry({
      url: `${base}/entitas/${encodeURIComponent(slug)}`,
      lastModified: null,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  // 5. Public Authors (excluding Editor-in-Chief already listed in STATIC_PAGES)
  for (const a of authors || []) {
    if (!a?.profileHref || a.profileHref === "/redaksi/pimpinan-redaksi") continue;
    if (!(a.articleCount > 0 || a.bio)) continue;
    const path = normalizePathname(a.profileHref);
    if (!path) continue;
    pushEntry({
      url: `${base}${path}`,
      lastModified: null,
      changeFrequency: "monthly",
      priority: 0.5,
    });
  }

  // 6. Indexable Articles (with authentic lastModified and optional XML Image entry)
  for (const a of articles || []) {
    if (!a?.url) continue;
    const images = a.imageUrl
      ? [
          {
            loc: a.imageUrl,
            caption: a.imageCaption || "",
            title: a.title || "",
          },
        ]
      : [];
    pushEntry({
      url: a.url,
      lastModified: a.lastModified || null,
      changeFrequency: "monthly",
      priority: 0.8,
      images,
    });
  }

  // 7. Tokoh Profiles
  for (const t of tokoh || []) {
    const slug = String(t?.slug || "").trim().replace(/^\/+|\/+$/g, "");
    if (!slug) continue;
    const photoUrl = resolveValidImageUrl(t.photo_url, base);
    pushEntry({
      url: `${base}/tokoh/${encodeURIComponent(slug)}`,
      lastModified: null,
      changeFrequency: "monthly",
      priority: 0.5,
      images: photoUrl ? [{ loc: photoUrl, title: String(t.name || "").trim() }] : [],
    });
  }

  return entries;
}

/**
 * Serializes sitemap entries into standards-compliant XML Sitemap + Google Image Sitemap XML.
 */
export function renderSitemapXml(entries = []) {
  const capped = entries.slice(0, MAX_SITEMAP_URLS);
  const hasImages = capped.some((e) => Array.isArray(e.images) && e.images.length > 0);

  const openTag = hasImages
    ? `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`
    : `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

  const rows = capped
    .map((entry) => {
      const parts = [`    <loc>${escapeXml(entry.url)}</loc>`];
      if (entry.lastModified) {
        parts.push(`    <lastmod>${escapeXml(entry.lastModified)}</lastmod>`);
      }
      if (entry.changeFrequency) {
        parts.push(`    <changefreq>${escapeXml(entry.changeFrequency)}</changefreq>`);
      }
      if (typeof entry.priority === "number" && entry.priority >= 0 && entry.priority <= 1) {
        parts.push(`    <priority>${entry.priority.toFixed(1)}</priority>`);
      }
      if (Array.isArray(entry.images)) {
        for (const img of entry.images) {
          if (!img?.loc) continue;
          const imgLines = [`      <image:loc>${escapeXml(img.loc)}</image:loc>`];
          if (img.caption) {
            imgLines.push(`      <image:caption>${escapeXml(img.caption)}</image:caption>`);
          }
          if (img.title) {
            imgLines.push(`      <image:title>${escapeXml(img.title)}</image:title>`);
          }
          parts.push(`    <image:image>\n${imgLines.join("\n")}\n    </image:image>`);
        }
      }
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n${openTag}\n${rows}\n</urlset>\n`;
}
