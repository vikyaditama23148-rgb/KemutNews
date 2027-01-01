// D. Template Registry & Modern Editorial Design System Tokens for KEMUT PRESS

export const PAPER_SIZES = {
  A4: {
    id: "A4",
    label: "A4 (210 × 297 mm)",
    mm: { width: 210, height: 297 },
    pt: { width: 595.28, height: 841.89 },
    // Virtual 96-DPI editorial canvas coordinates
    px: { width: 794, height: 1123 },
  },
  A3: {
    id: "A3",
    label: "A3 Broadsheet (297 × 420 mm)",
    mm: { width: 297, height: 420 },
    pt: { width: 841.89, height: 1190.55 },
    px: { width: 1123, height: 1587 },
  },
};

export function getPaperDimensions(paperSize = "A4", orientation = "portrait") {
  const base = PAPER_SIZES[paperSize] || PAPER_SIZES.A4;
  if (orientation === "landscape") {
    return {
      id: base.id,
      orientation: "landscape",
      mm: { width: base.mm.height, height: base.mm.width },
      pt: { width: base.pt.height, height: base.pt.width },
      px: { width: base.px.height, height: base.px.width },
    };
  }
  return {
    id: base.id,
    orientation: "portrait",
    mm: { ...base.mm },
    pt: { ...base.pt },
    px: { ...base.px },
  };
}

export const EDITORIAL_PALETTE = {
  paperBg: "#fcfbf7",
  paperTint: "#f4f1ea",
  ink: "#141b2b",
  inkMuted: "#475569",
  inkSubtle: "#64748b",
  accentCrimson: "#93000b",
  accentCrimsonBright: "#b91c1c",
  accentGold: "#9b4500",
  ruleDark: "#141b2b",
  ruleLight: "#d8d3c8",
};

export const PRESS_THEMES = [
  {
    id: "classic_broadsheet",
    label: "Klasik Modern",
    description: "Kertas berita hangat ala koran nasional dengan aksen marun KEMUT.",
    swatchBg: "#fcfbf7",
    swatchAccent: "#93000b",
    palette: {
      paperBg: "#fcfbf7",
      paperTint: "#f3efe6",
      ink: "#111827",
      inkMuted: "#475569",
      inkSubtle: "#64748b",
      accentCrimson: "#93000b",
      accentSoft: "#fdecec",
      ruleDark: "#111827",
      ruleLight: "#d9d4c7",
    },
  },
  {
    id: "swiss_cobalt",
    label: "Swiss Editorial",
    description: "Putih galeri bersih bernuansa koran digital modern Eropa & Guardian/NYT.",
    swatchBg: "#f8fafc",
    swatchAccent: "#1d4ed8",
    palette: {
      paperBg: "#f8fafc",
      paperTint: "#eef2f6",
      ink: "#0f172a",
      inkMuted: "#334155",
      inkSubtle: "#64748b",
      accentCrimson: "#1d4ed8",
      accentSoft: "#dbeafe",
      ruleDark: "#0f172a",
      ruleLight: "#cbd5e1",
    },
  },
  {
    id: "heritage_warm",
    label: "Arsip Nusantara",
    description: "Kertas gading lembut dengan tipografi tinta gelap dan aksen terakota.",
    swatchBg: "#faf6ed",
    swatchAccent: "#9a3412",
    palette: {
      paperBg: "#faf6ed",
      paperTint: "#f2eadb",
      ink: "#1c1917",
      inkMuted: "#57534e",
      inkSubtle: "#78716c",
      accentCrimson: "#9a3412",
      accentSoft: "#ffedd5",
      ruleDark: "#1c1917",
      ruleLight: "#d6cfc2",
    },
  },
];

export function getPressTheme(themeId) {
  return PRESS_THEMES.find((t) => t.id === themeId) || PRESS_THEMES[0];
}

