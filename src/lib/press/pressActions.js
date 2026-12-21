"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PRESS_SETTINGS } from "./templateRegistry";
import { getCmsArticlesByIds, getPressSettings } from "./pressData";

async function requireAuthenticatedEditor() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
  return { supabase, user };
}

function slugifyKey(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/[\s-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export async function createSingleNewspaperAction(formData) {
  const { supabase, user } = await requireAuthenticatedEditor();

  const articleId = formData.get("article_id")?.toString().trim();
  if (!articleId) {
    redirect(`/admin/kemut-press/create?error=${encodeURIComponent("Pilih artikel sumber terlebih dahulu.")}`);
  }

  const articlesMap = await getCmsArticlesByIds([articleId]);
  const rawArticle = articlesMap.get(articleId);
  if (!rawArticle) {
    redirect(`/admin/kemut-press/create?error=${encodeURIComponent("Artikel sumber tidak ditemukan.")}`);
  }

  const settings = await getPressSettings();
  const paperSize = formData.get("paper_size")?.toString() || settings.defaultPaperSize || "A4";
  const orientation = formData.get("orientation")?.toString() || settings.defaultOrientation || "portrait";
  const templateKey = formData.get("template_key")?.toString() || "modern_editorial";
  const archetype = formData.get("archetype")?.toString() || "auto";
  const editionNumber = formData.get("edition_number")?.toString().trim() || "Edisi Khusus";
  const publicationDate =
    formData.get("publication_date")?.toString().trim() ||
    new Date().toISOString().slice(0, 10);

  const layoutConfig = {
    paperSize,
    orientation,
    templateKey,
    archetype,
    columns: 0,
    fontScale: 1,
    headlineScale: 1,
    marginsMm: Number(settings.defaultMarginsMm) || 14,
    showBleedMarks: Boolean(settings.defaultShowBleedMarks),
    showDropCap: true,
    showPullQuotes: true,
    showSecondaryImages: true,
    imagePosition: "top",
    mastheadTitle: settings.mastheadTitle || DEFAULT_PRESS_SETTINGS.mastheadTitle,
    mastheadTagline: settings.mastheadTagline || DEFAULT_PRESS_SETTINGS.mastheadTagline,
    publisherCity: settings.publisherCity || DEFAULT_PRESS_SETTINGS.publisherCity,
    websiteUrl: settings.websiteUrl || DEFAULT_PRESS_SETTINGS.websiteUrl,
  };

  const { data: created, error } = await supabase
    .from("press_publications")
    .insert({
      mode: "single",
      title: rawArticle.title,
      edition_title: rawArticle.title,
      edition_number: editionNumber,
      volume_label: "Surat Kabar Artikel Tunggal",
      publication_date: publicationDate,
      status: "draft",
      paper_size: paperSize === "A3" ? "A3" : "A4",
      orientation: orientation === "landscape" ? "landscape" : "portrait",
      archetype,
      template_key: templateKey,
      primary_article_id: rawArticle.id,
      layout_config: layoutConfig,
      cover_image_url: rawArticle.cover_image_url || null,
      created_by: user.email || null,
    })
    .select("id")
    .single();

  if (error || !created?.id) {
    redirect(
      `/admin/kemut-press/create?error=${encodeURIComponent(
        error?.message || "Gagal membuat proyek surat kabar. Pastikan migrasi SQL KEMUT PRESS sudah dijalankan."
      )}`
    );
  }

  await supabase.from("press_publication_articles").insert({
    publication_id: created.id,
    article_id: rawArticle.id,
    article_slug: rawArticle.slug,
    cached_title: rawArticle.title,
    position: 0,
    role: "headline",
    section_label: rawArticle.categories?.name || "Liputan Utama",
    source_updated_at: rawArticle.updated_at || rawArticle.published_at || new Date().toISOString(),
  });

  revalidatePath("/admin/kemut-press");
  revalidatePath("/admin/kemut-press/newspapers");
  redirect(`/admin/kemut-press/editor/${created.id}`);
}

export async function createEditionAction(formData) {
  const { supabase, user } = await requireAuthenticatedEditor();

  const editionTitle = formData.get("edition_title")?.toString().trim();
  const editionNumber = formData.get("edition_number")?.toString().trim() || "Edisi No. 01";
  const volumeLabel = formData.get("volume_label")?.toString().trim() || "Edisi Reguler";
  const publicationDate =
    formData.get("publication_date")?.toString().trim() ||
    new Date().toISOString().slice(0, 10);

  const selectedIdsRaw = formData.get("article_ids_json")?.toString() || "[]";
  let selectedIds = [];
  try {
    selectedIds = JSON.parse(selectedIdsRaw);
  } catch {
    selectedIds = [];
  }

  const headlineId = formData.get("headline_article_id")?.toString().trim() || selectedIds[0];

  if (!editionTitle || !Array.isArray(selectedIds) || selectedIds.length === 0) {
    redirect(
      `/admin/kemut-press/create?mode=edition&error=${encodeURIComponent(
        "Judul edisi dan minimal 1 artikel wajib dipilih."
      )}`
    );
  }

  const articlesMap = await getCmsArticlesByIds(selectedIds);
  const orderedIds = [];
  if (headlineId && articlesMap.has(headlineId)) {
    orderedIds.push(headlineId);
  }
  for (const id of selectedIds) {
    if (id !== headlineId && articlesMap.has(id)) {
      orderedIds.push(id);
    }
  }

  if (orderedIds.length === 0) {
    redirect(
      `/admin/kemut-press/create?mode=edition&error=${encodeURIComponent("Artikel terpilih tidak ditemukan.")}`
    );
  }

  const settings = await getPressSettings();
  const paperSize = formData.get("paper_size")?.toString() || settings.defaultPaperSize || "A4";
  const orientation = formData.get("orientation")?.toString() || settings.defaultOrientation || "portrait";
  const templateKey = formData.get("template_key")?.toString() || "broadsheet_front";
  const leadRaw = articlesMap.get(orderedIds[0]);

  const layoutConfig = {
    paperSize,
    orientation,
    templateKey,
    archetype: "hero_front_page",
    columns: 0,
    fontScale: 1,
    headlineScale: 1,
    marginsMm: Number(settings.defaultMarginsMm) || 14,
    showBleedMarks: Boolean(settings.defaultShowBleedMarks),
    showDropCap: true,
    showPullQuotes: true,
    showSecondaryImages: true,
    imagePosition: "top",
    mastheadTitle: settings.mastheadTitle || DEFAULT_PRESS_SETTINGS.mastheadTitle,
    mastheadTagline: settings.mastheadTagline || DEFAULT_PRESS_SETTINGS.mastheadTagline,
    publisherCity: settings.publisherCity || DEFAULT_PRESS_SETTINGS.publisherCity,
    websiteUrl: settings.websiteUrl || DEFAULT_PRESS_SETTINGS.websiteUrl,
  };

  const { data: created, error } = await supabase
    .from("press_publications")
    .insert({
      mode: "edition",
      title: editionTitle,
      edition_title: editionTitle,
      edition_number: editionNumber,
      volume_label: volumeLabel,
      publication_date: publicationDate,
      status: "draft",
      paper_size: paperSize === "A3" ? "A3" : "A4",
      orientation: orientation === "landscape" ? "landscape" : "portrait",
      archetype: "hero_front_page",
      template_key: templateKey,
      primary_article_id: leadRaw.id,
      layout_config: layoutConfig,
      cover_image_url: leadRaw.cover_image_url || null,
      created_by: user.email || null,
    })
    .select("id")
    .single();

  if (error || !created?.id) {
    redirect(
      `/admin/kemut-press/create?mode=edition&error=${encodeURIComponent(
        error?.message || "Gagal membuat edisi surat kabar."
      )}`
    );
  }

  const rows = orderedIds.map((artId, idx) => {
    const raw = articlesMap.get(artId);
    const role = idx === 0 ? "headline" : idx <= 2 ? "supporting" : "section";
    return {
      publication_id: created.id,
      article_id: raw.id,
      article_slug: raw.slug,
      cached_title: raw.title,
      position: idx,
      role,
      section_label: raw.categories?.name || "Liputan",
      source_updated_at: raw.updated_at || raw.published_at || new Date().toISOString(),
    };
  });

  await supabase.from("press_publication_articles").insert(rows);

  revalidatePath("/admin/kemut-press");
  revalidatePath("/admin/kemut-press/editions");
  redirect(`/admin/kemut-press/editor/${created.id}`);
}

export async function savePublicationEditorAction(publicationId, payload) {
  const { supabase } = await requireAuthenticatedEditor();

  const { data: existing } = await supabase
    .from("press_publications")
    .select("id, status")
    .eq("id", publicationId)
    .single();

  if (!existing) return { error: "Publikasi tidak ditemukan." };

  const updateData = {
    title: payload.title || payload.edition_title || "Publikasi KEMUT PRESS",
    edition_title: payload.edition_title || payload.title || null,
    edition_number: payload.edition_number || null,
    volume_label: payload.volume_label || null,
    publication_date: payload.publication_date || new Date().toISOString().slice(0, 10),
    paper_size: payload.paper_size === "A3" ? "A3" : "A4",
    orientation: payload.orientation === "landscape" ? "landscape" : "portrait",
    archetype: payload.archetype || "auto",
    template_key: payload.template_key || "modern_editorial",
    layout_config: payload.layout_config || {},
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("press_publications")
    .update(updateData)
    .eq("id", publicationId);

  if (error) return { error: error.message };

  revalidatePath(`/admin/kemut-press/editor/${publicationId}`);
  revalidatePath("/admin/kemut-press");
  revalidatePath("/admin/kemut-press/newspapers");
  revalidatePath("/admin/kemut-press/editions");
  return { ok: true };
}

export async function updateEditionArticlesAction(publicationId, entriesPayload) {
  const { supabase } = await requireAuthenticatedEditor();

  const { data: pub } = await supabase
    .from("press_publications")
    .select("id, status, mode")
    .eq("id", publicationId)
    .single();

  if (!pub) return { error: "Publikasi tidak ditemukan." };
  if (pub.status === "published") {
    return {
      error: "Edisi yang sudah dipublikasikan tidak dapat diubah artikelnya. Arsipkan atau buat draf edisi baru terlebih dahulu.",
    };
  }

  const safeEntries = Array.isArray(entriesPayload) ? entriesPayload : [];
  if (safeEntries.length === 0) {
    return { error: "Edisi minimal harus berisi 1 artikel." };
  }

  const ids = safeEntries.map((e) => e.article_id).filter(Boolean);
  const articlesMap = await getCmsArticlesByIds(ids);

  await supabase.from("press_publication_articles").delete().eq("publication_id", publicationId);

  const insertRows = safeEntries
    .filter((e) => e.article_id && articlesMap.has(e.article_id))
    .map((e, idx) => {
      const raw = articlesMap.get(e.article_id);
      return {
        publication_id: publicationId,
        article_id: raw.id,
        article_slug: raw.slug,
        cached_title: raw.title,
        position: idx,
        role: e.role || (idx === 0 ? "headline" : "section"),
        section_label: e.section_label || raw.categories?.name || "Liputan",
        custom_headline: e.custom_headline || null,
        custom_subheadline: e.custom_subheadline || null,
        article_layout_override: e.article_layout_override || null,
        source_updated_at: raw.updated_at || raw.published_at || new Date().toISOString(),
      };
    });

  if (insertRows.length === 0) {
    return { error: "Tidak ada referensi artikel yang valid." };
  }

  const { error: insertErr } = await supabase
    .from("press_publication_articles")
    .insert(insertRows);
  if (insertErr) return { error: insertErr.message };

  const headlineRow = insertRows.find((r) => r.role === "headline") || insertRows[0];
  const leadRaw = articlesMap.get(headlineRow.article_id);

  await supabase
    .from("press_publications")
    .update({
      primary_article_id: headlineRow.article_id,
      cover_image_url: leadRaw?.cover_image_url || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", publicationId);

  revalidatePath(`/admin/kemut-press/editor/${publicationId}`);
  return { ok: true };
}

export async function refreshPublicationFromSourceAction(publicationId) {
  const { supabase } = await requireAuthenticatedEditor();

  const { data: pub } = await supabase
    .from("press_publications")
    .select("id, status")
    .eq("id", publicationId)
    .single();

  if (!pub) return { error: "Publikasi tidak ditemukan." };
  if (pub.status === "published") {
    return {
      error: "Edisi yang sudah berstatus Diterbitkan bersifat tetap agar arsip terbitan tidak berubah diam-diam.",
    };
  }

  const { data: links } = await supabase
    .from("press_publication_articles")
    .select("id, article_id")
    .eq("publication_id", publicationId);

  const ids = (links || []).map((l) => l.article_id).filter(Boolean);
  const articlesMap = await getCmsArticlesByIds(ids);

  for (const link of links || []) {
    const raw = articlesMap.get(link.article_id);
    if (!raw) continue;
    await supabase
      .from("press_publication_articles")
      .update({
        cached_title: raw.title,
        article_slug: raw.slug,
        source_updated_at: raw.updated_at || raw.published_at || new Date().toISOString(),
      })
      .eq("id", link.id);
  }

  await supabase
    .from("press_publications")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", publicationId);

  revalidatePath(`/admin/kemut-press/editor/${publicationId}`);
  return { ok: true };
}

export async function publishOrArchivePublicationAction(publicationId, nextStatus, snapshotPages = null) {
  const { supabase } = await requireAuthenticatedEditor();

  if (!["draft", "published", "archived"].includes(nextStatus)) {
    return { error: "Status publikasi tidak valid." };
  }

  const updatePayload = {
    status: nextStatus,
    updated_at: new Date().toISOString(),
  };

  if (nextStatus === "published") {
    updatePayload.published_at = new Date().toISOString();
    if (snapshotPages) {
      updatePayload.snapshot_pages = snapshotPages;
    }
  }

  const { error } = await supabase
    .from("press_publications")
    .update(updatePayload)
    .eq("id", publicationId);

  if (error) return { error: error.message };

  revalidatePath(`/admin/kemut-press/editor/${publicationId}`);
  revalidatePath("/admin/kemut-press");
  revalidatePath("/admin/kemut-press/newspapers");
  revalidatePath("/admin/kemut-press/editions");
  return { ok: true };
}

export async function deletePublicationAction(publicationId) {
  const { supabase } = await requireAuthenticatedEditor();
  const { error } = await supabase.from("press_publications").delete().eq("id", publicationId);
  if (error) return { error: error.message };

  revalidatePath("/admin/kemut-press");
  revalidatePath("/admin/kemut-press/newspapers");
  revalidatePath("/admin/kemut-press/editions");
  return { ok: true };
}

export async function recordPressExportAction(payload) {
  const { supabase, user } = await requireAuthenticatedEditor();
  const { error, data } = await supabase
    .from("press_exports")
    .insert({
      publication_id: payload.publication_id || null,
      publication_title: payload.publication_title || "KEMUT PRESS",
      format: payload.format || "print_pdf",
      paper_size: payload.paper_size || null,
      page_count: Number(payload.page_count) || 1,
      file_name: payload.file_name || "kemut-press-export",
      file_size_bytes: Number(payload.file_size_bytes) || null,
      storage_url: payload.storage_url || null,
      exported_by: user.email || null,
      metadata: payload.metadata || {},
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/admin/kemut-press");
  revalidatePath("/admin/kemut-press/exports");
  return { ok: true, id: data?.id };
}

export async function savePressTemplateAction(formData) {
  const { supabase } = await requireAuthenticatedEditor();
  const name = formData.get("name")?.toString().trim();
  const description = formData.get("description")?.toString().trim() || "";
  const archetype = formData.get("archetype")?.toString() || "multi_column";
  const columns = Number(formData.get("columns")) || 2;
  const marginsMm = Number(formData.get("margins_mm")) || 14;
  const fontScale = Number(formData.get("font_scale")) || 1;
  const headlineScale = Number(formData.get("headline_scale")) || 1;

  if (!name) {
    redirect(`/admin/kemut-press/templates?error=${encodeURIComponent("Nama template wajib diisi.")}`);
  }

  const key = `${slugifyKey(name)}_${Date.now().toString().slice(-4)}`;
  const { error } = await supabase.from("press_templates").insert({
    key,
    name,
    description,
    archetype,
    is_system: false,
    config: {
      columns,
      marginsMm,
      fontScale,
      headlineScale,
      showDropCap: formData.get("show_drop_cap") === "on",
      showPullQuotes: formData.get("show_pull_quotes") === "on",
      showSecondaryImages: formData.get("show_secondary_images") === "on",
      showBleedMarks: formData.get("show_bleed_marks") === "on",
    },
  });

  if (error) {
    redirect(`/admin/kemut-press/templates?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/kemut-press/templates");
  redirect("/admin/kemut-press/templates?saved=1");
}

export async function deletePressTemplateAction(id) {
  const { supabase } = await requireAuthenticatedEditor();
  const { error } = await supabase
    .from("press_templates")
    .delete()
    .eq("id", id)
    .eq("is_system", false);
  if (error) return { error: error.message };
  revalidatePath("/admin/kemut-press/templates");
  return { ok: true };
}

export async function savePressSettingsAction(formData) {
  const { supabase } = await requireAuthenticatedEditor();

  const value = {
    mastheadTitle:
      formData.get("masthead_title")?.toString().trim() || DEFAULT_PRESS_SETTINGS.mastheadTitle,
    mastheadTagline:
      formData.get("masthead_tagline")?.toString().trim() || DEFAULT_PRESS_SETTINGS.mastheadTagline,
    publisherCity:
      formData.get("publisher_city")?.toString().trim() || DEFAULT_PRESS_SETTINGS.publisherCity,
    websiteUrl:
      formData.get("website_url")?.toString().trim() || DEFAULT_PRESS_SETTINGS.websiteUrl,
    defaultPaperSize: formData.get("default_paper_size")?.toString() === "A3" ? "A3" : "A4",
    defaultOrientation:
      formData.get("default_orientation")?.toString() === "landscape" ? "landscape" : "portrait",
    defaultMarginsMm: Math.max(8, Math.min(28, Number(formData.get("default_margins_mm")) || 14)),
    defaultShowBleedMarks: formData.get("default_show_bleed_marks") === "on",
    footerNote: formData.get("footer_note")?.toString().trim() || DEFAULT_PRESS_SETTINGS.footerNote,
  };

  const { error } = await supabase
    .from("press_settings")
    .upsert({ key: "global", value, updated_at: new Date().toISOString() }, { onConflict: "key" });

  if (error) {
    redirect(`/admin/kemut-press/settings?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/kemut-press/settings");
  redirect("/admin/kemut-press/settings?saved=1");
}
