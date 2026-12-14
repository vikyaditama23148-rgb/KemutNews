/**
 * Arsitektur Ekosistem Digital KEMUTNEWS 2.0:
 * Divisi publikasi, 14 tipe artikel editorial, Knowledge Center, Topic Clusters,
 * Entity Management, RBAC Newsroom, dan standar bahasa.
 */

export const EDITORIAL_DIVISIONS = [
  {
    id: "newsroom",
    label: "Newsroom (Berita Aktual)",
    shortLabel: "Newsroom",
    description: "Pemberitaan faktual terkini: Nasional, Internasional, Regional, Pendidikan, Teknologi, Ekonomi, Politik, Sosial, dan Budaya.",
    href: "/#pemberitaan",
  },
  {
    id: "feature",
    label: "Feature & Investigasi",
    shortLabel: "Feature",
    description: "Laporan mendalam, jurnalisme investigatif, wawancara eksklusif, kisah human interest, dan analisis khusus.",
    href: "/pengetahuan",
  },
  {
    id: "knowledge",
    label: "KEMUT Knowledge Center",
    shortLabel: "Knowledge Center",
    description: "Dokumentasi pengetahuan, Ensiklopedia Madura, Sejarah Indonesia, Kebudayaan Nusantara, Tutorial, dan Referensi terverifikasi.",
    href: "/pengetahuan",
  },
  {
    id: "opinion",
    label: "Opini & Editorial",
    shortLabel: "Opini",
    description: "Tulisan perspektif, editorial redaksi, dan kolom ahli yang dipisahkan secara tegas dari berita faktual.",
    href: "/opini",
  },
];

export const ARTICLE_TYPES = [
  { id: "breaking_news", label: "Breaking News", division: "newsroom" },
  { id: "straight_news", label: "Straight News", division: "newsroom" },
  { id: "feature", label: "Feature", division: "feature" },
  { id: "investigative_report", label: "Investigative Report", division: "feature" },
  { id: "interview", label: "Interview (Wawancara)", division: "feature" },
  { id: "special_report", label: "Special Report", division: "feature" },
  { id: "analysis", label: "Analysis", division: "feature" },
  { id: "opinion", label: "Opinion (Opini)", division: "opinion" },
  { id: "editorial", label: "Editorial Redaksi", division: "opinion" },
  { id: "explainer", label: "Explainer", division: "knowledge" },
  { id: "reference_article", label: "Reference Article", division: "knowledge" },
  { id: "biography", label: "Biography (Biografi)", division: "knowledge" },
  { id: "historical_documentation", label: "Historical Documentation", division: "knowledge" },
  { id: "tutorial", label: "Tutorial & Panduan", division: "knowledge" },
];

export const KNOWLEDGE_DOMAINS = [
  { slug: "ensiklopedia-madura", name: "Ensiklopedia Madura", summary: "Dokumentasi sejarah lokal, bahasa, adat, dan khazanah masyarakat Madura." },
  { slug: "sejarah-indonesia", name: "Sejarah Indonesia", summary: "Arsip peristiwa sejarah nasional dan peran tokoh bangsa dari masa ke masa." },
  { slug: "kebudayaan-nusantara", name: "Kebudayaan Nusantara", summary: "Kesenian tradisional, warisan budaya, sastra daerah, dan kearifan lokal." },
  { slug: "profil-tokoh", name: "Profil Tokoh", summary: "Biografi terverifikasi pendidik, budayawan, cendekiawan, dan penggerak komunitas." },
  { slug: "pendidikan", name: "Pendidikan", summary: "Kurikulum, inovasi pembelajaran, riset akademik, dan ekosistem sekolah/kampus." },
  { slug: "teknologi-digital", name: "Teknologi Digital", summary: "Penjelasan sistem digital, AI, rekayasa perangkat lunak, dan literasi teknologi." },
  { slug: "sains-pengetahuan", name: "Sains & Pengetahuan", summary: "Konsep ilmiah, astronomi, ekologi, dan pengetahuan umum berbasis sumber kredibel." },
  { slug: "istilah-definisi", name: "Istilah & Definisi", summary: "Glosarium istilah penting jurnalistik, teknologi, pendidikan, dan kebudayaan." },
  { slug: "panduan-tutorial", name: "Panduan & Tutorial", summary: "Langkah praktis terstruktur untuk pelajar, mahasiswa, dan penggerak komunitas." },
  { slug: "dokumentasi-daerah", name: "Dokumentasi Daerah", summary: "Catatan wilayah, kabupaten, lembaga pendidikan, dan jejak perkembangan daerah." },
];

export const ENTITY_TYPES = [
  { id: "person", label: "Tokoh / Individu (Person)" },
  { id: "organization", label: "Organisasi / Komunitas" },
  { id: "location", label: "Lokasi / Wilayah" },
  { id: "institution", label: "Institusi / Lembaga" },
  { id: "event", label: "Peristiwa / Agenda" },
  { id: "product", label: "Produk / Teknologi" },
  { id: "cultural_heritage", label: "Warisan Budaya" },
  { id: "concept", label: "Konsep / Istilah" },
];

export const CONTENT_LANGUAGES = [
  { id: "id", label: "Bahasa Indonesia (Utama)", hreflang: "id-ID" },
  { id: "en", label: "English (International)", hreflang: "en" },
];

