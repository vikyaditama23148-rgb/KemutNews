/**
 * Internal Linking Intelligence untuk KEMUTNEWS 2.0.
 * Memberikan rekomendasi tautan internal yang relevan secara semantik berdasarkan
 * kesamaan fokus kata kunci, topik, entitas, tag, kategori, dan token judul/isi.
 * Editor selalu meninjau sebelum memasukkan tautan ke artikel.
 */

const STOP_WORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "pada", "untuk", "dengan", "atau", "ini", "itu",
  "dalam", "adalah", "akan", "oleh", "sebagai", "tersebut", "juga", "telah", "dapat",
  "tidak", "bisa", "bagi", "saat", "secara", "masih", "sudah", "lebih", "para", "agar",
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "have",
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function suggestInternalLinks(draft = {}, candidates = [], limit = 6) {
  const currentSlug = String(draft.currentSlug || "").trim();
  const focusKw = String(draft.focusKeyword || "").trim().toLowerCase();
  const draftCategory = String(draft.categorySlug || "").trim().toLowerCase();
  const draftTopics = new Set((draft.topicSlugs || []).map((s) => String(s).toLowerCase()));
  const draftEntities = new Set((draft.entitySlugs || []).map((s) => String(s).toLowerCase()));
  const draftTags = new Set((draft.tags || []).map((t) => String(t).toLowerCase()));

  const draftTokens = new Set([
    ...tokenize(draft.title),
    ...tokenize(draft.excerpt),
    ...tokenize(focusKw),
  ]);

  const scored = [];

  for (const item of candidates || []) {
    if (!item || !item.slug || item.slug === currentSlug) continue;

    let score = 0;
    const reasons = [];

    const itemTopics = (item.topic_slugs || []).map((s) => String(s).toLowerCase());
    const sharedTopics = itemTopics.filter((t) => draftTopics.has(t));
    if (sharedTopics.length > 0) {
      score += sharedTopics.length * 12;
      reasons.push(`Topik sama (${sharedTopics[0]})`);
    }

    const itemEntities = (item.entity_slugs || []).map((s) => String(s).toLowerCase());
    const sharedEntities = itemEntities.filter((e) => draftEntities.has(e));
    if (sharedEntities.length > 0) {
      score += sharedEntities.length * 11;
      reasons.push(`Entitas terkait (${sharedEntities[0]})`);
    }

    const itemTags = (item.tags || []).map((t) => String(t).toLowerCase());
    const sharedTags = itemTags.filter((t) => draftTags.has(t));
    if (sharedTags.length > 0) {
      score += sharedTags.length * 6;
      reasons.push(`Tag cocok (${sharedTags[0]})`);
    }

    if (draftCategory && item.category?.slug?.toLowerCase() === draftCategory) {
      score += 5;
      reasons.push(`Kategori ${item.category.name}`);
    }

    const itemText = `${item.title || ""} ${item.excerpt || ""}`.toLowerCase();
    if (focusKw && itemText.includes(focusKw)) {
      score += 14;
      reasons.push(`Memuat kata kunci "${draft.focusKeyword}"`);
    }

    const itemTokens = new Set([...tokenize(item.title), ...tokenize(item.excerpt)]);
    let overlapCount = 0;
    for (const tok of draftTokens) {
      if (itemTokens.has(tok)) overlapCount += 1;
    }
    if (overlapCount >= 2) {
      score += overlapCount * 3;
      if (reasons.length === 0) reasons.push(`${overlapCount} kata kunci topik serumpun`);
    }

    if (score >= 5) {
      scored.push({
        slug: item.slug,
        title: item.title,
        excerpt: item.excerpt,
        category: item.category?.name || "",
        published_at: item.published_at,
        score,
        reason: reasons.slice(0, 2).join(" · "),
        anchorSuggestion: item.title,
        url: `/artikel/${item.slug}`,
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
