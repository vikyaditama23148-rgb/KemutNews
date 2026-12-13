import { createClient } from "@/lib/supabase/server";
import { hydrateArticleEditorialData } from "@/lib/editorial/articleCodec";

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