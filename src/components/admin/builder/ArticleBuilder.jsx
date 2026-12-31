"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Undo2,
  Redo2,
  Save,
  Eye,
  LayoutTemplate,
  Sparkles,
  ShieldCheck,
  Globe,
  History,
  UploadCloud,
  SlidersHorizontal,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Wand2,
  Blocks,
  Users,
  UserPlus,
  Building2,
  PanelLeft,
  PanelRight,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import {
  EDITORIAL_TEAM,
  findEditorialMember,
  normalizeCollaborators,
  resolveAuthorPresentation,
} from "@/lib/editorial/editorialTeam";
import {
  EDITORIAL_DIVISIONS,
  ARTICLE_TYPES,
  CONTENT_LANGUAGES,
  ROBOTS_DIRECTIVES,
  DEFAULT_TOPIC_CLUSTERS,
  DEFAULT_ENTITIES,
} from "@/lib/editorial/ecosystemConfig";
import VerifiedName from "@/components/VerifiedBadge";
import {
  BLOCK_CATEGORIES,
  BLOCK_DEFINITIONS,
  createBlock,
  normalizeBlock,
  validateBlock,
} from "@/lib/editorial/blockSchema";
import {
  SYSTEM_TEMPLATES,
  EDITORIAL_STATUSES,
  EDITORIAL_CHECKLIST_ITEMS,
  matchTemplateForCategorySlug,
} from "@/lib/editorial/templates";
import {
  blocksToMarkdown,
  embedEditorialEnvelope,
  markdownToBlocks,
} from "@/lib/editorial/articleCodec";
import {
  analyzeEditorialArticle,
  computeArticleMetrics,
  validateArticleTechnical,
} from "@/lib/editorial/analyzer";
import { evaluateArticleSeoIntelligence } from "@/lib/seo/seoIntelligence";
import { createClient } from "@/lib/supabase/client";
import CoverImageAdjuster from "@/components/admin/CoverImageAdjuster";
import SeoIntelligencePanel from "@/components/admin/seo/SeoIntelligencePanel";
import BlockInspector from "./BlockInspector";
import ArticlePreviewPane from "./ArticlePreviewPane";

const TABS = [
  { id: "builder", label: "Editor Blok", icon: Blocks },
  { id: "preview", label: "Live Preview", icon: Eye },
  { id: "seo", label: "SEO & Intelligence", icon: Globe },
  { id: "qc", label: "Quality Control & Alur", icon: ShieldCheck },
  { id: "assistant", label: "Asisten Editorial", icon: Sparkles },
  { id: "revisions", label: "Riwayat Revisi", icon: History },
];

