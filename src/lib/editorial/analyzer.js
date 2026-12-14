import { extractBlockText, validateBlock } from "./blockSchema.js";
import { ARTICLE_LENGTH_GUIDELINES, EDITORIAL_CHECKLIST_ITEMS } from "./templates.js";

export function countWords(text) {
  if (!text || typeof text !== "string") return 0;
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function computeArticleMetrics({ title, subheadline, excerpt, blocks, legacyMarkdown, templateArticleType }) {
  const blockTexts = Array.isArray(blocks) && blocks.length > 0
    ? blocks.map(extractBlockText).join(" ")
    : legacyMarkdown || "";

  const fullText = [title, subheadline, excerpt, blockTexts].filter(Boolean).join(" ");
  const wordCount = countWords(blockTexts);
  const totalWords = countWords(fullText);
  const readingTimeMinutes = Math.max(1, Math.ceil(Math.max(wordCount, 120) / 200));

  const guideline =
    ARTICLE_LENGTH_GUIDELINES.find((g) => g.id === templateArticleType) ||
    ARTICLE_LENGTH_GUIDELINES[1];

  return {
    wordCount,
    totalWords,
    readingTimeMinutes,
    guideline,
  };
}

export function validateArticleTechnical({
  title,
  slug,
  excerpt,
  categoryId,
  authorName,
  coverUrl,
  requireCover = false,
  blocks,
  legacyMarkdown,
  seoTitle,
  metaDescription,
}) {
  const errors = [];
  const warnings = [];

  if (!title || !title.trim()) errors.push("Headline (judul) artikel wajib diisi.");
  if (!slug || !/^[a-z0-9-]+$/.test(slug.trim())) {
    errors.push("Slug URL harus terisi dan hanya boleh memakai huruf kecil, angka, dan tanda hubung (-).");
  }
  if (!categoryId) errors.push("Kategori artikel wajib dipilih.");
  if (!excerpt || !excerpt.trim()) errors.push("Ringkasan (excerpt) artikel wajib diisi.");
  if (!authorName || !authorName.trim()) warnings.push("Nama penulis belum diisi (akan memakai default Redaksi KEMUTNEWS).");
  if (requireCover && !coverUrl?.trim()) errors.push("Gambar sampul diwajibkan untuk publikasi.");
  if (!coverUrl?.trim() && !requireCover) warnings.push("Artikel belum memiliki gambar sampul (disarankan untuk preview share).");

  const hasBlocks = Array.isArray(blocks) && blocks.some((b) => b?.settings?.visible !== false);
  const hasMarkdown = Boolean(legacyMarkdown?.trim());
  if (!hasBlocks && !hasMarkdown) {
    errors.push("Konten artikel masih kosong. Tambahkan minimal satu blok konten.");
  }

  const blockErrors = [];
  if (Array.isArray(blocks)) {
    blocks.forEach((block, index) => {
      const issues = validateBlock(block);
      if (issues.length > 0) {
        blockErrors.push({ blockId: block.id, index: index + 1, type: block.type, issues });
      }
    });
  }

  if (blockErrors.length > 0) {
    errors.push(`${blockErrors.length} blok memiliki data yang belum lengkap.`);
  }

  if (!seoTitle?.trim()) warnings.push("SEO Title khusus belum diisi (akan memakai headline artikel).");
  if (!metaDescription?.trim()) warnings.push("Meta Description belum diisi (akan memakai excerpt artikel).");

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    blockErrors,
  };
}

