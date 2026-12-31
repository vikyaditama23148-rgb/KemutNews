// KEMUT SEO Intelligence — Rule-Based Editorial SEO Evaluation Engine
// Deterministik, kontekstual per jenis artikel, ringan untuk evaluasi real-time di editor,
// dan mematuhi praktik Google Search Central (tanpa klaim garansi ranking/indeksasi).

import { extractBlockText } from "../editorial/blockSchema.js";
import { hasNoIndexDirective, normalizeSiteUrl, DEFAULT_PRODUCTION_SITE_URL } from "./sitemapBuilder.js";

export const SEO_ENGINE_VERSION = "2.1.0";

export const SEO_COMPONENT_WEIGHTS = {
  seoTitle: 15,
  focusKeyword: 15,
  metaDescription: 10,
  urlSlug: 5,
  contentQuality: 20,
  imageSeo: 10,
  internalLinking: 10,
  technicalSeo: 10,
  editorialMetadata: 5,
};

export const ARTICLE_SEO_PROFILES = {
  actual_news: {
    id: "actual_news",
    label: "Berita Aktual",
    minRecommendedWords: 180,
    idealWords: 320,
    requireHeadingsAtWords: 450,
    requireSources: true,
    note: "Berita cepat memprioritaskan judul faktual, atribusi narasumber/sumber, waktu terbit jelas, dan kesiapan NewsArticle.",
  },
  knowledge: {
    id: "knowledge",
    label: "Pengetahuan / Referensi",
    minRecommendedWords: 420,
    idealWords: 750,
    requireHeadingsAtWords: 280,
    requireSources: true,
    note: "Artikel pengetahuan membutuhkan kedalaman pembahasan, subjudul terstruktur (H2/H3), serta sumber referensi tepercaya.",
  },
  opinion: {
    id: "opinion",
    label: "Opini & Editorial",
    minRecommendedWords: 300,
    idealWords: 550,
    requireHeadingsAtWords: 600,
    requireSources: false,
    note: "Tulisan opini menitikberatkan kekuatan argumen, kejelasan identitas penulis, serta alur gagasan—tidak mewajibkan banyak subjudul atau tautan eksternal.",
  },
  profile_tokoh: {
    id: "profile_tokoh",
    label: "Profil Tokoh & Biografi",
    minRecommendedWords: 260,
    idealWords: 500,
    requireHeadingsAtWords: 350,
    requireSources: true,
    note: "Profil tokoh memprioritaskan kejelasan nama subjek, informasi biografi, sumber terverifikasi, dan foto dengan alt text deskriptif.",
  },
  human_interest: {
    id: "human_interest",
    label: "Human-Interest & Gaya Hidup",
    minRecommendedWords: 240,
    idealWords: 450,
    requireHeadingsAtWords: 550,
    requireSources: false,
    note: "Kisah human-interest mengutamakan keterbacaan narasi yang mengalir alami, ketulusan cerita, serta visual pendukung yang kontekstual.",
  },
  special_editorial: {
    id: "special_editorial",
    label: "Editorial Khusus & Investigasi",
    minRecommendedWords: 450,
    idealWords: 800,
    requireHeadingsAtWords: 320,
    requireSources: true,
    note: "Laporan khusus/investigasi memerlukan struktur bab yang jelas, verifikasi sumber kuat, dan kelengkapan metadata editorial.",
  },
};

const STOP_WORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "pada", "untuk", "dengan", "atau", "ini", "itu",
  "dalam", "adalah", "akan", "oleh", "sebagai", "tersebut", "juga", "telah", "dapat",
  "tidak", "bisa", "bagi", "saat", "secara", "masih", "sudah", "lebih", "para", "agar",
  "karena", "namun", "tetapi", "sementara", "hingga", "tentang", "antara", "serta",
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "have", "been",
]);

