"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findEditorialMember } from "@/lib/editorial/editorialTeam";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function resolveAuthorId(supabase, authorName, explicitRole = "") {
  const rawName = (authorName || "").trim();
  if (!rawName) return null;

  const member = findEditorialMember(rawName);
  const canonicalName = member ? member.name : rawName;
  const targetRole = member
    ? member.role
    : String(explicitRole || "").trim() || "Penulis Eksternal";

  const { data: existing } = await supabase
    .from("authors")
    .select("id, name, role")
    .ilike("name", canonicalName)
    .maybeSingle();

  if (existing) {
    if (existing.role !== targetRole || existing.name !== canonicalName) {
      await supabase
        .from("authors")
        .update({ name: canonicalName, role: targetRole })
        .eq("id", existing.id);
    }
    return existing.id;
  }

  const { data: created, error } = await supabase
    .from("authors")
    .insert({ name: canonicalName, role: targetRole })
    .select("id")
    .single();

  if (error) throw error;
  return created.id;
}

function parseEditorialPayload(formData) {
  const raw = formData.get("editorial_payload")?.toString();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function buildArticlePayload(formData) {
  const editorial = parseEditorialPayload(formData);
  const core = {
    title: formData.get("title")?.toString().trim(),
    excerpt: formData.get("excerpt")?.toString().trim(),
    content: formData.get("content")?.toString().trim(),
    cover_image_url: formData.get("cover_image_url")?.toString().trim() || null,
    category_id: formData.get("category_id")?.toString() || null,
    reading_time_minutes: Number(formData.get("reading_time_minutes")) || 3,
    is_featured: formData.get("is_featured") === "on",
    is_breaking: formData.get("is_breaking") === "on",
  };

  if (!editorial) {
    return { core, extended: null, editorialStatus: "published" };
  }

  const editorialStatus = editorial.editorial_status || "published";
  const extended = {
    ...core,
    subheadline: editorial.subheadline || null,
    tags: Array.isArray(editorial.tags) ? editorial.tags : [],
    image_caption: editorial.image_caption || null,
    image_credit: editorial.image_credit || null,
    seo_title: editorial.seo_title || null,
    meta_description: editorial.meta_description || null,
    canonical_url: editorial.canonical_url || null,
    editorial_status: editorialStatus,
    template_key: editorial.template_key || null,
    blocks: Array.isArray(editorial.blocks) ? editorial.blocks : [],
    sources: Array.isArray(editorial.sources) ? editorial.sources : [],
    checklist: editorial.checklist || {},
    update_history: Array.isArray(editorial.update_history) ? editorial.update_history : [],
    scheduled_at: editorial.scheduled_at || null,
    updated_at: new Date().toISOString(),
  };

  return { core, extended, editorialStatus };
}

async function recordEditorialAudit(supabase, { articleId, title, subheadline, excerpt, content, blocks, editorialStatus, userEmail, reviewNote }) {
  if (!articleId) return;
  try {
    const { count } = await supabase
      .from("article_revisions")
      .select("id", { count: "exact", head: true })
      .eq("article_id", articleId);

    await supabase.from("article_revisions").insert({
      article_id: articleId,
      version_number: (count || 0) + 1,
      title,
      subheadline: subheadline || null,
      excerpt: excerpt || "",
      content: content || "",
      blocks: Array.isArray(blocks) ? blocks : [],
      editorial_status: editorialStatus,
      editor_email: userEmail || null,
      change_note: reviewNote || null,
    });

    if (reviewNote) {
      await supabase.from("editorial_reviews").insert({
        article_id: articleId,
        to_status: editorialStatus,
        reviewer_email: userEmail || null,
        notes: reviewNote,
      });
    }
  } catch {
    // Graceful no-op if migration tables haven't been created yet
  }
}

export async function createArticleAction(formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { core, extended, editorialStatus } = buildArticlePayload(formData);
  const editorial = parseEditorialPayload(formData);
  const canPublish = await checkPublishPermission(supabase, user.email);
  if (!canPublish && ["published", "scheduled"].includes(editorialStatus)) {
    redirect(
      `/admin/artikel/baru?error=${encodeURIComponent(
        "Peran akun Anda hanya memiliki izin menyimpan Draft atau mengirim ke tahap In Review."
      )}`
    );
  }
  const authorRole = formData.get("author_role")?.toString() || editorial?.author_role || "";
  const authorId = await resolveAuthorId(supabase, formData.get("author_name")?.toString(), authorRole);
  const reviewNote = formData.get("review_note")?.toString().trim() || "";

  let slug = slugify(formData.get("slug")?.toString() || core.title || "");
  if (!slug) slug = `artikel-${Date.now()}`;

  const nowIso = new Date().toISOString();
  let inserted = null;
  let error = null;

  if (extended) {
    const res = await supabase
      .from("articles")
      .insert({
        ...extended,
        slug,
        author_id: authorId,
        view_count: 0,
        published_at: nowIso,
      })
      .select("id")
      .single();
    inserted = res.data;
    error = res.error;
  }

  // Fallback to core columns if extended migration hasn't been applied
  if (!extended || (error && /column|schema cache/i.test(error.message || ""))) {
    const fallbackRes = await supabase
      .from("articles")
      .insert({
        ...core,
        slug,
        author_id: authorId,
        view_count: 0,
        published_at: nowIso,
      })
      .select("id")
      .single();
    inserted = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    redirect(`/admin/artikel/baru?error=${encodeURIComponent(error.message)}`);
  }

  await recordEditorialAudit(supabase, {
    articleId: inserted?.id,
    title: core.title,
    subheadline: extended?.subheadline,
    excerpt: core.excerpt,
    content: core.content,
    blocks: extended?.blocks,
    editorialStatus,
    userEmail: user.email,
    reviewNote,
  });

  if (editorialStatus === "published") {
    try {
      const { sendPushToAll } = await import("@/lib/actions/sendPush");
      await sendPushToAll({
        title: "Kabar Terbaru KEMUTNEWS",
        body: core.title,
        url: `/artikel/${slug}`,
        image: core.cover_image_url || undefined,
      });
    } catch (pushError) {
      console.error("[KEMUTNEWS] Gagal mengirim notifikasi push:", pushError);
    }
  }

  revalidatePath("/admin/artikel");
  revalidatePath("/admin/editorial");
  revalidatePath("/");
  redirect("/admin/artikel");
}

export async function updateArticleAction(id, formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { core, extended, editorialStatus } = buildArticlePayload(formData);
  const editorial = parseEditorialPayload(formData);
  const canPublish = await checkPublishPermission(supabase, user.email);
  if (!canPublish && ["published", "scheduled"].includes(editorialStatus)) {
    redirect(
      `/admin/artikel/${id}?error=${encodeURIComponent(
        "Peran akun Anda hanya memiliki izin menyimpan Draft atau mengirim ke tahap In Review."
      )}`
    );
  }
  const authorRole = formData.get("author_role")?.toString() || editorial?.author_role || "";
  const authorId = await resolveAuthorId(supabase, formData.get("author_name")?.toString(), authorRole);
  const slug = slugify(formData.get("slug")?.toString() || core.title || "");
  const reviewNote = formData.get("review_note")?.toString().trim() || "";

  let error = null;
  if (extended) {
    const res = await supabase
      .from("articles")
      .update({ ...extended, slug, author_id: authorId })
      .eq("id", id);
    error = res.error;
  }

  if (!extended || (error && /column|schema cache/i.test(error.message || ""))) {
    const fallbackRes = await supabase
      .from("articles")
      .update({ ...core, slug, author_id: authorId })
      .eq("id", id);
    error = fallbackRes.error;
  }

  if (error) {
    redirect(`/admin/artikel/${id}?error=${encodeURIComponent(error.message)}`);
  }

  await recordEditorialAudit(supabase, {
    articleId: id,
    title: core.title,
    subheadline: extended?.subheadline,
    excerpt: core.excerpt,
    content: core.content,
    blocks: extended?.blocks,
    editorialStatus,
    userEmail: user.email,
    reviewNote,
  });

  revalidatePath("/admin/artikel");
  revalidatePath("/admin/editorial");
  revalidatePath(`/artikel/${slug}`);
  revalidatePath("/");
  redirect("/admin/artikel");
}

export async function deleteArticleAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("articles").delete().eq("id", id);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/artikel");
  revalidatePath("/");
}

