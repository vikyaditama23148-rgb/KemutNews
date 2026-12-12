// KEMUT NEWS 2.0 — Block Schema, Registry & Validation

export const BLOCK_SCHEMA_VERSION = 1;

export const BLOCK_CATEGORIES = [
  { id: "basic", label: "Konten Dasar", description: "Paragraf, judul, daftar, callout" },
  { id: "media", label: "Media & Visual", description: "Foto, galeri, perbandingan, video, audio, dokumen" },
  { id: "structured", label: "Informasi Terstruktur", description: "Sorotan, tabel, spesifikasi, timeline, statistik" },
  { id: "visual_data", label: "Data & Diagram", description: "Grafik batang, garis, pai, alur proses, arsitektur" },
  { id: "journalism", label: "Jurnalisme", description: "Kutipan, wawancara, sumber, cek fakta, kronologi" },
  { id: "interactive", label: "Interaktif", description: "Peta lokasi, detail lipat, FAQ, artikel terkait, embed" },
  { id: "editorial", label: "Editorial", description: "Ringkasan, catatan redaksi, keterbukaan, riwayat" },
];

export const BLOCK_DEFINITIONS = {
  // A. BASIC CONTENT BLOCKS
  paragraph: {
    type: "paragraph",
    category: "basic",
    label: "Paragraf",
    description: "Narasi paragraf jurnalistik.",
    defaultData: () => ({ text: "", lead: false }),
    validate: (data) => (data?.text?.trim() ? [] : ["Teks paragraf masih kosong."]),
  },
  heading: {
    type: "heading",
    category: "basic",
    label: "Heading (H2)",
    description: "Judul bagian utama yang masuk Daftar Isi.",
    defaultData: () => ({ text: "Judul Bagian Baru" }),
    validate: (data) => (data?.text?.trim() ? [] : ["Judul bagian wajib diisi."]),
  },
  subheading: {
    type: "subheading",
    category: "basic",
    label: "Subheading (H3)",
    description: "Sub-judul turunan di bawah bagian utama.",
    defaultData: () => ({ text: "Sub-judul Bagian" }),
    validate: (data) => (data?.text?.trim() ? [] : ["Sub-judul wajib diisi."]),
  },
  bullet_list: {
    type: "bullet_list",
    category: "basic",
    label: "Daftar Poin",
    description: "Poin-poin informasi ringkas.",
    defaultData: () => ({ title: "", items: ["Poin informasi pertama", "Poin informasi kedua"] }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => String(i).trim())
        ? []
        : ["Minimal satu poin harus diisi."],
  },
  numbered_list: {
    type: "numbered_list",
    category: "basic",
    label: "Daftar Bernomor",
    description: "Langkah atau urutan bernomor.",
    defaultData: () => ({ title: "", items: ["Langkah pertama", "Langkah kedua"] }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => String(i).trim())
        ? []
        : ["Minimal satu item bernomor harus diisi."],
  },
  divider: {
    type: "divider",
    category: "basic",
    label: "Pemisah (Divider)",
    description: "Garis pemisah antar bagian artikel.",
    defaultData: () => ({ label: "" }),
    validate: () => [],
  },
  callout: {
    type: "callout",
    category: "basic",
    label: "Callout Info",
    description: "Kotak penekanan konteks atau catatan penting.",
    defaultData: () => ({ title: "Konteks Penting", text: "", tone: "info" }),
    validate: (data) => (data?.text?.trim() ? [] : ["Isi callout belum diisi."]),
  },
  read_more: {
    type: "read_more",
    category: "basic",
    label: "Baca Juga",
    description: "Tautan sisipan ke artikel terkait di tengah berita.",
    defaultData: () => ({ label: "Baca Juga", title: "", url: "/kategori/kabar-kemut" }),
    validate: (data) => (data?.title?.trim() && data?.url?.trim() ? [] : ["Judul dan URL tautan wajib diisi."]),
  },

  // B. MEDIA BLOCKS
  single_image: {
    type: "single_image",
    category: "media",
    label: "Gambar Tunggal",
    description: "Foto pendukung dengan caption, kredit, rasio, dan perataan.",
    defaultData: () => ({
      url: "",
      alt: "",
      caption: "",
      credit: "",
      align: "center",
      ratio: "auto",
      size: "full",
    }),
    validate: (data) => (data?.url?.trim() ? [] : ["URL atau unggahan gambar belum diisi."]),
  },
  image_gallery: {
    type: "image_gallery",
    category: "media",
    label: "Galeri Foto",
    description: "Kumpulan foto liputan dalam grid responsif.",
    defaultData: () => ({
      title: "Dokumentasi Lapangan",
      columns: 2,
      images: [{ url: "", alt: "", caption: "", credit: "" }],
    }),
    validate: (data) =>
      Array.isArray(data?.images) && data.images.some((img) => img?.url?.trim())
        ? []
        : ["Galeri minimal membutuhkan satu gambar."],
  },
  image_comparison: {
    type: "image_comparison",
    category: "media",
    label: "Perbandingan Gambar",
    description: "Slider interaktif sebelum dan sesudah.",
    defaultData: () => ({
      title: "Perbandingan Kondisi",
      beforeUrl: "",
      beforeLabel: "Sebelum",
      afterUrl: "",
      afterLabel: "Sesudah",
      caption: "",
    }),
    validate: (data) =>
      data?.beforeUrl?.trim() && data?.afterUrl?.trim()
        ? []
        : ["Gambar Sebelum dan Sesudah wajib diisi."],
  },
  video_embed: {
    type: "video_embed",
    category: "media",
    label: "Embed Video",
    description: "Video YouTube atau tautan video MP4.",
    defaultData: () => ({ title: "", url: "", caption: "" }),
    validate: (data) => (data?.url?.trim() ? [] : ["URL video wajib diisi."]),
  },
  audio_embed: {
    type: "audio_embed",
    category: "media",
    label: "Embed Audio",
    description: "Rekaman wawancara atau podcast MP3/OGG.",
    defaultData: () => ({ title: "Rekaman Wawancara", url: "", caption: "" }),
    validate: (data) => (data?.url?.trim() ? [] : ["URL file audio wajib diisi."]),
  },
  document_embed: {
    type: "document_embed",
    category: "media",
    label: "Dokumen Pendukung",
    description: "Kartu lampiran PDF atau dokumen resmi.",
    defaultData: () => ({ title: "Dokumen Resmi", url: "", source: "", summary: "" }),
    validate: (data) => (data?.title?.trim() && data?.url?.trim() ? [] : ["Judul dan URL dokumen wajib diisi."]),
  },

  // C. STRUCTURED INFORMATION BLOCKS
  key_takeaways: {
    type: "key_takeaways",
    category: "structured",
    label: "Key Takeaways",
    description: "Intisari berita dalam poin terstruktur.",
    defaultData: () => ({
      title: "Sorotan Utama",
      items: ["Poin inti pertama", "Poin inti kedua", "Poin inti ketiga"],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => String(i).trim())
        ? []
        : ["Minimal satu sorotan utama harus diisi."],
  },
  fact_box: {
    type: "fact_box",
    category: "structured",
    label: "Fact Box",
    description: "Kotak fakta singkat berpasangan label-nilai.",
    defaultData: () => ({
      title: "Fakta Singkat",
      facts: [
        { label: "Lokasi", value: "" },
        { label: "Waktu", value: "" },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.facts) && data.facts.some((f) => f?.label?.trim() && f?.value?.trim())
        ? []
        : ["Minimal satu pasang fakta harus diisi."],
  },
  data_table: {
    type: "data_table",
    category: "structured",
    label: "Tabel Data",
    description: "Tabel responsif untuk teknologi, matriks, atau data.",
    defaultData: () => ({
      title: "Tabel Ringkasan",
      headers: ["Komponen", "Keterangan"],
      rows: [
        ["Item 1", "Penjelasan 1"],
        ["Item 2", "Penjelasan 2"],
      ],
      caption: "",
      hasHeader: true,
    }),
    validate: (data) =>
      Array.isArray(data?.headers) && data.headers.length > 0 && Array.isArray(data?.rows) && data.rows.length > 0
        ? []
        : ["Tabel minimal memiliki satu kolom dan satu baris."],
  },
  feature_list: {
    type: "feature_list",
    category: "structured",
    label: "Daftar Fitur / Poin Kartu",
    description: "Grid kartu komponen, fitur, atau program.",
    defaultData: () => ({
      title: "Fitur & Kemampuan Utama",
      columns: 2,
      items: [
        { title: "Komponen Pertama", description: "Deskripsi ringkas kemampuan atau program." },
        { title: "Komponen Kedua", description: "Deskripsi ringkas kemampuan atau program." },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => i?.title?.trim())
        ? []
        : ["Minimal satu item fitur harus diisi."],
  },
  technical_spec: {
    type: "technical_spec",
    category: "structured",
    label: "Spesifikasi Teknis",
    description: "Daftar spesifikasi sistem atau detail teknis.",
    defaultData: () => ({
      title: "Spesifikasi Teknis",
      specs: [
        { key: "Arsitektur", value: "" },
        { key: "Integrasi", value: "" },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.specs) && data.specs.some((s) => s?.key?.trim() && s?.value?.trim())
        ? []
        : ["Minimal satu spesifikasi harus diisi."],
  },
  pros_cons: {
    type: "pros_cons",
    category: "structured",
    label: "Kelebihan & Tantangan",
    description: "Perbandingan dua sisi secara berimbang.",
    defaultData: () => ({
      title: "Keunggulan & Tantangan",
      prosTitle: "Peluang / Keunggulan",
      pros: ["Poin keunggulan pertama"],
      consTitle: "Tantangan / Catatan",
      cons: ["Poin tantangan pertama"],
    }),
    validate: (data) =>
      (data?.pros?.some((p) => String(p).trim()) || data?.cons?.some((c) => String(c).trim()))
        ? []
        : ["Isi minimal satu keunggulan atau tantangan."],
  },
  timeline: {
    type: "timeline",
    category: "structured",
    label: "Timeline / Tahapan",
    description: "Urutan fase perkembangan atau agenda.",
    defaultData: () => ({
      title: "Tahapan & Lini Masa",
      events: [
        { date: "Tahap 1", title: "Inisiasi", description: "Penjelasan singkat tahap ini." },
        { date: "Tahap 2", title: "Implementasi", description: "Penjelasan singkat tahap ini." },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.events) && data.events.some((e) => e?.title?.trim())
        ? []
        : ["Minimal satu tahapan timeline harus diisi."],
  },
  statistics: {
    type: "statistics",
    category: "structured",
    label: "Angka & Statistik",
    description: "Sorotan metrik kunci terverifikasi.",
    defaultData: () => ({
      title: "Data Kunci",
      source: "",
      items: [
        { value: "0", label: "Metrik 1", note: "" },
        { value: "0", label: "Metrik 2", note: "" },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((s) => String(s?.value).trim() && s?.label?.trim())
        ? []
        : ["Minimal satu item statistik harus diisi."],
  },

  // D. VISUAL DATA BLOCKS
  bar_chart: {
    type: "bar_chart",
    category: "visual_data",
    label: "Grafik Batang",
    description: "Visualisasi perbandingan angka berbasis SVG responsif.",
    defaultData: () => ({
      title: "Perbandingan Data",
      unit: "",
      source: "",
      items: [
        { label: "Kategori A", value: 40 },
        { label: "Kategori B", value: 75 },
        { label: "Kategori C", value: 55 },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.length > 0
        ? []
        : ["Grafik membutuhkan minimal satu data."],
  },
  line_chart: {
    type: "line_chart",
    category: "visual_data",
    label: "Grafik Garis (Tren)",
    description: "Visualisasi tren data dari waktu ke waktu.",
    defaultData: () => ({
      title: "Tren Perkembangan",
      unit: "",
      source: "",
      items: [
        { label: "Jan", value: 20 },
        { label: "Feb", value: 35 },
        { label: "Mar", value: 52 },
        { label: "Apr", value: 68 },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.length >= 2
        ? []
        : ["Grafik garis membutuhkan minimal 2 titik data."],
  },
  pie_chart: {
    type: "pie_chart",
    category: "visual_data",
    label: "Grafik Proporsi (Donut)",
    description: "Komposisi persentase dalam diagram lingkaran.",
    defaultData: () => ({
      title: "Proporsi Data",
      source: "",
      items: [
        { label: "Segmen A", value: 50 },
        { label: "Segmen B", value: 30 },
        { label: "Segmen C", value: 20 },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => Number(i?.value) > 0)
        ? []
        : ["Grafik proporsi membutuhkan nilai positif."],
  },
  infographic: {
    type: "infographic",
    category: "visual_data",
    label: "Infografik Ringkas",
    description: "Panel visual terstruktur dengan poin sorotan dan sumber.",
    defaultData: () => ({
      title: "Infografik Inti",
      subtitle: "Ringkasan visual berbasis data",
      highlights: [
        { metric: "100%", label: "Indikator Pertama", detail: "Keterangan singkat" },
        { metric: "24 Jam", label: "Indikator Kedua", detail: "Keterangan singkat" },
      ],
      source: "",
    }),
    validate: (data) =>
      Array.isArray(data?.highlights) && data.highlights.length > 0
        ? []
        : ["Infografik membutuhkan minimal satu sorotan."],
  },
  process_flow: {
    type: "process_flow",
    category: "visual_data",
    label: "Alur Proses",
    description: "Diagram langkah demi langkah dari hulu ke hilir.",
    defaultData: () => ({
      title: "Alur Kerja Sistem",
      steps: [
        { step: "1", title: "Input Data", description: "Pengumpulan informasi awal." },
        { step: "2", title: "Pemrosesan", description: "Analisis dan verifikasi." },
        { step: "3", title: "Output & Aksi", description: "Penyampaian hasil." },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.steps) && data.steps.some((s) => s?.title?.trim())
        ? []
        : ["Alur proses membutuhkan minimal satu langkah."],
  },
  architecture_diagram: {
    type: "architecture_diagram",
    category: "visual_data",
    label: "Diagram Arsitektur",
    description: "Arsitektur berlapis untuk sistem & teknologi.",
    defaultData: () => ({
      title: "Arsitektur Sistem",
      layers: [
        { name: "Lapisan Sumber Data", nodes: ["Sensor", "Kamera", "API"] },
        { name: "Lapisan Pemrosesan", nodes: ["Analisis", "Validasi"] },
        { name: "Lapisan Aplikasi", nodes: ["Dashboard", "Notifikasi"] },
      ],
    }),
    validate: (data) =>
      Array.isArray(data?.layers) && data.layers.some((l) => l?.name?.trim())
        ? []
        : ["Diagram arsitektur membutuhkan minimal satu lapisan."],
  },

  // E. JOURNALISM BLOCKS
  pull_quote: {
    type: "pull_quote",
    category: "journalism",
    label: "Kutipan (Pull Quote)",
    description: "Kutipan langsung narasumber dengan atribusi jelas.",
    defaultData: () => ({ quote: "", speaker: "", role: "" }),
    validate: (data) => (data?.quote?.trim() ? [] : ["Teks kutipan tidak boleh kosong."]),
  },
  interview: {
    type: "interview",
    category: "journalism",
    label: "Tanya Jawab Wawancara",
    description: "Format Q&A terstruktur dengan narasumber.",
    defaultData: () => ({
      title: "Petikan Wawancara",
      interviewee: "",
      role: "",
      qa: [{ question: "Pertanyaan...", answer: "Jawaban narasumber..." }],
    }),
    validate: (data) =>
      Array.isArray(data?.qa) && data.qa.some((item) => item?.question?.trim() && item?.answer?.trim())
        ? []
        : ["Minimal satu pasang pertanyaan dan jawaban wajib diisi."],
  },
  source_reference: {
    type: "source_reference",
    category: "journalism",
    label: "Referensi & Sumber",
    description: "Daftar rujukan resmi, dokumen, atau penelitian.",
    defaultData: () => ({
      title: "Sumber & Rujukan Data",
      sources: [{ label: "", url: "", note: "" }],
    }),
    validate: (data) =>
      Array.isArray(data?.sources) && data.sources.some((s) => s?.label?.trim())
        ? []
        : ["Minimal satu sumber informasi harus dicantumkan."],
  },
  fact_check: {
    type: "fact_check",
    category: "journalism",
    label: "Cek Fakta",
    description: "Verifikasi klaim dengan status dan dasar bukti.",
    defaultData: () => ({
      claim: "",
      verdict: "Terverifikasi",
      explanation: "",
      source: "",
    }),
    validate: (data) => (data?.claim?.trim() && data?.explanation?.trim() ? [] : ["Klaim dan penjelasan cek fakta wajib diisi."]),
  },
  event_chronology: {
    type: "event_chronology",
    category: "journalism",
    label: "Kronologi Peristiwa",
    description: "Urutan waktu kejadian berdasarkan fakta lapangan.",
    defaultData: () => ({
      title: "Kronologi Kejadian",
      items: [{ time: "09.00 WIB", title: "Kejadian Awal", detail: "" }],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => i?.title?.trim())
        ? []
        : ["Minimal satu item kronologi harus diisi."],
  },
  location_info: {
    type: "location_info",
    category: "journalism",
    label: "Informasi Lokasi",
    description: "Alamat, wilayah, dan koordinat kejadian/acara.",
    defaultData: () => ({
      place: "",
      address: "",
      region: "",
      coordinates: "",
      notes: "",
    }),
    validate: (data) => (data?.place?.trim() ? [] : ["Nama tempat atau lokasi wajib diisi."]),
  },
  correction_notice: {
    type: "correction_notice",
    category: "journalism",
    label: "Catatan Koreksi / Ralat",
    description: "Transparansi pembaruan atau perbaikan fakta.",
    defaultData: () => ({
      date: new Date().toISOString().slice(0, 10),
      text: "",
    }),
    validate: (data) => (data?.text?.trim() ? [] : ["Isi catatan koreksi belum diisi."]),
  },

  // F. INTERACTIVE BLOCKS
  interactive_map: {
    type: "interactive_map",
    category: "interactive",
    label: "Peta Lokasi",
    description: "Peta OpenStreetMap sematan berdasarkan koordinat.",
    defaultData: () => ({
      title: "Peta Lokasi",
      lat: "-7.0051",
      lng: "113.8576",
      zoom: 13,
      caption: "",
    }),
    validate: (data) =>
      !Number.isNaN(Number(data?.lat)) && !Number.isNaN(Number(data?.lng))
        ? []
        : ["Koordinat lintang dan bujur harus berupa angka."],
  },
  expandable_details: {
    type: "expandable_details",
    category: "interactive",
    label: "Detail Tambahan (Lipat)",
    description: "Informasi teknis atau latar belakang yang dapat dibuka-tutup.",
    defaultData: () => ({ title: "Lihat Detail Tambahan", body: "" }),
    validate: (data) => (data?.title?.trim() && data?.body?.trim() ? [] : ["Judul dan isi detail wajib diisi."]),
  },
  faq: {
    type: "faq",
    category: "interactive",
    label: "Tanya Jawab (FAQ)",
    description: "Pertanyaan yang sering diajukan pembaca.",
    defaultData: () => ({
      title: "Pertanyaan Umum",
      items: [{ question: "Apa tujuan program ini?", answer: "Penjelasan ringkas." }],
    }),
    validate: (data) =>
      Array.isArray(data?.items) && data.items.some((i) => i?.question?.trim() && i?.answer?.trim())
        ? []
        : ["Minimal satu FAQ harus diisi."],
  },
  related_articles: {
    type: "related_articles",
    category: "interactive",
    label: "Tautan Artikel Terkait",
    description: "Daftar bacaan lanjutan pilihan editor.",
    defaultData: () => ({
      title: "Bacaan Terkait",
      links: [{ title: "", url: "/artikel/" }],
    }),
    validate: (data) =>
      Array.isArray(data?.links) && data.links.some((l) => l?.title?.trim() && l?.url?.trim())
        ? []
        : ["Minimal satu tautan artikel terkait harus diisi."],
  },
  social_embed: {
    type: "social_embed",
    category: "interactive",
    label: "Rujukan Media Sosial",
    description: "Kartu kutipan unggahan resmi Instagram/X/YouTube.",
    defaultData: () => ({
      platform: "Instagram",
      account: "@kemut_official23",
      excerpt: "",
      url: "",
    }),
    validate: (data) => (data?.url?.trim() || data?.excerpt?.trim() ? [] : ["Isi URL atau kutipan unggahan."]),
  },

  // G. EDITORIAL BLOCKS
  author_profile: {
    type: "author_profile",
    category: "editorial",
    label: "Profil Penulis / Tim",
    description: "Sorotan tim liputan atau penulis yang terlibat.",
    defaultData: () => ({
      title: "Tim Peliput",
      members: [{ name: "", role: "" }],
    }),
    validate: (data) =>
      Array.isArray(data?.members) && data.members.some((m) => m?.name?.trim())
        ? []
        : ["Minimal satu anggota tim harus diisi."],
  },
  editor_note: {
    type: "editor_note",
    category: "editorial",
    label: "Catatan Redaksi",
    description: "Catatan resmi redaksi mengenai konteks peliputan.",
    defaultData: () => ({ title: "Catatan Redaksi", text: "" }),
    validate: (data) => (data?.text?.trim() ? [] : ["Isi catatan redaksi belum diisi."]),
  },
  article_summary: {
    type: "article_summary",
    category: "editorial",
    label: "Ringkasan Artikel",
    description: "Kotak ringkasan 30 detik di awal artikel.",
    defaultData: () => ({ title: "Ringkasan Singkat", text: "" }),
    validate: (data) => (data?.text?.trim() ? [] : ["Ringkasan artikel belum diisi."]),
  },
  editorial_disclosure: {
    type: "editorial_disclosure",
    category: "editorial",
    label: "Keterbukaan Editorial",
    description: "Pernyataan metodologi, simulasi, atau independensi.",
    defaultData: () => ({
      title: "Transparansi & Metodologi",
      text: "",
    }),
    validate: (data) => (data?.text?.trim() ? [] : ["Pernyataan keterbukaan belum diisi."]),
  },
  update_history: {
    type: "update_history",
    category: "editorial",
    label: "Riwayat Pembaruan",
    description: "Catatan perubahan atau pemutakhiran data berita.",
    defaultData: () => ({
      title: "Riwayat Pembaruan Artikel",
      entries: [{ date: new Date().toISOString().slice(0, 10), note: "Pembaruan data lapangan." }],
    }),
    validate: (data) =>
      Array.isArray(data?.entries) && data.entries.some((e) => e?.note?.trim())
        ? []
        : ["Minimal satu catatan pembaruan harus diisi."],
  },
};

export function generateBlockId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `blk_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createBlock(type, overrides = {}) {
  const def = BLOCK_DEFINITIONS[type] || BLOCK_DEFINITIONS.paragraph;
  return {
    id: overrides.id || generateBlockId(),
    type: def.type,
    version: BLOCK_SCHEMA_VERSION,
    data: {
      ...def.defaultData(),
      ...(overrides.data || {}),
    },
    settings: {
      theme: "default",
      visible: true,
      ...(overrides.settings || {}),
    },
  };
}

export function normalizeBlock(raw) {
  if (!raw || typeof raw !== "object") return null;
  const def = BLOCK_DEFINITIONS[raw.type];
  if (!def) return null;
  return {
    id: raw.id || generateBlockId(),
    type: def.type,
    version: Number(raw.version) || BLOCK_SCHEMA_VERSION,
    data: { ...def.defaultData(), ...(raw.data || {}) },
    settings: { theme: "default", visible: true, ...(raw.settings || {}) },
  };
}

export function validateBlock(block) {
  if (!block || !block.type) return ["Tipe blok tidak valid."];
  const def = BLOCK_DEFINITIONS[block.type];
  if (!def) return [`Blok '${block.type}' tidak terdaftar.`];
  if (block.settings?.visible === false) return [];
  return def.validate(block.data);
}

export function extractBlockText(block) {
  if (!block || block.settings?.visible === false) return "";
  const d = block.data || {};
  const parts = [];
  const push = (val) => {
    if (typeof val === "string" && val.trim()) parts.push(val.trim());
  };

  push(d.title);
  push(d.subtitle);
  push(d.text);
  push(d.quote);
  push(d.speaker);
  push(d.claim);
  push(d.explanation);
  push(d.body);
  push(d.caption);
  push(d.place);
  push(d.address);
  push(d.summary);

  if (Array.isArray(d.items)) {
    for (const item of d.items) {
      if (typeof item === "string") push(item);
      else if (item && typeof item === "object") {
        push(item.title);
        push(item.description);
        push(item.label);
        push(item.detail);
        push(item.question);
        push(item.answer);
        push(item.note);
        push(item.value);
      }
    }
  }
  if (Array.isArray(d.facts)) d.facts.forEach((f) => { push(f.label); push(f.value); });
  if (Array.isArray(d.specs)) d.specs.forEach((s) => { push(s.key); push(s.value); });
  if (Array.isArray(d.pros)) d.pros.forEach(push);
  if (Array.isArray(d.cons)) d.cons.forEach(push);
  if (Array.isArray(d.events)) d.events.forEach((e) => { push(e.date); push(e.title); push(e.description); });
  if (Array.isArray(d.steps)) d.steps.forEach((s) => { push(s.title); push(s.description); });
  if (Array.isArray(d.layers)) d.layers.forEach((l) => { push(l.name); (l.nodes || []).forEach(push); });
  if (Array.isArray(d.qa)) d.qa.forEach((q) => { push(q.question); push(q.answer); });
  if (Array.isArray(d.sources)) d.sources.forEach((s) => { push(s.label); push(s.note); });
  if (Array.isArray(d.highlights)) d.highlights.forEach((h) => { push(h.metric); push(h.label); push(h.detail); });
  if (Array.isArray(d.rows)) d.rows.forEach((r) => Array.isArray(r) && r.forEach(push));

  return parts.join(" ");
}

export function sanitizeUrl(url) {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "";
}