export const ROBOTS_DIRECTIVES = [
  { id: "index, follow", label: "Index, Follow (Standar Terindeks Google)" },
  { id: "index, follow, max-image-preview:large", label: "Index + Large Image Preview (Rekomendasi Discover)" },
  { id: "noindex, follow", label: "Noindex, Follow (Arsip Internal / Jangan Indeks)" },
];

export const NEWSROOM_ROLE_LEVELS = [
  { key: "super_admin", label: "Super Administrator", canPublish: true, canManageRoles: true, desc: "Akses penuh seluruh sistem, pengguna, SEO, dan publikasi." },
  { key: "editor_in_chief", label: "Editor-in-Chief (Pimpinan Redaksi)", canPublish: true, canManageRoles: true, desc: "Kendali penuh arah editorial, persetujuan akhir, dan penerbitan." },
  { key: "managing_editor", label: "Managing Editor (Redaktur Pelaksana)", canPublish: true, canManageRoles: false, desc: "Mengelola jadwal, review naskah, topik, dan publikasi." },
  { key: "editor", label: "Editor", canPublish: true, canManageRoles: false, desc: "Menyunting naskah, cek fakta, SEO, dan menerbitkan artikel." },
  { key: "journalist", label: "Journalist (Jurnalis)", canPublish: false, canManageRoles: false, desc: "Menulis naskah, menyusun draf, dan mengirim ke tahap In Review." },
  { key: "contributor", label: "Contributor (Kontributor)", canPublish: false, canManageRoles: false, desc: "Mengirimkan naskah kontribusi atau opini untuk ditinjau redaksi." },
];

export const DEFAULT_TOPIC_CLUSTERS = [
  {
    slug: "pendidikan-indonesia",
    name: "Pendidikan Indonesia",
    division: "knowledge",
    description: "Pusat informasi dan analisis mengenai kurikulum, pendidikan tinggi, riset kampus, tenaga kependidikan, serta transformasi teknologi pendidikan.",
    subtopics: ["Kurikulum", "Pendidikan Dasar", "Pendidikan Tinggi", "Teknologi Pendidikan", "Kebijakan Pendidikan"],
  },
  {
    slug: "kebudayaan-madura-sumenep",
    name: "Kebudayaan & Sejarah Madura",
    division: "knowledge",
    description: "Dokumentasi sejarah, warisan budaya, tradisi lokal, tokoh daerah, serta perkembangan masyarakat Madura dan Kabupaten Sumenep.",
    subtopics: ["Sejarah Sumenep", "Kesenian Tradisional", "Bahasa & Sastra", "Dokumentasi Daerah"],
  },
  {
    slug: "teknologi-inovasi-digital",
    name: "Teknologi & Inovasi Digital",
    division: "newsroom",
    description: "Liputan perkembangan kecerdasan buatan, sistem informasi, inovasi perangkat lunak, serta literasi digital untuk masyarakat dan pendidikan.",
    subtopics: ["Kecerdasan Buatan", "Sistem Informasi", "Teknologi Pendidikan", "Keamanan Digital"],
  },
  {
    slug: "komunitas-keluarga-kemut",
    name: "Keluarga Besar KEMUT",
    division: "newsroom",
    description: "Kabar kebersamaan, kegiatan rutin, profil anggota inspiratif, dan dokumentasi jejak langkah keluarga besar KEMUT.",
    subtopics: ["Kegiatan Komunitas", "Profil Anggota", "Cerita Human Interest", "Agenda Kebersamaan"],
  },
];

export const DEFAULT_ENTITIES = [
  {
    slug: "kabupaten-sumenep",
    name: "Kabupaten Sumenep",
    entity_type: "location",
    summary: "Kabupaten di ujung timur Pulau Madura, Provinsi Jawa Timur, yang dikenal akan sejarah keraton dan kekayaan budayanya.",
    description: "Entitas geografis dan kultural yang menghubungkan liputan daerah, dokumentasi sejarah, kebudayaan, serta dinamika pendidikan masyarakat di Sumenep dan Madura.",
  },
  {
    slug: "keluarga-besar-kemut",
    name: "Keluarga Besar KEMUT",
    entity_type: "organization",
    summary: "Komunitas kekeluargaan dan wadah kolaborasi informasi yang menerbitkan KEMUTNEWS.",
    description: "Entitas komunitas induk yang menaungi kegiatan sosial, dokumentasi digital, dan publikasi jurnalisme independen KEMUTNEWS.",
  },
  {
    slug: "viky-aditama",
    name: "Viky Aditama",
    entity_type: "person",
    summary: "Ketua & Pimpinan Redaksi KEMUTNEWS yang memimpin arah editorial dan pengembangan platform media.",
    description: "Pimpinan redaksi yang mengarahkan standar jurnalistik, dokumentasi komunitas, dan transformasi KEMUTNEWS sebagai ekosistem publikasi digital.",
  },
];

export function slugifyText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getDivisionMeta(divisionId) {
  return EDITORIAL_DIVISIONS.find((d) => d.id === divisionId) || EDITORIAL_DIVISIONS[0];
}

export function getArticleTypeMeta(typeId) {
  return ARTICLE_TYPES.find((t) => t.id === typeId) || ARTICLE_TYPES[1];
}

export function getEntityTypeLabel(typeId) {
  return ENTITY_TYPES.find((e) => e.id === typeId)?.label || typeId;
}

export function getNewsroomRoleMeta(roleKey) {
  return NEWSROOM_ROLE_LEVELS.find((r) => r.key === roleKey) || NEWSROOM_ROLE_LEVELS[0];
}
