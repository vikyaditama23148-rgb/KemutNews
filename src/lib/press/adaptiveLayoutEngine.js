// C. Adaptive Layout Engine for KEMUT PRESS
// Generates deterministic newspaper compositions for Mode A (Single Article)
// and Mode B (Multi-Article Newspaper Edition) using Content Analysis rules.

import { adaptArticleForPress } from "./articleAdapter.js";
import { analyzeArticleContent } from "./contentAnalyzer.js";
import { DEFAULT_PRESS_SETTINGS, getPaperDimensions, getTemplateByKey } from "./templateRegistry.js";
import { applyPhotoAdjustment } from "./photoFraming.js";

function getAdaptiveHeadlinePx(basePx, charLength, multiplier = 1) {
  let factor = 1;
  if (charLength <= 42) factor = 1.12;
  else if (charLength <= 72) factor = 1.0;
  else if (charLength <= 98) factor = 0.88;
  else factor = 0.78;
  return Math.round(basePx * factor * (multiplier || 1));
}

function buildSingleStoryBodyItems(adapted, effectiveArchetype, options) {
  const items = [];
  const paragraphs = adapted.paragraphs || [];
  const showPullQuotes = options.showPullQuotes !== false;
  const showSecondaryImages = options.showSecondaryImages !== false;
  const quotes = showPullQuotes ? adapted.pullQuotes || [] : [];
  const callouts = adapted.callouts || [];
  const secondaryImages = showSecondaryImages
    ? (adapted.images || []).filter((img) => img.url !== options.primaryImageUrl)
    : [];

  const photoAdjustments = options.photoAdjustments || {};
  let quoteIdx = 0;
  let imgIdx = 0;
  let calloutIdx = 0;

  if (effectiveArchetype === "photo_editorial" && secondaryImages.length > 0) {
    items.push({
      type: "photo_grid",
      images: secondaryImages.slice(0, 4).map((img, gIdx) => {
        const slotKey = `inline:${img.url}`;
        const adjusted = applyPhotoAdjustment(img, photoAdjustments, [slotKey, `grid:${gIdx}`]);
        return { ...adjusted, slotKey };
      }),
    });
    imgIdx = Math.min(4, secondaryImages.length);
  }

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    if (p.kind === "heading") {
      items.push({ type: "heading", text: p.text });
    } else if (p.kind === "subheading") {
      items.push({ type: "subheading", text: p.text });
    } else if (p.kind === "list_item") {
      items.push({ type: "list_item", bullet: p.bullet, text: p.text });
    } else {
      items.push({
        type: "paragraph",
        text: p.text,
        isFirstParagraph: i === 0 && Boolean(options.showDropCap),
      });
    }

    // Interleave authentic pull quotes naturally (never invent quotes)
    if (quoteIdx < quotes.length && i > 0 && (i + 1) % 3 === 0) {
      items.push({
        type: "pull_quote",
        quote: quotes[quoteIdx].quote,
        attribution: quotes[quoteIdx].attribution,
      });
      quoteIdx += 1;
    }

    // Interleave secondary photographs with their paired captions
    if (imgIdx < secondaryImages.length && i > 0 && (i + 2) % 4 === 0) {
      const rawSec = secondaryImages[imgIdx];
      const slotKey = `inline:${rawSec.url}`;
      items.push({
        type: "inline_image",
        image: {
          ...applyPhotoAdjustment(rawSec, photoAdjustments, [slotKey]),
          slotKey,
        },
      });
      imgIdx += 1;
    }

    // Interleave structured callout / factbox
    if (calloutIdx < callouts.length && i > 1 && (i + 2) % 5 === 0) {
      items.push({
        type: "callout",
        title: callouts[calloutIdx].title,
        text: callouts[calloutIdx].text,
      });
      calloutIdx += 1;
    }
  }

  while (quoteIdx < quotes.length) {
    items.push({
      type: "pull_quote",
      quote: quotes[quoteIdx].quote,
      attribution: quotes[quoteIdx].attribution,
    });
    quoteIdx += 1;
  }

  while (calloutIdx < callouts.length) {
    items.push({
      type: "callout",
      title: callouts[calloutIdx].title,
      text: callouts[calloutIdx].text,
    });
    calloutIdx += 1;
  }

  while (imgIdx < secondaryImages.length && effectiveArchetype !== "compact_news") {
    const rawSec = secondaryImages[imgIdx];
    const slotKey = `inline:${rawSec.url}`;
    items.push({
      type: "inline_image",
      image: {
        ...applyPhotoAdjustment(rawSec, photoAdjustments, [slotKey]),
        slotKey,
      },
    });
    imgIdx += 1;
  }

  if (Array.isArray(adapted.sources) && adapted.sources.length > 0) {
    items.push({
      type: "sources_box",
      sources: adapted.sources.filter((s) => s?.label),
    });
  }

  return items;
}