export const SOCIAL_POST_STYLES = [
  {
    id: "editorial_glass",
    label: "Headline Immersive",
    badge: "Paling Populer",
    description: "Foto penuh dengan gradasi sinematik gelap, glass badge, dan tipografi headline tebal.",
    previewColors: ["#0b1120", "#dc2626", "#f8fafc"],
  },
  {
    id: "broadsheet_zine",
    label: "Koran Modern Swiss",
    badge: "Khas Pers",
    description: "Gaya halaman depan koran kekinian: kertas hangat, hairline grid, dan bingkai foto rapi.",
    previewColors: ["#faf7f0", "#93000b", "#111827"],
  },
  {
    id: "crimson_bold",
    label: "Breaking Statement",
    badge: "Sorotan Cepat",
    description: "Kontras tajam bernuansa redaksi malam dengan aksen marun menyala & kisi modern.",
    previewColors: ["#0f172a", "#ef4444", "#fca5a5"],
  },
  {
    id: "clean_magazine",
    label: "Majalah & Feature",
    badge: "Estetik Bersih",
    description: "Ruang putih lapang ala majalah digital, kartu mengambang lembut, dan label waktu baca.",
    previewColors: ["#ffffff", "#1e293b", "#be123c"],
  },
];

export function getSocialStyleMeta(styleId) {
  return SOCIAL_POST_STYLES.find((s) => s.id === styleId) || SOCIAL_POST_STYLES[0];
}

export const TYPOGRAPHY_TOKENS = {
  masthead: { family: "serif", weight: 900, letterSpacing: 0.08 },
  mainHeadline: { family: "serif", weight: 900, lineHeight: 1.12 },
  secondaryHeadline: { family: "serif", weight: 800, lineHeight: 1.18 },
  articleHeadline: { family: "serif", weight: 800, lineHeight: 1.2 },
  subheadline: { family: "sans", weight: 600, lineHeight: 1.38 },
  body: { family: "serif", weight: 400, sizePx: 12.2, lineHeight: 1.56 },
  pullQuote: { family: "serif", weight: 700, style: "italic", lineHeight: 1.42 },
  caption: { family: "sans", weight: 500, sizePx: 9.5, lineHeight: 1.35 },
  author: { family: "sans", weight: 700, sizePx: 10, lineHeight: 1.3 },
  meta: { family: "sans", weight: 700, sizePx: 9, lineHeight: 1.25 },
  footer: { family: "sans", weight: 600, sizePx: 9, lineHeight: 1.2 },
};

export const LAYOUT_ARCHETYPES = [
  {
    id: "auto",
    name: "Otomatis (Adaptif)",
    shortLabel: "Auto Adaptif",
    description: "Analisis konten otomatis memilih komposisi terbaik berdasarkan panjang berita, foto, kutipan, dan headline.",
    defaultColumns: null,
  },
  {
    id: "hero_front_page",
    name: "Hero Front Page",
    shortLabel: "Hero Halaman Muka",
    description: "Headline utama dominan dengan foto unggulan besar dan metadata editorial bergaya halaman depan koran nasional.",
    defaultColumns: 3,
  },
  {
    id: "multi_column",
    name: "Multi-Column Layout",
    shortLabel: "Multi-Kolom Koran",
    description: "Tata letak berita standar dalam 2–3 kolom seimbang dengan garis pemisah tipis dan tipografi cetak yang rapi.",
    defaultColumns: 3,
  },
  {
    id: "feature_editorial",
    name: "Feature Editorial",
    shortLabel: "Feature & Profil",
    description: "Dirancang untuk liputan mendalam, profil tokoh, atau kisah inspiratif dengan pull quote menonjol dan ritme lega.",
    defaultColumns: 2,
  },
  {
    id: "photo_editorial",
    name: "Photo Editorial",
    shortLabel: "Fotojurnalistik",
    description: "Komposisi visual dominan dengan grid dokumentasi foto dan keterangan berpasangan di samping teks berita.",
    defaultColumns: 2,
  },
  {
    id: "compact_news",
    name: "Compact News Layout",
    shortLabel: "Berita Ringkas",
    description: "Tata letak ringkas dan efisien untuk kabar singkat tanpa ruang kosong berlebihan atau pemanjangan buatan.",
    defaultColumns: 2,
  },
];

