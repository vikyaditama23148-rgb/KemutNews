// A. Article Adapter for KEMUT PRESS
// Converts existing KEMUTNEWS CMS articles (structured blocks OR legacy Markdown)
// into an immutable newspaper-ready structure without altering source records.

import { hydrateArticleEditorialData, markdownToBlocks } from "../editorial/articleCodec.js";
import { normalizeBlock, sanitizeUrl } from "../editorial/blockSchema.js";
import { resolveAuthorPresentation, normalizeCollaborators } from "../editorial/editorialTeam.js";

function stripMarkdownFormatting(text) {
  return String(text || "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function ratioStringToNumber(ratio) {
  switch (ratio) {
    case "16:9":
      return 16 / 9;
    case "4:3":
      return 4 / 3;
    case "1:1":
      return 1;
    case "3:4":
      return 3 / 4;
    default:
      return 16 / 10;
  }
}

export function adaptArticleForPress(rawRow) {
  if (!rawRow) return null;

  const hydrated = hydrateArticleEditorialData(rawRow) || {};
  const blocksRaw =
    Array.isArray(hydrated.blocks) && hydrated.blocks.length > 0
      ? hydrated.blocks
      : markdownToBlocks(hydrated.cleanContent || rawRow.content || "");

  const blocks = blocksRaw.map(normalizeBlock).filter((b) => b && b.settings?.visible !== false);

  const paragraphs = [];
  const images = [];
  const pullQuotes = [];
  const callouts = [];
  const seenImageUrls = new Set();

  const pushImage = (item) => {
    const safeUrl = sanitizeUrl(item?.url);
    if (!safeUrl || seenImageUrls.has(safeUrl)) return;
    seenImageUrls.add(safeUrl);
    images.push({
      url: safeUrl,
      caption: String(item.caption || item.alt || "").trim(),
      credit: String(item.credit || "").trim(),
      aspectRatio: item.aspectRatio || 16 / 10,
      isCover: Boolean(item.isCover),
    });
  };

  if (rawRow.cover_image_url) {
    pushImage({
      url: rawRow.cover_image_url,
      caption: hydrated.image_caption || "",
      credit: hydrated.image_credit || "",
      aspectRatio: 16 / 9,
      isCover: true,
    });
  }

  for (const block of blocks) {
    const d = block.data || {};
    switch (block.type) {
      case "heading": {
        const text = stripMarkdownFormatting(d.text);
        if (text) paragraphs.push({ kind: "heading", text });
        break;
      }
      case "subheading": {
        const text = stripMarkdownFormatting(d.text);
        if (text) paragraphs.push({ kind: "subheading", text });
        break;
      }
      case "paragraph": {
        const text = stripMarkdownFormatting(d.text);
        if (text) paragraphs.push({ kind: "paragraph", text, lead: Boolean(d.lead) });
        break;
      }
      case "bullet_list": {
        if (d.title) paragraphs.push({ kind: "subheading", text: stripMarkdownFormatting(d.title) });
        const items = (d.items || []).map(stripMarkdownFormatting).filter(Boolean);
        items.forEach((item) => paragraphs.push({ kind: "list_item", bullet: "•", text: item }));
        break;
      }
      case "numbered_list": {
        if (d.title) paragraphs.push({ kind: "subheading", text: stripMarkdownFormatting(d.title) });
        const items = (d.items || []).map(stripMarkdownFormatting).filter(Boolean);
        items.forEach((item, idx) => paragraphs.push({ kind: "list_item", bullet: `${idx + 1}.`, text: item }));
        break;
      }
      case "key_takeaways": {
        const items = (d.items || []).map(stripMarkdownFormatting).filter(Boolean);
        if (items.length > 0) {
          callouts.push({
            title: stripMarkdownFormatting(d.title) || "Poin Penting",
            text: items.map((i) => `• ${i}`).join("\n"),
          });
        }
        break;
      }
      case "pull_quote": {
        const quote = stripMarkdownFormatting(d.quote);
        if (quote) {
          const attribution = [d.speaker, d.role].filter(Boolean).join(", ");
          pullQuotes.push({ quote, attribution });
        }
        break;
      }
      case "callout":
      case "article_summary":
      case "editor_note": {
        const text = stripMarkdownFormatting(d.text);
        if (text) {
          callouts.push({
            title: stripMarkdownFormatting(d.title) || "Catatan Redaksi",
            text,
          });
        }
        break;
      }
      case "factbox": {
        const facts = (d.facts || [])
          .filter((f) => f?.label || f?.value)
          .map((f) => `${stripMarkdownFormatting(f.label)}: ${stripMarkdownFormatting(f.value)}`);
        if (facts.length > 0) {
          callouts.push({
            title: stripMarkdownFormatting(d.title) || "Fakta Singkat",
            text: facts.join(" · "),
          });
        }
        break;
      }
      case "timeline": {
        const events = (d.events || []).filter((e) => e?.title || e?.date);
        if (events.length > 0) {
          paragraphs.push({
            kind: "subheading",
            text: stripMarkdownFormatting(d.title) || "Kronologi Peristiwa",
          });
          events.forEach((ev) => {
            const line = [ev.date, ev.title, ev.description].map(stripMarkdownFormatting).filter(Boolean).join(" — ");
            if (line) paragraphs.push({ kind: "list_item", bullet: "▪", text: line });
          });
        }
        break;
      }
      case "single_image": {
        pushImage({
          url: d.url,
          caption: d.caption || d.alt || "",
          credit: d.credit || "",
          aspectRatio: ratioStringToNumber(d.ratio),
          isCover: false,
        });
        break;
      }
      case "image_gallery": {
        (d.items || []).forEach((img) => {
          pushImage({
            url: img?.url,
            caption: img?.caption || img?.alt || "",
            credit: img?.credit || "",
            aspectRatio: 4 / 3,
            isCover: false,
          });
        });
        break;
      }
      case "qa_interview": {
        (d.qa || []).forEach((item) => {
          if (item?.question) paragraphs.push({ kind: "paragraph", text: `T: ${stripMarkdownFormatting(item.question)}`, lead: true });
          if (item?.answer) paragraphs.push({ kind: "paragraph", text: `J: ${stripMarkdownFormatting(item.answer)}` });
        });
        break;
      }
      default:
        break;
    }
  }

  // Fallback for raw plain-text content if no paragraphs emerged
  if (paragraphs.length === 0 && (hydrated.cleanContent || rawRow.excerpt)) {
    const fallbackText = stripMarkdownFormatting(hydrated.cleanContent || rawRow.excerpt);
    if (fallbackText) paragraphs.push({ kind: "paragraph", text: fallbackText, lead: true });
  }

  const authorRaw = rawRow.authors || rawRow.author || {};
  const author = resolveAuthorPresentation({
    name: authorRaw.name || "Redaksi KEMUTNEWS",
    role: hydrated.author_role || authorRaw.role,
    avatar_url: authorRaw.avatar_url || null,
    authorType: hydrated.author_type,
    affiliation: hydrated.author_affiliation,
  });

  const collaborators = normalizeCollaborators(hydrated.collaborators || []);

  const category = rawRow.categories
    ? { slug: rawRow.categories.slug || "", name: rawRow.categories.name || "Umum" }
    : rawRow.category
      ? { slug: rawRow.category.slug || "", name: rawRow.category.name || "Umum" }
      : { slug: "kabar-kemut", name: "Kabar KEMUT" };

  return {
    id: rawRow.id || rawRow.slug,
    slug: rawRow.slug,
    title: String(rawRow.title || "").trim(),
    subheadline: String(hydrated.subheadline || "").trim(),
    excerpt: stripMarkdownFormatting(rawRow.excerpt || ""),
    category,
    author,
    collaborators,
    publishedAt: rawRow.published_at || new Date().toISOString(),
    updatedAt: hydrated.updated_at || rawRow.updated_at || rawRow.published_at || null,
    readingTimeMinutes: Number(rawRow.reading_time_minutes) || 3,
    isFeatured: Boolean(rawRow.is_featured),
    isBreaking: Boolean(rawRow.is_breaking),
    tags: Array.isArray(hydrated.tags) ? hydrated.tags : [],
    coverImage: images.find((i) => i.isCover) || images[0] || null,
    images,
    paragraphs,
    pullQuotes,
    callouts,
    sources: Array.isArray(hydrated.sources) ? hydrated.sources : [],
  };
}