export async function signOutAction() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------
// TOKOH KEMUT
// ---------------------------------------------------------------------

function buildTokohPayload(formData) {
  return {
    name: formData.get("name")?.toString().trim(),
    role: formData.get("role")?.toString().trim() || null,
    photo_url: formData.get("photo_url")?.toString().trim() || null,
    short_description: formData.get("short_description")?.toString().trim() || null,
    full_bio: formData.get("full_bio")?.toString().trim() || null,
  };
}

export async function createTokohAction(formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildTokohPayload(formData);
  let slug = slugify(formData.get("slug")?.toString() || payload.name || "");
  if (!slug) slug = `tokoh-${Date.now()}`;

  const { error } = await supabase.from("tokoh").insert({ ...payload, slug });

  if (error) {
    redirect(`/admin/tokoh/baru?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/tokoh");
  revalidatePath("/tokoh");
  revalidatePath("/");
  redirect("/admin/tokoh");
}

export async function updateTokohAction(id, formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildTokohPayload(formData);
  const slug = slugify(formData.get("slug")?.toString() || payload.name || "");

  const { error } = await supabase.from("tokoh").update({ ...payload, slug }).eq("id", id);

  if (error) {
    redirect(`/admin/tokoh/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/tokoh");
  revalidatePath(`/tokoh/${slug}`);
  revalidatePath("/tokoh");
  revalidatePath("/");
  redirect("/admin/tokoh");
}

export async function deleteTokohAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("tokoh").delete().eq("id", id);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/tokoh");
  revalidatePath("/tokoh");
  revalidatePath("/");
}

// ---------------------------------------------------------------------
// VIDEO
// ---------------------------------------------------------------------

function buildVideoPayload(formData) {
  return {
    title: formData.get("title")?.toString().trim(),
    video_url: formData.get("video_url")?.toString().trim(),
    thumbnail_url: formData.get("thumbnail_url")?.toString().trim() || null,
    category: formData.get("category")?.toString().trim() || null,
    duration_seconds: Number(formData.get("duration_seconds")) || null,
    is_featured: formData.get("is_featured") === "on",
  };
}

export async function createVideoAction(formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildVideoPayload(formData);

  const { error } = await supabase.from("videos").insert({
    ...payload,
    published_at: new Date().toISOString(),
  });

  if (error) {
    redirect(`/admin/video/baru?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/video");
  revalidatePath("/kategori/video");
  revalidatePath("/");
  redirect("/admin/video");
}

export async function updateVideoAction(id, formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildVideoPayload(formData);

  const { error } = await supabase.from("videos").update(payload).eq("id", id);

  if (error) {
    redirect(`/admin/video/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/video");
  revalidatePath("/kategori/video");
  revalidatePath("/");
  redirect("/admin/video");
}

export async function deleteVideoAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("videos").delete().eq("id", id);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/video");
  revalidatePath("/kategori/video");
  revalidatePath("/");
}

// ---------------------------------------------------------------------
// GALERI (KEMUT Moments)
// ---------------------------------------------------------------------

function buildGalleryPayload(formData) {
  return {
    image_url: formData.get("image_url")?.toString().trim(),
    caption: formData.get("caption")?.toString().trim() || null,
    event_name: formData.get("event_name")?.toString().trim() || null,
    taken_at: formData.get("taken_at")?.toString() || null,
  };
}

export async function createGalleryAction(formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildGalleryPayload(formData);

  if (!payload.image_url) {
    redirect(`/admin/galeri/baru?error=${encodeURIComponent("Foto wajib diunggah terlebih dahulu.")}`);
  }

  const { error } = await supabase.from("gallery_items").insert(payload);

  if (error) {
    redirect(`/admin/galeri/baru?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/galeri");
  revalidatePath("/galeri");
  revalidatePath("/");
  redirect("/admin/galeri");
}

export async function updateGalleryAction(id, formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildGalleryPayload(formData);

  const { error } = await supabase.from("gallery_items").update(payload).eq("id", id);

  if (error) {
    redirect(`/admin/galeri/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/galeri");
  revalidatePath("/galeri");
  revalidatePath("/");
  redirect("/admin/galeri");
}

export async function deleteGalleryAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("gallery_items").delete().eq("id", id);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/galeri");
  revalidatePath("/galeri");
  revalidatePath("/");
}

// ---------------------------------------------------------------------
// AGENDA KEMUT
// ---------------------------------------------------------------------

function buildAgendaPayload(formData) {
  return {
    title: formData.get("title")?.toString().trim(),
    event_date: formData.get("event_date")?.toString() || null,
    event_time: formData.get("event_time")?.toString().trim() || null,
    location: formData.get("location")?.toString().trim() || null,
    description: formData.get("description")?.toString().trim() || null,
  };
}

export async function createAgendaAction(formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildAgendaPayload(formData);

  if (!payload.event_date) {
    redirect(`/admin/agenda/baru?error=${encodeURIComponent("Tanggal kegiatan wajib diisi.")}`);
  }

  const { error } = await supabase.from("agenda_items").insert(payload);

  if (error) {
    redirect(`/admin/agenda/baru?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/agenda");
  revalidatePath("/agenda");
  revalidatePath("/");
  redirect("/admin/agenda");
}

export async function updateAgendaAction(id, formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildAgendaPayload(formData);

  const { error } = await supabase.from("agenda_items").update(payload).eq("id", id);

  if (error) {
    redirect(`/admin/agenda/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/agenda");
  revalidatePath("/agenda");
  revalidatePath("/");
  redirect("/admin/agenda");
}

export async function deleteAgendaAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("agenda_items").delete().eq("id", id);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/agenda");
  revalidatePath("/agenda");
  revalidatePath("/");
}

// ---------------------------------------------------------------------
// KOMENTAR (moderasi)
// ---------------------------------------------------------------------

export async function approveCommentAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("comments").update({ status: "approved" }).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/komentar");
  revalidatePath("/artikel", "layout");
}

export async function rejectCommentAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("comments").update({ status: "rejected" }).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/komentar");
  revalidatePath("/artikel", "layout");
}

export async function deleteCommentAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/komentar");
  revalidatePath("/artikel", "layout");
}

// ---------------------------------------------------------------------
// KATEGORI
// ---------------------------------------------------------------------

function buildCategoryPayload(formData) {
  const core = {
    name: formData.get("name")?.toString().trim(),
    description: formData.get("description")?.toString().trim() || null,
  };
  const extended = {
    ...core,
    seo_title: formData.get("seo_title")?.toString().trim() || null,
    meta_description: formData.get("meta_description")?.toString().trim() || null,
    division: formData.get("division")?.toString().trim() || "newsroom",
  };
  return { core, extended };
}

export async function createCategoryAction(formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { core, extended } = buildCategoryPayload(formData);
  let slug = slugify(formData.get("slug")?.toString() || core.name || "");
  if (!slug) slug = `kategori-${Date.now()}`;

  let { error } = await supabase.from("categories").insert({ ...extended, slug });
  if (error && /column|schema cache/i.test(error.message || "")) {
    const res = await supabase.from("categories").insert({ ...core, slug });
    error = res.error;
  }

  if (error) {
    redirect(`/admin/kategori/baru?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/kategori");
  revalidatePath("/");
  redirect("/admin/kategori");
}

export async function updateCategoryAction(id, formData) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { core, extended } = buildCategoryPayload(formData);
  const slug = slugify(formData.get("slug")?.toString() || core.name || "");

  let { error } = await supabase.from("categories").update({ ...extended, slug }).eq("id", id);
  if (error && /column|schema cache/i.test(error.message || "")) {
    const res = await supabase.from("categories").update({ ...core, slug }).eq("id", id);
    error = res.error;
  }

  if (error) {
    redirect(`/admin/kategori/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/kategori");
  revalidatePath(`/kategori/${slug}`);
  revalidatePath("/");
  redirect("/admin/kategori");
}

export async function deleteCategoryAction(id) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/kategori");
  revalidatePath("/");
}

// ---------------------------------------------------------------------
// EDITORIAL TEMPLATES (KEMUT NEWS 2.0)
// ---------------------------------------------------------------------

export async function saveTemplateAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const name = formData.get("name")?.toString().trim();
  const key = slugify(formData.get("key")?.toString() || name || "");
  const description = formData.get("description")?.toString().trim() || "";
  const recommended_length = formData.get("recommended_length")?.toString().trim() || "500–800 kata";
  const category_slug = formData.get("category_slug")?.toString().trim() || null;

  let blocks = [];
  try {
    blocks = JSON.parse(formData.get("blocks")?.toString() || "[]");
  } catch {
    blocks = [];
  }

  if (!name || !key) {
    return { error: "Nama dan kunci template wajib diisi." };
  }

  const { error } = await supabase
    .from("article_templates")
    .upsert(
      {
        key,
        name,
        description,
        category_slug,
        recommended_length,
        blocks,
        is_system: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/template");
  revalidatePath("/admin/artikel/baru");
  return { ok: true };
}

// ---------------------------------------------------------------------
// RBAC HELPER
// ---------------------------------------------------------------------

async function checkPublishPermission(supabase, userEmail) {
  if (!userEmail) return false;
  try {
    const { data, error } = await supabase
      .from("newsroom_roles")
      .select("can_publish")
      .ilike("email", userEmail)
      .maybeSingle();
    if (error || !data) return true;
    return Boolean(data.can_publish);
  } catch {
    return true;
  }
}

// ---------------------------------------------------------------------
// TOPIC CLUSTERS (Topical Authority)
// ---------------------------------------------------------------------

export async function upsertTopicAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const name = formData.get("name")?.toString().trim();
  const slug = slugify(formData.get("slug")?.toString() || name || "");
  const description = formData.get("description")?.toString().trim() || "";
  const division = formData.get("division")?.toString().trim() || "knowledge";
  const seo_title = formData.get("seo_title")?.toString().trim() || null;
  const meta_description = formData.get("meta_description")?.toString().trim() || null;
  const subtopicsRaw = formData.get("subtopics")?.toString() || "";
  const subtopics = subtopicsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!name || !slug) {
    redirect(`/admin/topik?error=${encodeURIComponent("Nama dan slug topik wajib diisi.")}`);
  }

  const { error } = await supabase.from("topics").upsert(
    {
      slug,
      name,
      description,
      division,
      subtopics,
      seo_title,
      meta_description,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slug" }
  );

  if (error) {
    redirect(`/admin/topik?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/topik");
  revalidatePath("/topik");
  revalidatePath(`/topik/${slug}`);
  redirect("/admin/topik?saved=1");
}

export async function deleteTopicAction(id) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("topics").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/topik");
  revalidatePath("/topik");
}

// ---------------------------------------------------------------------
// KNOWLEDGE ENTITIES
// ---------------------------------------------------------------------

export async function upsertEntityAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const name = formData.get("name")?.toString().trim();
  const slug = slugify(formData.get("slug")?.toString() || name || "");
  const entity_type = formData.get("entity_type")?.toString().trim() || "concept";
  const summary = formData.get("summary")?.toString().trim() || "";
  const description = formData.get("description")?.toString().trim() || "";

  if (!name || !slug) {
    redirect(`/admin/entitas?error=${encodeURIComponent("Nama dan slug entitas wajib diisi.")}`);
  }

  const { error } = await supabase.from("entities").upsert(
    {
      slug,
      name,
      entity_type,
      summary,
      description,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slug" }
  );

  if (error) {
    redirect(`/admin/entitas?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/entitas");
  revalidatePath("/entitas");
  revalidatePath(`/entitas/${slug}`);
  redirect("/admin/entitas?saved=1");
}

export async function deleteEntityAction(id) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("entities").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/entitas");
  revalidatePath("/entitas");
}

// ---------------------------------------------------------------------
// AUTHOR AUTHORITY PROFILES
// ---------------------------------------------------------------------

export async function upsertAuthorProfileAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const rawName = formData.get("name")?.toString().trim();
  if (!rawName) {
    redirect(`/admin/penulis?error=${encodeURIComponent("Nama penulis wajib diisi.")}`);
  }

  const member = findEditorialMember(rawName);
  const name = member ? member.name : rawName;
  const role = member ? member.role : formData.get("role")?.toString().trim() || "Penulis";
  const slug = slugify(formData.get("slug")?.toString() || name);
  const bio = formData.get("bio")?.toString().trim() || null;
  const avatar_url = formData.get("avatar_url")?.toString().trim() || null;
  const expertise = formData.get("expertise")?.toString().trim() || null;
  const affiliation = formData.get("affiliation")?.toString().trim() || null;
  const credentials = formData.get("credentials")?.toString().trim() || null;

  const { data: existing } = await supabase
    .from("authors")
    .select("id")
    .ilike("name", name)
    .maybeSingle();

  let error = null;
  const extendedPayload = { name, role, bio, avatar_url, slug, expertise, affiliation, credentials };
  const corePayload = { name, role, bio, avatar_url };

  if (existing?.id) {
    const res = await supabase.from("authors").update(extendedPayload).eq("id", existing.id);
    error = res.error;
    if (error && /column|schema cache/i.test(error.message || "")) {
      const fb = await supabase.from("authors").update(corePayload).eq("id", existing.id);
      error = fb.error;
    }
  } else {
    const res = await supabase.from("authors").insert(extendedPayload);
    error = res.error;
    if (error && /column|schema cache/i.test(error.message || "")) {
      const fb = await supabase.from("authors").insert(corePayload);
      error = fb.error;
    }
  }

  if (error) {
    redirect(`/admin/penulis?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/penulis");
  revalidatePath("/penulis");
  revalidatePath(`/penulis/${slug}`);
  revalidatePath("/redaksi");
  redirect("/admin/penulis?saved=1");
}

export async function deleteAuthorAction(id, confirmName) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const canManage = await checkPublishPermission(supabase, user.email);
  if (!canManage) {
    return { error: "Peran akun Anda tidak memiliki izin untuk menghapus data penulis." };
  }

  if (!id) {
    return { error: "ID penulis tidak valid." };
  }

  const { data: author, error: lookupError } = await supabase
    .from("authors")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  if (lookupError) {
    return { error: lookupError.message };
  }
  if (!author) {
    return { error: "Profil penulis tidak ditemukan di database." };
  }

  const typed = String(confirmName || "").trim().toLowerCase();
  const actual = String(author.name || "").trim().toLowerCase();
  if (!typed || typed !== actual) {
    return { error: "Konfirmasi nama penulis tidak cocok. Penghapusan dibatalkan." };
  }

  const { error: deleteError } = await supabase.from("authors").delete().eq("id", id);
  if (deleteError) {
    return { error: deleteError.message };
  }

  const authorSlug = slugify(author.name);
  revalidatePath("/admin/penulis");
  revalidatePath("/penulis");
  if (authorSlug) revalidatePath(`/penulis/${authorSlug}`);
  revalidatePath("/redaksi");
  revalidatePath("/artikel", "layout");
  revalidatePath("/");

  return { ok: true, deletedName: author.name };
}

// ---------------------------------------------------------------------
// SEO REDIRECTS
// ---------------------------------------------------------------------

export async function createRedirectAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  let source_path = formData.get("source_path")?.toString().trim() || "";
  let target_path = formData.get("target_path")?.toString().trim() || "";
  const status_code = Number(formData.get("status_code")) === 302 ? 302 : 301;

  if (source_path && !source_path.startsWith("/")) source_path = `/${source_path}`;
  if (target_path && !target_path.startsWith("/") && !/^https?:\/\//i.test(target_path)) {
    target_path = `/${target_path}`;
  }

  if (!source_path || !target_path || source_path === target_path) {
    redirect(`/admin/seo?error=${encodeURIComponent("Path asal dan tujuan redirect tidak valid.")}`);
  }

  const { error } = await supabase.from("redirects").upsert(
    {
      source_path,
      target_path,
      status_code,
      is_active: true,
    },
    { onConflict: "source_path" }
  );

  if (error) {
    redirect(`/admin/seo?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/seo");
  redirect("/admin/seo?saved=1");
}

export async function deleteRedirectAction(id) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("redirects").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/seo");
}

// ---------------------------------------------------------------------
// NEWSROOM ROLES (RBAC)
// ---------------------------------------------------------------------

export async function upsertNewsroomRoleAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const email = formData.get("email")?.toString().trim().toLowerCase();
  const display_name = formData.get("display_name")?.toString().trim() || null;
  const role_key = formData.get("role_key")?.toString().trim() || "editor";
  const can_publish = formData.get("can_publish") === "on";
  const notes = formData.get("notes")?.toString().trim() || null;

  if (!email) {
    redirect(`/admin/pengguna?error=${encodeURIComponent("Email akun redaksi wajib diisi.")}`);
  }

  const { error } = await supabase.from("newsroom_roles").upsert(
    {
      email,
      display_name,
      role_key,
      can_publish,
      notes,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "email" }
  );

  if (error) {
    redirect(`/admin/pengguna?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/pengguna");
  redirect("/admin/pengguna?saved=1");
}

export async function deleteNewsroomRoleAction(id) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("newsroom_roles").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/pengguna");
}

export async function deleteTemplateAction(id) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("article_templates").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin/template");
  revalidatePath("/admin/artikel/baru");
  return { ok: true };
}

// ---------------------------------------------------------------------
// BRAND ADS & SPONSORSHIPS (NON-INTRUSIVE)
// ---------------------------------------------------------------------

function buildBrandAdPayload(formData) {
  const rawUrl = formData.get("target_url")?.toString().trim() || "";
  let target_url = rawUrl;
  if (
    target_url &&
    !target_url.startsWith("/") &&
    !/^https?:\/\//i.test(target_url)
  ) {
    target_url = `https://${target_url}`;
  }

  return {
    brand_name: formData.get("brand_name")?.toString().trim(),
    title: formData.get("title")?.toString().trim(),
    description: formData.get("description")?.toString().trim() || null,
    badge_label: formData.get("badge_label")?.toString().trim() || "Mitra Brand",
    image_url: formData.get("image_url")?.toString().trim() || null,
    target_url,
    cta_text: formData.get("cta_text")?.toString().trim() || "Kunjungi Mitra",
    placement: formData.get("placement")?.toString().trim() || "homepage_sidebar",
    is_active: formData.get("is_active") === "on",
    priority: Number.isFinite(Number(formData.get("priority")))
      ? Number(formData.get("priority"))
      : 0,
    start_date: formData.get("start_date")?.toString().trim() || null,
    end_date: formData.get("end_date")?.toString().trim() || null,
    updated_at: new Date().toISOString(),
  };
}

export async function createAdAction(formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildBrandAdPayload(formData);
  if (!payload.brand_name || !payload.title || !payload.target_url) {
    redirect(
      `/admin/iklan/baru?error=${encodeURIComponent("Nama brand, judul penawaran, dan tautan tujuan wajib diisi.")}`
    );
  }

  const { error } = await supabase.from("brand_ads").insert(payload);
  if (error) {
    redirect(`/admin/iklan/baru?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/iklan");
  redirect("/admin/iklan?saved=1");
}

export async function updateAdAction(id, formData) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const payload = buildBrandAdPayload(formData);
  if (!payload.brand_name || !payload.title || !payload.target_url) {
    redirect(
      `/admin/iklan/${id}?error=${encodeURIComponent("Nama brand, judul penawaran, dan tautan tujuan wajib diisi.")}`
    );
  }

  const { error } = await supabase.from("brand_ads").update(payload).eq("id", id);
  if (error) {
    redirect(`/admin/iklan/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/iklan");
  redirect("/admin/iklan?saved=1");
}

export async function toggleAdStatusAction(id, nextActive) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase
    .from("brand_ads")
    .update({ is_active: Boolean(nextActive), updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  revalidatePath("/admin/iklan");
  return { ok: true };
}

export async function deleteAdAction(id) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { error } = await supabase.from("brand_ads").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  revalidatePath("/admin/iklan");
  return { ok: true };
}