export default function ArticleBuilder({
  action,
  categories = [],
  customTemplates = [],
  initialData = null,
  revisions = [],
  reviews = [],
  errorMessage = "",
}) {
  const articleId = initialData?.id || null;
  const draftStorageKey = `kemutnews_builder_v2_${articleId || "new"}`;

  // Core metadata state
  const initialAuthorInfo = useMemo(
    () =>
      initialData?.authors?.name
        ? resolveAuthorPresentation({
            name: initialData.authors.name,
            role: initialData.author_role || initialData.authors.role,
            authorType: initialData.author_type,
            affiliation: initialData.author_affiliation,
          })
        : null,
    [initialData]
  );

  const [title, setTitle] = useState(initialData?.title || "");
  const [subheadline, setSubheadline] = useState(initialData?.subheadline || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialData?.slug));
  const [excerpt, setExcerpt] = useState(initialData?.excerpt || "");
  const [categoryId, setCategoryId] = useState(initialData?.category_id || "");
  const [authorName, setAuthorName] = useState(initialData?.authors?.name || "");
  const [authorRole, setAuthorRole] = useState(initialAuthorInfo?.role || "");
  const [authorType, setAuthorType] = useState(initialAuthorInfo?.authorType || "editorial");
  const [authorAffiliation, setAuthorAffiliation] = useState(
    initialData?.author_affiliation || ""
  );
  const [collaborators, setCollaborators] = useState(
    Array.isArray(initialData?.collaborators) ? initialData.collaborators : []
  );
  const [readingTime, setReadingTime] = useState(initialData?.reading_time_minutes || 4);
  const [isFeatured, setIsFeatured] = useState(Boolean(initialData?.is_featured));
  const [isBreaking, setIsBreaking] = useState(Boolean(initialData?.is_breaking));

  // Media state
  const [coverUrl, setCoverUrl] = useState(initialData?.cover_image_url || "");
  const [audioUrl, setAudioUrl] = useState(initialData?.audio_url || "");
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState("");
  const [imageCaption, setImageCaption] = useState(initialData?.image_caption || "");
  const [imageCredit, setImageCredit] = useState(initialData?.image_credit || "");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState("");
  const [adjusterSrc, setAdjusterSrc] = useState("");
  const [adjusterName, setAdjusterName] = useState("cover");
  const [adjusterIsObjectUrl, setAdjusterIsObjectUrl] = useState(false);

  // Editorial & SEO state
  const [tags, setTags] = useState(Array.isArray(initialData?.tags) ? initialData.tags : []);
  const [tagInput, setTagInput] = useState("");
  const [seoTitle, setSeoTitle] = useState(initialData?.seo_title || "");
  const [metaDescription, setMetaDescription] = useState(initialData?.meta_description || "");
  const [canonicalUrl, setCanonicalUrl] = useState(initialData?.canonical_url || "");
  const [division, setDivision] = useState(initialData?.division || "newsroom");
  const [articleType, setArticleType] = useState(initialData?.article_type || "straight_news");
  const [focusKeyword, setFocusKeyword] = useState(initialData?.focus_keyword || "");
  const [language, setLanguage] = useState(initialData?.language || "id");
  const [robotsDirective, setRobotsDirective] = useState(
    initialData?.robots_directive || "index, follow"
  );
  const [topicSlugsRaw, setTopicSlugsRaw] = useState(
    Array.isArray(initialData?.topic_slugs) ? initialData.topic_slugs.join(", ") : ""
  );
  const [entitySlugsRaw, setEntitySlugsRaw] = useState(
    Array.isArray(initialData?.entity_slugs) ? initialData.entity_slugs.join(", ") : ""
  );
  const [translationLang, setTranslationLang] = useState(initialData?.translation_lang || "");
  const [translationSlug, setTranslationSlug] = useState(initialData?.translation_slug || "");
  const [sources, setSources] = useState(Array.isArray(initialData?.sources) ? initialData.sources : []);
  const [checklist, setChecklist] = useState(initialData?.checklist || {});
  const [editorialStatus, setEditorialStatus] = useState(
    initialData?.editorial_status || (articleId ? "published" : "draft")
  );
  const [scheduledAt, setScheduledAt] = useState(
    initialData?.scheduled_at ? String(initialData.scheduled_at).slice(0, 16) : ""
  );
  const [reviewNote, setReviewNote] = useState("");
  const [updateHistory, setUpdateHistory] = useState(
    Array.isArray(initialData?.update_history) ? initialData.update_history : []
  );

  // Blocks & Legacy Markdown state
  const initialBlocks = useMemo(() => {
    if (Array.isArray(initialData?.blocks) && initialData.blocks.length > 0) {
      return initialData.blocks.map(normalizeBlock).filter(Boolean);
    }
    if (!initialData) {
      return SYSTEM_TEMPLATES[4].buildBlocks();
    }
    return [];
  }, [initialData]);

  const [blocks, setBlocks] = useState(initialBlocks);
  const [legacyMarkdown, setLegacyMarkdown] = useState(initialData?.cleanContent || "");
  const [templateKey, setTemplateKey] = useState(initialData?.template_key || "regional_general");
  const [selectedBlockId, setSelectedBlockId] = useState(initialBlocks[0]?.id || "");

  // History (Undo / Redo)
  const [history, setHistory] = useState([initialBlocks]);
  const [historyIdx, setHistoryIdx] = useState(0);

  // UI state
  const [activeTab, setActiveTab] = useState("builder");
  const [blockSearch, setBlockSearch] = useState("");
  const [openCat, setOpenCat] = useState("basic");
  const [dragBlockId, setDragBlockId] = useState(null);
  const [autosaveStatus, setAutosaveStatus] = useState("Siap");
  const [recoverableDraft, setRecoverableDraft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(errorMessage || "");
  const [showBlockLibrary, setShowBlockLibrary] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [showMetaCard, setShowMetaCard] = useState(true);

  // External AI & Internal Link status
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);
  const [linkSuggestions, setLinkSuggestions] = useState([]);
  const [linksLoading, setLinksLoading] = useState(false);

  const formRef = useRef(null);

  // Combine system + custom templates
  const allTemplates = useMemo(() => {
    const mappedCustom = (customTemplates || []).map((t) => ({
      key: t.key,
      name: t.name,
      description: t.description || "Template kustom redaksi",
      recommendedLength: t.recommended_length || "Fleksibel",
      articleType: "general_news",
      isCustom: true,
      buildBlocks: () => (Array.isArray(t.blocks) ? t.blocks.map(normalizeBlock).filter(Boolean) : []),
    }));
    return [...SYSTEM_TEMPLATES, ...mappedCustom];
  }, [customTemplates]);

  const activeTemplate = useMemo(
    () => allTemplates.find((t) => t.key === templateKey) || SYSTEM_TEMPLATES[4],
    [allTemplates, templateKey]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) || null,
    [categories, categoryId]
  );

  const selectedBlock = useMemo(
    () => blocks.find((b) => b.id === selectedBlockId) || null,
    [blocks, selectedBlockId]
  );

  // Live metrics, validation, and editorial intelligence
  const metrics = useMemo(
    () =>
      computeArticleMetrics({
        title,
        subheadline,
        excerpt,
        blocks,
        legacyMarkdown,
        templateArticleType: activeTemplate?.articleType,
      }),
    [title, subheadline, excerpt, blocks, legacyMarkdown, activeTemplate]
  );

  const validation = useMemo(
    () =>
      validateArticleTechnical({
        title,
        slug,
        excerpt,
        categoryId,
        authorName,
        coverUrl,
        requireCover: false,
        blocks,
        legacyMarkdown,
        seoTitle,
        metaDescription,
      }),
    [title, slug, excerpt, categoryId, authorName, coverUrl, blocks, legacyMarkdown, seoTitle, metaDescription]
  );

  const analysis = useMemo(
    () =>
      analyzeEditorialArticle({
        title,
        subheadline,
        excerpt,
        slug,
        coverUrl,
        imageCaption,
        imageCredit,
        seoTitle,
        metaDescription,
        blocks,
        sources,
        focusKeyword,
        division,
      }),
    [title, subheadline, excerpt, slug, coverUrl, imageCaption, imageCredit, seoTitle, metaDescription, blocks, sources, focusKeyword, division]
  );

  // Debounced real-time SEO Intelligence evaluation (never lags editor typing)
  const [seoInputSnapshot, setSeoInputSnapshot] = useState(() => ({
    title: initialData?.title || "",
    subheadline: initialData?.subheadline || "",
    excerpt: initialData?.excerpt || "",
    slug: initialData?.slug || "",
    coverUrl: initialData?.cover_image_url || "",
    imageCaption: initialData?.image_caption || "",
    imageCredit: initialData?.image_credit || "",
    seoTitle: initialData?.seo_title || "",
    metaDescription: initialData?.meta_description || "",
    canonicalUrl: initialData?.canonical_url || "",
    focusKeyword: initialData?.focus_keyword || "",
    robotsDirective: initialData?.robots_directive || "index, follow",
    editorialStatus,
    scheduledAt: initialData?.scheduled_at || null,
    division: initialData?.division || "newsroom",
    articleType: initialData?.article_type || "straight_news",
    templateKey: initialData?.template_key || "",
    categoryId: initialData?.category_id || "",
    categoryName: selectedCategory?.name || "",
    categorySlug: selectedCategory?.slug || "",
    authorName: initialData?.authors?.name || "",
    readingTimeMinutes: initialData?.reading_time_minutes || 3,
    blocks: initialBlocks,
    legacyMarkdown: initialData?.cleanContent || "",
    sources: Array.isArray(initialData?.sources) ? initialData.sources : [],
  }));

  useEffect(() => {
    const timer = setTimeout(() => {
      setSeoInputSnapshot({
        title,
        subheadline,
        excerpt,
        slug,
        coverUrl,
        imageCaption,
        imageCredit,
        seoTitle,
        metaDescription,
        canonicalUrl,
        focusKeyword,
        robotsDirective,
        editorialStatus,
        scheduledAt,
        division,
        articleType,
        templateKey,
        categoryId,
        categoryName: selectedCategory?.name || "",
        categorySlug: selectedCategory?.slug || "",
        authorName,
        readingTimeMinutes: Number(readingTime) || metrics.readingTimeMinutes,
        blocks,
        legacyMarkdown,
        sources,
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [
    title,
    subheadline,
    excerpt,
    slug,
    coverUrl,
    imageCaption,
    imageCredit,
    seoTitle,
    metaDescription,
    canonicalUrl,
    focusKeyword,
    robotsDirective,
    editorialStatus,
    scheduledAt,
    division,
    articleType,
    templateKey,
    categoryId,
    selectedCategory,
    authorName,
    readingTime,
    metrics.readingTimeMinutes,
    blocks,
    legacyMarkdown,
    sources,
  ]);

  const seoEvaluation = useMemo(
    () => evaluateArticleSeoIntelligence(seoInputSnapshot),
    [seoInputSnapshot]
  );

  // Commit block array changes with Undo/Redo tracking
  const commitBlocks = useCallback(
    (nextBlocks) => {
      setBlocks(nextBlocks);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const updated = [...sliced, nextBlocks].slice(-30);
        setHistoryIdx(updated.length - 1);
        return updated;
      });
    },
    [historyIdx]
  );

  const handleUndo = useCallback(() => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setBlocks(history[nextIdx]);
  }, [history, historyIdx]);

  const handleRedo = useCallback(() => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setBlocks(history[nextIdx]);
  }, [history, historyIdx]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
  useEffect(() => {
    function onKeyDown(e) {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  // Check for local autosaved draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.savedAt && (parsed.title || parsed.blocks?.length > 0)) {
          setRecoverableDraft(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [draftStorageKey]);

  // Real Autosave (localStorage + server draft sync when editing existing article)
  useEffect(() => {
    const timer = setTimeout(async () => {
      const snapshot = {
        savedAt: new Date().toISOString(),
        title,
        subheadline,
        slug,
        excerpt,
        categoryId,
        authorName,
        authorRole,
        authorType,
        authorAffiliation,
        collaborators,
        readingTime,
        coverUrl,
        imageCaption,
        imageCredit,
        tags,
        seoTitle,
        metaDescription,
        canonicalUrl,
        sources,
        checklist,
        editorialStatus,
        templateKey,
        blocks,
      };
      try {
        localStorage.setItem(draftStorageKey, JSON.stringify(snapshot));
        const timeStr = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
        setAutosaveStatus(`Tersimpan lokal ${timeStr}`);
      } catch {
        setAutosaveStatus("Autosave lokal tidak tersedia");
      }

      if (articleId && title.trim()) {
        try {
          const compiledMd = blocks.length > 0 ? blocksToMarkdown(blocks) : legacyMarkdown;
          const contentWithEnvelope = embedEditorialEnvelope(compiledMd, {
            subheadline,
            tags,
            image_caption: imageCaption,
            image_credit: imageCredit,
            seo_title: seoTitle,
            meta_description: metaDescription,
            canonical_url: canonicalUrl,
            editorial_status: editorialStatus,
            template_key: templateKey,
            division,
            article_type: articleType,
            focus_keyword: focusKeyword,
            language,
            robots_directive: robotsDirective,
            topic_slugs: topicSlugsRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
            entity_slugs: entitySlugsRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
            translation_lang: translationLang.trim(),
            translation_slug: translationSlug.trim(),
            audio_url: audioUrl.trim(),
            author_role: authorRole,
            author_type: authorType,
            author_affiliation: authorAffiliation,
            collaborators: normalizeCollaborators(collaborators),
            sources,
            checklist,
            update_history: updateHistory,
            scheduled_at: scheduledAt || null,
            seo_snapshot: {
              version: seoEvaluation.version,
              score: seoEvaluation.score,
              grade: seoEvaluation.grade,
              color: seoEvaluation.color,
              blockerCount: seoEvaluation.technicalBlockers.length,
            },
            blocks,
          });
          const res = await fetch("/api/admin/autosave", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: articleId,
              title: title.trim(),
              excerpt: excerpt.trim(),
              content: contentWithEnvelope,
              blocks,
              subheadline,
              tags,
              seo_title: seoTitle,
              meta_description: metaDescription,
            }),
          });
          if (res.ok) {
            const timeStr = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
            setAutosaveStatus(`Tersimpan di server ${timeStr}`);
          }
        } catch {
          // keep local autosave status
        }
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [
    articleId,
    draftStorageKey,
    title,
    subheadline,
    slug,
    excerpt,
    categoryId,
    authorName,
    authorRole,
    authorType,
    authorAffiliation,
    collaborators,
    readingTime,
    coverUrl,
    imageCaption,
    imageCredit,
    tags,
    seoTitle,
    metaDescription,
    canonicalUrl,
    sources,
    checklist,
    editorialStatus,
    templateKey,
    blocks,
    legacyMarkdown,
    updateHistory,
    scheduledAt,
  ]);

  function autoSlug(value) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  function applyTemplate(key, force = false) {
    const tpl = allTemplates.find((t) => t.key === key);
    if (!tpl) return;
    if (!force && blocks.length > 0 && !window.confirm(`Terapkan template "${tpl.name}"? Susunan blok saat ini akan diganti.`)) {
      return;
    }
    const nextBlocks = tpl.buildBlocks();
    setTemplateKey(tpl.key);
    commitBlocks(nextBlocks);
    setSelectedBlockId(nextBlocks[0]?.id || "");
  }

  function handleCategoryChange(newCatId) {
    setCategoryId(newCatId);
    const cat = categories.find((c) => c.id === newCatId);
    if (!articleId && cat) {
      const matched = matchTemplateForCategorySlug(cat.slug);
      if (matched && matched.key !== templateKey && blocks.length <= 12) {
        const nextBlocks = matched.buildBlocks();
        setTemplateKey(matched.key);
        commitBlocks(nextBlocks);
        setSelectedBlockId(nextBlocks[0]?.id || "");
      }
    }
  }

  // Block operations
  function addBlock(type, insertAfterId = selectedBlockId) {
    const newBlock = createBlock(type);
    const idx = blocks.findIndex((b) => b.id === insertAfterId);
    const next =
      idx >= 0
        ? [...blocks.slice(0, idx + 1), newBlock, ...blocks.slice(idx + 1)]
        : [...blocks, newBlock];
    commitBlocks(next);
    setSelectedBlockId(newBlock.id);
    setActiveTab("builder");
  }

  function updateBlockById(updated) {
    const next = blocks.map((b) => (b.id === updated.id ? updated : b));
    commitBlocks(next);
  }

  function deleteBlock(id) {
    const next = blocks.filter((b) => b.id !== id);
    commitBlocks(next);
    if (selectedBlockId === id) {
      setSelectedBlockId(next[0]?.id || "");
    }
  }

  function duplicateBlock(id) {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const src = blocks[idx];
    const copy = createBlock(src.type, {
      data: JSON.parse(JSON.stringify(src.data || {})),
      settings: { ...(src.settings || {}) },
    });
    const next = [...blocks.slice(0, idx + 1), copy, ...blocks.slice(idx + 1)];
    commitBlocks(next);
    setSelectedBlockId(copy.id);
  }

  function moveBlock(id, delta) {
    const idx = blocks.findIndex((b) => b.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    commitBlocks(next);
  }

  function handleDropOnBlock(targetId, e) {
    e.preventDefault();
    const newType = e.dataTransfer?.getData("application/x-kemut-block-type");
    if (newType && BLOCK_DEFINITIONS[newType]) {
      addBlock(newType, targetId);
      setDragBlockId(null);
      return;
    }
    if (!dragBlockId || dragBlockId === targetId) return;
    const fromIdx = blocks.findIndex((b) => b.id === dragBlockId);
    const toIdx = blocks.findIndex((b) => b.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...blocks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitBlocks(next);
    setDragBlockId(null);
  }

  // Cover upload & adjuster
  function closeAdjuster() {
    if (adjusterIsObjectUrl && adjusterSrc) URL.revokeObjectURL(adjusterSrc);
    setAdjusterSrc("");
    setAdjusterIsObjectUrl(false);
  }

  async function uploadCoverBlob(blob, fileName = "cover") {
    setUploadingCover(true);
    setCoverError("");
    try {
      const supabase = createClient();
      const clean = fileName.replace(/\s+/g, "-").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9-_]/g, "") || "cover";
      const path = `covers/${Date.now()}-${clean}.jpg`;
      const { error } = await supabase.storage.from("kemutnews-media").upload(path, blob, {
        cacheControl: "3600",
        upsert: false,
        contentType: "image/jpeg",
      });
      if (error) throw error;
      const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
      setCoverUrl(data.publicUrl);
    } catch (err) {
      setCoverError(err?.message || "Gagal mengunggah gambar sampul.");
    } finally {
      setUploadingCover(false);
    }
  }

  async function uploadAudioFile(file) {
    if (!file) return;
    setUploadingAudio(true);
    setAudioError("");
    try {
      const supabase = createClient();
      const clean = file.name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9._-]/g, "") || "audio.mp3";
      const path = `audio/${Date.now()}-${clean}`;
      const { error } = await supabase.storage.from("kemutnews-media").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "audio/mpeg",
      });
      if (error) throw error;
      const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
      setAudioUrl(data.publicUrl);
    } catch (err) {
      setAudioError(err?.message || "Gagal mengunggah berkas audio.");
    } finally {
      setUploadingAudio(false);
    }
  }

  function handleRestoreDraft() {
    if (!recoverableDraft) return;
    setTitle(recoverableDraft.title || "");
    setSubheadline(recoverableDraft.subheadline || "");
    setSlug(recoverableDraft.slug || "");
    setExcerpt(recoverableDraft.excerpt || "");
    if (recoverableDraft.categoryId) setCategoryId(recoverableDraft.categoryId);
    setAuthorName(recoverableDraft.authorName || "");
    if (recoverableDraft.authorRole !== undefined) setAuthorRole(recoverableDraft.authorRole);
    if (recoverableDraft.authorType) setAuthorType(recoverableDraft.authorType);
    if (recoverableDraft.authorAffiliation !== undefined) setAuthorAffiliation(recoverableDraft.authorAffiliation);
    if (Array.isArray(recoverableDraft.collaborators)) setCollaborators(recoverableDraft.collaborators);
    setCoverUrl(recoverableDraft.coverUrl || "");
    setImageCaption(recoverableDraft.imageCaption || "");
    setImageCredit(recoverableDraft.imageCredit || "");
    if (Array.isArray(recoverableDraft.tags)) setTags(recoverableDraft.tags);
    if (Array.isArray(recoverableDraft.blocks) && recoverableDraft.blocks.length > 0) {
      commitBlocks(recoverableDraft.blocks.map(normalizeBlock).filter(Boolean));
    }
    setRecoverableDraft(null);
  }

  async function handleSuggestInternalLinks() {
    setLinksLoading(true);
    try {
      const topicSlugs = topicSlugsRaw.split(",").map((s) => s.trim()).filter(Boolean);
      const entitySlugs = entitySlugsRaw.split(",").map((s) => s.trim()).filter(Boolean);
      const res = await fetch("/api/admin/internal-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          title,
          excerpt,
          categorySlug: selectedCategory?.slug || "",
          tags,
          topicSlugs,
          entitySlugs,
          focusKeyword,
        }),
      });
      const json = await res.json();
      setLinkSuggestions(Array.isArray(json?.suggestions) ? json.suggestions : []);
    } catch {
      setLinkSuggestions([]);
    } finally {
      setLinksLoading(false);
    }
  }

  async function handleRunExternalAi() {
    setAiLoading(true);
    try {
      const res = await fetch("/api/admin/editorial-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          excerpt,
          content: blocks.length > 0 ? blocksToMarkdown(blocks) : legacyMarkdown,
        }),
      });
      const json = await res.json();
      setAiResponse(json);
    } catch {
      setAiResponse({
        available: false,
        statusLabel: "Gagal Terhubung",
        message: "Gagal menghubungi layanan asisten editorial.",
      });
    } finally {
      setAiLoading(false);
    }
  }

  function prepareFormAndSubmit(targetStatus) {
    setSubmitError("");
    const nextStatus = targetStatus || editorialStatus;
    if (nextStatus === "published" && !validation.valid) {
      setSubmitError(`Belum siap terbit: ${validation.errors[0]}`);
      setActiveTab("qc");
      return;
    }

    setEditorialStatus(nextStatus);
    setSubmitting(true);

    // Clear local autosave once intentionally submitted
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore
    }

    requestAnimationFrame(() => {
      formRef.current?.requestSubmit();
    });
  }

  const compiledMarkdown = useMemo(() => {
    if (blocks.length > 0) return blocksToMarkdown(blocks);
    return legacyMarkdown;
  }, [blocks, legacyMarkdown]);

  const matchedEditorialAuthor = useMemo(() => findEditorialMember(authorName), [authorName]);
  const resolvedAuthorRole = matchedEditorialAuthor?.role || authorRole;
  const resolvedAuthorType = matchedEditorialAuthor ? "editorial" : authorType;
  const normalizedCollaboratorsList = useMemo(
    () => normalizeCollaborators(collaborators),
    [collaborators]
  );

  const topicSlugsList = useMemo(
    () => topicSlugsRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    [topicSlugsRaw]
  );
  const entitySlugsList = useMemo(
    () => entitySlugsRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    [entitySlugsRaw]
  );

  const editorialEnvelopePayload = useMemo(
    () => ({
      subheadline,
      tags,
      image_caption: imageCaption,
      image_credit: imageCredit,
      seo_title: seoTitle,
      meta_description: metaDescription,
      canonical_url: canonicalUrl,
      editorial_status: editorialStatus,
      template_key: templateKey,
      division,
      article_type: articleType,
      focus_keyword: focusKeyword,
      language,
      robots_directive: robotsDirective,
      topic_slugs: topicSlugsList,
      entity_slugs: entitySlugsList,
      translation_lang: translationLang.trim(),
      translation_slug: translationSlug.trim(),
      audio_url: audioUrl.trim(),
      author_role: resolvedAuthorRole,
      author_type: resolvedAuthorType,
      author_affiliation: resolvedAuthorType === "external" ? authorAffiliation : "",
      collaborators: normalizedCollaboratorsList,
      sources,
      checklist,
      update_history: updateHistory,
      scheduled_at: scheduledAt || null,
      updated_at: new Date().toISOString(),
      seo_snapshot: {
        version: seoEvaluation.version,
        score: seoEvaluation.score,
        grade: seoEvaluation.grade,
        color: seoEvaluation.color,
        blockerCount: seoEvaluation.technicalBlockers.length,
      },
      blocks,
    }),
    [
      subheadline,
      tags,
      imageCaption,
      imageCredit,
      seoTitle,
      metaDescription,
      canonicalUrl,
      editorialStatus,
      templateKey,
      division,
      articleType,
      focusKeyword,
      language,
      robotsDirective,
      topicSlugsList,
      entitySlugsList,
      translationLang,
      translationSlug,
      audioUrl,
      resolvedAuthorRole,
      resolvedAuthorType,
      authorAffiliation,
      normalizedCollaboratorsList,
      sources,
      checklist,
      updateHistory,
      scheduledAt,
      seoEvaluation.version,
      seoEvaluation.score,
      seoEvaluation.grade,
      seoEvaluation.color,
      seoEvaluation.technicalBlockers.length,
      blocks,
    ]
  );

  const finalContentForDb = useMemo(
    () => embedEditorialEnvelope(compiledMarkdown, editorialEnvelopePayload),
    [compiledMarkdown, editorialEnvelopePayload]
  );

  const filteredCategories = useMemo(() => {
    const q = blockSearch.trim().toLowerCase();
    return BLOCK_CATEGORIES.map((cat) => {
      const items = Object.values(BLOCK_DEFINITIONS).filter(
        (b) =>
          b.category === cat.id &&
          (!q || b.label.toLowerCase().includes(q) || b.description.toLowerCase().includes(q))
      );
      return { ...cat, items };
    }).filter((cat) => cat.items.length > 0);
  }, [blockSearch]);

  const checklistCompleted = EDITORIAL_CHECKLIST_ITEMS.filter((c) => Boolean(checklist?.[c.id])).length;

  const isFocusMode = !showBlockLibrary && !showInspector;
  const builderGridClass =
    showBlockLibrary && showInspector
      ? "grid grid-cols-1 gap-5 lg:grid-cols-[235px_1fr_290px]"
      : showBlockLibrary
        ? "grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]"
        : showInspector
          ? "grid grid-cols-1 gap-5 lg:grid-cols-[1fr_300px]"
          : "mx-auto w-full max-w-5xl";

  function toggleFocusMode() {
    if (isFocusMode) {
      setShowBlockLibrary(true);
      setShowInspector(true);
    } else {
      setShowBlockLibrary(false);
      setShowInspector(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Recoverable Autosave Banner */}
      {recoverableDraft && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Ditemukan simpanan otomatis lokal dari{" "}
            <strong>{new Date(recoverableDraft.savedAt).toLocaleString("id-ID")}</strong>. Pulihkan?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRestoreDraft}
              className="rounded-lg bg-amber-700 px-3 py-1 font-bold text-white hover:bg-amber-800"
            >
              Pulihkan
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(draftStorageKey);
                setRecoverableDraft(null);
              }}
              className="rounded-lg border border-amber-400 px-3 py-1 font-semibold"
            >
              Abaikan
            </button>
          </div>
        </div>
      )}

      {(submitError || errorMessage) && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
          <AlertCircle size={15} className="shrink-0" />
          <span>{submitError || errorMessage}</span>
        </div>
      )}

      {/* TOP STUDIO TOOLBAR */}
      <div className="sticky top-0 z-30 rounded-2xl border border-cream-line bg-brand-surfaceLowest/95 p-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active ? "bg-ink text-cream" : "bg-cream-soft text-stone hover:text-ink"
                  }`}
                >
                  <Icon size={13} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Real-Time SEO Score & Blocker Indicator Pill */}
            <button
              type="button"
              onClick={() => setActiveTab("seo")}
              title="Buka KEMUT SEO Intelligence"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                seoEvaluation.color === "green"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : seoEvaluation.color === "yellow"
                    ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                    : "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  seoEvaluation.color === "green"
                    ? "bg-emerald-500"
                    : seoEvaluation.color === "yellow"
                      ? "bg-amber-500"
                      : "bg-red-500"
                }`}
              />
              <span>SEO {seoEvaluation.score}/100</span>
              {seoEvaluation.technicalBlockers.length > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                  {seoEvaluation.technicalBlockers.length} Blocker
                </span>
              )}
            </button>

            <span className="hidden text-[11px] font-medium text-stone 2xl:inline">
              {metrics.wordCount} kata · {metrics.readingTimeMinutes} mnt ·{" "}
              <span className="text-gold-deep">{autosaveStatus}</span>
            </span>

            {activeTab === "builder" && (
              <div className="hidden items-center gap-1 rounded-xl border border-cream-line bg-cream-soft/70 p-1 lg:flex">
                <button
                  type="button"
                  onClick={() => setShowBlockLibrary((v) => !v)}
                  title={showBlockLibrary ? "Sembunyikan Panel Blok Kiri" : "Tampilkan Panel Blok Kiri"}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    showBlockLibrary
                      ? "bg-brand-surfaceLowest text-ink shadow-sm"
                      : "text-stone hover:text-ink"
                  }`}
                >
                  <PanelLeft size={13} />
                  <span>Blok</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowInspector((v) => !v)}
                  title={showInspector ? "Sembunyikan Inspector Kanan" : "Tampilkan Inspector Kanan"}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    showInspector
                      ? "bg-brand-surfaceLowest text-ink shadow-sm"
                      : "text-stone hover:text-ink"
                  }`}
                >
                  <PanelRight size={13} />
                  <span>Properti</span>
                </button>
                <button
                  type="button"
                  onClick={toggleFocusMode}
                  title={isFocusMode ? "Keluar dari Mode Fokus Menulis" : "Mode Fokus (Perluas Area Menulis)"}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    isFocusMode
                      ? "bg-ink text-cream shadow-sm"
                      : "text-stone hover:text-ink"
                  }`}
                >
                  {isFocusMode ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  <span>{isFocusMode ? "Normal" : "Fokus"}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIdx <= 0}
              title="Undo (Ctrl+Z)"
              className="rounded-lg border border-cream-line p-2 text-ink disabled:opacity-35"
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIdx >= history.length - 1}
              title="Redo (Ctrl+Y)"
              className="rounded-lg border border-cream-line p-2 text-ink disabled:opacity-35"
            >
              <Redo2 size={14} />
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => prepareFormAndSubmit("draft")}
              className="flex items-center gap-1.5 rounded-full border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-semibold text-ink transition hover:border-ink disabled:opacity-50"
            >
              <Save size={13} /> Simpan Draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => prepareFormAndSubmit("published")}
              className="flex items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-xs font-bold uppercase tracking-wide text-cream transition hover:bg-gold hover:text-ink disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : articleId ? "Simpan & Terbitkan" : "Publikasikan"}
            </button>
          </div>
        </div>
      </div>

      {/* HIDDEN SERVER ACTION FORM */}
      <form ref={formRef} action={action} className="hidden">
        <input type="hidden" name="title" value={title} />
        <input type="hidden" name="subheadline" value={subheadline} />
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="excerpt" value={excerpt} />
        <input type="hidden" name="content" value={finalContentForDb} />
        <input type="hidden" name="cover_image_url" value={coverUrl} />
        <input type="hidden" name="image_caption" value={imageCaption} />
        <input type="hidden" name="image_credit" value={imageCredit} />
        <input type="hidden" name="category_id" value={categoryId} />
        <input type="hidden" name="reading_time_minutes" value={String(readingTime || metrics.readingTimeMinutes)} />
        <input type="hidden" name="author_name" value={authorName} />
        <input type="hidden" name="author_role" value={resolvedAuthorRole} />
        <input type="hidden" name="is_featured" value={isFeatured ? "on" : ""} />
        <input type="hidden" name="is_breaking" value={isBreaking ? "on" : ""} />
        <input type="hidden" name="editorial_payload" value={JSON.stringify(editorialEnvelopePayload)} />
        <input type="hidden" name="review_note" value={reviewNote} />
      </form>

      {/* TAB 1: DYNAMIC ARTICLE BUILDER */}
      {activeTab === "builder" && (
        <div className={builderGridClass}>
          {/* LEFT PANEL: BLOCK LIBRARY & TEMPLATES */}
          {showBlockLibrary && (
          <aside className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto">
            {/* Template Switcher */}
            <div className="border-b border-cream-line pb-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink">
                  <LayoutTemplate size={13} className="text-gold-deep" /> Template Artikel
                </span>
                <button
                  type="button"
                  onClick={() => applyTemplate(templateKey)}
                  title="Reset blok ke template awal"
                  className="text-[10px] font-semibold text-stone hover:text-ink"
                >
                  <RotateCcw size={12} />
                </button>
              </div>
              <select
                value={templateKey}
                onChange={(e) => applyTemplate(e.target.value)}
                className="w-full rounded-lg border border-cream-line bg-cream-soft px-2.5 py-2 text-xs font-semibold text-ink focus:border-gold focus:outline-none"
              >
                {allTemplates.map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    {tpl.name} {tpl.isCustom ? "(Kustom)" : ""}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[10px] leading-relaxed text-stone">
                Pedoman panjang: <strong>{activeTemplate?.recommendedLength}</strong> (bukan batasan kaku).
              </p>
            </div>

            {/* Block Search */}
            <div className="relative">
              <Search size={13} className="absolute left-3 top-2.5 text-stone-light" />
              <input
                value={blockSearch}
                onChange={(e) => setBlockSearch(e.target.value)}
                placeholder="Cari blok komponen..."
                className="w-full rounded-lg border border-cream-line bg-cream-soft py-2 pl-8 pr-3 text-xs focus:border-gold focus:outline-none"
              />
            </div>

            {/* Block Catalog */}
            <div className="space-y-2">
              {filteredCategories.map((cat) => {
                const isOpen = Boolean(blockSearch.trim()) || openCat === cat.id;
                return (
                  <div key={cat.id} className="rounded-xl border border-cream-line">
                    <button
                      type="button"
                      onClick={() => setOpenCat(isOpen ? "" : cat.id)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-bold text-ink hover:bg-cream-soft"
                    >
                      <span>{cat.label}</span>
                      <span className="text-[10px] text-stone">{cat.items.length}</span>
                    </button>
                    {isOpen && (
                      <div className="grid grid-cols-1 gap-1 border-t border-cream-line p-2">
                        {cat.items.map((item) => (
                          <button
                            key={item.type}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("application/x-kemut-block-type", item.type);
                            }}
                            onClick={() => addBlock(item.type)}
                            className="flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-cream-soft"
                          >
                            <div>
                              <p className="text-xs font-semibold text-ink">{item.label}</p>
                              <p className="text-[10px] leading-snug text-stone">{item.description}</p>
                            </div>
                            <Plus size={13} className="mt-0.5 shrink-0 text-gold-deep" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
          )}

          {/* CENTER PANEL: ARTICLE METADATA & BLOCK CANVAS */}
          <div className="min-w-0 space-y-5">
            {/* Article Core Metadata Card */}
            <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-line/80 pb-3">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink">
                    Identitas, Penulis &amp; Sampul Artikel
                  </span>
                  {!showMetaCard && (
                    <p className="mt-0.5 truncate text-xs text-stone">
                      {title || "Belum ada judul"} · {authorName || "Penulis belum dipilih"}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowMetaCard((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-cream-line bg-cream-soft px-3 py-1 text-[11px] font-semibold text-ink transition hover:border-gold"
                >
                  {showMetaCard ? (
                    <>
                      <ChevronUp size={13} /> Ringkas Info
                    </>
                  ) : (
                    <>
                      <ChevronDown size={13} /> Buka Info &amp; Sampul
                    </>
                  )}
                </button>
              </div>

              {showMetaCard && (
              <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Headline (Judul Utama) *
                  </label>
                  <input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!slugTouched) setSlug(autoSlug(e.target.value));
                    }}
                    placeholder="Tulis judul berita yang akurat dan menarik..."
                    className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 font-headline text-lg font-bold text-ink focus:border-gold focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Subheadline (Opsional)
                  </label>
                  <input
                    value={subheadline}
                    onChange={(e) => setSubheadline(e.target.value)}
                    placeholder="Kalimat penguat di bawah judul utama"
                    className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Slug URL *
                  </label>
                  <input
                    value={slug}
                    onChange={(e) => {
                      setSlug(autoSlug(e.target.value));
                      setSlugTouched(true);
                    }}
                    placeholder="slug-artikel-berita"
                    className="w-full rounded-xl border border-cream-line px-3.5 py-2 font-mono text-xs text-ink focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Kategori *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                  >
                    <option value="">Pilih kategori...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Divisi Publikasi
                  </label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                  >
                    {EDITORIAL_DIVISIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Tipe Artikel (14 Format Editorial)
                  </label>
                  <select
                    value={articleType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setArticleType(nextType);
                      const matched = ARTICLE_TYPES.find((t) => t.id === nextType);
                      if (matched) setDivision(matched.division);
                    }}
                    className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                  >
                    {ARTICLE_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Ringkasan / Excerpt *
                  </label>
                  <textarea
                    rows={2}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="Ringkasan 1–2 kalimat untuk halaman depan & preview link"
                    className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 rounded-xl border border-cream-line bg-cream-soft/60 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wide text-ink">
                        Penulis Utama &amp; Identitas Redaksi
                      </label>
                      <p className="text-[11px] text-stone">
                        Pilih anggota Tim Redaksi KEMUTNEWS sesuai jabatannya, atau isi penulis eksternal dari luar tim.
                      </p>
                    </div>
                    {authorName.trim() && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                          resolvedAuthorType === "editorial"
                            ? "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30"
                            : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {resolvedAuthorType === "editorial"
                          ? `Tim Redaksi · ${resolvedAuthorRole || "Redaksi"}`
                          : `Penulis Eksternal · ${resolvedAuthorRole || "Pihak Luar"}`}
                      </span>
                    )}
                  </div>

                  {/* Preset Tim Redaksi KEMUTNEWS */}
                  <div className="flex flex-wrap gap-2">
                    {EDITORIAL_TEAM.map((member) => {
                      const active =
                        authorName.trim().toLowerCase() === member.name.toLowerCase();
                      return (
                        <button
                          key={member.name}
                          type="button"
                          onClick={() => {
                            setAuthorName(member.name);
                            setAuthorRole(member.role);
                            setAuthorType("editorial");
                            setAuthorAffiliation("KEMUTNEWS");
                          }}
                          className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? "border-gold bg-brand-surfaceLowest shadow-sm ring-1 ring-gold/40"
                              : "border-cream-line bg-brand-surfaceLowest/70 hover:border-ink/40"
                          }`}
                        >
                          <span className="text-xs font-bold text-ink">
                            <VerifiedName name={member.name} size={13} />
                          </span>
                          <span className="text-[10px] font-semibold text-gold-deep">
                            {member.role}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        if (matchedEditorialAuthor) {
                          setAuthorName("");
                        }
                        setAuthorType("external");
                        setAuthorRole((prev) =>
                          EDITORIAL_TEAM.some((m) => m.role === prev) || !prev
                            ? "Penulis Tamu"
                            : prev
                        );
                        setAuthorAffiliation((prev) =>
                          prev === "KEMUTNEWS" ? "" : prev
                        );
                      }}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                        authorType === "external" && !matchedEditorialAuthor
                          ? "border-amber-500 bg-brand-surfaceLowest shadow-sm ring-1 ring-amber-500/30"
                          : "border-dashed border-cream-line bg-brand-surfaceLowest/50 hover:border-ink/40"
                      }`}
                    >
                      <span className="text-xs font-bold text-ink">+ Penulis Luar Tim</span>
                      <span className="text-[10px] font-medium text-stone">
                        Eksternal / Tamu
                      </span>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-stone">
                        Nama Penulis Utama
                      </label>
                      <input
                        value={authorName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAuthorName(val);
                          const member = findEditorialMember(val);
                          if (member) {
                            setAuthorType("editorial");
                            setAuthorRole(member.role);
                            setAuthorAffiliation("KEMUTNEWS");
                          } else if (val.trim()) {
                            setAuthorType("external");
                            if (EDITORIAL_TEAM.some((m) => m.role === authorRole) || !authorRole) {
                              setAuthorRole("Penulis Tamu");
                            }
                            if (authorAffiliation === "KEMUTNEWS") {
                              setAuthorAffiliation("");
                            }
                          }
                        }}
                        placeholder="Pilih di atas atau ketik nama..."
                        className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-stone">
                        Jabatan / Peran Penulis
                      </label>
                      <input
                        value={resolvedAuthorRole}
                        readOnly={Boolean(matchedEditorialAuthor)}
                        onChange={(e) => setAuthorRole(e.target.value)}
                        placeholder={
                          resolvedAuthorType === "editorial"
                            ? "Jabatan Tim Redaksi"
                            : "Mis. Penulis Tamu / Pengamat"
                        }
                        className={`w-full rounded-xl border border-cream-line px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none ${
                          matchedEditorialAuthor
                            ? "bg-cream-soft font-semibold text-ink/80"
                            : "bg-brand-surfaceLowest"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-stone">
                        Instansi / Asal (Jika Luar Tim)
                      </label>
                      <input
                        value={matchedEditorialAuthor ? "Tim Redaksi KEMUTNEWS" : authorAffiliation}
                        readOnly={Boolean(matchedEditorialAuthor)}
                        onChange={(e) => setAuthorAffiliation(e.target.value)}
                        placeholder="Mis. Komunitas / Kampus / Lembaga"
                        className={`w-full rounded-xl border border-cream-line px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none ${
                          matchedEditorialAuthor
                            ? "bg-cream-soft text-stone"
                            : "bg-brand-surfaceLowest"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Mekanisme Kolaborasi Penulis */}
                  <div className="border-t border-cream-line pt-4">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ink">
                          <Users size={13} className="text-gold-deep" />
                          Kolaborasi Penulis (Pihak Luar Tim KEMUTNEWS / Mitra)
                        </p>
                        <p className="text-[11px] text-stone">
                          Tambahkan penulis mitra dari luar tim KEMUTNEWS atau rekan redaksi lain agar tampil terpisah dan jelas di halaman berita.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCollaborators([
                            ...collaborators,
                            {
                              name: "",
                              role: "Kolaborator Eksternal",
                              affiliation: "",
                              type: "external",
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-[11px] font-semibold text-ink hover:border-gold"
                      >
                        <UserPlus size={12} /> + Tambah Kolaborator
                      </button>
                    </div>

                    {collaborators.length > 0 && (
                      <div className="space-y-2.5">
                        {collaborators.map((collab, idx) => {
                          const matchedCollabMember = findEditorialMember(collab.name);
                          const isExternal =
                            !matchedCollabMember && collab.type !== "editorial";

                          return (
                            <div
                              key={idx}
                              className="rounded-xl border border-cream-line bg-brand-surfaceLowest p-3 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                      isExternal
                                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30"
                                        : "bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30"
                                    }`}
                                  >
                                    {isExternal
                                      ? "Pihak Luar Tim (Eksternal)"
                                      : "Tim Redaksi KEMUTNEWS"}
                                  </span>
                                  <div className="flex rounded-lg border border-cream-line p-0.5 text-[10px] font-semibold">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...collaborators];
                                        next[idx] = {
                                          ...collab,
                                          type: "external",
                                          role:
                                            !collab.role || EDITORIAL_TEAM.some((m) => m.role === collab.role)
                                              ? "Kolaborator Eksternal"
                                              : collab.role,
                                          affiliation:
                                            collab.affiliation === "KEMUTNEWS" ? "" : collab.affiliation,
                                        };
                                        setCollaborators(next);
                                      }}
                                      className={`rounded-md px-2 py-0.5 transition ${
                                        isExternal
                                          ? "bg-amber-500 text-white"
                                          : "text-stone hover:text-ink"
                                      }`}
                                    >
                                      Pihak Luar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...collaborators];
                                        next[idx] = {
                                          ...collab,
                                          type: "editorial",
                                          role: matchedCollabMember?.role || collab.role || "Rekan Redaksi",
                                          affiliation: "KEMUTNEWS",
                                        };
                                        setCollaborators(next);
                                      }}
                                      className={`rounded-md px-2 py-0.5 transition ${
                                        !isExternal
                                          ? "bg-ink text-cream"
                                          : "text-stone hover:text-ink"
                                      }`}
                                    >
                                      Tim Redaksi
                                    </button>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollaborators(collaborators.filter((_, i) => i !== idx))
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                                >
                                  <Trash2 size={12} /> Hapus
                                </button>
                              </div>

                              {!isExternal && (
                                <div className="flex flex-wrap gap-1.5">
                                  {EDITORIAL_TEAM.map((m) => (
                                    <button
                                      key={m.name}
                                      type="button"
                                      onClick={() => {
                                        const next = [...collaborators];
                                        next[idx] = {
                                          name: m.name,
                                          role: m.role,
                                          affiliation: "KEMUTNEWS",
                                          type: "editorial",
                                        };
                                        setCollaborators(next);
                                      }}
                                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                                        collab.name?.toLowerCase() === m.name.toLowerCase()
                                          ? "border-gold bg-cream-soft text-ink"
                                          : "border-cream-line text-stone hover:text-ink"
                                      }`}
                                    >
                                      {m.name} ({m.shortBadge})
                                    </button>
                                  ))}
                                </div>
                              )}

                              <div className="grid gap-2.5 sm:grid-cols-3">
                                <input
                                  value={collab.name || ""}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const member = findEditorialMember(val);
                                    const next = [...collaborators];
                                    next[idx] = member
                                      ? {
                                          ...collab,
                                          name: member.name,
                                          role: member.role,
                                          affiliation: "KEMUTNEWS",
                                          type: "editorial",
                                        }
                                      : { ...collab, name: val };
                                    setCollaborators(next);
                                  }}
                                  placeholder="Nama kolaborator *"
                                  className="rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-xs text-ink focus:border-gold focus:outline-none"
                                />
                                <input
                                  value={collab.role || ""}
                                  onChange={(e) => {
                                    const next = [...collaborators];
                                    next[idx] = { ...collab, role: e.target.value };
                                    setCollaborators(next);
                                  }}
                                  placeholder="Peran (mis. Kolaborator Eksternal / Mitra)"
                                  className="rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-xs text-ink focus:border-gold focus:outline-none"
                                />
                                <div className="relative">
                                  <Building2
                                    size={12}
                                    className="pointer-events-none absolute left-2.5 top-2.5 text-stone-light"
                                  />
                                  <input
                                    value={collab.affiliation || ""}
                                    onChange={(e) => {
                                      const next = [...collaborators];
                                      next[idx] = { ...collab, affiliation: e.target.value };
                                      setCollaborators(next);
                                    }}
                                    placeholder={
                                      isExternal
                                        ? "Asal instansi / organisasi luar *"
                                        : "Unit / Desk Redaksi"
                                    }
                                    className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest py-1.5 pl-7 pr-3 text-xs text-ink focus:border-gold focus:outline-none"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-stone">
                    Estimasi Waktu Baca (menit)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={readingTime}
                      onChange={(e) => setReadingTime(Number(e.target.value))}
                      className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setReadingTime(metrics.readingTimeMinutes)}
                      className="shrink-0 rounded-xl border border-cream-line px-3 text-[11px] font-semibold text-stone hover:text-ink"
                    >
                      Auto ({metrics.readingTimeMinutes}m)
                    </button>
                  </div>
                </div>
              </div>

              {/* Cover Image + Caption + Credit */}
              <div className="border-t border-cream-line pt-4">
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-stone">
                  Gambar Sampul (Featured Image)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverUrl}
                      alt="Preview sampul"
                      className="h-24 w-40 rounded-xl border border-cream-line bg-slate-900/5 object-contain"
                    />
                  ) : (
                    <div className="flex h-24 w-40 items-center justify-center rounded-xl border border-dashed border-cream-line text-stone-light">
                      <UploadCloud size={20} />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer rounded-xl border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-semibold text-ink hover:border-gold">
                      {uploadingCover ? "Mengunggah..." : "Pilih & Atur Foto"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingCover}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          e.target.value = "";
                          setAdjusterName(file.name);
                          setAdjusterIsObjectUrl(true);
                          setAdjusterSrc(URL.createObjectURL(file));
                        }}
                      />
                    </label>
                    {coverUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setAdjusterName(slug || "cover");
                          setAdjusterIsObjectUrl(false);
                          setAdjusterSrc(coverUrl);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-cream hover:bg-gold hover:text-ink"
                      >
                        <SlidersHorizontal size={13} /> Sesuaikan Foto
                      </button>
                    )}
                  </div>
                </div>
                {coverError && <p className="mt-1.5 text-xs text-red-600">{coverError}</p>}
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <input
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Atau tempel URL gambar..."
                    className="rounded-lg border border-cream-line px-3 py-1.5 text-xs"
                  />
                  <input
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    placeholder="Keterangan foto (caption)"
                    className="rounded-lg border border-cream-line px-3 py-1.5 text-xs"
                  />
                  <input
                    value={imageCredit}
                    onChange={(e) => setImageCredit(e.target.value)}
                    placeholder="Kredit foto (mis. Dok. KEMUT)"
                    className="rounded-lg border border-cream-line px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {/* Optional Audio Narration / Podcast Track */}
              <div className="border-t border-cream-line pt-4">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-stone">
                  Audio Berita / Narasi Suara (Opsional)
                </label>
                <p className="mb-2.5 text-[11px] text-stone">
                  Jika dikosongkan, halaman berita tetap menyediakan pemutar pembaca suara otomatis yang membacakan isi artikel. Anda juga dapat mengunggah rekaman MP3/WAV/OGG khusus di sini.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="cursor-pointer rounded-xl border border-cream-line bg-brand-surfaceLowest px-3.5 py-2 text-xs font-semibold text-ink hover:border-gold">
                    {uploadingAudio ? "Mengunggah Audio..." : "Upload File Audio (MP3/WAV)"}
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      disabled={uploadingAudio}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        uploadAudioFile(file);
                      }}
                    />
                  </label>
                  <input
                    value={audioUrl}
                    onChange={(e) => setAudioUrl(e.target.value)}
                    placeholder="Atau tempel URL file audio (https://.../berita.mp3)"
                    className="min-w-[220px] flex-1 rounded-lg border border-cream-line px-3 py-2 text-xs"
                  />
                  {audioUrl && (
                    <button
                      type="button"
                      onClick={() => setAudioUrl("")}
                      className="text-xs font-semibold text-red-600 hover:underline dark:text-red-300"
                    >
                      Hapus Audio
                    </button>
                  )}
                </div>
                {audioError && <p className="mt-1.5 text-xs text-red-600">{audioError}</p>}
              </div>

              {/* Tags + Flags */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-cream-line pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full bg-cream-soft px-3 py-1 text-xs font-semibold text-ink"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => setTags(tags.filter((x) => x !== t))}
                        className="text-stone hover:text-red-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <div className="flex items-center gap-1">
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = tagInput.trim();
                          if (val && !tags.includes(val)) setTags([...tags, val]);
                          setTagInput("");
                        }
                      }}
                      placeholder="+ Tambah tag (Enter)"
                      className="w-36 rounded-full border border-cream-line px-3 py-1 text-xs focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs font-medium text-ink">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="h-4 w-4 accent-gold-deep"
                    />
                    Headline Utama
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isBreaking}
                      onChange={(e) => setIsBreaking(e.target.checked)}
                      className="h-4 w-4 accent-gold-deep"
                    />
                    Ticker Breaking News
                  </label>
                </div>
              </div>
              </>
              )}
            </div>

            {/* Legacy Migration Notice */}
            {blocks.length === 0 && legacyMarkdown && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 p-4 text-xs text-blue-900 dark:text-blue-200">
                <div>
                  <p className="font-bold">Artikel Lama (Format Markdown)</p>
                  <p className="mt-0.5 text-blue-800 dark:text-blue-300">
                    Anda dapat mengonversi isi artikel lama ini menjadi blok dinamis atau mengeditnya sebagai teks di bawah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const converted = markdownToBlocks(legacyMarkdown);
                    commitBlocks(converted);
                    setSelectedBlockId(converted[0]?.id || "");
                  }}
                  className="rounded-full bg-blue-700 px-4 py-2 font-bold text-white hover:bg-blue-800"
                >
                  Konversi ke Blok Dinamis
                </button>
              </div>
            )}

            {/* BLOCK CANVAS */}
            <div className="space-y-3">
              {blocks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-cream-line bg-brand-surfaceLowest p-8 text-center">
                  <p className="font-display text-base font-bold text-ink">
                    Kanvas Artikel Masih Kosong
                  </p>
                  <p className="mt-1 text-xs text-stone">
                    Pilih blok dari panel kiri atau mulai cepat menggunakan salah satu dari {allTemplates.length} template editorial KEMUTNEWS.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {SYSTEM_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.key}
                        type="button"
                        onClick={() => applyTemplate(tpl.key, true)}
                        className="rounded-full border border-cream-line bg-cream-soft px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-gold"
                      >
                        {tpl.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                blocks.map((block, index) => {
                  const def = BLOCK_DEFINITIONS[block.type];
                  const isSelected = selectedBlockId === block.id;
                  const blockIssues = validateBlock(block);
                  const hidden = block.settings?.visible === false;

                  return (
                    <div
                      key={block.id}
                      draggable
                      onDragStart={() => setDragBlockId(block.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropOnBlock(block.id, e)}
                      onClick={() => setSelectedBlockId(block.id)}
                      className={`group rounded-2xl border bg-brand-surfaceLowest p-5 transition ${
                        isSelected
                          ? "border-gold-deep ring-2 ring-gold/25 shadow-md"
                          : "border-cream-line hover:border-stone/40 shadow-sm"
                      } ${hidden ? "opacity-55" : ""}`}
                    >
                      {/* Block Header Bar */}
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="cursor-grab text-stone-light active:cursor-grabbing">
                            <GripVertical size={15} />
                          </span>
                          <span className="rounded-full bg-cream-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
                            #{index + 1} · {def?.label || block.type}
                          </span>
                          {blockIssues.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                              <AlertCircle size={10} /> Perlu diisi
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveBlock(block.id, -1);
                            }}
                            disabled={index === 0}
                            title="Pindah ke atas"
                            className="rounded p-1 text-stone hover:bg-cream-soft disabled:opacity-30"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveBlock(block.id, 1);
                            }}
                            disabled={index === blocks.length - 1}
                            title="Pindah ke bawah"
                            className="rounded p-1 text-stone hover:bg-cream-soft disabled:opacity-30"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateBlock(block.id);
                            }}
                            title="Duplikasi blok"
                            className="rounded p-1 text-stone hover:bg-cream-soft"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteBlock(block.id);
                            }}
                            title="Hapus blok"
                            className="rounded p-1 text-stone hover:bg-red-50 dark:bg-red-950/40 hover:text-red-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Inline Quick Editing on Canvas */}
                      {block.type === "paragraph" ? (
                        <textarea
                          rows={4}
                          value={block.data?.text || ""}
                          onChange={(e) =>
                            updateBlockById({
                              ...block,
                              data: { ...block.data, text: e.target.value },
                            })
                          }
                          placeholder="Tulis paragraf berita di sini..."
                          className={`w-full resize-y rounded-xl border border-transparent bg-cream-soft/40 p-3 text-sm leading-relaxed text-ink focus:border-gold focus:bg-brand-surfaceLowest focus:outline-none ${
                            block.data?.lead ? "font-medium" : ""
                          }`}
                        />
                      ) : block.type === "heading" || block.type === "subheading" ? (
                        <input
                          value={block.data?.text || ""}
                          onChange={(e) =>
                            updateBlockById({
                              ...block,
                              data: { ...block.data, text: e.target.value },
                            })
                          }
                          placeholder="Judul bagian..."
                          className={`w-full rounded-xl border border-transparent bg-cream-soft/40 px-3 py-2 font-headline font-bold text-ink focus:border-gold focus:bg-brand-surfaceLowest focus:outline-none ${
                            block.type === "heading" ? "text-lg" : "text-base"
                          }`}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream-soft/60 px-3.5 py-2.5 text-xs text-stone">
                          <div>
                            <span className="font-semibold text-ink">
                              {block.data?.title || block.data?.quote || block.data?.claim || block.data?.place || def?.label}
                            </span>
                            <span className="ml-2 text-[11px] text-stone-light">
                              — Edit detail di Panel Properti Kanan
                            </span>
                          </div>
                          {!showInspector && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBlockId(block.id);
                                setShowInspector(true);
                              }}
                              className="rounded-full bg-brand-surfaceLowest px-2.5 py-1 text-[10px] font-semibold text-ink shadow-sm hover:text-gold-deep"
                            >
                              Buka Properti
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT PANEL: DYNAMIC BLOCK INSPECTOR */}
          {showInspector && (
          <aside className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-4 shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto">
            <BlockInspector block={selectedBlock} onChange={updateBlockById} />
          </aside>
          )}
        </div>
      )}

      {/* TAB 2: LIVE PREVIEW (DESKTOP / TABLET / MOBILE) */}
      {activeTab === "preview" && (
        <ArticlePreviewPane
          title={title}
          subheadline={subheadline}
          excerpt={excerpt}
          categoryName={selectedCategory?.name}
          tags={tags}
          authorName={authorName}
          authorRole={resolvedAuthorRole}
          authorType={resolvedAuthorType}
          authorAffiliation={authorAffiliation}
          collaborators={normalizedCollaboratorsList}
          coverUrl={coverUrl}
          imageCaption={imageCaption}
          imageCredit={imageCredit}
          readingTimeMinutes={readingTime || metrics.readingTimeMinutes}
          blocks={blocks}
          legacyMarkdown={legacyMarkdown}
          sources={sources}
          updateHistory={updateHistory}
        />
      )}

      {/* TAB 3: SEO INTELLIGENCE & SOURCES */}
      {activeTab === "seo" && (
        <div className="space-y-6">
          <SeoIntelligencePanel
            evaluation={seoEvaluation}
            draftContext={{
              title,
              excerpt,
              slug,
              seoTitle,
              metaDescription,
              coverUrl,
              imageCaption,
              content: compiledMarkdown,
              categorySlug: selectedCategory?.slug || "",
              categoryName: selectedCategory?.name || "",
              tags,
              topicSlugs: topicSlugsList,
              entitySlugs: entitySlugsList,
            }}
            focusKeyword={focusKeyword}
            onChangeFocusKeyword={setFocusKeyword}
            onApplySeoTitle={(val) => setSeoTitle(val)}
            onApplyMetaDescription={(val) => setMetaDescription(val)}
            onInsertInternalLink={(item) => {
              const linkBlock = createBlock("related_articles", {
                data: {
                  title: "Baca Juga",
                  articles: [{ title: item.title, url: item.url, note: item.reason || "" }],
                },
              });
              commitBlocks([...blocks, linkBlock]);
              setSelectedBlockId(linkBlock.id);
              setActiveTab("builder");
            }}
          />

          <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-ink">Pengaturan SEO &amp; Distribusi</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                SEO Title ({(seoTitle || title).length}/65 karakter)
              </label>
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={title || "Default mengikuti Headline"}
                className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                Meta Description ({(metaDescription || excerpt).length}/160 karakter)
              </label>
              <textarea
                rows={3}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder={excerpt || "Default mengikuti Excerpt"}
                className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                Canonical URL (Opsional)
              </label>
              <input
                value={canonicalUrl}
                onChange={(e) => setCanonicalUrl(e.target.value)}
                placeholder={`/artikel/${slug || "..."}`}
                className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 font-mono text-xs focus:border-gold focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                  Focus Keyword Editorial
                </label>
                <input
                  value={focusKeyword}
                  onChange={(e) => setFocusKeyword(e.target.value)}
                  placeholder="Kata kunci topik utama"
                  className="w-full rounded-xl border border-cream-line px-3.5 py-2 text-xs focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                  Robots Directive
                </label>
                <select
                  value={robotsDirective}
                  onChange={(e) => setRobotsDirective(e.target.value)}
                  className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
                >
                  {ROBOTS_DIRECTIVES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                  Slug Klaster Topik (pisahkan koma)
                </label>
                <input
                  value={topicSlugsRaw}
                  onChange={(e) => setTopicSlugsRaw(e.target.value)}
                  placeholder="pendidikan-indonesia, kebudayaan-madura-sumenep"
                  className="w-full rounded-xl border border-cream-line px-3 py-2 font-mono text-xs focus:border-gold focus:outline-none"
                />
                <div className="mt-1 flex flex-wrap gap-1">
                  {DEFAULT_TOPIC_CLUSTERS.map((tc) => (
                    <button
                      key={tc.slug}
                      type="button"
                      onClick={() => {
                        if (!topicSlugsList.includes(tc.slug)) {
                          setTopicSlugsRaw([...topicSlugsList, tc.slug].join(", "));
                        }
                      }}
                      className="rounded bg-cream-soft px-1.5 py-0.5 text-[10px] font-medium text-stone hover:text-ink"
                    >
                      +{tc.slug}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-stone">
                  Slug Entitas Terhubung (pisahkan koma)
                </label>
                <input
                  value={entitySlugsRaw}
                  onChange={(e) => setEntitySlugsRaw(e.target.value)}
                  placeholder="kabupaten-sumenep, viky-aditama"
                  className="w-full rounded-xl border border-cream-line px-3 py-2 font-mono text-xs focus:border-gold focus:outline-none"
                />
                <div className="mt-1 flex flex-wrap gap-1">
                  {DEFAULT_ENTITIES.map((ent) => (
                    <button
                      key={ent.slug}
                      type="button"
                      onClick={() => {
                        if (!entitySlugsList.includes(ent.slug)) {
                          setEntitySlugsRaw([...entitySlugsList, ent.slug].join(", "));
                        }
                      }}
                      className="rounded bg-cream-soft px-1.5 py-0.5 text-[10px] font-medium text-stone hover:text-ink"
                    >
                      +{ent.slug}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-cream-line bg-cream-soft/60 p-3.5 space-y-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone">
                Kesiapan Internasional &amp; Terjemahan Terverifikasi (hreflang)
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1.5 text-xs focus:border-gold focus:outline-none"
                >
                  {CONTENT_LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <select
                  value={translationLang}
                  onChange={(e) => setTranslationLang(e.target.value)}
                  className="rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1.5 text-xs focus:border-gold focus:outline-none"
                >
                  <option value="">Tidak ada versi terjemahan</option>
                  <option value="en">Versi English (en)</option>
                  <option value="id">Versi Indonesia (id)</option>
                </select>
                <input
                  value={translationSlug}
                  onChange={(e) => setTranslationSlug(e.target.value)}
                  placeholder="Slug artikel terjemahan"
                  className="rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1.5 font-mono text-xs focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            {/* Internal Linking Intelligence */}
            <div className="rounded-xl border border-cream-line bg-brand-surfaceLowest p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink">
                    Internal Linking Intelligence
                  </p>
                  <p className="text-[11px] text-stone">
                    Rekomendasi tautan artikel internal relevan berdasarkan topik, entitas, &amp; kata kunci.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={linksLoading}
                  onClick={handleSuggestInternalLinks}
                  className="rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-semibold text-cream hover:bg-gold hover:text-ink disabled:opacity-50"
                >
                  {linksLoading ? "Mencari..." : "Cari Tautan Relevan"}
                </button>
              </div>
              {linkSuggestions.length > 0 && (
                <ul className="divide-y divide-cream-line text-xs">
                  {linkSuggestions.map((item) => (
                    <li key={item.slug} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">{item.title}</p>
                        <p className="text-[10px] text-stone">{item.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const linkBlock = createBlock("related_articles", {
                            data: {
                              title: "Baca Juga",
                              articles: [{ title: item.title, url: item.url, note: item.reason }],
                            },
                          });
                          commitBlocks([...blocks, linkBlock]);
                          setSelectedBlockId(linkBlock.id);
                          setActiveTab("builder");
                        }}
                        className="shrink-0 rounded-full border border-cream-line px-2.5 py-1 text-[10px] font-bold text-gold-deep hover:border-gold"
                      >
                        + Sisipkan ke Artikel
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Sumber &amp; Referensi Artikel</h2>
              <button
                type="button"
                onClick={() => setSources([...sources, { label: "", url: "", note: "" }])}
                className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-gold hover:text-ink"
              >
                + Tambah Sumber
              </button>
            </div>
            <p className="text-xs text-stone">
              Cantumkan rujukan resmi, publikasi, atau narasumber dokumen yang mendukung fakta dalam berita ini.
            </p>
            {sources.length === 0 ? (
              <p className="rounded-xl border border-dashed border-cream-line p-6 text-center text-xs text-stone">
                Belum ada sumber rujukan tercatat.
              </p>
            ) : (
              <div className="space-y-3">
                {sources.map((s, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl border border-cream-line bg-cream-soft p-3">
                    <input
                      value={s.label || ""}
                      onChange={(e) => {
                        const n = [...sources];
                        n[idx] = { ...s, label: e.target.value };
                        setSources(n);
                      }}
                      placeholder="Nama dokumen / instansi / sumber"
                      className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-xs"
                    />
                    <input
                      value={s.url || ""}
                      onChange={(e) => {
                        const n = [...sources];
                        n[idx] = { ...s, url: e.target.value };
                        setSources(n);
                      }}
                      placeholder="URL tautan sumber (opsional)"
                      className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        value={s.note || ""}
                        onChange={(e) => {
                          const n = [...sources];
                          n[idx] = { ...s, note: e.target.value };
                          setSources(n);
                        }}
                        placeholder="Catatan keterangan"
                        className="flex-1 rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setSources(sources.filter((_, i) => i !== idx))}
                        className="rounded-lg border border-red-200 dark:border-red-800/60 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 dark:bg-red-950/40"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* TAB 4: QUALITY CONTROL & EDITORIAL WORKFLOW */}
      {activeTab === "qc" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-ink">Validasi Teknis &amp; Checklist Editorial</h2>

            {/* Technical Checks */}
            <div className="rounded-xl border border-cream-line bg-cream-soft p-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink">
                {validation.valid ? (
                  <CheckCircle2 size={15} className="text-emerald-600" />
                ) : (
                  <AlertCircle size={15} className="text-red-600" />
                )}
                Status Validasi Teknis: {validation.valid ? "Lolos" : "Perlu Perbaikan"}
              </p>
              {validation.errors.length > 0 && (
                <ul className="mb-2 list-disc pl-5 text-xs text-red-700 dark:text-red-300 space-y-1">
                  {validation.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              )}
              {validation.warnings.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                  {validation.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* 10-Item Editorial Checklist */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-stone">
                  Checklist Redaksi ({checklistCompleted}/{EDITORIAL_CHECKLIST_ITEMS.length})
                </span>
              </div>
              <div className="space-y-2">
                {EDITORIAL_CHECKLIST_ITEMS.map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-cream-line p-2.5 text-xs text-ink hover:bg-cream-soft"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checklist?.[item.id])}
                      onChange={(e) =>
                        setChecklist({ ...checklist, [item.id]: e.target.checked })
                      }
                      className="mt-0.5 h-4 w-4 accent-ink"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-ink">Alur Persetujuan &amp; Jadwal Terbit</h2>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-stone">
                Status Editorial
              </label>
              <select
                value={editorialStatus}
                onChange={(e) => setEditorialStatus(e.target.value)}
                className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-gold focus:outline-none"
              >
                {EDITORIAL_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {editorialStatus === "scheduled" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-stone">
                  Jadwal Publikasi
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-stone">
                Catatan Editor / Review
              </label>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Catatan revisi, arahan editor, atau keterangan persetujuan..."
                className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            {reviews.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-bold uppercase text-stone">Riwayat Review Sebelumnya</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl bg-cream-soft p-3 text-xs">
                      <p className="font-bold text-ink">
                        {rev.to_status} · <span className="font-normal text-stone">{rev.reviewer_email}</span>
                      </p>
                      {rev.notes && <p className="mt-1 text-stone">{rev.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-cream-line pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-stone">Catatan Pembaruan Publik</span>
                <button
                  type="button"
                  onClick={() =>
                    setUpdateHistory([
                      ...updateHistory,
                      { date: new Date().toISOString().slice(0, 10), note: "" },
                    ])
                  }
                  className="text-xs font-semibold text-gold-deep hover:underline"
                >
                  + Tambah Catatan
                </button>
              </div>
              <div className="space-y-2">
                {updateHistory.map((u, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="date"
                      value={u.date || ""}
                      onChange={(e) => {
                        const n = [...updateHistory];
                        n[idx] = { ...u, date: e.target.value };
                        setUpdateHistory(n);
                      }}
                      className="rounded-lg border border-cream-line px-2 py-1.5 text-xs"
                    />
                    <input
                      value={u.note || ""}
                      onChange={(e) => {
                        const n = [...updateHistory];
                        n[idx] = { ...u, note: e.target.value };
                        setUpdateHistory(n);
                      }}
                      placeholder="Apa yang diperbarui?"
                      className="flex-1 rounded-lg border border-cream-line px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setUpdateHistory(updateHistory.filter((_, i) => i !== idx))}
                      className="text-xs text-red-600"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ASISTEN EDITORIAL */}
      {activeTab === "assistant" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-ink">
              Analisis Struktur, Keterbacaan &amp; SEO (Real-Time)
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-cream-soft p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-stone">Skor Headline</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{analysis.headline.score}</p>
              </div>
              <div className="rounded-xl bg-cream-soft p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-stone">Keterbacaan</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{analysis.readability.score}</p>
              </div>
              <div className="rounded-xl bg-cream-soft p-3 text-center">
                <p className="text-[10px] font-bold uppercase text-stone">Skor SEO</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{analysis.seo.score}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-bold uppercase text-stone">Saran Struktur &amp; Visual</h3>
              {analysis.structureSuggestions.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">Struktur artikel sudah seimbang dan terorganisir dengan baik.</p>
              ) : (
                <ul className="space-y-2 text-xs text-ink">
                  {analysis.structureSuggestions.map((s, i) => (
                    <li key={i} className="rounded-lg bg-amber-50 dark:bg-amber-950/40 p-2.5 text-amber-900 dark:text-amber-200">
                      {s}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addBlock("key_takeaways")}
                  className="rounded-full border border-cream-line px-3 py-1 text-[11px] font-semibold hover:border-gold"
                >
                  + Sisipkan Key Takeaways
                </button>
                <button
                  type="button"
                  onClick={() => addBlock("data_table")}
                  className="rounded-full border border-cream-line px-3 py-1 text-[11px] font-semibold hover:border-gold"
                >
                  + Sisipkan Tabel Data
                </button>
              </div>
            </div>

            <div>
              <h3 className="mb-1.5 text-xs font-bold uppercase text-stone">Pemeriksaan Fakta &amp; Atribusi</h3>
              {analysis.factChecks.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">Tidak ada kekurangan atribusi yang terdeteksi.</p>
              ) : (
                <ul className="list-disc space-y-1.5 pl-4 text-xs text-stone">
                  {analysis.factChecks.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Ringkasan Otomatis (Ekstraktif)</h2>
              <p className="mt-1 text-xs text-stone">
                Diambil langsung dari kalimat inti artikel Anda tanpa mengarang fakta baru.
              </p>
              <div className="mt-3 rounded-xl bg-cream-soft p-4 text-xs leading-relaxed text-ink">
                {analysis.generatedSummary || "Tambahkan paragraf pembuka untuk menghasilkan ringkasan."}
              </div>
              <button
                type="button"
                onClick={() => analysis.generatedSummary && setExcerpt(analysis.generatedSummary)}
                className="mt-2 rounded-full border border-cream-line px-3.5 py-1.5 text-xs font-semibold hover:border-gold"
              >
                Terapkan sebagai Excerpt
              </button>
            </div>

            <div className="border-t border-cream-line pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-ink">Integrasi AI Eksternal</h3>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleRunExternalAi}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream hover:bg-gold hover:text-ink disabled:opacity-50"
                >
                  <Wand2 size={13} />
                  {aiLoading ? "Memeriksa..." : "Jalankan Analisis AI"}
                </button>
              </div>
              <p className="mt-1 text-xs text-stone">
                Memeriksa apakah `GEMINI_API_KEY` atau `OPENAI_API_KEY` telah dikonfigurasi di server.
              </p>
              {aiResponse && (
                <div
                  className={`mt-3 rounded-xl border p-4 text-xs leading-relaxed ${
                    aiResponse.available
                      ? "border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                      : "border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
                  }`}
                >
                  <p className="font-bold">
                    {aiResponse.available
                      ? `Provider: ${aiResponse.provider}`
                      : `Status: ${aiResponse.statusLabel || "Belum Dikonfigurasi"}`}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{aiResponse.message || aiResponse.suggestion}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: REVISION HISTORY */}
      {activeTab === "revisions" && (
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm">
          <h2 className="mb-4 font-display text-lg font-bold text-ink">Riwayat Revisi Artikel</h2>
          {revisions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-cream-line p-8 text-center text-xs text-stone">
              Belum ada riwayat revisi tersimpan di database untuk artikel ini. Setiap penyimpanan perubahan setelah migrasi SQL dijalankan akan otomatis mencatat versi revisi di sini.
            </p>
          ) : (
            <div className="space-y-3">
              {revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cream-line bg-cream-soft p-4"
                >
                  <div>
                    <p className="text-xs font-bold text-ink">
                      Versi {rev.version_number} · {rev.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone">
                      {new Date(rev.created_at).toLocaleString("id-ID")} · {rev.editor_email || "Editor"} · Status: {rev.editorial_status || "-"}
                    </p>
                    {rev.change_note && <p className="mt-1 text-xs text-stone">{rev.change_note}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Pulihkan konten ke Versi ${rev.version_number}?`)) return;
                      if (rev.title) setTitle(rev.title);
                      if (rev.subheadline !== undefined) setSubheadline(rev.subheadline || "");
                      if (rev.excerpt !== undefined) setExcerpt(rev.excerpt || "");
                      if (Array.isArray(rev.blocks) && rev.blocks.length > 0) {
                        commitBlocks(rev.blocks.map(normalizeBlock).filter(Boolean));
                      }
                      setActiveTab("builder");
                    }}
                    className="rounded-full border border-ink px-4 py-1.5 text-xs font-semibold text-ink hover:bg-ink hover:text-cream"
                  >
                    Pulihkan Versi Ini
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {adjusterSrc && (
        <CoverImageAdjuster
          src={adjusterSrc}
          title={title}
          onCancel={closeAdjuster}
          onConfirm={async (blob) => {
            await uploadCoverBlob(blob, adjusterName);
            closeAdjuster();
          }}
        />
      )}
    </div>
  );
}
