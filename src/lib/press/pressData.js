import { createClient } from "@/lib/supabase/server";
import { hydrateArticleEditorialData } from "@/lib/editorial/articleCodec";
import { DEFAULT_PRESS_SETTINGS, SYSTEM_TEMPLATES } from "./templateRegistry";
import { adaptArticleForPress } from "./articleAdapter";
import { analyzeArticleContent } from "./contentAnalyzer";

const ARTICLE_SELECT_EXT =
  "id, slug, title, subheadline, excerpt, content, cover_image_url, image_caption, image_credit, reading_time_minutes, is_featured, is_breaking, published_at, updated_at, editorial_status, template_key, blocks, sources, categories ( slug, name ), authors ( name, role, avatar_url )";

const ARTICLE_SELECT_CORE =
  "id, slug, title, excerpt, content, cover_image_url, reading_time_minutes, is_featured, is_breaking, published_at, categories ( slug, name ), authors ( name, role, avatar_url )";

function isMissingPressTable(error) {
  if (!error) return false;
  const msg = String(error.message || "");
  return error.code === "42P01" || /press_publications|press_templates|press_exports|press_settings/i.test(msg);
}

export async function getCmsArticlesForPressPicker(limit = 80) {
  const supabase = createClient();
  let res = await supabase
    .from("articles")
    .select(ARTICLE_SELECT_EXT)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (res.error && /column|schema cache/i.test(res.error.message || "")) {
    res = await supabase
      .from("articles")
      .select(ARTICLE_SELECT_CORE)
      .order("published_at", { ascending: false })
      .limit(limit);
  }

  if (res.error || !Array.isArray(res.data)) return [];

  return res.data.map((row) => {
    const hydrated = hydrateArticleEditorialData(row) || {};
    const adapted = adaptArticleForPress(row);
    const analysis = analyzeArticleContent(adapted);
    return {
      ...row,
      editorial_status: hydrated.editorial_status || "published",
      adapted,
      analysis,
    };
  });
}

export async function getCmsArticlesByIds(ids = []) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  if (unique.length === 0) return new Map();

  const supabase = createClient();
  let res = await supabase
    .from("articles")
    .select(ARTICLE_SELECT_EXT)
    .in("id", unique);

  if (res.error && /column|schema cache/i.test(res.error.message || "")) {
    res = await supabase
      .from("articles")
      .select(ARTICLE_SELECT_CORE)
      .in("id", unique);
  }

  const map = new Map();
  if (!res.error && Array.isArray(res.data)) {
    for (const row of res.data) {
      map.set(row.id, row);
    }
  }
  return map;
}

export async function getPressSettings() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("press_settings")
      .select("key, value")
      .eq("key", "global")
      .maybeSingle();
    if (error || !data?.value) return { ...DEFAULT_PRESS_SETTINGS };
    return { ...DEFAULT_PRESS_SETTINGS, ...data.value };
  } catch {
    return { ...DEFAULT_PRESS_SETTINGS };
  }
}

export async function getPressTemplates() {
  const supabase = createClient();
  let custom = [];
  let migrationRequired = false;
  try {
    const { data, error } = await supabase
      .from("press_templates")
      .select("id, key, name, description, archetype, config, is_system, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      migrationRequired = isMissingPressTable(error);
    } else if (Array.isArray(data)) {
      custom = data.filter((t) => !t.is_system);
    }
  } catch {
    migrationRequired = true;
  }

  return {
    systemTemplates: SYSTEM_TEMPLATES,
    customTemplates: custom,
    allTemplates: [...SYSTEM_TEMPLATES, ...custom],
    migrationRequired,
  };
}

export async function getPressPublications({ mode = null, limit = 60 } = {}) {
  const supabase = createClient();
  try {
    let query = supabase
      .from("press_publications")
      .select(
        "id, mode, title, edition_title, edition_number, volume_label, publication_date, status, paper_size, orientation, archetype, template_key, primary_article_id, cover_image_url, created_by, published_at, created_at, updated_at"
      )
      .order("updated_at", { ascending: false })
      .limit(limit);

    if (mode) query = query.eq("mode", mode);

    const { data, error } = await query;
    if (error) {
      return { data: [], migrationRequired: isMissingPressTable(error) };
    }
    return { data: data || [], migrationRequired: false };
  } catch {
    return { data: [], migrationRequired: true };
  }
}

export async function getPressPublicationById(id) {
  const supabase = createClient();
  const { data: pub, error } = await supabase
    .from("press_publications")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !pub) return null;

  const { data: links } = await supabase
    .from("press_publication_articles")
    .select("*")
    .eq("publication_id", id)
    .order("position", { ascending: true });

  const linkRows = links || [];
  const articleIds = [
    pub.primary_article_id,
    ...linkRows.map((l) => l.article_id),
  ].filter(Boolean);

  const articlesMap = await getCmsArticlesByIds(articleIds);

  let hasSourceUpdates = false;
  const resolvedEntries = linkRows.map((link) => {
    const rawArticle = link.article_id ? articlesMap.get(link.article_id) || null : null;
    const sourceTs = rawArticle?.updated_at || rawArticle?.published_at || null;
    if (
      sourceTs &&
      link.source_updated_at &&
      new Date(sourceTs).getTime() > new Date(link.source_updated_at).getTime() + 1000
    ) {
      hasSourceUpdates = true;
    }
    return {
      ...link,
      rawArticle,
    };
  });

  // Fallback for single mode if press_publication_articles was empty
  if (pub.mode === "single" && resolvedEntries.length === 0 && pub.primary_article_id) {
    const primaryRaw = articlesMap.get(pub.primary_article_id) || null;
    if (primaryRaw) {
      resolvedEntries.push({
        id: `fallback-${pub.primary_article_id}`,
        publication_id: pub.id,
        article_id: primaryRaw.id,
        article_slug: primaryRaw.slug,
        cached_title: primaryRaw.title,
        position: 0,
        role: "headline",
        rawArticle: primaryRaw,
      });
    }
  }

  const [{ customTemplates }, settings] = await Promise.all([
    getPressTemplates(),
    getPressSettings(),
  ]);

  return {
    publication: pub,
    entries: resolvedEntries,
    hasSourceUpdates,
    customTemplates,
    settings,
  };
}

export async function getPressExports(limit = 50) {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("press_exports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      return { data: [], migrationRequired: isMissingPressTable(error) };
    }
    return { data: data || [], migrationRequired: false };
  } catch {
    return { data: [], migrationRequired: true };
  }
}

export async function getPressDashboardData() {
  const [pubsRes, exportsRes, settings] = await Promise.all([
    getPressPublications({ limit: 40 }),
    getPressExports(12),
    getPressSettings(),
  ]);

  const allPubs = pubsRes.data || [];
  const newspapers = allPubs.filter((p) => p.mode === "single");
  const editions = allPubs.filter((p) => p.mode === "edition");

  return {
    migrationRequired: pubsRes.migrationRequired || exportsRes.migrationRequired,
    stats: {
      totalSingle: newspapers.length,
      totalEditions: editions.length,
      publishedCount: allPubs.filter((p) => p.status === "published").length,
      draftCount: allPubs.filter((p) => p.status === "draft").length,
      totalExports: (exportsRes.data || []).length,
    },
    recentPublications: allPubs.slice(0, 8),
    recentExports: (exportsRes.data || []).slice(0, 6),
    settings,
  };
}