function countWords(text) {
  const clean = String(text || "").trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function tokenizeWords(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function countOccurrences(haystack, needle) {
  if (!haystack || !needle) return 0;
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase().trim();
  if (!n) return 0;
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = h.indexOf(n, pos);
    if (idx === -1) break;
    count += 1;
    pos = idx + n.length;
  }
  return count;
}

/**
 * Menentukan konteks jenis artikel berdasarkan division, article_type, template_key, dan categorySlug.
 */
export function resolveSeoArticleProfile({
  division = "newsroom",
  articleType = "straight_news",
  templateKey = "",
  categorySlug = "",
} = {}) {
  const type = String(articleType || "").toLowerCase();
  const div = String(division || "").toLowerCase();
  const tpl = String(templateKey || "").toLowerCase();
  const cat = String(categorySlug || "").toLowerCase();

  if (type === "biography" || tpl.includes("tokoh") || tpl.includes("biografi") || cat === "tokoh") {
    return ARTICLE_SEO_PROFILES.profile_tokoh;
  }
  if (div === "opinion" || type === "opinion" || type === "editorial" || cat === "opini") {
    return ARTICLE_SEO_PROFILES.opinion;
  }
  if (
    div === "knowledge" ||
    ["explainer", "reference_article", "historical_documentation", "tutorial"].includes(type) ||
    ["pengetahuan", "ensiklopedia-madura", "sejarah-indonesia", "edukasi"].includes(cat)
  ) {
    return ARTICLE_SEO_PROFILES.knowledge;
  }
  if (["investigative_report", "special_report", "analysis"].includes(type)) {
    return ARTICLE_SEO_PROFILES.special_editorial;
  }
  if (
    div === "feature" ||
    type === "feature" ||
    type === "interview" ||
    tpl.includes("romansa") ||
    tpl.includes("cerita") ||
    ["cinta", "cerita", "cerita-kemut", "kesehatan"].includes(cat)
  ) {
    return ARTICLE_SEO_PROFILES.human_interest;
  }
  return ARTICLE_SEO_PROFILES.actual_news;
}

function extractBodyInspection({ blocks = [], content = "", legacyMarkdown = "" }) {
  const visibleBlocks = Array.isArray(blocks)
    ? blocks.filter((b) => b && b.settings?.visible !== false)
    : [];

  let paragraphs = [];
  let headings = [];
  let images = [];
  let quotesCount = 0;
  let internalLinks = [];
  let externalLinks = [];
  let plainText = "";

  const scanTextLinks = (text, defaultAnchor = "") => {
    const raw = String(text || "");
    const mdRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
    let m;
    while ((m = mdRegex.exec(raw)) !== null) {
      const anchor = m[1].trim();
      const url = m[2].trim();
      classifyUrl(url, anchor || defaultAnchor);
    }
    const bareUrlRegex = /(^|\s)((?:https?:\/\/[^\s<>()]+)|(?:\/(?:artikel|kategori|topik|entitas|penulis|tokoh|redaksi|pengetahuan|opini)\/[a-z0-9-]+))/gi;
    let b;
    while ((b = bareUrlRegex.exec(raw)) !== null) {
      const url = b[2].trim();
      if (!internalLinks.some((l) => l.url === url) && !externalLinks.some((l) => l.url === url)) {
        classifyUrl(url, defaultAnchor || url);
      }
    }
  };

  const classifyUrl = (url, anchor = "") => {
    const u = String(url || "").trim();
    if (!u) return;
    if (
      u.startsWith("/") ||
      /^https?:\/\/(?:www\.)?kemut-news\.vercel\.app\b/i.test(u)
    ) {
      internalLinks.push({ url: u, anchor });
    } else if (/^https?:\/\//i.test(u)) {
      externalLinks.push({ url: u, anchor });
    }
  };

  if (visibleBlocks.length > 0) {
    const textChunks = [];
    for (const block of visibleBlocks) {
      const d = block.data || {};
      const extracted = extractBlockText(block);
      if (extracted) textChunks.push(extracted);

      if (block.type === "heading") {
        if (d.text?.trim()) headings.push({ level: 2, text: d.text.trim() });
      } else if (block.type === "subheading") {
        if (d.text?.trim()) headings.push({ level: 3, text: d.text.trim() });
      } else if (block.type === "paragraph") {
        if (d.text?.trim()) {
          paragraphs.push(d.text.trim());
          scanTextLinks(d.text);
        }
      } else if (block.type === "single_image") {
        if (d.url?.trim()) {
          images.push({ url: d.url.trim(), alt: String(d.alt || "").trim(), caption: String(d.caption || "").trim(), kind: "inline" });
        }
      } else if (block.type === "image_gallery" && Array.isArray(d.items)) {
        for (const it of d.items) {
          if (it?.url?.trim()) {
            images.push({ url: it.url.trim(), alt: String(it.alt || it.caption || "").trim(), caption: String(it.caption || "").trim(), kind: "gallery" });
          }
        }
      } else if (block.type === "pull_quote" || block.type === "interview") {
        quotesCount += 1;
      } else if (block.type === "read_more" && d.url) {
        classifyUrl(d.url, d.title || d.label || "");
      } else if (block.type === "related_articles" && Array.isArray(d.articles)) {
        for (const rel of d.articles) {
          if (rel?.url) classifyUrl(rel.url, rel.title || "");
        }
      }
    }
    plainText = textChunks.join(" ").replace(/\s+/g, " ").trim();
  } else {
    const md = String(legacyMarkdown || content || "").trim();
    if (md) {
      const lines = md.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const h2 = trimmed.match(/^##\s+(.+)/);
        const h3 = trimmed.match(/^###+\s+(.+)/);
        if (h2) headings.push({ level: 2, text: h2[1].trim() });
        else if (h3) headings.push({ level: 3, text: h3[1].trim() });
        else if (/^>\s*/.test(trimmed)) quotesCount += 1;
        else paragraphs.push(trimmed);

        const imgMatch = trimmed.match(/!\[([^\]]*)\]\(([^)\s]+)\)/g);
        if (imgMatch) {
          for (const rawImg of imgMatch) {
            const parts = rawImg.match(/!\[([^\]]*)\]\(([^)\s]+)\)/);
            if (parts) {
              images.push({ url: parts[2].trim(), alt: parts[1].trim(), caption: parts[1].trim(), kind: "markdown" });
            }
          }
        }
        scanTextLinks(trimmed);
      }
      plainText = md
        .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[#>*_`~|-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }
  }

  return {
    visibleBlocks,
    paragraphs,
    headings,
    images,
    quotesCount,
    internalLinks,
    externalLinks,
    plainText,
  };
}

function isValidImageUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return false;
  if (raw.startsWith("/")) return raw.length > 1;
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function checkCanonicalValidity(canonicalUrl, siteUrl) {
  const raw = String(canonicalUrl || "").trim();
  if (!raw) return { provided: false, valid: true, sameOrigin: true, resolved: "" };
  const base = normalizeSiteUrl(siteUrl);

  if (raw.startsWith("/")) {
    const valid = /^\/[a-zA-Z0-9\-._~/%?=&]+$/.test(raw);
    return { provided: true, valid, sameOrigin: true, resolved: `${base}${raw}` };
  }

  try {
    const parsed = new URL(raw);
    const baseParsed = new URL(base);
    const valid = parsed.protocol === "http:" || parsed.protocol === "https:";
    const sameOrigin = parsed.hostname.toLowerCase() === baseParsed.hostname.toLowerCase();
    return { provided: true, valid, sameOrigin, resolved: parsed.toString() };
  } catch {
    return { provided: true, valid: false, sameOrigin: false, resolved: raw };
  }
}

/**
 * Evaluasi komprehensif SEO Intelligence berbasis aturan (deterministik).
 * Menghasilkan skor 0–100, Technical Blocker terpisah, 15 check item 3-warna, dan analisis keyword.
 */
