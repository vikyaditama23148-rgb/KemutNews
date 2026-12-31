import { createClient } from "@/lib/supabase/server";
import { hydrateArticleEditorialData } from "@/lib/editorial/articleCodec";
import { evaluateArticleSeoIntelligence } from "@/lib/seo/seoIntelligence";

export async function getAdminArticles() {
  const supabase = createClient();
  const ext = await supabase
    .from("articles")
    .select(
      "id, slug, title, cover_image_url, content, is_featured, is_breaking, view_count, published_at, editorial_status, template_key, scheduled_at, categories ( name ), authors ( name )"
    )
    .order("published_at", { ascending: false });

  if (!ext.error) {
    return (ext.data || []).map((row) => ({
      ...row,
      editorial_status: hydrateArticleEditorialData(row)?.editorial_status || "published",
    }));
  }

  const fallback = await supabase
    .from("articles")
    .select(
      "id, slug, title, cover_image_url, content, is_featured, is_breaking, view_count, published_at, categories ( name ), authors ( name )"
    )
    .order("published_at", { ascending: false });

  if (fallback.error) throw fallback.error;
  return (fallback.data || []).map((row) => ({
    ...row,
    editorial_status: hydrateArticleEditorialData(row)?.editorial_status || "published",
  }));
}

export async function getAdminArticleById(id) {
  const supabase = createClient();
  let row = null;

  const ext = await supabase
    .from("articles")
    .select(
      "id, slug, title, subheadline, excerpt, content, cover_image_url, image_caption, image_credit, category_id, reading_time_minutes, is_featured, is_breaking, tags, seo_title, meta_description, canonical_url, editorial_status, template_key, blocks, sources, checklist, update_history, scheduled_at, updated_at, authors ( name, role )"
    )
    .eq("id", id)
    .single();

  if (!ext.error && ext.data) {
    row = ext.data;
  } else {
    const core = await supabase
      .from("articles")
      .select(
        "id, slug, title, excerpt, content, cover_image_url, category_id, reading_time_minutes, is_featured, is_breaking, authors ( name, role )"
      )
      .eq("id", id)
      .single();
    if (core.error) throw core.error;
    row = core.data;
  }

  const hydrated = hydrateArticleEditorialData(row);
  return {
    ...row,
    ...hydrated,
  };
}

