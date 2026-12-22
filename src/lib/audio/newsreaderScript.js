// KEMUT NEWS — Broadcast Newsreader Script & Pronunciation Normalizer
// Mengubah teks/blok berita menjadi naskah audio yang natural, berjeda, dan mudah dilafalkan.

/**
 * Normalisasi teks berita Indonesia/Inggris agar dibaca natural oleh mesin suara (TTS),
 * tidak mengeja singkatan kaku atau melafalkan simbol secara harfiah.
 */
export function normalizeSpokenText(rawText, language = "id") {
  let text = String(rawText || "");
  if (!text.trim()) return "";

  const isEnglish = language === "en";

  // 1. Bersihkan Markdown, URL mentah, dan penanda sitasi
  text = text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/[^\s)]+/gi, isEnglish ? "link attached" : "tautan terlampir")
    .replace(/\[\d+\]/g, "")
    .replace(/[*_`~#>]+/g, " ")
    .replace(/[•▪◦●►▶✔✓✔]/g, ". ");

  // 2. Normalisasi tanda baca agar menjadi jeda intonasi alami
  text = text
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+-\s+/g, ", ")
    .replace(/\(([^()]{1,120})\)/g, ", $1,")
    .replace(/[“”„"]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s*&\s*/g, isEnglish ? " and " : " dan ");

  if (!isEnglish) {
    // 3. Penyesuaian pelafalan merek, istilah media, singkatan & angka bahasa Indonesia
    text = text
      .replace(/\bKEMUT\s*NEWS\b/gi, "Kemut News")
      .replace(/\bKEMUT\s*PRESS\b/gi, "Kemut Press")
      .replace(/\bKEMUT\b/gi, "Kemut")
      .replace(/\bJln?\.\s*/gi, "Jalan ")
      .replace(/\bNo\.\s*(?=\d)/gi, "Nomor ")
      .replace(/\bKab\.\s*/gi, "Kabupaten ")
      .replace(/\bKec\.\s*/gi, "Kecamatan ")
      .replace(/\bKel\.\s*/gi, "Kelurahan ")
      .replace(/\bProv\.\s*/gi, "Provinsi ")
      .replace(/\bTgl\.\s*/gi, "Tanggal ")
      .replace(/\bThn\.\s*/gi, "Tahun ")
      .replace(/\bHal\.\s*/gi, "Halaman ")
      .replace(/\bProf\.\s*/g, "Profesor ")
      .replace(/\bDr\.\s*/g, "Doktor ")
      .replace(/\bdr\.\s*/g, "dokter ")
      .replace(/\bHj\.\s*/g, "Hajah ")
      .replace(/\bdkk\b\.?/gi, "dan kawan-kawan")
      .replace(/\bdll\b\.?/gi, "dan lain-lain")
      .replace(/\bdsb\b\.?/gi, "dan sebagainya")
      .replace(/\bdst\b\.?/gi, "dan seterusnya")
      .replace(/\btsb\b\.?/gi, "tersebut")
      .replace(/\byth\b\.?/gi, "yang terhormat")
      .replace(/\bs\.d\.\s*/gi, "sampai dengan ")
      .replace(/\ba\.l\.\s*/gi, "antara lain ")
      .replace(/\bdan\/atau\b/gi, "dan atau")
      .replace(/([a-zA-Z]+)\/([a-zA-Z]+)/g, "$1 atau $2")
      // Format mata uang & persentase: Rp 150.000 -> 150.000 rupiah
      .replace(/\bRp\.?\s*([\d.,]+)(?:\s*(juta|miliar|triliun|ribu))?/gi, (_, num, unit) =>
        unit ? `${num} ${unit} rupiah` : `${num} rupiah`
      )
      .replace(/(\d+(?:[.,]\d+)?)\s*%/g, "$1 persen")
      // Rentang tahun/angka 2025-2026 -> 2025 hingga 2026
      .replace(/\b(\d{2,4})\s*[-–]\s*(\d{2,4})\b/g, "$1 hingga $2");
  } else {
    text = text
      .replace(/\bKEMUT\s*NEWS\b/gi, "Kemut News")
      .replace(/\bKEMUT\s*PRESS\b/gi, "Kemut Press")
      .replace(/(\d+(?:\.\d+)?)\s*%/g, "$1 percent")
      .replace(/\b(\d{2,4})\s*[-–]\s*(\d{2,4})\b/g, "$1 to $2");
  }

  // 4. Rapikan spasi dan tanda baca ganda
  text = text
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;:]){2,}/g, "$1")
    .replace(/\.{2,}/g, ".")
    .replace(/,\s*\./g, ".")
    .replace(/\s+/g, " ")
    .trim();

  return text;
}

/**
 * Pastikan segmen ditutup tanda baca akhir agar intonasi TTS turun alami.
 */
function ensureTerminalPunctuation(text) {
  const clean = String(text || "").trim();
  if (!clean) return "";
  if (/[.!?…]$/.test(clean)) return clean;
  return `${clean}.`;
}

/**
 * Memecah teks panjang menjadi klausa/kalimat natural (<= maxChars)
 * tanpa memotong di tengah kata dan menjaga jeda napas antar-kalimat vs antar-klausa.
 */
export function splitIntoNaturalPhrases(text, maxChars = 155) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  // Pecah berdasarkan batas kalimat terlebih dahulu
  const rawSentences = clean
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const phrases = [];

  for (const sentence of rawSentences) {
    if (sentence.length <= maxChars) {
      phrases.push({ text: ensureTerminalPunctuation(sentence), isSentenceEnd: true });
      continue;
    }

    // Jika kalimat panjang, pecah di jeda koma, titik koma, atau kata hubung alami
    const subParts = sentence
      .split(/(?<=[,;:])\s+|\s+(?=(?:namun|tetapi|sedangkan|sementara|sehingga|karena|melainkan|serta)\b)/i)
      .map((s) => s.trim())
      .filter(Boolean);

    let buffer = "";
    for (let i = 0; i < subParts.length; i += 1) {
      const part = subParts[i];
      const candidate = buffer ? `${buffer} ${part}` : part;

      if (candidate.length <= maxChars) {
        buffer = candidate;
      } else {
        if (buffer) {
          phrases.push({ text: buffer, isSentenceEnd: false });
          buffer = "";
        }
        if (part.length <= maxChars) {
          buffer = part;
        } else {
          // Pemotongan kata paling akhir jika satu klausa sangat panjang
          const words = part.split(/\s+/);
          let line = "";
          for (const w of words) {
            const nextLine = line ? `${line} ${w}` : w;
            if (nextLine.length > maxChars && line) {
              phrases.push({ text: line, isSentenceEnd: false });
              line = w;
            } else {
              line = nextLine;
            }
          }
          buffer = line;
        }
      }
    }

    if (buffer) {
      phrases.push({ text: ensureTerminalPunctuation(buffer), isSentenceEnd: true });
    }
  }

  return phrases;
}

const SEGMENT_STYLE = {
  intro: { rateFactor: 0.95, pitch: 1.02, pauseAfterMs: 420 },
  headline: { rateFactor: 0.92, pitch: 1.03, pauseAfterMs: 520 },
  subheadline: { rateFactor: 0.96, pitch: 1.0, pauseAfterMs: 400 },
  byline: { rateFactor: 0.96, pitch: 0.99, pauseAfterMs: 460 },
  heading: { rateFactor: 0.93, pitch: 1.03, pauseAfterMs: 420 },
  subheading: { rateFactor: 0.95, pitch: 1.02, pauseAfterMs: 360 },
  quote: { rateFactor: 0.93, pitch: 0.98, pauseAfterMs: 460 },
  callout: { rateFactor: 0.96, pitch: 1.0, pauseAfterMs: 400 },
  list_item: { rateFactor: 0.97, pitch: 1.0, pauseAfterMs: 300 },
  paragraph: { rateFactor: 0.97, pitch: 1.0, pauseAfterMs: 380 },
  outro: { rateFactor: 0.94, pitch: 0.99, pauseAfterMs: 0 },
};

function expandSegmentIntoUnits(kind, label, rawText, language) {
  const normalized = normalizeSpokenText(rawText, language);
  if (!normalized) return [];

  const style = SEGMENT_STYLE[kind] || SEGMENT_STYLE.paragraph;
  const phrases = splitIntoNaturalPhrases(normalized, 150);
  if (phrases.length === 0) return [];

  return phrases.map((phrase, idx) => {
    const isLastInSegment = idx === phrases.length - 1;
    return {
      kind,
      label,
      text: phrase.text,
      rateFactor: style.rateFactor,
      pitch: style.pitch,
      // Jeda antar-paragraf lebih lega daripada jeda antar-klausa dalam satu kalimat
      pauseAfterMs: isLastInSegment ? style.pauseAfterMs : phrase.isSentenceEnd ? 220 : 110,
    };
  });
}

/**
 * Mengonversi satu blok editorial KEMUT 2.0 menjadi segmen narasi audio yang alami.
 */
function blockToRawSegments(block, language = "id") {
  if (!block || block.settings?.visible === false) return [];
  const d = block.data || {};
  const isEn = language === "en";
  const out = [];

  const add = (kind, label, text) => {
    if (typeof text === "string" && text.trim()) {
      out.push({ kind, label, text: text.trim() });
    }
  };

  switch (block.type) {
    case "heading":
      add("heading", isEn ? "Section" : "Bagian", d.text);
      break;
    case "subheading":
      add("subheading", isEn ? "Subsection" : "Subbagian", d.text);
      break;
    case "paragraph":
      add("paragraph", isEn ? "Body" : "Isi Berita", d.text);
      break;
    case "pull_quote":
    case "interview_quote":
    case "quote": {
      const speaker = d.speaker ? `${d.speaker}` : "";
      const quoteText = d.quote || d.text || "";
      if (quoteText.trim()) {
        const prefix = speaker
          ? isEn
            ? `Quote from ${speaker}: `
            : `Kutipan dari ${speaker}: `
          : isEn
            ? "Quote: "
            : "Kutipan: ";
        add("quote", isEn ? "Quote" : "Kutipan", `${prefix}${quoteText}`);
      }
      break;
    }
    case "callout":
    case "editorial_note": {
      const heading = d.title ? `${ensureTerminalPunctuation(d.title)} ` : "";
      add("callout", isEn ? "Note" : "Catatan", `${heading}${d.text || d.body || d.summary || ""}`);
      break;
    }
    case "summary_box": {
      const title = d.title || (isEn ? "Summary" : "Ringkasan");
      add("heading", isEn ? "Summary" : "Ringkasan", title);
      if (d.summary || d.text) add("paragraph", isEn ? "Summary" : "Ringkasan", d.summary || d.text);
      break;
    }
    case "bullet_list":
    case "numbered_list":
    case "key_takeaways": {
      if (d.title) add("subheading", isEn ? "Highlights" : "Poin Penting", d.title);
      if (Array.isArray(d.items)) {
        d.items.forEach((item, idx) => {
          const itemText = typeof item === "string" ? item : item?.title || item?.description || "";
          if (itemText.trim()) {
            const prefix = block.type === "numbered_list" ? `${idx + 1}. ` : "";
            add("list_item", isEn ? "Key Point" : "Poin Penting", `${prefix}${itemText}`);
          }
        });
      }
      break;
    }
    case "fact_box":
    case "technical_spec": {
      if (d.title) add("subheading", isEn ? "Facts" : "Data Fakta", d.title);
      const pairs = d.facts || d.specs || [];
      pairs.forEach((p) => {
        const k = p?.label || p?.key;
        const v = p?.value;
        if (k && v) add("list_item", isEn ? "Facts" : "Data Fakta", `${k}: ${v}`);
      });
      break;
    }
    case "fact_check": {
      if (d.claim) {
        add("quote", isEn ? "Fact Check" : "Cek Fakta", `${isEn ? "Claim: " : "Klaim: "}${d.claim}`);
      }
      if (d.explanation || d.summary) {
        add("paragraph", isEn ? "Verification" : "Verifikasi", d.explanation || d.summary);
      }
      break;
    }
    case "feature_list": {
      if (d.title) add("subheading", d.title, d.title);
      (d.items || []).forEach((it) => {
        const t = [it?.title, it?.description].filter(Boolean).join(". ");
        if (t) add("list_item", isEn ? "Details" : "Rincian", t);
      });
      break;
    }
    case "timeline": {
      if (d.title) add("subheading", isEn ? "Timeline" : "Kronologi", d.title);
      (d.events || []).forEach((ev) => {
        const t = [ev?.date, ev?.title, ev?.description].filter(Boolean).join(". ");
        if (t) add("list_item", isEn ? "Timeline" : "Kronologi", t);
      });
      break;
    }
    case "faq": {
      if (d.title) add("subheading", "FAQ", d.title);
      const qaList = d.qa || d.items || [];
      qaList.forEach((q) => {
        if (q?.question) add("subheading", "Tanya Jawab", q.question);
        if (q?.answer) add("paragraph", "Tanya Jawab", q.answer);
      });
      break;
    }
    case "read_more":
    case "divider":
    case "audio_embed":
    case "related_articles":
    case "map_location":
      // Abaikan elemen navigasi/pemisah visual agar narasi mengalir mulus
      break;
    default: {
      if (d.title) add("subheading", isEn ? "Section" : "Bagian", d.title);
      if (d.text || d.body || d.summary) {
        add("paragraph", isEn ? "Body" : "Isi Berita", d.text || d.body || d.summary);
      }
      break;
    }
  }

  return out;
}

/**
 * Mengonversi konten Markdown lama menjadi segmen berita berstruktur (heading, kutipan, list, paragraf).
 */
function markdownToRawSegments(markdown, language = "id") {
  const isEn = language === "en";
  const lines = String(markdown || "").split(/\r?\n/);
  const segments = [];
  let paragraphBuf = [];

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return;
    const joined = paragraphBuf.join(" ").trim();
    if (joined) {
      segments.push({ kind: "paragraph", label: isEn ? "Body" : "Isi Berita", text: joined });
    }
    paragraphBuf = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      continue;
    }
    if (/^[-*_]{3,}$/.test(line) || /^!\[/.test(line)) {
      flushParagraph();
      continue;
    }
    const h2 = line.match(/^#{1,2}\s+(.+)/);
    if (h2) {
      flushParagraph();
      segments.push({ kind: "heading", label: isEn ? "Section" : "Bagian", text: h2[1] });
      continue;
    }
    const h3 = line.match(/^#{3,6}\s+(.+)/);
    if (h3) {
      flushParagraph();
      segments.push({ kind: "subheading", label: isEn ? "Subsection" : "Subbagian", text: h3[1] });
      continue;
    }
    const bq = line.match(/^>\s*(.+)/);
    if (bq) {
      flushParagraph();
      segments.push({ kind: "quote", label: isEn ? "Quote" : "Kutipan", text: bq[1] });
      continue;
    }
    const li = line.match(/^(?:[-*+]|\d+\.)\s+(.+)/);
    if (li) {
      flushParagraph();
      segments.push({ kind: "list_item", label: isEn ? "Key Point" : "Poin Penting", text: li[1] });
      continue;
    }
    paragraphBuf.push(line);
  }
  flushParagraph();
  return segments;
}

/**
 * Membangun naskah audio jurnalistik lengkap dengan intro, judul, subjudul,
 * penulis, isi terstruktur, hingga penutup yang natural.
 */
export function buildNewsreaderScript({
  title = "",
  subheadline = "",
  categoryName = "",
  authorName = "",
  blocks = [],
  content = "",
  spokenText = "",
  language = "id",
} = {}) {
  const lang = language === "en" ? "en" : "id";
  const isEn = lang === "en";
  const rawUnits = [];

  // 1. Pembuka siaran ringkas
  if (categoryName) {
    rawUnits.push({
      kind: "intro",
      label: isEn ? "Opening" : "Pembuka",
      text: isEn
        ? `KEMUT News report, from the ${categoryName} desk.`
        : `Laporan berita KEMUT News, dari kanal ${categoryName}.`,
    });
  } else {
    rawUnits.push({
      kind: "intro",
      label: isEn ? "Opening" : "Pembuka",
      text: isEn ? "KEMUT News report." : "Laporan berita KEMUT News.",
    });
  }

  // 2. Judul & subjudul
  if (String(title).trim()) {
    rawUnits.push({
      kind: "headline",
      label: isEn ? "Headline" : "Judul Berita",
      text: title,
    });
  }
  if (String(subheadline).trim()) {
    rawUnits.push({
      kind: "subheadline",
      label: isEn ? "Lead" : "Teras Berita",
      text: subheadline,
    });
  }
  if (String(authorName).trim()) {
    rawUnits.push({
      kind: "byline",
      label: isEn ? "Reporter" : "Penulis",
      text: isEn ? `Written by ${authorName}.` : `Ditulis oleh ${authorName}.`,
    });
  }

  // 3. Isi terstruktur (prioritaskan blok editorial 2.0, lalu markdown, lalu plain spokenText)
  const visibleBlocks = Array.isArray(blocks)
    ? blocks.filter((b) => b?.settings?.visible !== false)
    : [];

  if (visibleBlocks.length > 0) {
    for (const block of visibleBlocks) {
      rawUnits.push(...blockToRawSegments(block, lang));
    }
  } else if (String(content).trim()) {
    rawUnits.push(...markdownToRawSegments(content, lang));
  } else if (String(spokenText).trim()) {
    rawUnits.push({
      kind: "paragraph",
      label: isEn ? "Body" : "Isi Berita",
      text: spokenText,
    });
  }

  // 4. Penutup hangat profesional
  if (rawUnits.length > 2) {
    rawUnits.push({
      kind: "outro",
      label: isEn ? "Closing" : "Penutup",
      text: isEn
        ? "That concludes this report from KEMUT News. Thank you for listening."
        : "Demikian laporan dari redaksi KEMUT News. Terima kasih telah menyimak.",
    });
  }

  const units = [];
  for (const item of rawUnits) {
    units.push(...expandSegmentIntoUnits(item.kind, item.label, item.text, lang));
  }
  return units;
}
