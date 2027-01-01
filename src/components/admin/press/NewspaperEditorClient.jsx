"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Save,
  Download,
  Printer,
  Share2,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Sparkles,
  Image as ImageIcon,
  Layers,
  Type,
  BookCopy,
  Send,
  Archive,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  LAYOUT_ARCHETYPES,
  PAPER_SIZES,
  PRESS_THEMES,
  SOCIAL_EXPORT_PRESETS,
} from "@/lib/press/templateRegistry";
import {
  buildSingleArticleComposition,
  buildEditionComposition,
} from "@/lib/press/adaptiveLayoutEngine";
import { paginateNewspaper } from "@/lib/press/paginationEngine";
import {
  exportPublicationPdfBlob,
  exportIndividualPagePngBlob,
  exportSocialGraphicBlob,
} from "@/lib/press/canvasCompositor";
import {
  savePublicationEditorAction,
  updateEditionArticlesAction,
  refreshPublicationFromSourceAction,
  publishOrArchivePublicationAction,
  recordPressExportAction,
} from "@/lib/press/pressActions";
import NewspaperPageView from "./NewspaperPageView";
import PressPhotoControls from "./PressPhotoControls";
import { SocialPosterCanvasPreview, SocialPosterControlsSidebar } from "./SocialPosterStudio";

function triggerBrowserDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function NewspaperEditorClient({
  publication,
  initialEntries = [],
  allCmsArticles = [],
  customTemplates = [],
  allTemplates = [],
  settings = {},
  hasSourceUpdates = false,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const initialCfg = publication.layout_config || {};
  const isPublished = publication.status === "published";

  const [paperSize, setPaperSize] = useState(
    publication.paper_size || initialCfg.paperSize || "A4"
  );
  const [orientation, setOrientation] = useState(
    publication.orientation || initialCfg.orientation || "portrait"
  );
  const [archetype, setArchetype] = useState(
    publication.archetype || initialCfg.archetype || "auto"
  );
  const [templateKey, setTemplateKey] = useState(
    publication.template_key || initialCfg.templateKey || "modern_editorial"
  );
  const [pressTheme, setPressTheme] = useState(
    initialCfg.pressTheme || "classic_broadsheet"
  );
  const [columns, setColumns] = useState(Number(initialCfg.columns) || 0);
  const [fontScale, setFontScale] = useState(Number(initialCfg.fontScale) || 1);
  const [headlineScale, setHeadlineScale] = useState(Number(initialCfg.headlineScale) || 1);
  const [marginsMm, setMarginsMm] = useState(Number(initialCfg.marginsMm) || 14);
  const [showDropCap, setShowDropCap] = useState(initialCfg.showDropCap ?? true);
  const [showPullQuotes, setShowPullQuotes] = useState(initialCfg.showPullQuotes ?? true);
  const [showSecondaryImages, setShowSecondaryImages] = useState(
    initialCfg.showSecondaryImages ?? true
  );
  const [showBleedMarks, setShowBleedMarks] = useState(Boolean(initialCfg.showBleedMarks));
  const [imagePosition, setImagePosition] = useState(initialCfg.imagePosition || "top");
  const [selectedImageUrl, setSelectedImageUrl] = useState(initialCfg.selectedImageUrl);
  const [photoAdjustments, setPhotoAdjustments] = useState(initialCfg.photoAdjustments || {});
  const [activePhotoSlotKey, setActivePhotoSlotKey] = useState("lead");
  const [customHeadline, setCustomHeadline] = useState(initialCfg.customHeadline || "");
  const [customSubheadline, setCustomSubheadline] = useState(
    initialCfg.customSubheadline !== undefined ? initialCfg.customSubheadline : ""
  );

  // Edition & Masthead metadata
  const [editionTitle, setEditionTitle] = useState(
    publication.edition_title || publication.title || ""
  );
  const [editionNumber, setEditionNumber] = useState(publication.edition_number || "Edisi Khusus");
  const [volumeLabel, setVolumeLabel] = useState(publication.volume_label || "");
  const [publicationDate, setPublicationDate] = useState(
    publication.publication_date || new Date().toISOString().slice(0, 10)
  );
  const [mastheadTitle, setMastheadTitle] = useState(
    initialCfg.mastheadTitle || settings.mastheadTitle || "KEMUT PRESS"
  );
  const [mastheadTagline, setMastheadTagline] = useState(
    initialCfg.mastheadTagline || settings.mastheadTagline || ""
  );

  // Edition entries local state
  const [entries, setEntries] = useState(initialEntries);
  const [addArticleId, setAddArticleId] = useState("");

  // Workspace controls
  const [activeTab, setActiveTab] = useState("layout"); // layout | media | edition | export
  const [previewMode, setPreviewMode] = useState("newspaper"); // newspaper | social
  const [socialPresetId, setSocialPresetId] = useState("ig_feed");
  const [socialStyleId, setSocialStyleId] = useState(initialCfg.socialStyleId || "editorial_glass");
  const [socialOptions, setSocialOptions] = useState(
    initialCfg.socialOptions || {
      showDeck: true,
      showAuthor: true,
      showReadBadge: true,
      customBadge: "",
    }
  );
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [zoom, setZoom] = useState(0.66);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [exportProgress, setExportProgress] = useState(null);
  const [saveExportsToCloud, setSaveExportsToCloud] = useState(true);

  const liveConfig = useMemo(
    () => ({
      paperSize,
      orientation,
      archetype,
      templateKey,
      pressTheme,
      socialStyleId,
      socialOptions,
      columns,
      fontScale,
      headlineScale,
      marginsMm,
      showDropCap,
      showPullQuotes,
      showSecondaryImages,
      showBleedMarks,
      imagePosition,
      selectedImageUrl,
      photoAdjustments,
      customHeadline: customHeadline.trim() || undefined,
      customSubheadline: customSubheadline.trim() ? customSubheadline.trim() : undefined,
      editionNumber,
      volumeLabel,
      publicationDate,
      mastheadTitle,
      mastheadTagline,
    }),
    [
      paperSize,
      orientation,
      archetype,
      templateKey,
      pressTheme,
      socialStyleId,
      socialOptions,
      columns,
      fontScale,
      headlineScale,
      marginsMm,
      showDropCap,
      showPullQuotes,
      showSecondaryImages,
      showBleedMarks,
      imagePosition,
      selectedImageUrl,
      photoAdjustments,
      customHeadline,
      customSubheadline,
      editionNumber,
      volumeLabel,
      publicationDate,
      mastheadTitle,
      mastheadTagline,
    ]
  );

  // Build live composition & paginated pages deterministically
  const { composition, paginated } = useMemo(() => {
    if (isPublished && publication.snapshot_pages?.pages?.length > 0 && !statusMsg.includes("refresh")) {
      // Preserve published snapshot unless editor explicitly regenerates
      return {
        composition: publication.snapshot_pages.composition || null,
        paginated: publication.snapshot_pages,
      };
    }

    const mastheadObj = {
      mastheadTitle,
      mastheadTagline,
      publisherCity: settings.publisherCity,
      websiteUrl: settings.websiteUrl,
    };

    let comp = null;
    if (publication.mode === "edition") {
      comp = buildEditionComposition({
        editionMeta: {
          editionTitle,
          editionNumber,
          volumeLabel,
          publicationDate,
        },
        articleEntries: entries,
        config: liveConfig,
        masthead: mastheadObj,
        customTemplates,
      });
    } else {
      const primaryRaw = entries[0]?.rawArticle || null;
      comp = buildSingleArticleComposition({
        rawArticle: primaryRaw,
        config: liveConfig,
        masthead: mastheadObj,
        customTemplates,
      });
    }

    const paged = comp ? paginateNewspaper(comp) : { pages: [], totalPages: 0 };
    return { composition: comp, paginated: paged };
  }, [
    isPublished,
    publication.snapshot_pages,
    publication.mode,
    mastheadTitle,
    mastheadTagline,
    settings.publisherCity,
    settings.websiteUrl,
    editionTitle,
    editionNumber,
    volumeLabel,
    publicationDate,
    entries,
    liveConfig,
    customTemplates,
    statusMsg,
  ]);

  const pages = paginated?.pages || [];
  const safePageIdx = Math.min(currentPageIdx, Math.max(0, pages.length - 1));
  const currentPage = pages[safePageIdx] || null;

  const availableImages = useMemo(() => {
    const leadEntry = entries.find((e) => e.role === "headline") || entries[0];
    const urls = new Set();
    const out = [];
    if (leadEntry?.rawArticle?.cover_image_url) {
      urls.add(leadEntry.rawArticle.cover_image_url);
      out.push(leadEntry.rawArticle.cover_image_url);
    }
    const blocks = leadEntry?.rawArticle?.blocks || [];
    for (const b of blocks) {
      if (b?.type === "single_image" && b?.data?.url && !urls.has(b.data.url)) {
        urls.add(b.data.url);
        out.push(b.data.url);
      }
      if (b?.type === "image_gallery" && Array.isArray(b?.data?.items)) {
        for (const it of b.data.items) {
          if (it?.url && !urls.has(it.url)) {
            urls.add(it.url);
            out.push(it.url);
          }
        }
      }
    }
    return out;
  }, [entries]);

  const photoTargets = useMemo(() => {
    const targets = [
      {
        slotKey: "lead",
        label: "Foto Utama",
        image: composition?.leadStory?.image || null,
      },
    ];
    const seenKeys = new Set(["lead"]);

    const collectBodyPhotos = (bodyItems = [], prefix = "Foto Kolom") => {
      let colPhotoIdx = 1;
      for (const b of bodyItems) {
        if (b?.type === "inline_image" && b.image?.url) {
          const key = b.image.slotKey || `inline:${b.image.url}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            targets.push({ slotKey: key, label: `${prefix} ${colPhotoIdx}`, image: b.image });
            colPhotoIdx += 1;
          }
        } else if (b?.type === "photo_grid" && Array.isArray(b.images)) {
          for (const gImg of b.images) {
            if (gImg?.url) {
              const key = gImg.slotKey || `inline:${gImg.url}`;
              if (!seenKeys.has(key)) {
                seenKeys.add(key);
                targets.push({ slotKey: key, label: `${prefix} ${colPhotoIdx}`, image: gImg });
                colPhotoIdx += 1;
              }
            }
          }
        }
      }
    };

    collectBodyPhotos(composition?.leadStory?.bodyItems, "Foto Kolom");

    if (Array.isArray(composition?.internalStories)) {
      composition.internalStories.forEach((story, sIdx) => {
        if (story?.image?.url) {
          const key = story.image.slotKey || `story:${story.articleId}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            targets.push({
              slotKey: key,
              label: `Foto Rubrik ${sIdx + 1}`,
              image: story.image,
            });
          }
        }
        collectBodyPhotos(story?.bodyItems, `Foto Hal. ${sIdx + 2}`);
      });
    }

    return targets;
  }, [composition]);

  function handleResetAutomatic() {
    setArchetype("auto");
    setTemplateKey(publication.mode === "edition" ? "broadsheet_front" : "modern_editorial");
    setPressTheme("classic_broadsheet");
    setColumns(0);
    setFontScale(1);
    setHeadlineScale(1);
    setMarginsMm(14);
    setShowDropCap(true);
    setShowPullQuotes(true);
    setShowSecondaryImages(true);
    setShowBleedMarks(false);
    setImagePosition("top");
    setSelectedImageUrl(undefined);
    setPhotoAdjustments({});
    setActivePhotoSlotKey("lead");
    setCustomHeadline("");
    setCustomSubheadline("");
    setCurrentPageIdx(0);
    setStatusMsg("Tata letak dikembalikan ke pengaturan adaptif otomatis.");
  }

  function handleApplyTemplate(key) {
    setTemplateKey(key);
    const tpl = allTemplates.find((t) => t.key === key);
    if (!tpl) return;
    if (tpl.archetype) setArchetype(tpl.archetype);
    if (tpl.config) {
      if (tpl.config.columns !== undefined) setColumns(Number(tpl.config.columns) || 0);
      if (tpl.config.fontScale) setFontScale(Number(tpl.config.fontScale));
      if (tpl.config.headlineScale) setHeadlineScale(Number(tpl.config.headlineScale));
      if (tpl.config.marginsMm) setMarginsMm(Number(tpl.config.marginsMm));
      if (tpl.config.showDropCap !== undefined) setShowDropCap(Boolean(tpl.config.showDropCap));
      if (tpl.config.showPullQuotes !== undefined) setShowPullQuotes(Boolean(tpl.config.showPullQuotes));
      if (tpl.config.showSecondaryImages !== undefined) setShowSecondaryImages(Boolean(tpl.config.showSecondaryImages));
    }
    setCurrentPageIdx(0);
    setStatusMsg(`Template "${tpl.name}" diterapkan.`);
  }

  function handleSaveDraft() {
    setErrorMsg("");
    setStatusMsg("");
    startTransition(async () => {
      const res = await savePublicationEditorAction(publication.id, {
        title: editionTitle || publication.title,
        edition_title: editionTitle,
        edition_number: editionNumber,
        volume_label: volumeLabel,
        publication_date: publicationDate,
        paper_size: paperSize,
        orientation,
        archetype,
        template_key: templateKey,
        layout_config: liveConfig,
      });
      if (res?.error) setErrorMsg(res.error);
      else setStatusMsg("Draf konfigurasi surat kabar berhasil disimpan.");
      router.refresh();
    });
  }

  function handlePublishOrArchive(nextStatus) {
    setErrorMsg("");
    setStatusMsg("");
    startTransition(async () => {
      await savePublicationEditorAction(publication.id, {
        title: editionTitle || publication.title,
        edition_title: editionTitle,
        edition_number: editionNumber,
        volume_label: volumeLabel,
        publication_date: publicationDate,
        paper_size: paperSize,
        orientation,
        archetype,
        template_key: templateKey,
        layout_config: liveConfig,
      });

      const snapshotPayload =
        nextStatus === "published"
          ? { pages, totalPages: pages.length, composition }
          : null;

      const res = await publishOrArchivePublicationAction(
        publication.id,
        nextStatus,
        snapshotPayload
      );
      if (res?.error) setErrorMsg(res.error);
      else {
        setStatusMsg(
          nextStatus === "published"
            ? "Publikasi berhasil diterbitkan (snapshot edisi terkunci aman)."
            : "Status publikasi diperbarui."
        );
      }
      router.refresh();
    });
  }

  function handleControlledRefresh() {
    setErrorMsg("");
    startTransition(async () => {
      const res = await refreshPublicationFromSourceAction(publication.id);
      if (res?.error) setErrorMsg(res.error);
      else setStatusMsg("Konten artikel berhasil disinkronkan dari artikel CMS terbaru.");
      router.refresh();
    });
  }

  function handleSaveEditionRoster() {
    setErrorMsg("");
    setStatusMsg("");
    startTransition(async () => {
      const payload = entries.map((e, idx) => ({
        article_id: e.article_id,
        role: e.role || (idx === 0 ? "headline" : "section"),
        section_label: e.section_label,
        custom_headline: e.custom_headline,
        custom_subheadline: e.custom_subheadline,
        article_layout_override: e.article_layout_override,
      }));
      const res = await updateEditionArticlesAction(publication.id, payload);
      if (res?.error) setErrorMsg(res.error);
      else setStatusMsg("Susunan artikel edisi berhasil disimpan.");
      router.refresh();
    });
  }

  function moveEntry(idx, dir) {
    setEntries((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  function setEntryRole(id, role) {
    setEntries((prev) =>
      prev.map((e) => {
        if (role === "headline") {
          if (e.article_id === id) return { ...e, role: "headline" };
          if (e.role === "headline") return { ...e, role: "supporting" };
        }
        return e.article_id === id ? { ...e, role } : e;
      })
    );
  }

  function removeEntry(id) {
    setEntries((prev) => prev.filter((e) => e.article_id !== id));
  }

  function handleAddArticleToEdition() {
    if (!addArticleId || entries.some((e) => e.article_id === addArticleId)) return;
    const raw = allCmsArticles.find((a) => a.id === addArticleId);
    if (!raw) return;
    setEntries((prev) => [
      ...prev,
      {
        id: `temp-${raw.id}`,
        publication_id: publication.id,
        article_id: raw.id,
        article_slug: raw.slug,
        cached_title: raw.title,
        position: prev.length,
        role: "section",
        section_label: raw.categories?.name || "Liputan",
        rawArticle: raw,
      },
    ]);
    setAddArticleId("");
  }

  async function persistExportRecord(blob, fileName, format, pageCount) {
    let storageUrl = null;
    if (saveExportsToCloud) {
      try {
        const supabase = createClient();
        const path = `press/${publication.id}/${Date.now()}-${fileName}`;
        const { error: upErr } = await supabase.storage
          .from("kemutnews-media")
          .upload(path, blob, {
            cacheControl: "3600",
            upsert: false,
            contentType: blob.type || "application/octet-stream",
          });
        if (!upErr) {
          const { data: pub } = supabase.storage
            .from("kemutnews-media")
            .getPublicUrl(path);
          storageUrl = pub?.publicUrl || null;
        }
      } catch {
        // Storage upload optional fallback: download still succeeds locally
      }
    }

    await recordPressExportAction({
      publication_id: publication.id,
      publication_title: editionTitle || publication.title,
      format,
      paper_size: `${paperSize} (${orientation})`,
      page_count: pageCount,
      file_name: fileName,
      file_size_bytes: blob.size,
      storage_url: storageUrl,
      metadata: { archetype, templateKey },
    });
  }

  async function handleExportPdf(variant) {
    if (!pages.length || exportProgress) return;
    setErrorMsg("");
    try {
      setExportProgress({ current: 0, total: pages.length, stage: "Memulai ekspor PDF..." });
      const blob = await exportPublicationPdfBlob({
        pages,
        variant,
        includeBleedMarks: variant === "print_pdf" && showBleedMarks,
        metadata: {
          title: editionTitle || publication.title,
          author: composition?.leadStory?.author?.name || "Redaksi KEMUTNEWS",
          subject: `${mastheadTitle} · ${editionNumber}`,
        },
        onProgress: setExportProgress,
      });

      const slugBase = String(editionTitle || publication.title || "kemut-press")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48);
      const fileName = `${slugBase || "kemut-press"}-${paperSize.toLowerCase()}-${
        variant === "print_pdf" ? "print" : "digital"
      }.pdf`;

      triggerBrowserDownload(blob, fileName);
      await persistExportRecord(blob, fileName, variant, pages.length);
      setStatusMsg(
        `Berhasil mengekspor ${fileName} (${Math.max(1, Math.round(blob.size / 1024))} KB).`
      );
      router.refresh();
    } catch (err) {
      setErrorMsg(err?.message || "Gagal mengekspor PDF.");
    } finally {
      setExportProgress(null);
    }
  }

  async function handleExportPagePng(page) {
    if (!page || exportProgress) return;
    setErrorMsg("");
    try {
      setExportProgress({ current: 1, total: 1, stage: `Merender Halaman ${page.pageNumber}...` });
      const blob = await exportIndividualPagePngBlob(page);
      const fileName = `kemut-press-hal-${page.pageNumber}-${paperSize.toLowerCase()}.png`;
      triggerBrowserDownload(blob, fileName);
      await persistExportRecord(blob, fileName, "page_image", 1);
      setStatusMsg(`Gambar Halaman ${page.pageNumber} berhasil diunduh.`);
    } catch (err) {
      setErrorMsg(err?.message || "Gagal mengekspor gambar halaman.");
    } finally {
      setExportProgress(null);
    }
  }

  async function handleExportSocial(presetId) {
    if (!composition || exportProgress) return;
    setErrorMsg("");
    const preset = SOCIAL_EXPORT_PRESETS.find((p) => p.id === presetId) || SOCIAL_EXPORT_PRESETS[0];
    try {
      setExportProgress({ current: 1, total: 1, stage: `Merender ${preset.label}...` });
      const blob = await exportSocialGraphicBlob({
        composition,
        presetId,
        styleId: socialStyleId,
        options: socialOptions,
      });
      const fileName = `kemut-press-${presetId}-${socialStyleId}.png`;
      triggerBrowserDownload(blob, fileName);
      await persistExportRecord(blob, fileName, presetId, 1);
      setStatusMsg(`Poster ${preset.label} berhasil dibuat & diunduh.`);
    } catch (err) {
      setErrorMsg(err?.message || "Gagal mengekspor gambar media sosial.");
    } finally {
      setExportProgress(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Print-specific native vector CSS */}
      <style jsx global>{`
        @media print {
          @page {
            size: ${paperSize} ${orientation};
            margin: 0;
          }
          body * {
            visibility: hidden !important;
          }
          #kemut-press-print-sheet,
          #kemut-press-print-sheet * {
            visibility: visible !important;
          }
          #kemut-press-print-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            display: block !important;
          }
        }
      `}</style>

      {/* Top Studio Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={publication.mode === "edition" ? "/admin/kemut-press/editions" : "/admin/kemut-press/newspapers"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cream-line text-stone hover:border-ink hover:text-ink"
            aria-label="Kembali"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-brand-primary">
                {publication.mode === "edition" ? "Edisi Multi-Artikel" : "Artikel Tunggal"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  publication.status === "published"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : publication.status === "archived"
                      ? "bg-slate-500/15 text-slate-600"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                }`}
              >
                {publication.status === "published"
                  ? "Diterbitkan (Terkunci)"
                  : publication.status === "archived"
                    ? "Diarsipkan"
                    : "Draf Studio"}
              </span>
            </div>
            <h1 className="mt-1 truncate font-display text-lg font-bold text-ink">
              {editionTitle || publication.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasSourceUpdates && !isPublished && (
            <button
              type="button"
              onClick={handleControlledRefresh}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
            >
              <RefreshCw size={13} /> Sinkronkan Artikel Sumber
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cream-line bg-brand-surfaceLow px-3.5 py-2 text-xs font-bold text-ink transition hover:border-ink disabled:opacity-50"
          >
            {isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Simpan Draf
          </button>

          {isPublished ? (
            <button
              type="button"
              onClick={() => handlePublishOrArchive("archived")}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-line px-3.5 py-2 text-xs font-bold text-stone hover:text-ink"
            >
              <Archive size={13} /> Arsipkan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handlePublishOrArchive("published")}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-primaryContainer disabled:opacity-50"
            >
              <Send size={13} /> Terbitkan Edisi
            </button>
          )}
        </div>
      </div>

      {/* Feedback Notifications */}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 size={14} /> {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}
      {exportProgress && (
        <div className="flex items-center gap-3 rounded-xl border border-brand-primary/30 bg-brand-primary/5 px-4 py-3 text-xs font-semibold text-ink">
          <Loader2 size={15} className="animate-spin text-brand-primary" />
          <span>
            {exportProgress.stage} ({exportProgress.current}/{exportProgress.total})
          </span>
        </div>
      )}

      {/* Main Split Studio Workspace */}
      <div className="grid gap-6 xl:grid-cols-[1fr_390px]">
        {/* Center: Interactive Newspaper Preview */}
        <div className="flex flex-col rounded-2xl border border-cream-line bg-slate-200/70 dark:bg-slate-900/60">
          {/* Preview Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-line bg-brand-surfaceLowest px-4 py-2.5 rounded-t-2xl">
            {/* Workspace Preview Switcher: Newspaper vs Social Media Studio */}
            <div className="flex items-center gap-1 rounded-xl border border-cream-line bg-brand-surfaceLow p-1">
              <button
                type="button"
                onClick={() => setPreviewMode("newspaper")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  previewMode === "newspaper"
                    ? "bg-brand-night text-white dark:bg-brand-primary"
                    : "text-stone hover:text-ink"
                }`}
              >
                Pratinjau Koran
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewMode("social");
                  setActiveTab("export");
                }}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  previewMode === "social"
                    ? "bg-brand-primary text-white"
                    : "text-stone hover:text-ink"
                }`}
              >
                <Sparkles size={11} /> Studio Poster IG &amp; Medsos
              </button>
            </div>

            {previewMode === "newspaper" ? (
              <>
                {/* Page Navigation */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPageIdx((p) => Math.max(0, p - 1))}
                    disabled={safePageIdx <= 0}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-line text-ink hover:border-brand-primary disabled:opacity-35"
                    aria-label="Halaman Sebelumnya"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="px-2 text-xs font-bold text-ink">
                    Halaman {pages.length > 0 ? safePageIdx + 1 : 0} / {pages.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPageIdx((p) => Math.min(pages.length - 1, p + 1))}
                    disabled={safePageIdx >= pages.length - 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-line text-ink hover:border-brand-primary disabled:opacity-35"
                    aria-label="Halaman Berikutnya"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                {/* Zoom & Quick Print */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-line text-ink hover:border-brand-primary"
                    aria-label="Perkecil preview"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="w-12 text-center font-mono text-xs font-bold text-ink">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-cream-line text-ink hover:border-brand-primary"
                    aria-label="Perbesar preview"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-cream-line bg-brand-surfaceLow px-2.5 py-1.5 text-[11px] font-bold text-ink hover:border-brand-primary"
                  >
                    <Printer size={13} /> Cetak Vektor
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-[11px] font-semibold text-stone">
                <span>Live Preview Poster Resolusi Tinggi</span>
              </div>
            )}
          </div>

          {/* Preview Canvas Viewport */}
          <div className="scroll-thin flex-1 overflow-auto p-6">
            {previewMode === "social" ? (
              composition ? (
                <SocialPosterCanvasPreview
                  composition={composition}
                  presetId={socialPresetId}
                  styleId={socialStyleId}
                  options={socialOptions}
                />
              ) : (
                <div className="py-20 text-center text-sm text-stone">
                  Memuat komposisi poster media sosial...
                </div>
              )
            ) : currentPage ? (
              <NewspaperPageView
                page={currentPage}
                zoom={zoom}
                showBleedMarks={showBleedMarks}
                activePhotoSlotKey={activePhotoSlotKey}
                onSelectPhoto={(slotKey) => {
                  setActivePhotoSlotKey(slotKey || "lead");
                  setActiveTab("media");
                }}
              />
            ) : (
              <div className="py-20 text-center text-sm text-stone">
                Artikel sumber belum tersedia atau sedang dimuat.
              </div>
            )}
          </div>
        </div>

        {/* Right: Editing & Multi-Format Export Sidebar */}
        <aside className="flex flex-col rounded-2xl border border-cream-line bg-brand-surfaceLowest shadow-sm">
          {/* Panel Tabs */}
          <div className="grid grid-cols-4 border-b border-cream-line p-1.5">
            {[
              { id: "layout", label: "Tata Letak", icon: Layers },
              { id: "media", label: "Foto & Judul", icon: Type },
              { id: "edition", label: "Artikel", icon: BookCopy },
              { id: "export", label: "Ekspor", icon: Download },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                    active
                      ? "bg-brand-night text-white dark:bg-brand-primary"
                      : "text-stone hover:text-ink"
                  }`}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
            {/* TAB 1: LAYOUT & TYPOGRAPHY */}
            {activeTab === "layout" && (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-brand-primary">
                    Konfigurasi Tata Letak
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAutomatic}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-stone hover:text-brand-primary"
                  >
                    <RotateCcw size={12} /> Reset Otomatis
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                      Ukuran Kertas
                    </label>
                    <select
                      value={paperSize}
                      onChange={(e) => {
                        setPaperSize(e.target.value);
                        setCurrentPageIdx(0);
                      }}
                      className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                    >
                      {Object.values(PAPER_SIZES).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                      Orientasi
                    </label>
                    <select
                      value={orientation}
                      onChange={(e) => {
                        setOrientation(e.target.value);
                        setCurrentPageIdx(0);
                      }}
                      className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                    >
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                    Arketipe Tata Letak
                  </label>
                  <select
                    value={archetype}
                    onChange={(e) => {
                      setArchetype(e.target.value);
                      setCurrentPageIdx(0);
                    }}
                    className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                  >
                    {LAYOUT_ARCHETYPES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                    Template Cepat
                  </label>
                  <select
                    value={templateKey}
                    onChange={(e) => handleApplyTemplate(e.target.value)}
                    className="w-full rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                  >
                    {allTemplates.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase text-stone">
                    Gaya &amp; Nuansa Koran Digital
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PRESS_THEMES.map((th) => {
                      const active = pressTheme === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setPressTheme(th.id)}
                          title={th.description}
                          className={`flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition ${
                            active
                              ? "border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary/30"
                              : "border-cream-line hover:border-brand-primary/60"
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: th.swatchBg }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: th.swatchAccent }}
                            />
                          </div>
                          <span className="text-[10px] font-bold leading-tight text-ink">
                            {th.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                    Jumlah Kolom Berita
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { val: 0, lbl: "Auto" },
                      { val: 1, lbl: "1" },
                      { val: 2, lbl: "2" },
                      { val: 3, lbl: "3" },
                      { val: 4, lbl: "4" },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setColumns(opt.val)}
                        className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                          columns === opt.val
                            ? "border-brand-primary bg-brand-primary text-white"
                            : "border-cream-line text-ink hover:border-gold"
                        }`}
                      >
                        {opt.lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-cream-line bg-brand-surfaceLow/60 p-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-semibold">
                      <span>Skala Ukuran Teks ({Math.round(fontScale * 100)}%)</span>
                    </div>
                    <input
                      type="range"
                      min="0.85"
                      max="1.2"
                      step="0.02"
                      value={fontScale}
                      onChange={(e) => setFontScale(Number(e.target.value))}
                      className="w-full accent-brand-primary"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-semibold">
                      <span>Skala Headline ({Math.round(headlineScale * 100)}%)</span>
                    </div>
                    <input
                      type="range"
                      min="0.75"
                      max="1.25"
                      step="0.02"
                      value={headlineScale}
                      onChange={(e) => setHeadlineScale(Number(e.target.value))}
                      className="w-full accent-brand-primary"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-semibold">
                      <span>Margin Halaman ({marginsMm} mm)</span>
                    </div>
                    <input
                      type="range"
                      min="8"
                      max="24"
                      step="1"
                      value={marginsMm}
                      onChange={(e) => setMarginsMm(Number(e.target.value))}
                      className="w-full accent-brand-primary"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={showDropCap}
                      onChange={(e) => setShowDropCap(e.target.checked)}
                      className="accent-brand-primary"
                    />
                    Gunakan Drop Cap pada paragraf pembuka
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={showPullQuotes}
                      onChange={(e) => setShowPullQuotes(e.target.checked)}
                      className="accent-brand-primary"
                    />
                    Tampilkan Pull Quote dari kutipan asli artikel
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={showSecondaryImages}
                      onChange={(e) => setShowSecondaryImages(e.target.checked)}
                      className="accent-brand-primary"
                    />
                    Sertakan foto pendukung di kolom berita
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={showBleedMarks}
                      onChange={(e) => setShowBleedMarks(e.target.checked)}
                      className="accent-brand-primary"
                    />
                    Aktifkan Bleed (3mm) &amp; Tanda Potong Percetakan
                  </label>
                </div>
              </>
            )}

            {/* TAB 2: HEADLINE, MEDIA & MASTHEAD */}
            {activeTab === "media" && (
              <>
                <span className="block font-bold uppercase tracking-wider text-brand-primary">
                  Penyesuaian Headline &amp; Foto Koran
                </span>
                <p className="text-[11px] text-stone">
                  Perubahan di sini hanya berlaku untuk versi koran dan tidak mengubah artikel asli di CMS.
                </p>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                    Headline Koran (Opsional Override)
                  </label>
                  <input
                    value={customHeadline}
                    onChange={(e) => setCustomHeadline(e.target.value)}
                    placeholder={composition?.leadStory?.headline || "Judul asli artikel"}
                    className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3 py-2 text-xs text-ink"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
                    Subheadline / Teras Koran
                  </label>
                  <textarea
                    rows={2}
                    value={customSubheadline}
                    onChange={(e) => setCustomSubheadline(e.target.value)}
                    placeholder="Kosongkan untuk memakai subjudul/ringkasan asli artikel..."
                    className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3 py-2 text-xs text-ink"
                  />
                </div>

                <PressPhotoControls
                  publicationId={publication.id}
                  headlineTitle={composition?.leadStory?.headline || publication.title}
                  isPublished={isPublished}
                  imagePosition={imagePosition}
                  onChangeImagePosition={setImagePosition}
                  selectedImageUrl={selectedImageUrl}
                  onChangeSelectedImageUrl={setSelectedImageUrl}
                  availableImages={availableImages}
                  photoTargets={photoTargets}
                  activeSlotKey={activePhotoSlotKey}
                  onChangeActiveSlotKey={setActivePhotoSlotKey}
                  photoAdjustments={photoAdjustments}
                  onChangePhotoAdjustments={setPhotoAdjustments}
                />

                <div className="space-y-2.5 border-t border-cream-line pt-3">
                  <div className="font-bold uppercase tracking-wider text-brand-primary">
                    Metadata Masthead &amp; Edisi
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-stone">
                      Nama Masthead
                    </label>
                    <input
                      value={mastheadTitle}
                      onChange={(e) => setMastheadTitle(e.target.value)}
                      className="w-full rounded-xl border border-cream-line px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-stone">
                      Judul Edisi / Proyek
                    </label>
                    <input
                      value={editionTitle}
                      onChange={(e) => setEditionTitle(e.target.value)}
                      className="w-full rounded-xl border border-cream-line px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-stone">
                        Nomor Edisi
                      </label>
                      <input
                        value={editionNumber}
                        onChange={(e) => setEditionNumber(e.target.value)}
                        className="w-full rounded-xl border border-cream-line px-3 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-stone">
                        Tanggal Terbit
                      </label>
                      <input
                        type="date"
                        value={publicationDate}
                        onChange={(e) => setPublicationDate(e.target.value)}
                        className="w-full rounded-xl border border-cream-line px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: EDITION ARTICLES ROSTER */}
            {activeTab === "edition" && (
              <>
                <span className="block font-bold uppercase tracking-wider text-brand-primary">
                  Susunan Artikel Publikasi ({entries.length})
                </span>

                {publication.mode === "single" ? (
                  <div className="rounded-xl border border-cream-line bg-brand-surfaceLow/60 p-3.5 text-xs">
                    <p className="font-bold text-ink">Artikel Sumber Aktif:</p>
                    <p className="mt-1 font-headline text-sm font-bold text-ink">
                      {entries[0]?.rawArticle?.title || publication.title}
                    </p>
                    {composition?.leadStory?.analysis && (
                      <ul className="mt-2.5 space-y-1 text-[11px] text-stone">
                        <li>
                          • Jumlah Kata:{" "}
                          <strong className="text-ink">
                            {composition.leadStory.analysis.wordCount}
                          </strong>
                        </li>
                        <li>
                          • Paragraf:{" "}
                          <strong className="text-ink">
                            {composition.leadStory.analysis.paragraphCount}
                          </strong>{" "}
                          | Subjudul:{" "}
                          <strong className="text-ink">
                            {composition.leadStory.analysis.subheadingCount}
                          </strong>
                        </li>
                        <li>
                          • Rekomendasi Mesin Adaptif:{" "}
                          <strong className="text-brand-primary">
                            {composition.leadStory.analysis.recommendedArchetype}
                          </strong>
                        </li>
                      </ul>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {isPublished && (
                      <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                        Edisi berstatus Terbit tidak dapat mengubah daftar artikel. Arsipkan terlebih dahulu jika perlu merevisi daftar artikel.
                      </p>
                    )}

                    <div className="space-y-2">
                      {entries.map((entry, idx) => (
                        <div
                          key={`${entry.article_id}-${idx}`}
                          className="rounded-xl border border-cream-line bg-brand-surfaceLow/50 p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-brand-primary/15 px-2 py-0.5 text-[9px] font-extrabold uppercase text-brand-primary">
                              {entry.role === "headline"
                                ? "Headline Utama"
                                : entry.role === "supporting"
                                  ? "Pendukung Muka"
                                  : "Halaman Dalam"}
                            </span>
                            {!isPublished && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveEntry(idx, -1)}
                                  disabled={idx === 0}
                                  className="rounded border border-cream-line p-1 disabled:opacity-30"
                                >
                                  <ArrowUp size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveEntry(idx, 1)}
                                  disabled={idx === entries.length - 1}
                                  className="rounded border border-cream-line p-1 disabled:opacity-30"
                                >
                                  <ArrowDown size={11} />
                                </button>
                                {entries.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeEntry(entry.article_id)}
                                    className="rounded border border-cream-line p-1 text-red-600"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 font-headline text-xs font-bold text-ink">
                            {entry.rawArticle?.title || entry.cached_title}
                          </p>
                          {!isPublished && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {["headline", "supporting", "section"].map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setEntryRole(entry.article_id, r)}
                                  className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                    entry.role === r
                                      ? "bg-brand-night text-white"
                                      : "bg-brand-surfaceLowest text-stone"
                                  }`}
                                >
                                  {r === "headline"
                                    ? "Headline"
                                    : r === "supporting"
                                      ? "Sorotan"
                                      : "Dalam"}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {!isPublished && (
                      <>
                        <div className="flex gap-1.5">
                          <select
                            value={addArticleId}
                            onChange={(e) => setAddArticleId(e.target.value)}
                            className="min-w-0 flex-1 rounded-xl border border-cream-line px-2.5 py-2 text-xs"
                          >
                            <option value="">+ Tambah artikel ke edisi...</option>
                            {allCmsArticles
                              .filter((a) => !entries.some((e) => e.article_id === a.id))
                              .map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.title}
                                </option>
                              ))}
                          </select>
                          <button
                            type="button"
                            onClick={handleAddArticleToEdition}
                            disabled={!addArticleId}
                            className="rounded-xl border border-cream-line px-3 py-2 text-xs font-bold text-ink hover:border-brand-primary disabled:opacity-40"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleSaveEditionRoster}
                          disabled={isPending}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-night py-2.5 text-xs font-bold text-white hover:bg-brand-primary"
                        >
                          <Save size={13} /> Simpan Susunan Artikel Edisi
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}

            {/* TAB 4: MULTI-FORMAT EXPORT ENGINE */}
            {activeTab === "export" && (
              <>
                <div className="space-y-2.5">
                  <span className="block font-bold uppercase tracking-wider text-brand-primary">
                    A. Ekspor PDF Surat Kabar
                  </span>
                  <label className="flex items-center gap-2 rounded-xl bg-brand-surfaceLow p-2.5 text-[11px] font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={saveExportsToCloud}
                      onChange={(e) => setSaveExportsToCloud(e.target.checked)}
                      className="accent-brand-primary"
                    />
                    Simpan salinan file &amp; catat ke Riwayat Ekspor (Supabase Storage)
                  </label>

                  <button
                    type="button"
                    disabled={Boolean(exportProgress)}
                    onClick={() => handleExportPdf("print_pdf")}
                    className="flex w-full items-center justify-between rounded-xl bg-brand-primary px-4 py-3 text-left text-white shadow-sm transition hover:bg-brand-primaryContainer disabled:opacity-50"
                  >
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider">
                        Unduh Print PDF ({paperSize} High-DPI)
                      </div>
                      <div className="text-[10px] text-white/80">
                        Kualitas cetak tinggi {showBleedMarks ? "+ Bleed & Crop Marks" : "siap cetak"}
                      </div>
                    </div>
                    <Download size={16} />
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(exportProgress)}
                    onClick={() => handleExportPdf("digital_pdf")}
                    className="flex w-full items-center justify-between rounded-xl border border-brand-outlineVariant/60 bg-brand-surfaceLow px-4 py-3 text-left text-ink transition hover:border-brand-primary disabled:opacity-50"
                  >
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider">
                        Unduh Digital PDF (Ringan WhatsApp)
                      </div>
                      <div className="text-[10px] text-stone">
                        Ukuran ringkas, tajam untuk distribusi digital &amp; email
                      </div>
                    </div>
                    <Download size={16} className="text-brand-primary" />
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex w-full items-center justify-between rounded-xl border border-cream-line px-4 py-2.5 text-left text-ink hover:border-ink"
                  >
                    <div>
                      <div className="text-xs font-bold">Cetak Vektor / Browser Print ({paperSize})</div>
                      <div className="text-[10px] text-stone">Font vektor native &amp; bersih tanpa UI browser</div>
                    </div>
                    <Printer size={15} />
                  </button>
                </div>

                <div className="space-y-2 border-t border-cream-line pt-3">
                  <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-brand-primary">
                    <ImageIcon size={13} /> B. Ekspor Halaman Individual (PNG)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {pages.map((pg) => (
                      <button
                        key={pg.pageNumber}
                        type="button"
                        disabled={Boolean(exportProgress)}
                        onClick={() => handleExportPagePng(pg)}
                        className="flex items-center justify-between rounded-xl border border-cream-line px-3 py-2 text-xs font-semibold text-ink hover:border-brand-primary disabled:opacity-50"
                      >
                        <span>Halaman {pg.pageNumber}</span>
                        <Download size={13} className="text-brand-primary" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 border-t border-cream-line pt-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-brand-primary">
                      <Share2 size={13} /> C. Studio Poster IG &amp; Media Sosial
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("social")}
                      className="rounded-lg bg-brand-primary/10 px-2 py-0.5 text-[10px] font-bold text-brand-primary hover:bg-brand-primary hover:text-white"
                    >
                      Lihat Preview ↗
                    </button>
                  </div>
                  <p className="text-[11px] text-stone">
                    Desain editorial kekinian khusus Instagram, Story/WhatsApp, dan Facebook. Perubahan gaya langsung tampil di layar utama.
                  </p>
                  <SocialPosterControlsSidebar
                    presetId={socialPresetId}
                    onChangePresetId={(id) => {
                      setSocialPresetId(id);
                      setPreviewMode("social");
                    }}
                    styleId={socialStyleId}
                    onChangeStyleId={(st) => {
                      setSocialStyleId(st);
                      setPreviewMode("social");
                    }}
                    options={socialOptions}
                    onChangeOptions={(updater) => {
                      setSocialOptions(updater);
                      setPreviewMode("social");
                    }}
                    exportProgress={exportProgress}
                    onExportCurrent={handleExportSocial}
                  />
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Hidden All-Pages Vector Sheet for Native Browser Print */}
      <div id="kemut-press-print-sheet" className="hidden print:block">
        {pages.map((pg) => (
          <div key={pg.pageNumber} style={{ pageBreakAfter: "always" }}>
            <NewspaperPageView page={pg} zoom={1} showBleedMarks={showBleedMarks} />
          </div>
        ))}
      </div>
    </div>
  );
}