export async function getArticleRevisionsAndReviews(articleId) {
  const supabase = createClient();
  let revisions = [];
  let reviews = [];

  try {
    const [revRes, reviewRes] = await Promise.all([
      supabase
        .from("article_revisions")
        .select("id, version_number, title, subheadline, excerpt, blocks, editorial_status, editor_email, change_note, created_at")
        .eq("article_id", articleId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("editorial_reviews")
        .select("id, from_status, to_status, reviewer_email, notes, created_at")
        .eq("article_id", articleId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    if (!revRes.error) revisions = revRes.data || [];
    if (!reviewRes.error) reviews = reviewRes.data || [];
  } catch {
    // Tables may not exist before SQL migration
  }

  return { revisions, reviews };
}

export async function getAdminCustomTemplates() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("article_templates")
      .select("id, key, name, description, category_slug, recommended_length, blocks, created_at")
      .order("created_at", { ascending: false });
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export async function getAdminMediaBucketItems() {
  const supabase = createClient();
  const folders = ["covers", "articles", "infographics", "avatars", "documents", "tokoh", "galeri"];
  const results = [];

  for (const folder of folders) {
    try {
      const { data, error } = await supabase.storage.from("kemutnews-media").list(folder, {
        limit: 40,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (!error && Array.isArray(data)) {
        for (const file of data) {
          if (!file.name || file.name === ".emptyFolderPlaceholder") continue;
          const path = `${folder}/${file.name}`;
          const { data: pub } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
          results.push({
            folder,
            name: file.name,
            path,
            url: pub?.publicUrl || "",
            created_at: file.created_at || null,
          });
        }
      }
    } catch {
      // ignore missing folder
    }
  }
  return results;
}

export async function getAdminAnalyticsSummary() {
  const supabase = createClient();
  const [articlesRes, commentsRes, reactionsRes] = await Promise.all([
    supabase
      .from("articles")
      .select("id, slug, title, view_count, published_at, categories ( name, slug )")
      .order("view_count", { ascending: false }),
    supabase.from("comments").select("id, status", { count: "exact" }),
    supabase.from("article_reactions").select("id, emoji", { count: "exact" }),
  ]);

  const articles = articlesRes.data || [];
  const totalViews = articles.reduce((sum, a) => sum + (a.view_count || 0), 0);

  const byCategoryMap = new Map();
  for (const a of articles) {
    const catName = a.categories?.name || "Tanpa Kategori";
    const cur = byCategoryMap.get(catName) || { name: catName, articles: 0, views: 0 };
    cur.articles += 1;
    cur.views += a.view_count || 0;
    byCategoryMap.set(catName, cur);
  }

  return {
    totalArticles: articles.length,
    totalViews,
    totalComments: commentsRes.data?.length || 0,
    totalReactions: reactionsRes.data?.length || 0,
    topArticles: articles.slice(0, 10),
    categoryStats: Array.from(byCategoryMap.values()).sort((a, b) => b.views - a.views),
  };
}

export async function getCategoriesForAdmin() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name")
    .order("name", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getAdminCategoryList() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description")
    .order("name", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getAdminCategoryById(id) {
  const supabase = createClient();
  const ext = await supabase
    .from("categories")
    .select("id, slug, name, description, seo_title, meta_description, division")
    .eq("id", id)
    .single();
  if (!ext.error && ext.data) return ext.data;

  const { data, error } = await supabase
    .from("categories")
    .select("id, slug, name, description")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function getAdminTokohList() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tokoh")
    .select("id, slug, name, role, photo_url, short_description")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getAdminTokohById(id) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("tokoh")
    .select("id, slug, name, role, photo_url, short_description, full_bio")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function getAdminVideoList() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("videos")
    .select("id, title, thumbnail_url, video_url, category, duration_seconds, is_featured, published_at")
    .order("published_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getAdminVideoById(id) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("videos")
    .select("id, title, thumbnail_url, video_url, category, duration_seconds, is_featured")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function getAdminGalleryList() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url, caption, event_name, taken_at")
    .order("taken_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getAdminGalleryById(id) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .select("id, image_url, caption, event_name, taken_at")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function getAdminAgendaList() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("agenda_items")
    .select("id, title, event_date, event_time, location, description")
    .order("event_date", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getAdminAgendaById(id) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("agenda_items")
    .select("id, title, event_date, event_time, location, description")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

export async function getAdminStats() {
  const supabase = createClient();
  const [articles, tokoh, gallery, videos, agenda, pendingComments] = await Promise.all([
    supabase.from("articles").select("id", { count: "exact", head: true }),
    supabase.from("tokoh").select("id", { count: "exact", head: true }),
    supabase.from("gallery_items").select("id", { count: "exact", head: true }),
    supabase.from("videos").select("id", { count: "exact", head: true }),
    supabase.from("agenda_items").select("id", { count: "exact", head: true }),
    supabase.from("comments").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return {
    articles: articles.count || 0,
    tokoh: tokoh.count || 0,
    gallery: gallery.count || 0,
    videos: videos.count || 0,
    agenda: agenda.count || 0,
    pendingComments: pendingComments.count || 0,
  };
}

export async function getAdminComments() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("comments")
    .select("id, article_slug, name, email, website, content, status, created_at, articles ( title )")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

// ---------------------------------------------------------------------
// KEMUT NEWS 2.0: TOPICS, ENTITIES, AUTHORS, REDIRECTS, RBAC, SEO AUDIT
// ---------------------------------------------------------------------

export async function getAdminTopics() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("topics")
      .select("id, slug, name, description, division, subtopics, seo_title, meta_description, created_at")
      .order("name", { ascending: true });
    if (error) return { data: [], migrationRequired: true };
    return { data: data || [], migrationRequired: false };
  } catch {
    return { data: [], migrationRequired: true };
  }
}

export async function getAdminEntities() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("entities")
      .select("id, slug, name, entity_type, summary, description, metadata, created_at")
      .order("name", { ascending: true });
    if (error) return { data: [], migrationRequired: true };
    return { data: data || [], migrationRequired: false };
  } catch {
    return { data: [], migrationRequired: true };
  }
}

export async function getAdminAuthors() {
  const supabase = createClient();
  try {
    const [ext, articlesRes] = await Promise.all([
      supabase
        .from("authors")
        .select("id, name, role, avatar_url, bio, slug, expertise, affiliation, credentials, social_links, joined_at")
        .order("name", { ascending: true }),
      supabase.from("articles").select("author_id"),
    ]);

    const articleCountMap = new Map();
    for (const row of articlesRes.data || []) {
      if (row.author_id) {
        articleCountMap.set(row.author_id, (articleCountMap.get(row.author_id) || 0) + 1);
      }
    }

    if (!ext.error) {
      return {
        data: (ext.data || []).map((a) => ({
          ...a,
          articleCount: articleCountMap.get(a.id) || 0,
        })),
        extendedColumnsReady: true,
      };
    }

    const core = await supabase
      .from("authors")
      .select("id, name, role, avatar_url, bio")
      .order("name", { ascending: true });
    return {
      data: (core.data || []).map((a) => ({
        ...a,
        articleCount: articleCountMap.get(a.id) || 0,
      })),
      extendedColumnsReady: false,
    };
  } catch {
    return { data: [], extendedColumnsReady: false };
  }
}

export async function getAdminRedirects() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("redirects")
      .select("id, source_path, target_path, status_code, hits, is_active, created_at")
      .order("created_at", { ascending: false });
    if (error) return { data: [], migrationRequired: true };
    return { data: data || [], migrationRequired: false };
  } catch {
    return { data: [], migrationRequired: true };
  }
}

export async function getAdminNewsroomRoles() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("newsroom_roles")
      .select("id, email, display_name, role_key, can_publish, notes, updated_at")
      .order("created_at", { ascending: true });
    if (error) return { data: [], migrationRequired: true };
    return { data: data || [], migrationRequired: false };
  } catch {
    return { data: [], migrationRequired: true };
  }
}

export async function getCurrentAdminPermissions() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return { email: "", roleKey: "contributor", canPublish: false };
  }

  try {
    const { data, error } = await supabase
      .from("newsroom_roles")
      .select("role_key, can_publish, display_name")
      .ilike("email", user.email)
      .maybeSingle();

    if (error || !data) {
      return { email: user.email, roleKey: "super_admin", canPublish: true };
    }
    return {
      email: user.email,
      displayName: data.display_name || "",
      roleKey: data.role_key || "editor",
      canPublish: Boolean(data.can_publish),
    };
  } catch {
    return { email: user.email, roleKey: "super_admin", canPublish: true };
  }
}

export async function getTechnicalSeoAudit() {
  const articles = await getAdminArticles();
  const alerts = [];
  let publishedCount = 0;
  let draftOrReviewCount = 0;

  for (const row of articles) {
    const status = row.editorial_status || "published";
    if (status === "published") publishedCount += 1;
    else draftOrReviewCount += 1;

    const hydrated = hydrateArticleEditorialData(row) || {};
    const cleanText = String(hydrated.cleanContent || "");
    const issues = [];

    if (!row.cover_image_url) issues.push("Belum ada gambar sampul (OG Image)");
    if (!hydrated.meta_description && cleanText.length < 80) {
      issues.push("Meta description & ringkasan masih tipis");
    }
    if (!hydrated.seo_title && String(row.title || "").length > 75) {
      issues.push("Judul > 75 karakter tanpa custom SEO Title");
    }
    if (!row.categories?.name) issues.push("Belum ditetapkan kategori");

    if (issues.length > 0) {
      alerts.push({
        id: row.id,
        slug: row.slug,
        title: row.title,
        status,
        issues,
      });
    }
  }

  return {
    totalArticles: articles.length,
    publishedCount,
    draftOrReviewCount,
    alertsCount: alerts.length,
    alerts: alerts.slice(0, 20),
  };
}

/**
 * Menghitung ringkasan & daftar artikel SEO Intelligence langsung dari database Supabase aktual
 * dalam satu kali query terpusat (tanpa N+1 query atau dummy data).
 */
export async function getAdminSeoIntelligenceOverview() {
  const supabase = createClient();
  let rows = [];

  const ext = await supabase
    .from("articles")
    .select(
      "id, slug, title, subheadline, excerpt, content, cover_image_url, image_caption, image_credit, category_id, reading_time_minutes, seo_title, meta_description, canonical_url, editorial_status, template_key, blocks, sources, scheduled_at, published_at, updated_at, categories ( id, slug, name ), authors ( name, role )"
    )
    .order("published_at", { ascending: false });

  if (!ext.error && Array.isArray(ext.data)) {
    rows = ext.data;
  } else {
    const core = await supabase
      .from("articles")
      .select(
        "id, slug, title, excerpt, content, cover_image_url, category_id, reading_time_minutes, published_at, categories ( id, slug, name ), authors ( name, role )"
      )
      .order("published_at", { ascending: false });
    if (core.error) throw core.error;
    rows = core.data || [];
  }

  let scoreSum = 0;
  let excellentCount = 0;
  let goodCount = 0;
  let needsImprovementCount = 0;
  let poorCount = 0;
  let withBlockerCount = 0;
  let missingMetaCount = 0;
  let missingAltCount = 0;
  let missingInternalLinksCount = 0;

  const categoryDistMap = new Map();
  const authorsSet = new Set();
  const categoriesSet = new Set();
  const items = [];

  for (const row of rows) {
    const hydrated = hydrateArticleEditorialData(row) || {};
    const catName = row.categories?.name || "Tanpa Kategori";
    const catSlug = row.categories?.slug || "";
    const authorName = row.authors?.name || "Redaksi KEMUTNEWS";

    const ev = evaluateArticleSeoIntelligence({
      title: row.title,
      subheadline: hydrated.subheadline,
      excerpt: row.excerpt,
      slug: row.slug,
      coverUrl: row.cover_image_url,
      imageCaption: hydrated.image_caption,
      imageCredit: hydrated.image_credit,
      seoTitle: hydrated.seo_title,
      metaDescription: hydrated.meta_description,
      canonicalUrl: hydrated.canonical_url,
      focusKeyword: hydrated.focus_keyword,
      robotsDirective: hydrated.robots_directive,
      editorialStatus: hydrated.editorial_status,
      scheduledAt: hydrated.scheduled_at,
      publishedAt: row.published_at,
      updatedAt: hydrated.updated_at,
      division: hydrated.division,
      articleType: hydrated.article_type,
      templateKey: hydrated.template_key,
      categoryId: row.category_id,
      categoryName: catName,
      categorySlug: catSlug,
      authorName,
      readingTimeMinutes: row.reading_time_minutes,
      blocks: hydrated.blocks,
      legacyMarkdown: hydrated.cleanContent,
      sources: hydrated.sources,
    });

    scoreSum += ev.score;
    if (ev.score >= 80) excellentCount += 1;
    else if (ev.score >= 65) goodCount += 1;
    else if (ev.score >= 50) needsImprovementCount += 1;
    else poorCount += 1;

    if (ev.technicalBlockers.length > 0) withBlockerCount += 1;
    if (!ev.metrics.hasMetaDescription) missingMetaCount += 1;
    if (ev.metrics.missingImageAltCount > 0 || ev.metrics.imageCount === 0) missingAltCount += 1;
    if (ev.metrics.internalLinksCount === 0) missingInternalLinksCount += 1;

    categoriesSet.add(catName);
    authorsSet.add(authorName);

    const catEntry = categoryDistMap.get(catName) || {
      category: catName,
      total: 0,
      avgScore: 0,
      scoreSum: 0,
      excellent: 0,
      good: 0,
      needsWork: 0,
      blockers: 0,
    };
    catEntry.total += 1;
    catEntry.scoreSum += ev.score;
    if (ev.score >= 80) catEntry.excellent += 1;
    else if (ev.score >= 65) catEntry.good += 1;
    else catEntry.needsWork += 1;
    if (ev.technicalBlockers.length > 0) catEntry.blockers += 1;
    categoryDistMap.set(catName, catEntry);

    items.push({
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: catName,
      author: authorName,
      status: hydrated.editorial_status || "published",
      publishedAt: row.published_at || null,
      score: ev.score,
      grade: ev.grade,
      color: ev.color,
      profileLabel: ev.profile.label,
      focusKeyword: hydrated.focus_keyword || "",
      blockerCount: ev.technicalBlockers.length,
      blockerTitles: ev.technicalBlockers.map((b) => b.title),
      isNoIndex: ev.metrics.isNoIndex,
      hasMetaDescription: ev.metrics.hasMetaDescription,
      missingImageAltCount: ev.metrics.missingImageAltCount,
      imageCount: ev.metrics.imageCount,
      internalLinksCount: ev.metrics.internalLinksCount,
      redCount: ev.counts.red,
      yellowCount: ev.counts.yellow,
    });
  }

  const categoryDistribution = Array.from(categoryDistMap.values())
    .map((c) => ({
      category: c.category,
      total: c.total,
      avgScore: c.total > 0 ? Math.round(c.scoreSum / c.total) : 0,
      excellent: c.excellent,
      good: c.good,
      needsWork: c.needsWork,
      blockers: c.blockers,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    summary: {
      totalArticles: rows.length,
      averageScore: rows.length > 0 ? Math.round(scoreSum / rows.length) : 0,
      excellentCount,
      goodCount,
      needsImprovementCount: needsImprovementCount + poorCount,
      poorCount,
      withBlockerCount,
      missingMetaCount,
      missingAltCount,
      missingInternalLinksCount,
    },
    categoryDistribution,
    filterOptions: {
      categories: Array.from(categoriesSet).sort(),
      authors: Array.from(authorsSet).sort(),
    },
    items,
  };
}

export async function getAdminAdsList() {
  const supabase = createClient();
  try {
    const { data, error } = await supabase
      .from("brand_ads")
      .select(
        "id, brand_name, title, description, badge_label, image_url, target_url, cta_text, placement, is_active, priority, start_date, end_date, view_count, click_count, created_at, updated_at"
      )
      .order("is_active", { ascending: false })
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return { data: [], tableMissing: error.code === "42P01" || /brand_ads/i.test(error.message || "") };
    }
    return { data: data || [], tableMissing: false };
  } catch {
    return { data: [], tableMissing: true };
  }
}

export async function getAdminAdById(id) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("brand_ads")
    .select(
      "id, brand_name, title, description, badge_label, image_url, target_url, cta_text, placement, is_active, priority, start_date, end_date, view_count, click_count"
    )
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}