export function buildSingleArticleComposition({
  rawArticle,
  config = {},
  masthead = {},
  customTemplates = [],
}) {
  const adapted = adaptArticleForPress(rawArticle);
  if (!adapted) return null;

  const analysis = analyzeArticleContent(adapted);
  const template = getTemplateByKey(config.templateKey || "modern_editorial", customTemplates);
  const paper = getPaperDimensions(config.paperSize || "A4", config.orientation || "portrait");

  const requestedArchetype = config.archetype && config.archetype !== "auto"
    ? config.archetype
    : template.archetype && template.archetype !== "auto"
      ? template.archetype
      : analysis.recommendedArchetype;

  // Determine columns based on paper width + archetype + manual override
  const isWide = paper.id === "A3" || paper.orientation === "landscape";
  let columns = Number(config.columns) || Number(template.config?.columns) || 0;
  if (!columns) {
    columns = analysis.recommendedColumns;
    if (isWide && columns < 3 && analysis.wordCount >= 180) columns += 1;
    if (isWide && columns > 4) columns = 4;
    if (!isWide && columns > 3) columns = 3;
  }

  const headline = String(config.customHeadline || adapted.title).trim();
  const subheadline = String(
    config.customSubheadline !== undefined ? config.customSubheadline : (adapted.subheadline || adapted.excerpt)
  ).trim();

  const selectedImageUrl = config.selectedImageUrl !== undefined
    ? config.selectedImageUrl
    : (adapted.coverImage?.url || "");
  const basePrimaryImage = selectedImageUrl
    ? (adapted.images || []).find((i) => i.url === selectedImageUrl) || {
        url: selectedImageUrl,
        caption: adapted.coverImage?.caption || "",
        credit: adapted.coverImage?.credit || "",
        aspectRatio: 16 / 9,
      }
    : null;
  const photoAdjustments = config.photoAdjustments || {};
  const primaryImage = applyPhotoAdjustment(basePrimaryImage, photoAdjustments, ["lead"]);
  if (primaryImage) {
    primaryImage.slotKey = "lead";
  }

  const headlineMultiplier = Number(config.headlineScale) || template.config?.headlineScale || 1;
  const fontScale = Number(config.fontScale) || template.config?.fontScale || 1;
  const baseHeadlineSize =
    requestedArchetype === "hero_front_page"
      ? (isWide ? 42 : 34)
      : requestedArchetype === "compact_news"
        ? 25
        : (isWide ? 36 : 30);

  const headlineFontSize = getAdaptiveHeadlinePx(baseHeadlineSize, headline.length, headlineMultiplier);

  const bodyItems = buildSingleStoryBodyItems(adapted, requestedArchetype, {
    primaryImageUrl: primaryImage?.url || "",
    photoAdjustments,
    showDropCap: config.showDropCap ?? template.config?.showDropCap ?? true,
    showPullQuotes: config.showPullQuotes ?? template.config?.showPullQuotes ?? true,
    showSecondaryImages: config.showSecondaryImages ?? template.config?.showSecondaryImages ?? true,
  });

  return {
    mode: "single",
    paper,
    pressTheme: config.pressTheme || template.config?.pressTheme || "classic_broadsheet",
    marginsMm: Number(config.marginsMm) || template.config?.marginsMm || DEFAULT_PRESS_SETTINGS.defaultMarginsMm,
    showBleedMarks: Boolean(config.showBleedMarks ?? template.config?.showBleedMarks ?? false),
    archetype: requestedArchetype,
    columns,
    fontScale,
    headlineFontSize,
    masthead: {
      title: masthead.mastheadTitle || DEFAULT_PRESS_SETTINGS.mastheadTitle,
      tagline: masthead.mastheadTagline || DEFAULT_PRESS_SETTINGS.mastheadTagline,
      editionNumber: config.editionNumber || "Ed. Khusus",
      volumeLabel: config.volumeLabel || "Terbitan Artikel Tunggal",
      publicationDate: config.publicationDate || adapted.publishedAt,
      city: masthead.publisherCity || DEFAULT_PRESS_SETTINGS.publisherCity,
      websiteUrl: masthead.websiteUrl || DEFAULT_PRESS_SETTINGS.websiteUrl,
    },
    leadStory: {
      articleId: adapted.id,
      slug: adapted.slug,
      categoryName: adapted.category?.name || "Berita",
      headline,
      subheadline,
      author: adapted.author,
      collaborators: adapted.collaborators,
      publishedAt: adapted.publishedAt,
      readingTimeMinutes: adapted.readingTimeMinutes,
      image: primaryImage,
      imagePosition: config.imagePosition || "top", // top | lead-column | side
      analysis,
      bodyItems,
    },
    supportingStories: [],
    internalStories: [],
  };
}