export function analyzeEditorialArticle({
  title = "",
  subheadline = "",
  excerpt = "",
  slug = "",
  coverUrl = "",
  imageCaption = "",
  imageCredit = "",
  seoTitle = "",
  metaDescription = "",
  focusKeyword = "",
  division = "newsroom",
  blocks = [],
  sources = [],
}) {
  const visibleBlocks = (blocks || []).filter((b) => b && b.settings?.visible !== false);
  const plainText = visibleBlocks.map(extractBlockText).join(" ").trim();
  const words = countWords(plainText);

  // 1. Headline Analysis
  const headlineLen = title.trim().length;
  const headlineWords = countWords(title);
  const headlineTips = [];
  let headlineScore = 60;
  if (headlineLen >= 35 && headlineLen <= 75) headlineScore += 20;
  else headlineTips.push("Panjang headline ideal untuk keterbacaan & hasil pencarian adalah 35–75 karakter.");
  if (headlineWords >= 5 && headlineWords <= 13) headlineScore += 10;
  else headlineTips.push("Usahakan headline terdiri dari 5–13 kata agar padat dan informatif.");
  if (/\d/.test(title) || /:|—|-/.test(title)) headlineScore += 10;
  else headlineTips.push("Pertimbangkan menyertakan angka spesifik atau konteks jelas bila relevan.");

  // 2. Readability Analysis
  const sentences = plainText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const avgSentenceWords = sentences.length ? Math.round(words / sentences.length) : 0;
  const headingCount = visibleBlocks.filter((b) => b.type === "heading" || b.type === "subheading").length;
  const readabilityTips = [];
  let readabilityScore = 70;
  if (avgSentenceWords > 24) {
    readabilityScore -= 15;
    readabilityTips.push(`Rata-rata kalimat cukup panjang (${avgSentenceWords} kata/kalimat). Pecah menjadi kalimat lebih ringkas.`);
  } else if (avgSentenceWords > 0) {
    readabilityScore += 15;
  }
  if (words > 350 && headingCount === 0) {
    readabilityScore -= 15;
    readabilityTips.push("Artikel panjang belum memiliki subjudul (Heading H2). Tambahkan subjudul agar mudah dipindai.");
  } else if (headingCount >= 2) {
    readabilityScore += 15;
  }

  // 3. Structure Suggestions
  const structureSuggestions = [];
  const hasTable = visibleBlocks.some((b) => b.type === "data_table" || b.type === "technical_spec");
  const hasTakeaways = visibleBlocks.some((b) => b.type === "key_takeaways" || b.type === "article_summary");
  const hasVisual = visibleBlocks.some((b) =>
    ["single_image", "image_gallery", "bar_chart", "line_chart", "pie_chart", "architecture_diagram"].includes(b.type)
  );
  const numericMatches = plainText.match(/\b\d+([.,]\d+)?%?\b/g) || [];

  if (words > 400 && !hasTakeaways) {
    structureSuggestions.push("Artikel melebihi 400 kata tanpa blok Sorotan Utama (Key Takeaways) atau Ringkasan.");
  }
  if (numericMatches.length >= 6 && !hasTable) {
    structureSuggestions.push("Terdapat beberapa data angka/metrik di narasi; pertimbangkan memakai blok Tabel Data atau Statistik agar lebih mudah dibandingkan.");
  }
  if (!hasVisual && !coverUrl) {
    structureSuggestions.push("Belum ada visual pendukung (foto sampul, galeri, atau grafik).");
  }
  const missingImageAlt = visibleBlocks.filter(
    (b) => b.type === "single_image" && b.data?.url && !b.data?.alt?.trim()
  );
  if (missingImageAlt.length > 0) {
    structureSuggestions.push(`${missingImageAlt.length} blok gambar belum memiliki Alt Text untuk aksesibilitas & SEO.`);
  }

  // 4. SEO Analysis
  const effectiveSeoTitle = (seoTitle || title).trim();
  const effectiveMetaDesc = (metaDescription || excerpt).trim();
  const cleanFocusKw = String(focusKeyword || "").trim().toLowerCase();
  const seoTips = [];
  let seoScore = 50;
  if (effectiveSeoTitle.length >= 30 && effectiveSeoTitle.length <= 65) seoScore += 15;
  else seoTips.push(`SEO Title saat ini ${effectiveSeoTitle.length} karakter (disarankan 30–65 karakter).`);
  if (effectiveMetaDesc.length >= 100 && effectiveMetaDesc.length <= 165) seoScore += 15;
  else seoTips.push(`Meta Description saat ini ${effectiveMetaDesc.length} karakter (disarankan 100–165 karakter).`);
  if (/^[a-z0-9-]+$/.test(slug) && slug.length >= 5) seoScore += 10;
  else seoTips.push("Pastikan slug URL ringkas, deskriptif, dan tanpa karakter khusus.");
  if (coverUrl) seoScore += 10;
  else seoTips.push("Tambahkan gambar sampul untuk Open Graph (WhatsApp/Twitter Card).");

  if (cleanFocusKw) {
    const inTitle = effectiveSeoTitle.toLowerCase().includes(cleanFocusKw);
    const inMeta = effectiveMetaDesc.toLowerCase().includes(cleanFocusKw);
    const inBody = plainText.toLowerCase().includes(cleanFocusKw);
    if (!inTitle) seoTips.push(`Focus keyword "${focusKeyword}" belum muncul di judul / SEO Title.`);
    if (!inMeta) seoTips.push(`Focus keyword "${focusKeyword}" belum muncul di Meta Description.`);
    if (!inBody) seoTips.push(`Focus keyword "${focusKeyword}" belum muncul di isi artikel.`);
  }
  if (words < 250) {
    seoTips.push("Naskah masih di bawah 250 kata; pastikan pembahasan cukup mendalam agar tidak dianggap thin content.");
  }
  if (division === "knowledge" && words < 500) {
    seoTips.push("Artikel Knowledge Center sebaiknya minimal 500+ kata dan menyertakan sumber referensi terverifikasi.");
  }

  // 5. Summary Draft Generator (extractive from actual article content only)
  const paragraphs = visibleBlocks
    .filter((b) => b.type === "paragraph" && b.data?.text?.trim())
    .map((b) => b.data.text.trim());
  const firstPara = paragraphs[0] || excerpt || "";
  const firstTwoSentences = firstPara.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
  const generatedSummary = firstTwoSentences || excerpt || title;

  // 6. Fact-Check Checklist Generator (derived from actual blocks/claims)
  const factChecks = [];
  if (numericMatches.length > 0) {
    factChecks.push(`Verifikasi ${numericMatches.length} angka/statistik yang tertulis: ${numericMatches.slice(0, 5).join(", ")}${numericMatches.length > 5 ? ", ..." : ""}.`);
  }
  const quotes = visibleBlocks.filter((b) => b.type === "pull_quote" || b.type === "interview");
  if (quotes.length > 0) {
    factChecks.push(`Periksa kesesuaian ${quotes.length} kutipan/wawancara serta penulisan gelar & jabatan narasumber.`);
  }
  if (coverUrl && (!imageCaption?.trim() || !imageCredit?.trim())) {
    factChecks.push("Lengkapi keterangan foto (caption) dan kredit fotografer/sumber pada gambar sampul.");
  }
  if ((sources || []).length === 0 && !visibleBlocks.some((b) => b.type === "source_reference")) {
    factChecks.push("Cantumkan minimal satu sumber rujukan resmi pada daftar Sumber & Referensi atau blok Referensi.");
  }

  return {
    wordCount: words,
    avgSentenceWords,
    headingCount,
    headline: { score: Math.min(100, headlineScore), length: headlineLen, words: headlineWords, tips: headlineTips },
    readability: { score: Math.max(0, Math.min(100, readabilityScore)), tips: readabilityTips },
    seo: { score: Math.min(100, seoScore), tips: seoTips },
    structureSuggestions,
    generatedSummary,
    factChecks,
    checklistTotal: EDITORIAL_CHECKLIST_ITEMS.length,
  };
}