export const SYSTEM_TEMPLATES = [
  {
    key: "modern_editorial",
    name: "KEMUT Modern Editorial",
    description: "Identitas utama KEMUT PRESS: masthead tegas, garis tipis elegan, aksen merah marun, dan kolom seimbang.",
    archetype: "auto",
    config: {
      columns: 0, // 0 = auto
      fontScale: 1,
      headlineScale: 1,
      marginsMm: 14,
      showDropCap: true,
      showPullQuotes: true,
      showSecondaryImages: true,
      showBleedMarks: false,
    },
    is_system: true,
  },
  {
    key: "broadsheet_front",
    name: "Broadsheet Halaman Utama",
    description: "Gaya halaman depan surat kabar untuk berita utama atau edisi gabungan bernilai berita tinggi.",
    archetype: "hero_front_page",
    config: {
      columns: 3,
      fontScale: 1,
      headlineScale: 1.08,
      marginsMm: 13,
      showDropCap: true,
      showPullQuotes: true,
      showSecondaryImages: true,
      showBleedMarks: false,
    },
    is_system: true,
  },
  {
    key: "feature_magazine",
    name: "Wacana & Feature Mendalam",
    description: "Tata letak 2 kolom lega untuk tulisan panjang, esai opini, atau profil tokoh penggerak KEMUT.",
    archetype: "feature_editorial",
    config: {
      columns: 2,
      fontScale: 1.04,
      headlineScale: 1.02,
      marginsMm: 16,
      showDropCap: true,
      showPullQuotes: true,
      showSecondaryImages: true,
      showBleedMarks: false,
    },
    is_system: true,
  },
  {
    key: "photo_chronicle",
    name: "Kronik Foto & Kegiatan",
    description: "Mengutamakan foto-foto liputan lapangan lengkap dengan kredit fotografer dan narasi ringkas.",
    archetype: "photo_editorial",
    config: {
      columns: 2,
      fontScale: 0.98,
      headlineScale: 1,
      marginsMm: 14,
      showDropCap: false,
      showPullQuotes: true,
      showSecondaryImages: true,
      showBleedMarks: false,
    },
    is_system: true,
  },
  {
    key: "compact_digest",
    name: "Buletin Ringkas 1 Halaman",
    description: "Ideal untuk kabar cepat, pengumuman kegiatan, atau siaran komunitas 1 halaman padat.",
    archetype: "compact_news",
    config: {
      columns: 2,
      fontScale: 0.96,
      headlineScale: 0.95,
      marginsMm: 14,
      showDropCap: false,
      showPullQuotes: true,
      showSecondaryImages: false,
      showBleedMarks: false,
    },
    is_system: true,
  },
];

export const DEFAULT_PRESS_SETTINGS = {
  mastheadTitle: "KEMUT PRESS",
  mastheadTagline: "Edisi Surat Kabar Digital & Cetak · Lembaga Pers Independen KEMUT",
  publisherCity: "Pamekasan — Indonesia",
  websiteUrl: "kemut-news.vercel.app",
  defaultPaperSize: "A4",
  defaultOrientation: "portrait",
  defaultMarginsMm: 14,
  defaultShowBleedMarks: false,
  footerNote: "KEMUTNEWS — Merawat Cerita, Mengabarkan Fakta & Kebersamaan",
};

export const SOCIAL_EXPORT_PRESETS = [
  {
    id: "ig_feed",
    label: "Instagram Feed (4:5)",
    width: 1080,
    height: 1350,
    formatLabel: "PNG · 1080×1350 px",
  },
  {
    id: "ig_square",
    label: "Instagram Square (1:1)",
    width: 1080,
    height: 1080,
    formatLabel: "PNG · 1080×1080 px",
  },
  {
    id: "ig_story",
    label: "IG Story / WhatsApp Status (9:16)",
    width: 1080,
    height: 1920,
    formatLabel: "PNG · 1080×1920 px",
  },
  {
    id: "fb_landscape",
    label: "Facebook Landscape",
    width: 1200,
    height: 630,
    formatLabel: "PNG · 1200×630 px",
  },
  {
    id: "fb_portrait",
    label: "Facebook Portrait",
    width: 1080,
    height: 1350,
    formatLabel: "PNG · 1080×1350 px",
  },
];

export function getArchetypeMeta(id) {
  return LAYOUT_ARCHETYPES.find((a) => a.id === id) || LAYOUT_ARCHETYPES[0];
}

export function getTemplateByKey(key, customTemplates = []) {
  const merged = [...SYSTEM_TEMPLATES, ...(customTemplates || [])];
  return merged.find((t) => t.key === key) || SYSTEM_TEMPLATES[0];
}
