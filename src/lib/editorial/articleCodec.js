import { createBlock, normalizeBlock, extractBlockText } from "./blockSchema.js";

const ENVELOPE_REGEX = /\n?<!--\s*KEMUT_EDITORIAL_V2:([A-Za-z0-9+/=]+)\s*-->\s*$/;

function encodeUtf8Base64(str) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(str, "utf8").toString("base64");
  }
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

function decodeUtf8Base64(b64) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(b64, "base64").toString("utf8");
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function stripEditorialEnvelope(content) {
  if (!content) return "";
  return String(content).replace(ENVELOPE_REGEX, "").trim();
}

export function extractEditorialEnvelope(content) {
  if (!content || typeof content !== "string") return null;
  const match = content.match(ENVELOPE_REGEX);
  if (!match) return null;
  try {
    const json = decodeUtf8Base64(match[1]);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function blocksToMarkdown(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return "";
  const lines = [];

  for (const raw of blocks) {
    const block = normalizeBlock(raw);
    if (!block || block.settings?.visible === false) continue;
    const d = block.data || {};

    switch (block.type) {
      case "heading":
        if (d.text) lines.push(`## ${d.text.trim()}`);
        break;
      case "subheading":
        if (d.text) lines.push(`### ${d.text.trim()}`);
        break;
      case "paragraph":
        if (d.text) lines.push(d.text.trim());
        break;
      case "bullet_list":
        if (d.title) lines.push(`**${d.title}**`);
        (d.items || []).filter((i) => String(i).trim()).forEach((i) => lines.push(`- ${String(i).trim()}`));
        break;
      case "numbered_list":
        if (d.title) lines.push(`**${d.title}**`);
        (d.items || []).filter((i) => String(i).trim()).forEach((i, idx) => lines.push(`${idx + 1}. ${String(i).trim()}`));
        break;
      case "pull_quote":
        if (d.quote) {
          const attr = [d.speaker, d.role].filter(Boolean).join(", ");
          lines.push(`> "${d.quote.trim()}"${attr ? ` — ${attr}` : ""}`);
        }
        break;
      case "callout":
      case "editor_note":
      case "article_summary":
      case "editorial_disclosure":
        if (d.title || d.text) {
          lines.push(`> **${d.title || "Catatan"}:** ${d.text || ""}`);
        }
        break;
      case "key_takeaways":
        if (d.title) lines.push(`### ${d.title}`);
        (d.items || []).filter((i) => String(i).trim()).forEach((i) => lines.push(`- ${String(i).trim()}`));
        break;
      case "single_image":
        if (d.url) lines.push(`![${d.alt || d.caption || "Gambar"}](${d.url})`);
        break;
      case "data_table":
        if (d.title) lines.push(`**${d.title}**`);
        if (Array.isArray(d.headers) && d.headers.length > 0) {
          lines.push(`| ${d.headers.join(" | ")} |`);
          lines.push(`| ${d.headers.map(() => "---").join(" | ")} |`);
          (d.rows || []).forEach((r) => lines.push(`| ${(r || []).join(" | ")} |`));
        }
        break;
      case "divider":
        lines.push("---");
        break;
      default: {
        const text = extractBlockText(block);
        if (text) lines.push(text);
      }
    }
  }

  return lines.join("\n\n").trim();
}

export function embedEditorialEnvelope(markdown, envelope) {
  const clean = stripEditorialEnvelope(markdown || "");
  if (!envelope) return clean;
  const encoded = encodeUtf8Base64(JSON.stringify(envelope));
  return `${clean}\n\n<!-- KEMUT_EDITORIAL_V2:${encoded} -->`.trim();
}

export function markdownToBlocks(markdown) {
  const clean = stripEditorialEnvelope(markdown);
  if (!clean) return [];

  const chunks = clean.split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
  const blocks = [];

  for (const chunk of chunks) {
    if (/^###\s+/.test(chunk)) {
      blocks.push(createBlock("subheading", { data: { text: chunk.replace(/^###\s+/, "").trim() } }));
    } else if (/^##\s+/.test(chunk)) {
      blocks.push(createBlock("heading", { data: { text: chunk.replace(/^##\s+/, "").trim() } }));
    } else if (/^---+$/.test(chunk)) {
      blocks.push(createBlock("divider"));
    } else if (/^>\s*/.test(chunk)) {
      const text = chunk.split(/\r?\n/).map((l) => l.replace(/^>\s?/, "")).join(" ").trim();
      blocks.push(createBlock("pull_quote", { data: { quote: text.replace(/^[""]|[""]$/g, ""), speaker: "", role: "" } }));
    } else if (/^-\s+/.test(chunk)) {
      const items = chunk.split(/\r?\n/).map((l) => l.replace(/^[-*]\s+/, "").trim()).filter(Boolean);
      blocks.push(createBlock("bullet_list", { data: { title: "", items } }));
    } else if (/^\d+\.\s+/.test(chunk)) {
      const items = chunk.split(/\r?\n/).map((l) => l.replace(/^\d+\.\s+/, "").trim()).filter(Boolean);
      blocks.push(createBlock("numbered_list", { data: { title: "", items } }));
    } else if (/^!\[([^\]]*)\]\(([^)]+)\)$/.test(chunk)) {
      const m = chunk.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      blocks.push(createBlock("single_image", { data: { url: m[2], alt: m[1], caption: m[1] } }));
    } else {
      blocks.push(createBlock("paragraph", { data: { text: chunk } }));
    }
  }

  return blocks;
}

export function extractArticleHeadingsFromBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];
  const counts = new Map();
  const headings = [];

  const slugify = (text) => {
    const base =
      String(text || "")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-") || "bagian";
    const seen = counts.get(base) || 0;
    counts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };

  for (const block of blocks) {
    if (!block || block.settings?.visible === false) continue;
    if (block.type === "heading" && block.data?.text?.trim()) {
      headings.push({
        id: `sec-${block.id || slugify(block.data.text)}`,
        text: block.data.text.trim(),
        level: 2,
      });
    } else if (block.type === "subheading" && block.data?.text?.trim()) {
      headings.push({
        id: `sec-${block.id || slugify(block.data.text)}`,
        text: block.data.text.trim(),
        level: 3,
      });
    }
  }

  return headings;
}

export function hydrateArticleEditorialData(row) {
  if (!row) return null;
  const envelope = extractEditorialEnvelope(row.content);
  const cleanContent = stripEditorialEnvelope(row.content);

  const rawBlocks =
    Array.isArray(row.blocks) && row.blocks.length > 0
      ? row.blocks
      : Array.isArray(envelope?.blocks) && envelope.blocks.length > 0
        ? envelope.blocks
        : [];

  const blocks = rawBlocks.map(normalizeBlock).filter(Boolean);

  return {
    subheadline: row.subheadline ?? envelope?.subheadline ?? "",
    tags: Array.isArray(row.tags) ? row.tags : Array.isArray(envelope?.tags) ? envelope.tags : [],
    image_caption: row.image_caption ?? envelope?.image_caption ?? "",
    image_credit: row.image_credit ?? envelope?.image_credit ?? "",
    seo_title: row.seo_title ?? envelope?.seo_title ?? "",
    meta_description: row.meta_description ?? envelope?.meta_description ?? "",
    canonical_url: row.canonical_url ?? envelope?.canonical_url ?? "",
    editorial_status: row.editorial_status ?? envelope?.editorial_status ?? "published",
    template_key: row.template_key ?? envelope?.template_key ?? "",
    sources: Array.isArray(row.sources) && row.sources.length > 0 ? row.sources : envelope?.sources || [],
    checklist: row.checklist && Object.keys(row.checklist).length > 0 ? row.checklist : envelope?.checklist || {},
    update_history:
      Array.isArray(row.update_history) && row.update_history.length > 0
        ? row.update_history
        : envelope?.update_history || [],
    scheduled_at: row.scheduled_at ?? envelope?.scheduled_at ?? null,
    updated_at: row.updated_at ?? envelope?.updated_at ?? null,
    author_role: row.author_role ?? envelope?.author_role ?? "",
    author_type: row.author_type ?? envelope?.author_type ?? "",
    author_affiliation: row.author_affiliation ?? envelope?.author_affiliation ?? "",
    collaborators:
      Array.isArray(row.collaborators) && row.collaborators.length > 0
        ? row.collaborators
        : Array.isArray(envelope?.collaborators)
          ? envelope.collaborators
          : [],
    division: row.division ?? envelope?.division ?? "newsroom",
    article_type: row.article_type ?? envelope?.article_type ?? "straight_news",
    focus_keyword: row.focus_keyword ?? envelope?.focus_keyword ?? "",
    language: row.language ?? envelope?.language ?? "id",
    robots_directive: row.robots_directive ?? envelope?.robots_directive ?? "index, follow",
    topic_slugs:
      Array.isArray(row.topic_slugs) && row.topic_slugs.length > 0
        ? row.topic_slugs
        : Array.isArray(envelope?.topic_slugs)
          ? envelope.topic_slugs
          : [],
    entity_slugs:
      Array.isArray(row.entity_slugs) && row.entity_slugs.length > 0
        ? row.entity_slugs
        : Array.isArray(envelope?.entity_slugs)
          ? envelope.entity_slugs
          : [],
    translation_slug: row.translation_slug ?? envelope?.translation_slug ?? "",
    translation_lang: row.translation_lang ?? envelope?.translation_lang ?? "",
    audio_url: row.audio_url ?? envelope?.audio_url ?? "",
    seo_snapshot: row.seo_snapshot ?? envelope?.seo_snapshot ?? null,
    blocks,
    cleanContent,
  };
}
