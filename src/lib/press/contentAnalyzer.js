// B. Content Analysis Engine for KEMUT PRESS
// Deterministically measures 12 editorial dimensions to select the right
// layout archetype, headline display sizing, and column balance.

export function analyzeArticleContent(adapted) {
  if (!adapted) {
    return {
      headlineCharLength: 0,
      headlineWordCount: 0,
      wordCount: 0,
      paragraphCount: 0,
      subheadingCount: 0,
      imageCount: 0,
      imageAspectRatios: [],
      captionCount: 0,
      blockquoteCount: 0,
      structuredElementCount: 0,
      categorySlug: "",
      categoryName: "Umum",
      authorName: "Redaksi KEMUTNEWS",
      lengthTier: "short",
      recommendedArchetype: "compact_news",
      recommendedColumns: 2,
      headlineScale: 1,
    };
  }

  const title = String(adapted.title || "").trim();
  const headlineCharLength = title.length;
  const headlineWordCount = title ? title.split(/\s+/).filter(Boolean).length : 0;

  const bodyWords = (adapted.paragraphs || [])
    .map((p) => String(p.text || ""))
    .join(" ")
    .trim();
  const wordCount = bodyWords ? bodyWords.split(/\s+/).filter(Boolean).length : 0;

  const paragraphCount = (adapted.paragraphs || []).filter((p) => p.kind === "paragraph").length;
  const subheadingCount = (adapted.paragraphs || []).filter(
    (p) => p.kind === "heading" || p.kind === "subheading"
  ).length;

  const images = adapted.images || [];
  const imageCount = images.length;
  const imageAspectRatios = images.map((i) => Number(i.aspectRatio) || 1.6);
  const captionCount = images.filter((i) => Boolean(i.caption?.trim())).length;
  const blockquoteCount = (adapted.pullQuotes || []).length;
  const structuredElementCount =
    (adapted.callouts || []).length +
    (adapted.paragraphs || []).filter((p) => p.kind === "list_item").length;

  let lengthTier = "standard";
  if (wordCount < 180 && paragraphCount <= 4) {
    lengthTier = "short";
  } else if (wordCount >= 650 || paragraphCount >= 9) {
    lengthTier = "long";
  }

  // Deterministic archetype selection
  let recommendedArchetype = "multi_column";
  if (imageCount >= 3 && wordCount < 650) {
    recommendedArchetype = "photo_editorial";
  } else if (adapted.isFeatured) {
    recommendedArchetype = "hero_front_page";
  } else if (lengthTier === "short" && imageCount <= 1) {
    recommendedArchetype = "compact_news";
  } else if (
    lengthTier === "long" ||
    blockquoteCount > 0 ||
    ["opini", "cerita", "tokoh", "pengetahuan"].includes(adapted.category?.slug)
  ) {
    recommendedArchetype = "feature_editorial";
  }

  // Recommended column count for portrait A4/A3
  let recommendedColumns = 2;
  if (recommendedArchetype === "hero_front_page" || recommendedArchetype === "multi_column") {
    recommendedColumns = wordCount >= 360 ? 3 : 2;
  } else if (recommendedArchetype === "compact_news") {
    recommendedColumns = wordCount < 110 ? 1 : 2;
  }

  // Adaptive headline scaling so long headlines stay balanced
  let headlineScale = 1;
  if (headlineCharLength <= 42) {
    headlineScale = 1.12;
  } else if (headlineCharLength <= 72) {
    headlineScale = 1.0;
  } else if (headlineCharLength <= 100) {
    headlineScale = 0.88;
  } else {
    headlineScale = 0.78;
  }

  return {
    headlineCharLength,
    headlineWordCount,
    wordCount,
    paragraphCount,
    subheadingCount,
    imageCount,
    imageAspectRatios,
    captionCount,
    blockquoteCount,
    structuredElementCount,
    categorySlug: adapted.category?.slug || "",
    categoryName: adapted.category?.name || "Umum",
    authorName: adapted.author?.name || "Redaksi KEMUTNEWS",
    publishedAt: adapted.publishedAt,
    lengthTier,
    recommendedArchetype,
    recommendedColumns,
    headlineScale,
  };
}