export function buildEditionComposition({
  editionMeta = {},
  articleEntries = [],
  config = {},
  masthead = {},
  customTemplates = [],
}) {
  const validEntries = (articleEntries || [])
    .filter((entry) => entry?.rawArticle)
    .map((entry, index) => {
      const adapted = adaptArticleForPress(entry.rawArticle);
      const analysis = analyzeArticleContent(adapted);
      return {
        ...entry,
        adapted,
        analysis,
        position: entry.position ?? index,
      };
    });

  if (validEntries.length === 0) return null;

  // Identify main headline story
  const headlineEntry =
    validEntries.find((e) => e.role === "headline") || validEntries[0];
  const supportingEntries = validEntries
    .filter((e) => e !== headlineEntry && e.role === "supporting")
    .slice(0, 3);
  const remainingEntries = validEntries.filter(
    (e) => e !== headlineEntry && !supportingEntries.includes(e)
  );

  // If no explicit supporting entries were tagged, pull up to 2 short teasers on front page
  const frontTeasers =
    supportingEntries.length > 0
      ? supportingEntries
      : remainingEntries.slice(0, 2);

  const template = getTemplateByKey(config.templateKey || "broadsheet_front", customTemplates);
  const paper = getPaperDimensions(config.paperSize || "A4", config.orientation || "portrait");
  const isWide = paper.id === "A3" || paper.orientation === "landscape";

  const columns =
    Number(config.columns) ||
    Number(template.config?.columns) ||
    (isWide ? 4 : 3);

  const headlineMultiplier = Number(config.headlineScale) || template.config?.headlineScale || 1;
  const fontScale = Number(config.fontScale) || template.config?.fontScale || 1;

  const mainTitle = String(
    headlineEntry.custom_headline || config.customHeadline || headlineEntry.adapted.title
  ).trim();
  const mainSubheadline = String(
    headlineEntry.custom_subheadline ||
      config.customSubheadline ||
      headlineEntry.adapted.subheadline ||
      headlineEntry.adapted.excerpt
  ).trim();

  const mainHeadlineSize = getAdaptiveHeadlinePx(
    isWide ? 44 : 36,
    mainTitle.length,
    headlineMultiplier
  );

  const photoAdjustments = config.photoAdjustments || {};
  const rawLeadImage =
    config.selectedImageUrl !== undefined
      ? config.selectedImageUrl
        ? (headlineEntry.adapted.images || []).find((i) => i.url === config.selectedImageUrl) || {
            url: config.selectedImageUrl,
            caption: headlineEntry.adapted.coverImage?.caption || "",
            credit: headlineEntry.adapted.coverImage?.credit || "",
            aspectRatio: 16 / 9,
          }
        : null
      : headlineEntry.adapted.coverImage;
  const leadImage = applyPhotoAdjustment(rawLeadImage, photoAdjustments, ["lead"]);
  if (leadImage) {
    leadImage.slotKey = "lead";
  }

  const leadBodyItems = buildSingleStoryBodyItems(headlineEntry.adapted, "hero_front_page", {
    primaryImageUrl: leadImage?.url || "",
    photoAdjustments,
    showDropCap: config.showDropCap ?? template.config?.showDropCap ?? true,
    showPullQuotes: config.showPullQuotes ?? template.config?.showPullQuotes ?? true,
    showSecondaryImages: false, // keep front page balanced; extra photos appear in full coverage
  });

  const internalStories = [...frontTeasers, ...remainingEntries].map((entry) => {
    const title = String(entry.custom_headline || entry.adapted.title).trim();
    const subheadline = String(
      entry.custom_subheadline || entry.adapted.subheadline || entry.adapted.excerpt
    ).trim();
    const storyHeadlineSize = getAdaptiveHeadlinePx(
      isWide ? 28 : 24,
      title.length,
      headlineMultiplier
    );
    const storySlotKey = `story:${entry.adapted.id}`;
    const storyImage = applyPhotoAdjustment(entry.adapted.coverImage, photoAdjustments, [
      storySlotKey,
    ]);
    if (storyImage) {
      storyImage.slotKey = storySlotKey;
    }
    return {
      articleId: entry.adapted.id,
      slug: entry.adapted.slug,
      sectionLabel: entry.section_label || entry.adapted.category?.name || "Liputan",
      categoryName: entry.adapted.category?.name || "Berita",
      headline: title,
      subheadline,
      headlineFontSize: storyHeadlineSize,
      author: entry.adapted.author,
      collaborators: entry.adapted.collaborators,
      publishedAt: entry.adapted.publishedAt,
      readingTimeMinutes: entry.adapted.readingTimeMinutes,
      image: storyImage,
      analysis: entry.analysis,
      bodyItems: buildSingleStoryBodyItems(entry.adapted, entry.article_layout_override || "multi_column", {
        primaryImageUrl: storyImage?.url || "",
        photoAdjustments,
        showDropCap: config.showDropCap ?? true,
        showPullQuotes: config.showPullQuotes ?? true,
        showSecondaryImages: config.showSecondaryImages ?? true,
      }),
    };
  });

  return {
    mode: "edition",
    paper,
    pressTheme: config.pressTheme || template.config?.pressTheme || "classic_broadsheet",
    marginsMm: Number(config.marginsMm) || template.config?.marginsMm || DEFAULT_PRESS_SETTINGS.defaultMarginsMm,
    showBleedMarks: Boolean(config.showBleedMarks ?? template.config?.showBleedMarks ?? false),
    archetype: config.archetype && config.archetype !== "auto" ? config.archetype : "hero_front_page",
    columns,
    fontScale,
    headlineFontSize: mainHeadlineSize,
    masthead: {
      title: masthead.mastheadTitle || DEFAULT_PRESS_SETTINGS.mastheadTitle,
      tagline: masthead.mastheadTagline || DEFAULT_PRESS_SETTINGS.mastheadTagline,
      editionTitle: editionMeta.editionTitle || "Edisi Surat Kabar KEMUT",
      editionNumber: editionMeta.editionNumber || "No. 01",
      volumeLabel: editionMeta.volumeLabel || "Edisi Resmi",
      publicationDate: editionMeta.publicationDate || new Date().toISOString().slice(0, 10),
      city: masthead.publisherCity || DEFAULT_PRESS_SETTINGS.publisherCity,
      websiteUrl: masthead.websiteUrl || DEFAULT_PRESS_SETTINGS.websiteUrl,
    },
    leadStory: {
      articleId: headlineEntry.adapted.id,
      slug: headlineEntry.adapted.slug,
      sectionLabel: headlineEntry.section_label || headlineEntry.adapted.category?.name || "Berita Utama",
      categoryName: headlineEntry.adapted.category?.name || "Berita Utama",
      headline: mainTitle,
      subheadline: mainSubheadline,
      author: headlineEntry.adapted.author,
      collaborators: headlineEntry.adapted.collaborators,
      publishedAt: headlineEntry.adapted.publishedAt,
      readingTimeMinutes: headlineEntry.adapted.readingTimeMinutes,
      image: leadImage,
      imagePosition: config.imagePosition || "top",
      analysis: headlineEntry.analysis,
      bodyItems: leadBodyItems,
    },
    supportingStories: frontTeasers.map((entry) => ({
      articleId: entry.adapted.id,
      slug: entry.adapted.slug,
      sectionLabel: entry.section_label || entry.adapted.category?.name || "Sorotan",
      categoryName: entry.adapted.category?.name || "Sorotan",
      headline: String(entry.custom_headline || entry.adapted.title).trim(),
      excerpt: String(entry.adapted.excerpt || "").trim(),
      author: entry.adapted.author,
      image: entry.adapted.coverImage,
    })),
    internalStories,
    indexList: validEntries.map((e, i) => ({
      order: i + 1,
      title: String(e.custom_headline || e.adapted.title).trim(),
      section: e.section_label || e.adapted.category?.name || "Berita",
      role: e.role,
    })),
  };
}