export function evaluateArticleSeoIntelligence(input = {}) {
  const {
    title = "",
    subheadline = "",
    excerpt = "",
    slug = "",
    coverUrl = "",
    imageCaption = "",
    imageCredit = "",
    seoTitle = "",
    metaDescription = "",
    canonicalUrl = "",
    focusKeyword = "",
    robotsDirective = "index, follow",
    editorialStatus = "published",
    scheduledAt = null,
    publishedAt = null,
    updatedAt = null,
    division = "newsroom",
    articleType = "straight_news",
    templateKey = "",
    categoryId = "",
    categoryName = "",
    categorySlug = "",
    authorName = "",
    readingTimeMinutes = 0,
    blocks = [],
    content = "",
    legacyMarkdown = "",
    sources = [],
    siteUrl = DEFAULT_PRODUCTION_SITE_URL,
    nowMs = Date.now(),
  } = input;

  const profile = resolveSeoArticleProfile({ division, articleType, templateKey, categorySlug });
  const body = extractBodyInspection({ blocks, content, legacyMarkdown });
  const wordCount = countWords(body.plainText);
  const effectiveTitle = String(seoTitle || title || "").trim();
  const effectiveMeta = String(metaDescription || excerpt || "").trim();
  const cleanSlug = String(slug || "").trim();
  const cleanFocusKw = String(focusKeyword || "").trim();
  const focusLower = cleanFocusKw.toLowerCase();
  const firstParagraph = body.paragraphs[0] || "";
  const effectiveCoverUrl = String(coverUrl || input.cover_image_url || "").trim();

  // ---------------- TECHNICAL BLOCKERS (SEPARATE FROM SCORE) ----------------
  const technicalBlockers = [];
  const isNoIndex = hasNoIndexDirective(robotsDirective);
  const statusNorm = String(editorialStatus || "published").toLowerCase();
  const isFutureScheduled =
    statusNorm === "scheduled" &&
    (!scheduledAt || Number.isNaN(Date.parse(scheduledAt)) || Date.parse(scheduledAt) > nowMs);
  const isPublishedLive = statusNorm === "published" || (statusNorm === "scheduled" && !isFutureScheduled);
  const slugFormatValid = Boolean(cleanSlug) && /^[a-z0-9-]+$/.test(cleanSlug) && !cleanSlug.startsWith("-") && !cleanSlug.endsWith("-");
  const canonicalCheck = checkCanonicalValidity(canonicalUrl, siteUrl);

  if (isNoIndex) {
    technicalBlockers.push({
      id: "blocker_noindex",
      severity: "critical",
      title: "Artikel disetel noindex",
      description: `Robots directive berisi "${robotsDirective}". Artikel dikecualikan dari sitemap.xml dan tidak diizinkan terindeks Google.`,
      action: "Ubah Robots Directive ke 'Index, Follow' jika artikel ini memang ditujukan untuk pencarian publik.",
    });
  }
  if (!isPublishedLive) {
    technicalBlockers.push({
      id: "blocker_status",
      severity: "warning",
      title:
        statusNorm === "draft"
          ? "Status masih Draft"
          : statusNorm === "in_review"
            ? "Status masih In Review"
            : statusNorm === "scheduled"
              ? "Artikel Terjadwal (Belum Tayang)"
              : `Status belum terbit (${editorialStatus})`,
      description: "Selama belum terbit publik, artikel tidak masuk sitemap maupun dapat dirayapi pengunjung umum.",
      action: "Terbitkan artikel (atau tunggu jadwal tayang) agar siap dirayapi.",
    });
  }
  if (!String(title || "").trim()) {
    technicalBlockers.push({
      id: "blocker_title",
      severity: "critical",
      title: "Judul (H1) artikel masih kosong",
      description: "Mesin pencari memerlukan judul halaman dan tag H1 yang jelas.",
      action: "Isi judul artikel sebelum publikasi.",
    });
  }
  if (!slugFormatValid) {
    technicalBlockers.push({
      id: "blocker_slug",
      severity: "critical",
      title: "Slug URL tidak valid atau masih kosong",
      description: "Slug hanya boleh menggunakan huruf kecil (a-z), angka (0-9), dan tanda hubung (-).",
      action: "Perbaiki format slug sebelum menerbitkan artikel.",
    });
  }
  if (canonicalCheck.provided && !canonicalCheck.valid) {
    technicalBlockers.push({
      id: "blocker_canonical_invalid",
      severity: "critical",
      title: "Format Canonical URL tidak valid",
      description: `Canonical URL "${canonicalUrl}" bukan path relatif (mis. /artikel/slug) maupun URL HTTP(S) yang valid.`,
      action: "Kosongkan untuk memakai URL default artikel atau masukkan URL canonical yang valid.",
    });
  } else if (canonicalCheck.provided && !canonicalCheck.sameOrigin) {
    technicalBlockers.push({
      id: "blocker_canonical_external",
      severity: "warning",
      title: "Canonical URL mengarah ke domain lain",
      description: "Artikel dengan canonical eksternal menandakan sindikasi dan tidak disertakan dalam sitemap KEMUT News.",
      action: "Pastikan ini memang artikel sindikasi resmi; jika konten asli KEMUT News, kosongkan canonical eksternal.",
    });
  }
  if (wordCount === 0) {
    technicalBlockers.push({
      id: "blocker_empty_body",
      severity: "critical",
      title: "Isi artikel masih kosong",
      description: "Halaman tanpa teks isi tidak memiliki substansi untuk pembaca maupun mesin pencari.",
      action: "Tambahkan isi berita atau blok paragraf sebelum publikasi.",
    });
  }

  // ---------------- 15 CHECKS + 9-BUCKET WEIGHTED SCORING ----------------
  const checks = [];
  const addCheck = (item) => checks.push(item);

  // 1. SEO Title (15 pts)
  let titleScore = 0;
  let titleStatus = "red";
  let titleDesc = "";
  let titleRec = "";
  const titleLen = effectiveTitle.length;
  const titleWordCount = countWords(effectiveTitle);
  const titleWordsLower = tokenizeWords(effectiveTitle);
  const repeatedTitleWord = titleWordsLower.some(
    (w, i, arr) => arr.indexOf(w) !== i && arr.filter((x) => x === w).length >= 3
  );

  if (!effectiveTitle) {
    titleScore = 0;
    titleStatus = "red";
    titleDesc = "Judul artikel dan SEO Title masih kosong.";
    titleRec = "Tulis judul yang ringkas, informatif, dan akurat menggambarkan inti berita.";
  } else if (repeatedTitleWord) {
    titleScore = 7;
    titleStatus = "yellow";
    titleDesc = "Terdeteksi pengulangan kata berlebih di dalam judul.";
    titleRec = "Susun judul lebih alami tanpa mengulang kata kunci yang sama berulang kali.";
  } else if (titleLen < 20) {
    titleScore = 8;
    titleStatus = "yellow";
    titleDesc = `Judul terlalu singkat (${titleLen} karakter) sehingga kurang memberi konteks.`;
    titleRec = "Tambahkan konteks spesifik agar pembaca memahami topik utama berita.";
  } else if (titleLen > 75) {
    titleScore = 10;
    titleStatus = "yellow";
    titleDesc = `Judul cukup panjang (${titleLen} karakter) dan berisiko terpotong di hasil pencarian.`;
    titleRec = "Pertimbangkan mengisi field SEO Title khusus sekitar 45–65 karakter tanpa mengubah headline asli.";
  } else if (titleLen >= 35 && titleLen <= 68 && titleWordCount >= 4) {
    titleScore = 15;
    titleStatus = "green";
    titleDesc = `Panjang judul ideal (${titleLen} karakter, ${titleWordCount} kata) untuk judul artikel & snippet pencarian.`;
    titleRec = "Pertahankan kejelasan judul agar tetap relevan dengan isi berita.";
  } else {
    titleScore = 12;
    titleStatus = "green";
    titleDesc = `Judul layak (${titleLen} karakter) dan cukup jelas menggambarkan topik.`;
    titleRec = "Jika ingin lebih optimal di SERP, kisaran 45–65 karakter biasanya paling nyaman dibaca.";
  }
  addCheck({
    id: "seo_title",
    name: "SEO Title & Judul Berita",
    category: "Metadata",
    status: titleStatus,
    score: titleScore,
    maxScore: SEO_COMPONENT_WEIGHTS.seoTitle,
    valueLabel: effectiveTitle ? `${titleLen} karakter` : "Kosong",
    description: titleDesc,
    reason: "Google Search menggunakan elemen judul (<title> & H1) untuk memahami topik utama halaman serta menampilkan link judul di hasil pencarian.",
    recommendation: titleRec,
    priority: titleStatus === "red" ? "high" : titleStatus === "yellow" ? "medium" : "low",
  });

  // 2. Focus Keyword & 3. Keyword Placement (total 15 pts)
  const kwTokens = tokenizeWords(cleanFocusKw);
  const titleLower = effectiveTitle.toLowerCase();
  const metaLower = effectiveMeta.toLowerCase();
  const slugLower = cleanSlug.toLowerCase();
  const firstParaLower = firstParagraph.toLowerCase();
  const bodyLower = body.plainText.toLowerCase();
  const headingsTextLower = body.headings.map((h) => h.text).join(" ").toLowerCase();

  const matchesIn = (haystack) => {
    if (!focusLower || !haystack) return false;
    if (haystack.includes(focusLower)) return true;
    if (kwTokens.length >= 2) {
      return kwTokens.every((t) => haystack.includes(t));
    }
    return false;
  };

  const kwInTitle = matchesIn(titleLower);
  const kwInMeta = matchesIn(metaLower);
  const kwInSlug = focusLower
    ? slugLower.includes(focusLower.replace(/\s+/g, "-")) ||
      (kwTokens.length > 0 && kwTokens.every((t) => slugLower.includes(t)))
    : false;
  const kwInLead = matchesIn(firstParaLower);
  const kwInBody = matchesIn(bodyLower);
  const kwInHeadings = matchesIn(headingsTextLower);
  const kwCountInBody = focusLower ? countOccurrences(bodyLower, focusLower) : 0;
  const kwStuffingSuspected = wordCount > 40 && kwCountInBody >= 8 && kwCountInBody / Math.max(1, wordCount) > 0.045;

  let kwScore = 0;
  let kwStatus = "yellow";
  let kwDesc = "";
  let kwRec = "";
  if (!cleanFocusKw) {
    kwScore = 7; // netral, tidak menghukum berat bila redaksi belum mengisi
    kwStatus = "yellow";
    kwDesc = "Focus Keyword editorial belum ditetapkan.";
    kwRec = "Isi 1 frasa topik utama (2–4 kata) agar sistem dapat mengevaluasi koherensi judul, URL, dan isi.";
  } else if (kwStuffingSuspected) {
    kwScore = 6;
    kwStatus = "red";
    kwDesc = `Frasa "${cleanFocusKw}" diulang terlalu sering (${kwCountInBody}x) dalam naskah.`;
    kwRec = "Kurangi pengulangan kaku dan gunakan variasi bahasa alami sesuai standar kualitas konten Google.";
  } else {
    const hitCount = [kwInTitle, kwInMeta, kwInSlug, kwInLead || kwInBody].filter(Boolean).length;
    kwScore = Math.min(15, 5 + hitCount * 2.5);
    if (kwInTitle && kwInBody) {
      kwStatus = hitCount >= 3 ? "green" : "yellow";
      kwDesc =
        hitCount >= 3
          ? `Topik "${cleanFocusKw}" muncul natural di judul, isi, dan metadata.`
          : `Topik "${cleanFocusKw}" sudah ada di judul & isi, namun belum seluruh metadata selaras.`;
      kwRec =
        hitCount >= 3
          ? "Penempatan topik sudah konsisten tanpa pengulangan berlebihan."
          : "Pertimbangkan menyertakan topik utama secara wajar di meta description atau slug jika artikel masih draf.";
    } else {
      kwStatus = kwInTitle || kwInBody ? "yellow" : "red";
      kwDesc = `Focus keyword "${cleanFocusKw}" belum terintegrasi utuh di judul maupun isi artikel.`;
      kwRec = "Pastikan topik utama benar-benar dibahas jelas di paragraf pembuka dan judul.";
    }
  }

  addCheck({
    id: "focus_keyword",
    name: "Focus Keyword & Topik Utama",
    category: "Keyword",
    status: kwStatus,
    score: Math.round(kwScore * 10) / 10,
    maxScore: 10,
    valueLabel: cleanFocusKw || "Belum diisi",
    description: kwDesc,
    reason: "Focus keyword membantu menjaga kesatuan topik antara judul, ringkasan, dan pembahasan (bukan meta keywords atau kewajiban kepadatan angka tertentu).",
    recommendation: kwRec,
    priority: kwStatus === "red" ? "high" : kwStatus === "yellow" ? "medium" : "low",
  });

  const placementHits = [kwInTitle, kwInMeta, kwInSlug, kwInLead || kwInBody, kwInHeadings].filter(Boolean).length;
  const placementScore = !cleanFocusKw ? 2.5 : kwStuffingSuspected ? 1 : Math.min(5, placementHits * 1.25);
  const placementStatus = !cleanFocusKw ? "yellow" : kwStuffingSuspected ? "red" : placementHits >= 3 ? "green" : "yellow";
  addCheck({
    id: "keyword_placement",
    name: "Penempatan Keyword Natural",
    category: "Keyword",
    status: placementStatus,
    score: Math.round(placementScore * 10) / 10,
    maxScore: 5,
    valueLabel: cleanFocusKw ? `${placementHits}/5 area` : "Menunggu keyword",
    description: cleanFocusKw
      ? kwStuffingSuspected
        ? "Pengulangan keyword terlalu rapat."
        : `Terdeteksi natural di ${placementHits} area penting (judul, meta, slug, isi, subjudul).`
      : "Belum ada kata kunci untuk diukur penempatannya.",
    reason: "Penempatan alami membantu pembaca dan mesin pencari mengenali relevansi halaman sejak paragraf pertama.",
    recommendation: cleanFocusKw
      ? "Tempatkan secara natural di judul dan paragraf awal; hindari memaksakan keyword di setiap heading."
      : "Tentukan Focus Keyword terlebih dahulu.",
    priority: placementStatus === "red" ? "high" : "low",
  });

  // 4. Meta Description (10 pts)
  const metaLen = effectiveMeta.length;
  const hasExplicitMeta = Boolean(String(metaDescription || "").trim());
  let metaScore = 0;
  let metaStatus = "red";
  let metaDesc = "";
  let metaRec = "";

  if (!effectiveMeta) {
    metaScore = 0;
    metaStatus = "red";
    metaDesc = "Meta Description dan Excerpt sama-sama kosong.";
    metaRec = "Tulis ringkasan 120–160 karakter yang merangkum inti berita secara jujur (bukan clickbait).";
  } else if (!hasExplicitMeta && metaLen < 90) {
    metaScore = 5;
    metaStatus = "yellow";
    metaDesc = `Belum mengisi Meta Description khusus; fallback Excerpt singkat (${metaLen} karakter).`;
    metaRec = "Isi Meta Description khusus agar cuplikan pencarian Google lebih informatif (kisaran panduan ~120–160 karakter).";
  } else if (metaLen >= 105 && metaLen <= 165) {
    metaScore = hasExplicitMeta ? 10 : 8;
    metaStatus = hasExplicitMeta ? "green" : "yellow";
    metaDesc = hasExplicitMeta
      ? `Meta Description terisi optimal (${metaLen} karakter).`
      : `Panjang Excerpt memadai (${metaLen} karakter), namun sebaiknya disetel eksplisit di Meta Description.`;
    metaRec = hasExplicitMeta
      ? "Ringkasan siap digunakan sebagai kandidat snippet pencarian."
      : "Salin atau sesuaikan ke kolom Meta Description agar terpisah dari ringkasan kartu beranda.";
  } else if (metaLen > 165) {
    metaScore = 7;
    metaStatus = "yellow";
    metaDesc = `Meta Description agak panjang (${metaLen} karakter) sehingga berpotensi terpotong di cuplikan Google.`;
    metaRec = "Ringkas pesan inti dalam 120–160 karakter pertama.";
  } else {
    metaScore = 6;
    metaStatus = "yellow";
    metaDesc = `Meta Description masih singkat (${metaLen} karakter).`;
    metaRec = "Perjelas konteks peristiwa/manfaat bacaan hingga kisaran 120–160 karakter.";
  }

  addCheck({
    id: "meta_description",
    name: "Meta Description",
    category: "Metadata",
    status: metaStatus,
    score: metaScore,
    maxScore: SEO_COMPONENT_WEIGHTS.metaDescription,
    valueLabel: effectiveMeta ? `${metaLen} karakter` : "Kosong",
    description: metaDesc,
    reason: "Meta description sering dipakai mesin pencari sebagai cuplikan di bawah judul apabila relevan dengan kueri pencari.",
    recommendation: metaRec,
    priority: metaStatus === "red" ? "high" : metaStatus === "yellow" ? "medium" : "low",
  });

  // 5. URL Slug (5 pts)
  const slugWords = cleanSlug.split("-").filter(Boolean);
  let slugScore = 0;
  let slugStatus = "red";
  let slugDesc = "";
  let slugRec = "";
  if (!slugFormatValid) {
    slugScore = 0;
    slugStatus = "red";
    slugDesc = "Slug URL kosong atau mengandung karakter yang tidak ramah URL.";
    slugRec = "Gunakan huruf kecil, angka, dan tanda hubung (-), misalnya: inovasi-pers-sekolah-kemut.";
  } else if (slugWords.length > 10 || cleanSlug.length > 85) {
    slugScore = 3;
    slugStatus = "yellow";
    slugDesc = `Slug cukup panjang (${cleanSlug.length} karakter).`;
    slugRec = isPublishedLive
      ? "Artikel sudah terbit; JANGAN ubah slug lama tanpa membuat Redirect 301 agar tautan yang tersebar tidak rusak."
      : "Ringkas slug menjadi 4–8 kata kunci deskriptif sebelum publikasi.";
  } else if (slugWords.length < 2) {
    slugScore = 3.5;
    slugStatus = "yellow";
    slugDesc = "Slug terlalu pendek sehingga kurang deskriptif.";
    slugRec = isPublishedLive
      ? "Pertahankan slug jika sudah terbit, atau siapkan Redirect 301 bila perlu diperjelas."
      : "Buat slug yang menggambarkan topik artikel secara jelas.";
  } else {
    slugScore = 5;
    slugStatus = "green";
    slugDesc = `Slug bersih dan deskriptif (/artikel/${cleanSlug}).`;
    slugRec = "Struktur URL sudah konsisten.";
  }

  addCheck({
    id: "url_slug",
    name: "URL Slug Deskriptif",
    category: "Metadata",
    status: slugStatus,
    score: slugScore,
    maxScore: SEO_COMPONENT_WEIGHTS.urlSlug,
    valueLabel: cleanSlug ? `/${cleanSlug}` : "Kosong",
    description: slugDesc,
    reason: "URL yang ringkas dan deskriptif memudahkan pengguna membaca alamat tautan saat dibagikan maupun di hasil pencarian.",
    recommendation: slugRec,
    priority: slugStatus === "red" ? "high" : "low",
  });

  // 6. Content Quality & Completeness + 7. Heading Hierarchy (total 20 pts)
  const titleTokens = tokenizeWords(title);
  const bodyTokenSet = new Set(tokenizeWords(body.plainText));
  const titleTopicOverlap =
    titleTokens.length > 0
      ? titleTokens.filter((t) => bodyTokenSet.has(t)).length / titleTokens.length
      : 1;

  const sentences = body.plainText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const avgSentenceWords = sentences.length > 0 ? Math.round(wordCount / sentences.length) : 0;

  let contentScore = 0;
  let contentStatus = "yellow";
  let contentDesc = "";
  let contentRec = "";

  if (wordCount === 0) {
    contentScore = 0;
    contentStatus = "red";
    contentDesc = "Naskah artikel masih kosong.";
    contentRec = "Tulis isi artikel terlebih dahulu.";
  } else if (wordCount < Math.round(profile.minRecommendedWords * 0.45)) {
    contentScore = 5;
    contentStatus = "red";
    contentDesc = `Naskah sangat singkat (${wordCount} kata) untuk kategori ${profile.label}.`;
    contentRec = `Perkaya fakta, latar konteks, atau penjabaran agar memenuhi standar ${profile.label} (~${profile.minRecommendedWords}+ kata).`;
  } else {
    let pts = wordCount >= profile.idealWords ? 12 : wordCount >= profile.minRecommendedWords ? 10 : 7;
    if (titleTopicOverlap < 0.35 && wordCount >= 40) {
      pts -= 2;
    }
    if (avgSentenceWords > 28) {
      pts -= 1.5;
    }
    contentScore = Math.max(4, Math.min(13, pts));

    if (wordCount >= profile.minRecommendedWords && titleTopicOverlap >= 0.35 && avgSentenceWords <= 28) {
      contentStatus = "green";
      contentDesc = `Substansi naskah memadai untuk ${profile.label} (${wordCount} kata, rata-rata ${avgSentenceWords} kata/kalimat) dan selaras dengan judul.`;
      contentRec = profile.note;
    } else {
      contentStatus = "yellow";
      const notes = [];
      if (wordCount < profile.minRecommendedWords) notes.push(`${wordCount} kata (disarankan ~${profile.minRecommendedWords}+ kata untuk ${profile.label})`);
      if (titleTopicOverlap < 0.35) notes.push("topik judul kurang tercermin kuat dalam isi");
      if (avgSentenceWords > 28) notes.push(`kalimat cukup panjang (${avgSentenceWords} kata/kalimat)`);
      contentDesc = `Peluang penyempurnaan: ${notes.join("; ")}.`;
      contentRec = "Perjelas alur paragraf dan pastikan isi langsung menjawab konteks judul.";
    }
  }

  addCheck({
    id: "content_completeness",
    name: `Kualitas & Kelengkapan Isi (${profile.label})`,
    category: "Konten",
    status: contentStatus,
    score: Math.round(contentScore * 10) / 10,
    maxScore: 13,
    valueLabel: `${wordCount} kata`,
    description: contentDesc,
    reason: "Evaluasi disesuaikan dengan jenis artikel — berita cepat tidak dihukum karena pendek selama faktual dan lengkap.",
    recommendation: contentRec,
    priority: contentStatus === "red" ? "high" : contentStatus === "yellow" ? "medium" : "low",
  });

  // 7. Heading Hierarchy (7 pts)
  const h2Count = body.headings.filter((h) => h.level === 2).length;
  const h3FirstBeforeH2 =
    body.headings.length > 0 && body.headings[0].level === 3 && h2Count === 0;
  let headingScore = 7;
  let headingStatus = "green";
  let headingDesc = "";
  let headingRec = "";

  if (!String(title || "").trim()) {
    headingScore = 0;
    headingStatus = "red";
    headingDesc = "Halaman belum memiliki H1 (judul utama).";
    headingRec = "Isi judul artikel agar hirarki heading H1 -> H2 -> H3 valid.";
  } else if (h3FirstBeforeH2) {
    headingScore = 4;
    headingStatus = "yellow";
    headingDesc = "Ditemukan Subheading (H3) tanpa didahului Heading (H2).";
    headingRec = "Ubah subjudul pertama menjadi Heading (H2) agar hierarki semantik berurutan.";
  } else if (wordCount >= profile.requireHeadingsAtWords && h2Count === 0) {
    headingScore = 3.5;
    headingStatus = "yellow";
    headingDesc = `Artikel sepanjang ${wordCount} kata belum memiliki subjudul (H2).`;
    headingRec = "Tambahkan 2–3 subjudul H2 deskriptif untuk membantu pembaca memindai bagian penting.";
  } else if (h2Count > 0) {
    headingScore = 7;
    headingStatus = "green";
    headingDesc = `Struktur heading terorganisir (${h2Count} H2, ${body.headings.length - h2Count} H3).`;
    headingRec = "Hierarki heading sudah memudahkan pembaca & mesin pencari.";
  } else {
    headingScore = 6.5;
    headingStatus = "green";
    headingDesc = `Panjang artikel (${wordCount} kata) tidak mewajibkan subjudul tambahan untuk jenis ${profile.label}.`;
    headingRec = "Tambahkan H2 hanya jika artikel berkembang menjadi beberapa sub-bahasan.";
  }

  addCheck({
    id: "heading_structure",
    name: "Struktur & Hierarki Heading",
    category: "Konten",
    status: headingStatus,
    score: headingScore,
    maxScore: 7,
    valueLabel: h2Count > 0 ? `H1 + ${h2Count} H2` : wordCount >= profile.requireHeadingsAtWords ? "H1 saja" : "H1 (ringkas)",
    description: headingDesc,
    reason: "Heading H1–H3 membantu pembaca memindai topik dan memberi struktur logis dokumen HTML.",
    recommendation: headingRec,
    priority: headingStatus === "red" ? "high" : headingStatus === "yellow" ? "medium" : "low",
  });

  // 8. Image SEO (10 pts)
  const coverValid = isValidImageUrl(effectiveCoverUrl);
  const hasCoverAlt = Boolean(String(imageCaption || title || "").trim());
  const missingInlineAltCount = body.images.filter((img) => !img.alt).length;
  let imgScore = 0;
  let imgStatus = "red";
  let imgDesc = "";
  let imgRec = "";

  if (!effectiveCoverUrl) {
    imgScore = 2;
    imgStatus = "red";
    imgDesc = "Artikel belum memiliki foto sampul (Cover Image).";
    imgRec = "Unggah foto sampul relevan agar thumbnail pencarian, Google Discover, dan WhatsApp/sosmed tampil optimal.";
  } else if (!coverValid) {
    imgScore = 2;
    imgStatus = "red";
    imgDesc = "URL gambar sampul tidak valid atau tidak dapat diakses publik.";
    imgRec = "Unggah foto ke Media Library atau pastikan memakai URL HTTPS yang valid.";
  } else if (missingInlineAltCount > 0 || !String(imageCaption || "").trim()) {
    imgScore = 6.5;
    imgStatus = "yellow";
    const imgProblems = [];
    if (!String(imageCaption || "").trim()) imgProblems.push("keterangan/alt foto sampul belum diisi");
    if (missingInlineAltCount > 0) imgProblems.push(`${missingInlineAltCount} foto di dalam artikel belum memiliki Alt Text`);
    imgDesc = `Gambar tersedia, namun ${imgProblems.join(" & ")}.`;
    imgRec = "Tulis Alt Text deskriptif yang menjelaskan isi gambar secara jujur (bukan daftar keyword).";
  } else {
    imgScore = 10;
    imgStatus = hasCoverAlt ? "green" : "yellow";
    imgDesc = `Foto sampul valid disertai keterangan foto${body.images.length > 0 ? ` dan ${body.images.length} gambar isi ber-alt text` : ""}.`;
    imgRec = "Pastikan ukuran file foto tidak terlalu besar agar pemuatan artikel tetap cepat.";
  }

  addCheck({
    id: "image_seo",
    name: "Image SEO & Alt Text",
    category: "Media",
    status: imgStatus,
    score: imgScore,
    maxScore: SEO_COMPONENT_WEIGHTS.imageSeo,
    valueLabel: effectiveCoverUrl ? (missingInlineAltCount > 0 ? `${missingInlineAltCount} alt kosong` : "Lengkap") : "Tanpa foto",
    description: imgDesc,
    reason: "Gambar dengan URL valid dan Alt Text deskriptif membantu aksesibilitas, Google Images, dan tampilan kartu tautan.",
    recommendation: imgRec,
    priority: imgStatus === "red" ? "high" : imgStatus === "yellow" ? "medium" : "low",
  });

  // 9. Internal Linking (10 pts)
  const internalCount = body.internalLinks.length;
  const genericAnchors = body.internalLinks.filter((l) =>
    /^(klik|di sini|baca|selengkapnya|link|tautan)$/i.test(l.anchor)
  ).length;
  const excessiveSameLink =
    internalCount >= 4 &&
    new Set(body.internalLinks.map((l) => l.url)).size === 1;

  let linkScore = 0;
  let linkStatus = "yellow";
  let linkDesc = "";
  let linkRec = "";
  if (internalCount === 0) {
    linkScore = 3;
    linkStatus = "yellow";
    linkDesc = "Belum terdeteksi tautan internal ke artikel atau topik KEMUT News lainnya.";
    linkRec = "Gunakan tombol 'Cari Tautan Relevan' atau blok 'Baca Juga' untuk menghubungkan artikel terbit yang relevan.";
  } else if (excessiveSameLink) {
    linkScore = 6;
    linkStatus = "yellow";
    linkDesc = "Terdapat pengulangan tautan internal ke URL yang sama berulang kali.";
    linkRec = "Tautkan artikel lain yang benar-benar relevan secara konteks dengan anchor text deskriptif.";
  } else if (genericAnchors > 0) {
    linkScore = 8;
    linkStatus = "yellow";
    linkDesc = `${internalCount} tautan internal ditemukan, namun ${genericAnchors} di antaranya memakai teks jangkar generik.`;
    linkRec = "Gunakan anchor text yang menjelaskan topik halaman tujuan, bukan sekadar kata 'klik di sini'.";
  } else {
    linkScore = 10;
    linkStatus = "green";
    linkDesc = `Terhubung dengan ${internalCount} tautan internal ber-anchor deskriptif.`;
    linkRec = "Pertahankan keterhubungan antar-topik agar pembaca mudah menjelajah arsip terkait.";
  }

  addCheck({
    id: "internal_linking",
    name: "Internal Linking Kontekstual",
    category: "Struktur Situs",
    status: linkStatus,
    score: linkScore,
    maxScore: SEO_COMPONENT_WEIGHTS.internalLinking,
    valueLabel: `${internalCount} tautan internal`,
    description: linkDesc,
    reason: "Tautan internal membantu pembaca menemukan latar peristiwa dan membantu Google memahami hubungan topik antarhalaman.",
    recommendation: linkRec,
    priority: linkStatus === "yellow" ? "medium" : "low",
  });

  // 10. Canonical URL, 11. Robots Directive, 12. Publication Status, 15. Structured Data (total 10 pts)
  const techCanonicalOk = !canonicalCheck.provided || (canonicalCheck.valid && canonicalCheck.sameOrigin);
  const techRobotsOk = !isNoIndex;
  const schemaReady = Boolean(effectiveTitle && body.plainText && authorName && categoryId && effectiveCoverUrl);

  addCheck({
    id: "canonical_url",
    name: "Canonical URL",
    category: "Teknis",
    status: !canonicalCheck.valid ? "red" : !canonicalCheck.sameOrigin ? "yellow" : "green",
    score: !canonicalCheck.valid ? 0 : !canonicalCheck.sameOrigin ? 1.5 : 3,
    maxScore: 3,
    valueLabel: canonicalCheck.provided ? canonicalUrl : "Auto (/artikel/slug)",
    description: !canonicalCheck.valid
      ? "Canonical URL bermasalah atau tidak valid."
      : !canonicalCheck.sameOrigin
        ? "Canonical mengarah ke domain eksternal (dikecualikan dari sitemap)."
        : "Canonical URL konsisten dengan domain produksi KEMUT News.",
    reason: "Canonical memastikan mesin pencari mengetahui alamat utama artikel dan mencegah duplikasi URL.",
    recommendation: !canonicalCheck.valid
      ? "Kosongkan Canonical URL agar mengikuti alamat resmi artikel, atau isi path /artikel/slug."
      : "Sudah rapi.",
    priority: !canonicalCheck.valid ? "high" : "low",
  });

  addCheck({
    id: "robots_directive",
    name: "Robots Directive (Indexability)",
    category: "Teknis",
    status: isNoIndex ? "red" : "green",
    score: isNoIndex ? 0 : 3,
    maxScore: 3,
    valueLabel: robotsDirective || "index, follow",
    description: isNoIndex
      ? `Direktif "${robotsDirective}" memblokir pengindeksan Google & mengecualikan artikel dari sitemap.`
      : `Direktif "${robotsDirective || "index, follow"}" mengizinkan pengindeksan normal.`,
    reason: "Tag meta robots mengontrol apakah halaman diizinkan muncul di hasil pencarian.",
    recommendation: isNoIndex
      ? "Jika ini artikel berita publik, ubah ke 'Index, Follow'."
      : "Konfigurasi siap untuk crawling.",
    priority: isNoIndex ? "high" : "low",
  });

  addCheck({
    id: "publication_status",
    name: "Status Publikasi & Sitemap",
    category: "Teknis",
    status: isPublishedLive ? (isNoIndex ? "yellow" : "green") : "yellow",
    score: isPublishedLive ? 2 : 0.5,
    maxScore: 2,
    valueLabel:
      statusNorm === "published"
        ? "Terbit (Published)"
        : statusNorm === "scheduled"
          ? isFutureScheduled
            ? "Terjadwal"
            : "Terjadwal (Sudah Tayang)"
          : editorialStatus || "Draft",
    description: isPublishedLive
      ? isNoIndex
        ? "Status terbit, namun tidak masuk sitemap karena noindex."
        : "Artikel terbit publik dan otomatis memenuhi syarat masuk XML Sitemap."
      : "Artikel masih berstatus belum terbit sehingga belum masuk sitemap publik.",
    reason: "Hanya artikel terbit (atau jadwalnya sudah tiba) tanpa noindex yang dipublikasikan ke XML Sitemap.",
    recommendation: isPublishedLive ? "Siap didistribusikan." : "Selesaikan penyuntingan lalu ubah status ke Terbitkan.",
    priority: "low",
  });

  const structuredScore =
    effectiveTitle && body.plainText && authorName && categoryName ? 2 : effectiveTitle && body.plainText ? 1 : 0;
  addCheck({
    id: "structured_data",
    name: "Kesiapan Structured Data (JSON-LD)",
    category: "Teknis",
    status: schemaReady ? "green" : structuredScore >= 1 ? "yellow" : "red",
    score: structuredScore,
    maxScore: 2,
    valueLabel: schemaReady ? "NewsArticle Lengkap" : "Parsial",
    description: schemaReady
      ? "Seluruh properti JSON-LD NewsArticle & BreadcrumbList terpenuhi (headline, cover image, kategori, penulis, tanggal)."
      : "Masih ada properti JSON-LD opsional yang kosong (seperti foto sampul, penulis, atau kategori).",
    reason: "Schema NewsArticle membantu mesin pencari memahami entitas penerbit, penulis, dan waktu terbit secara terstruktur.",
    recommendation: schemaReady
      ? "Data terstruktur siap dirender di halaman publik."
      : "Lengkapi kategori, penulis, dan gambar sampul agar data terstruktur utuh.",
    priority: schemaReady ? "low" : "medium",
  });

  // 13. Author Information & 14. Editorial Metadata (total 5 pts)
  const hasNamedAuthor = Boolean(String(authorName || "").trim());
  const hasCategory = Boolean(categoryId || categoryName);
  const hasSourceWhenRequired =
    !profile.requireSources || (Array.isArray(sources) && sources.length > 0) || body.quotesCount > 0;

  addCheck({
    id: "author_information",
    name: "Identitas Penulis & Redaksi",
    category: "Editorial",
    status: hasNamedAuthor ? "green" : "yellow",
    score: hasNamedAuthor ? 2.5 : 1,
    maxScore: 2.5,
    valueLabel: hasNamedAuthor ? authorName : "Default Redaksi",
    description: hasNamedAuthor
      ? `Atribusi penulis jelas: ${authorName}.`
      : "Nama penulis belum ditetapkan (akan menggunakan default Redaksi KEMUTNEWS).",
    reason: "Kejelasan identitas penulis memperkuat transparansi editorial (E-E-A-T).",
    recommendation: hasNamedAuthor
      ? "Atribusi penulis sudah memadai."
      : "Pilih penulis atau masukkan nama penulis eksternal yang bertanggung jawab.",
    priority: "low",
  });

  const metaEdScore = (hasCategory ? 1.5 : 0) + (hasSourceWhenRequired ? 1 : 0);
  const metaEdStatus = hasCategory && hasSourceWhenRequired ? "green" : "yellow";
  addCheck({
    id: "editorial_metadata",
    name: "Metadata Publikasi & Atribusi Sumber",
    category: "Editorial",
    status: metaEdStatus,
    score: metaEdScore,
    maxScore: 2.5,
    valueLabel: hasCategory ? categoryName || "Berkategori" : "Tanpa kategori",
    description:
      metaEdStatus === "green"
        ? `Kategori (${categoryName || "aktif"}) dan atribusi konteks ${profile.label} sudah lengkap.`
        : !hasCategory
          ? "Kategori artikel belum dipilih."
          : `Untuk jenis ${profile.label}, disarankan mencantumkan minimal 1 sumber referensi atau kutipan narasumber.`,
    reason: "Kategori, tanggal terbit, waktu baca, dan sumber mendukung klasifikasi arsip serta keandalan informasi.",
    recommendation: !hasCategory
      ? "Pilih kategori yang paling sesuai pada formulir editorial."
      : "Pertimbangkan menambah sumber rujukan pada tab Referensi bila relevan.",
    priority: !hasCategory ? "high" : "low",
  });

  // ---------------- AGGREGATE SCORE ----------------
  const rawScore = checks.reduce((sum, c) => sum + (Number(c.score) || 0), 0);
  const seoScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  let grade = "Poor";
  let color = "red";
  if (seoScore >= 80) {
    grade = "Excellent";
    color = "green";
  } else if (seoScore >= 65) {
    grade = "Good";
    color = "yellow";
  } else if (seoScore >= 50) {
    grade = "Needs Improvement";
    color = "yellow";
  }

  const counts = {
    green: checks.filter((c) => c.status === "green").length,
    yellow: checks.filter((c) => c.status === "yellow").length,
    red: checks.filter((c) => c.status === "red").length,
  };

  return {
    version: SEO_ENGINE_VERSION,
    score: seoScore,
    grade,
    color,
    profile,
    technicalBlockers,
    hasCriticalBlocker: technicalBlockers.some((b) => b.severity === "critical"),
    counts,
    checks,
    metrics: {
      wordCount,
      avgSentenceWords,
      h2Count,
      totalHeadings: body.headings.length,
      imageCount: (effectiveCoverUrl ? 1 : 0) + body.images.length,
      missingImageAltCount:
        (effectiveCoverUrl && !String(imageCaption || "").trim() ? 1 : 0) + missingInlineAltCount,
      internalLinksCount: internalCount,
      externalLinksCount: body.externalLinks.length,
      hasMetaDescription: Boolean(String(metaDescription || "").trim()),
      isNoIndex,
      isPublishedLive,
      readingTimeMinutes: readingTimeMinutes || Math.max(1, Math.ceil(Math.max(wordCount, 120) / 200)),
      updatedAt: updatedAt || publishedAt || null,
    },
    keywordAnalysis: {
      focusKeyword: cleanFocusKw,
      occurrencesInBody: kwCountInBody,
      keywordStuffingSuspected: kwStuffingSuspected,
      placement: {
        title: kwInTitle,
        metaDescription: kwInMeta,
        slug: kwInSlug,
        openingParagraph: kwInLead,
        body: kwInBody,
        headings: kwInHeadings,
      },
    },
    breakdown: {
      seoTitle: titleScore,
      focusKeyword: Math.round((kwScore + placementScore) * 10) / 10,
      metaDescription: metaScore,
      urlSlug: slugScore,
      contentQuality: Math.round((contentScore + headingScore) * 10) / 10,
      imageSeo: imgScore,
      internalLinking: linkScore,
      technicalSeo:
        (techCanonicalOk ? (canonicalCheck.sameOrigin ? 3 : 1.5) : 0) +
        (techRobotsOk ? 3 : 0) +
        (isPublishedLive ? 2 : 0.5) +
        structuredScore,
      editorialMetadata: (hasNamedAuthor ? 2.5 : 1) + metaEdScore,
    },
  };
}
