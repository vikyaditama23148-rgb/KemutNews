import { createBlock } from "./blockSchema.js";

export const ARTICLE_LENGTH_GUIDELINES = [
  { id: "short_news", label: "Short News", min: 300, max: 500 },
  { id: "casual_story", label: "Cerita Santai & Romansa", min: 400, max: 900 },
  { id: "general_news", label: "General News", min: 500, max: 800 },
  { id: "technology", label: "Technology", min: 600, max: 1200 },
  { id: "feature", label: "Feature", min: 800, max: 1500 },
  { id: "special_report", label: "Special Report", min: 1200, max: 2500 },
];

export const EDITORIAL_STATUSES = [
  { id: "draft", label: "Draft", color: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200" },
  { id: "in_review", label: "In Review", color: "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300" },
  { id: "revision_required", label: "Perlu Revisi", color: "bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300" },
  { id: "approved", label: "Disetujui", color: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300" },
  { id: "scheduled", label: "Terjadwal", color: "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300" },
  { id: "published", label: "Terbit (Published)", color: "bg-green-100 dark:bg-green-950/60 text-green-800 dark:text-green-300" },
];

export const EDITORIAL_CHECKLIST_ITEMS = [
  { id: "headline_matches", label: "Headline akurat dan sesuai dengan isi berita." },
  { id: "facts_verified", label: "Fakta utama dan angka telah diverifikasi dari sumber tepercaya." },
  { id: "five_w_one_h", label: "Unsur 5W+1H (Apa, Siapa, Kapan, Di mana, Mengapa, Bagaimana) jelas." },
  { id: "speaker_identity", label: "Nama, jabatan, dan identitas narasumber telah ditulis tepat." },
  { id: "quotes_accurate", label: "Kutipan langsung sesuai pernyataan asli narasumber." },
  { id: "sources_clear", label: "Sumber rujukan, dokumen, atau tautan pendukung dicantumkan." },
  { id: "image_attribution", label: "Foto memiliki keterangan (caption) dan atribusi kredit." },
  { id: "no_unsupported_claims", label: "Tidak ada klaim spekulatif tanpa bukti pendukung." },
  { id: "language_checked", label: "Ejaan, tata bahasa, dan kejelasan kalimat telah diperiksa." },
  { id: "mobile_checked", label: "Tampilan preview di layar mobile telah diperiksa." },
];

export const SYSTEM_TEMPLATES = [
  {
    key: "technology_innovation",
    name: "Technology & Innovation",
    articleType: "technology",
    recommendedLength: "600–1.200 kata",
    description: "Pemberitaan teknologi, aplikasi, software, AI, inovasi digital, dan arsitektur sistem.",
    categorySlugs: ["teknologi", "inovasi", "kabar-kemut"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: { lead: true, text: "Paragraf pembuka yang merangkum inovasi atau sistem teknologi yang diluncurkan secara faktual (5W+1H)." },
      }),
      createBlock("key_takeaways", {
        data: {
          title: "Sorotan Utama",
          items: [
            "Masalah nyata yang diselesaikan oleh teknologi ini.",
            "Pendekatan atau teknologi inti yang digunakan.",
            "Dampak terukur atau tahap penerapan saat ini.",
          ],
        },
      }),
      createBlock("heading", { data: { text: "Latar Belakang & Konteks" } }),
      createBlock("paragraph", {
        data: { text: "Jelaskan kondisi lapangan, kendala sebelumnya, dan alasan sistem atau inovasi ini dibangun." },
      }),
      createBlock("heading", { data: { text: "Gambaran Umum Inovasi" } }),
      createBlock("paragraph", {
        data: { text: "Paparkan cara kerja inti dan tujuan utama inovasi dengan bahasa yang mudah dipahami pembaca umum." },
      }),
      createBlock("feature_list", {
        data: {
          title: "Fitur & Kemampuan Utama",
          columns: 2,
          items: [
            { title: "Kemampuan Pertama", description: "Penjelasan ringkas fungsi dan manfaat nyatanya." },
            { title: "Kemampuan Kedua", description: "Penjelasan ringkas fungsi dan manfaat nyatanya." },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Arsitektur & Teknologi" } }),
      createBlock("architecture_diagram", {
        data: {
          title: "Arsitektur Sistem",
          layers: [
            { name: "Sumber Data / Input", nodes: ["Perangkat Lapangan", "Input Pengguna"] },
            { name: "Pemrosesan & Logika", nodes: ["Server / Engine", "Validasi Data"] },
            { name: "Antarmuka & Aksi", nodes: ["Dashboard Web", "Notifikasi"] },
          ],
        },
      }),
      createBlock("data_table", {
        data: {
          title: "Ringkasan Komponen Teknologi",
          headers: ["Komponen", "Teknologi / Pendekatan", "Peran"],
          rows: [
            ["Antarmuka", "Web / Mobile", "Penyajian informasi kepada pengguna"],
            ["Backend & Data", "Database & API", "Pengolahan dan penyimpanan data"],
          ],
          caption: "Isi hanya komponen teknologi yang benar-benar dikonfirmasi.",
          hasHeader: true,
        },
      }),
      createBlock("heading", { data: { text: "Tahapan Pengembangan & Dampak" } }),
      createBlock("timeline", {
        data: {
          title: "Tahapan Pengembangan",
          events: [
            { date: "Tahap 1", title: "Riset & Purwarupa", description: "Pengujian konsep awal." },
            { date: "Tahap 2", title: "Uji Lapangan", description: "Evaluasi bersama pengguna." },
          ],
        },
      }),
      createBlock("paragraph", {
        data: { text: "Paragraf penutup mengenai rencana lanjutan dan kesimpulan." },
      }),
    ],
  },
  {
    key: "education_academic",
    name: "Education & Academic",
    articleType: "general_news",
    recommendedLength: "500–800 kata",
    description: "Berita sekolah, universitas, penelitian, program pendidikan, dan prestasi akademik.",
    categorySlugs: ["pendidikan", "akademik", "kampus"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: { lead: true, text: "Teras berita yang menjelaskan program pendidikan, riset, atau kegiatan akademik secara ringkas dan jelas." },
      }),
      createBlock("fact_box", {
        data: {
          title: "Ringkasan Program",
          facts: [
            { label: "Penyelenggara", value: "" },
            { label: "Lokasi", value: "" },
            { label: "Peserta", value: "" },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Latar Belakang & Tujuan" } }),
      createBlock("paragraph", {
        data: { text: "Uraikan latar belakang kegiatan dan tujuan pembelajaran yang ingin dicapai." },
      }),
      createBlock("bullet_list", {
        data: {
          title: "Tujuan Utama Program",
          items: ["Meningkatkan kualitas pembelajaran.", "Mendorong kolaborasi peserta didik dan pendidik."],
        },
      }),
      createBlock("heading", { data: { text: "Pelaksanaan & Pihak Terlibat" } }),
      createBlock("paragraph", {
        data: { text: "Jelaskan jalannya kegiatan, metode pelaksanaan, serta peran peserta dan pemangku kepentingan." },
      }),
      createBlock("pull_quote", {
        data: { quote: "Kutipan langsung dari pimpinan program, dosen, atau peserta.", speaker: "Nama Narasumber", role: "Jabatan" },
      }),
      createBlock("heading", { data: { text: "Capaian & Dampak Pendidikan" } }),
      createBlock("statistics", {
        data: {
          title: "Capaian Terukur",
          source: "Sumber resmi penyelenggara",
          items: [
            { value: "0", label: "Peserta Terlibat", note: "" },
            { value: "0", label: "Program / Karya", note: "" },
          ],
        },
      }),
      createBlock("paragraph", {
        data: { text: "Penutup dan rencana tindak lanjut kegiatan pendidikan." },
      }),
    ],
  },
  {
    key: "community_social",
    name: "Community & Social",
    articleType: "general_news",
    recommendedLength: "500–800 kata",
    description: "Kegiatan keluarga besar KEMUT, organisasi, sosial, kebudayaan, dan agenda warga.",
    categorySlugs: ["kegiatan", "sosial", "komunitas"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: { lead: true, text: "Lead berita yang merangkum kegiatan komunitas, lokasi, waktu pelaksanaan, dan partisipasi warga." },
      }),
      createBlock("location_info", {
        data: { place: "Lokasi Kegiatan", address: "", region: "", coordinates: "", notes: "" },
      }),
      createBlock("heading", { data: { text: "Gambaran Umum Kegiatan" } }),
      createBlock("paragraph", {
        data: { text: "Jelaskan suasana acara, latar belakang penyelenggaraan, dan siapa saja yang hadir." },
      }),
      createBlock("event_chronology", {
        data: {
          title: "Kronologi Rangkaian Acara",
          items: [
            { time: "Sesi Pembukaan", title: "Sambutan & Pembukaan", detail: "Pembukaan oleh perwakilan panitia." },
            { time: "Sesi Inti", title: "Kegiatan Utama", detail: "Pelaksanaan agenda inti bersama peserta." },
          ],
        },
      }),
      createBlock("fact_box", {
        data: {
          title: "Fakta Penting Kegiatan",
          facts: [
            { label: "Hari / Tanggal", value: "" },
            { label: "Jumlah Peserta", value: "" },
          ],
        },
      }),
      createBlock("pull_quote", {
        data: { quote: "Pernyataan berkesan dari panitia atau peserta kegiatan.", speaker: "Nama Narasumber", role: "Panitia / Anggota KEMUT" },
      }),
      createBlock("heading", { data: { text: "Dampak untuk Komunitas" } }),
      createBlock("paragraph", {
        data: { text: "Jelaskan manfaat sosial, silaturahmi, dan harapan untuk agenda berikutnya." },
      }),
    ],
  },
  {
    key: "people_profile",
    name: "People & Profile",
    articleType: "feature",
    recommendedLength: "800–1.500 kata",
    description: "Profil tokoh KEMUT, perjalanan karier, prestasi, wawancara, dan kisah inspiratif.",
    categorySlugs: ["tokoh", "cerita", "profil"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: { lead: true, text: "Pembuka naratif yang memperkenalkan sosok tokoh beserta momen atau karya yang membuatnya dikenal." },
      }),
      createBlock("fact_box", {
        data: {
          title: "Profil Singkat Tokoh",
          facts: [
            { label: "Nama Lengkap", value: "" },
            { label: "Peran / Profesi", value: "" },
            { label: "Bidang Kontribusi", value: "" },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Latar Belakang & Perjalanan" } }),
      createBlock("paragraph", {
        data: { text: "Ceritakan latar belakang pendidikan, awal mula perjalanan, serta tantangan yang pernah dihadapi." },
      }),
      createBlock("timeline", {
        data: {
          title: "Jejak Perjalanan & Capaian",
          events: [
            { date: "Tahun Awal", title: "Langkah Pertama", description: "Awal mula berkarya." },
            { date: "Capaian Kunci", title: "Tonggak Prestasi", description: "Kontribusi nyata yang dicapai." },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Petikan Wawancara" } }),
      createBlock("interview", {
        data: {
          title: "Wawancara Singkat",
          interviewee: "Nama Tokoh",
          role: "Peran",
          qa: [
            { question: "Apa prinsip utama yang Anda pegang selama ini?", answer: "Jawaban narasumber sesuai wawancara." },
          ],
        },
      }),
      createBlock("pull_quote", {
        data: { quote: "Kalimat paling menginspirasi dari tokoh.", speaker: "Nama Tokoh", role: "Peran" },
      }),
      createBlock("heading", { data: { text: "Kontribusi & Harapan" } }),
      createBlock("paragraph", {
        data: { text: "Penutup mengenai dampak karya tokoh bagi keluarga besar KEMUT atau masyarakat luas." },
      }),
    ],
  },
  {
    key: "regional_general",
    name: "Regional & General News",
    articleType: "general_news",
    recommendedLength: "500–800 kata",
    description: "Berita daerah, pemerintahan, peristiwa publik, dan informasi umum berbasis 5W+1H.",
    categorySlugs: ["daerah", "umum", "berita", "kabar-kemut"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: { lead: true, text: "LOKASI, Tanggal — Teras berita langsung menjawab Apa, Siapa, Kapan, Di mana, Mengapa, dan Bagaimana (5W+1H)." },
      }),
      createBlock("fact_box", {
        data: {
          title: "Fakta Utama (5W+1H)",
          facts: [
            { label: "Peristiwa", value: "" },
            { label: "Waktu Kejadian", value: "" },
            { label: "Lokasi", value: "" },
            { label: "Pihak Terkait", value: "" },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Kronologi & Fakta Lapangan" } }),
      createBlock("paragraph", {
        data: { text: "Uraikan kronologi kejadian atau kebijakan secara objektif dan runtut." },
      }),
      createBlock("heading", { data: { text: "Pernyataan Resmi & Tanggapan" } }),
      createBlock("pull_quote", {
        data: { quote: "Kutipan resmi dari pejabat berwenang, saksi, atau pihak terkait.", speaker: "Nama Pejabat / Narasumber", role: "Instansi" },
      }),
      createBlock("heading", { data: { text: "Data Pendukung & Perkembangan Terkini" } }),
      createBlock("data_table", {
        data: {
          title: "Data Pendukung",
          headers: ["Aspek", "Keterangan"],
          rows: [
            ["Status Terkini", "Keterangan terbaru"],
            ["Langkah Penanganan", "Tindakan yang sedang berjalan"],
          ],
          caption: "",
          hasHeader: true,
        },
      }),
      createBlock("source_reference", {
        data: {
          title: "Sumber Informasi Resmi",
          sources: [{ label: "Keterangan resmi / dokumen instansi", url: "", note: "" }],
        },
      }),
    ],
  },
  {
    key: "feature_special",
    name: "Feature & Special Report",
    articleType: "special_report",
    recommendedLength: "1.200–2.500 kata",
    description: "Laporan mendalam, human interest, sejarah, budaya, dan liputan berbasis bukti.",
    categorySlugs: ["opini", "cerita", "laporan-khusus", "feature"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: { lead: true, text: "Pembuka naratif (anecdotal lead) yang membawa pembaca masuk langsung ke suasana atau kisah manusia di balik isu." },
      }),
      createBlock("article_summary", {
        data: { title: "Ringkasan Laporan Khusus", text: "Gambaran singkat fokus investigasi atau feature serta temuan utamanya." },
      }),
      createBlock("heading", { data: { text: "Sisi Manusia & Latar Belakang" } }),
      createBlock("paragraph", {
        data: { text: "Gali konteks sejarah, sosial, atau pengalaman personal yang menjadi jantung laporan." },
      }),
      createBlock("heading", { data: { text: "Temuan & Data Lapangan" } }),
      createBlock("paragraph", {
        data: { text: "Sajikan hasil penelusuran mendalam yang didukung data, dokumen, atau kesaksian." },
      }),
      createBlock("bar_chart", {
        data: {
          title: "Visualisasi Data Pendukung",
          unit: "",
          source: "Sumber data terverifikasi",
          items: [
            { label: "Data A", value: 45 },
            { label: "Data B", value: 70 },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Wawancara & Analisis" } }),
      createBlock("interview", {
        data: {
          title: "Petikan Wawancara Mendalam",
          interviewee: "Narasumber Kunci",
          role: "Keterangan",
          qa: [{ question: "Pertanyaan kunci...", answer: "Jawaban mendalam..." }],
        },
      }),
      createBlock("editorial_disclosure", {
        data: {
          title: "Catatan Metodologi & Transparansi",
          text: "Jelaskan bagaimana data dikumpulkan, diverifikasi, dan keterbatasan penulisan bila ada.",
        },
      }),
      createBlock("paragraph", {
        data: { text: "Narasi penutup yang merangkum refleksi utama laporan." },
      }),
    ],
  },
  {
    key: "romance_feelings",
    name: "Romansa, Perasaan & Cerita Santai",
    articleType: "casual_story",
    recommendedLength: "400–900 kata",
    description: "Tulisan santai seputar perasaan, kisah romansa, refleksi hati, hubungan, dan cerita ringan yang hangat.",
    categorySlugs: ["romansa", "cinta", "perasaan", "santai", "curhat", "asmara", "cerita-santai"],
    buildBlocks: () => [
      createBlock("paragraph", {
        data: {
          lead: true,
          text: "Pembuka santai yang langsung mengajak pembaca merasakan suasana — entah itu obrolan sore, pesan singkat yang lama ditunggu, atau perasaan yang diam-diam tumbuh.",
        },
      }),
      createBlock("article_summary", {
        data: {
          title: "Sekilas Nuansa Tulisan",
          text: "Tulisan ringan tentang perasaan, kedekatan, dan hal-hal sederhana yang diam-diam berarti dalam hubungan.",
        },
      }),
      createBlock("heading", { data: { text: "Awal Mula Cerita" } }),
      createBlock("paragraph", {
        data: {
          text: "Ceritakan dengan gaya bahasa yang mengalir dan akrab tentang bagaimana rasa itu muncul, momen pertemuan, atau dinamika kecil yang membuatnya terasa istimewa.",
        },
      }),
      createBlock("pull_quote", {
        data: {
          quote: "Kadang yang paling lama tinggal di ingatan bukanlah hal besar, melainkan perhatian kecil yang datang di waktu yang tepat.",
          speaker: "Catatan Hati",
          role: "Refleksi",
        },
      }),
      createBlock("heading", { data: { text: "Hal-Hal Kecil yang Bermakna" } }),
      createBlock("bullet_list", {
        data: {
          title: "Momen Sederhana yang Sering Bikin Hangat",
          items: [
            "Percakapan santai tanpa terburu-buru di sela kesibukan.",
            "Saling mengerti tanpa harus banyak menjelaskan.",
            "Keberanian kecil untuk jujur pada perasaan sendiri.",
          ],
        },
      }),
      createBlock("heading", { data: { text: "Refleksi & Perasaan" } }),
      createBlock("paragraph", {
        data: {
          text: "Bagikan sudut pandang yang jujur dan membumi — tentang menjaga rasa, menerima ketidaksempurnaan, atau berdamai dengan rindu dan harapan.",
        },
      }),
      createBlock("callout", {
        data: {
          title: "Catatan Kecil untuk Pembaca",
          tone: "info",
          text: "Kalau kamu sedang berada di fase yang mirip, tidak apa-apa berjalan pelan. Perasaan yang tulus selalu punya caranya sendiri untuk menemukan ruangnya.",
        },
      }),
      createBlock("paragraph", {
        data: {
          text: "Paragraf penutup yang hangat, ringan, dan meninggalkan senyum atau ruang perenungan bagi pembaca.",
        },
      }),
    ],
  },
  {
    key: "knowledge_reference",
    name: "Knowledge Center & Referensi",
    articleType: "reference_article",
    recommendedLength: "800–2.000 kata",
    description: "Artikel ensiklopedia, sejarah daerah, dokumentasi budaya, atau explainer terverifikasi sumber primer.",
    categorySlugs: ["pengetahuan", "ensiklopedia-madura", "sejarah-indonesia", "kebudayaan-nusantara", "sains-pengetahuan", "istilah-definisi", "dokumentasi-daerah"],
    buildBlocks: () => [
      createBlock("article_summary", {
        data: {
          title: "Ringkasan Topik",
          text: "Definisi inti dan gambaran menyeluruh topik pengetahuan secara objektif, ringkas, dan berbasis sumber kredibel.",
        },
      }),
      createBlock("fact_box", {
        data: {
          title: "Data & Identitas Pokok",
          facts: [
            { label: "Topik / Subjek", value: "" },
            { label: "Wilayah / Konteks", value: "" },
            { label: "Periode / Era", value: "" },
          ],
        },
      }),
      createBlock("heading", { data: { text: "Latar Sejarah & Asal-Usul" } }),
      createBlock("paragraph", {
        data: { text: "Paparkan konteks historis, dokumentasi awal, dan perkembangan topik berdasarkan literatur atau arsip resmi." },
      }),
      createBlock("heading", { data: { text: "Penjelasan & Struktur Konsep" } }),
      createBlock("paragraph", {
        data: { text: "Uraikan bagian-bagian penting, karakteristik, dan makna budaya atau keilmuan secara sistematis." },
      }),
      createBlock("timeline", {
        data: {
          title: "Kronologi Penting",
          events: [
            { date: "Periode Awal", title: "Dokumentasi Pertama", description: "Catatan penting dari sumber resmi." },
            { date: "Perkembangan Modern", title: "Pelestarian & Relevansi", description: "Kondisi atau praktik saat ini." },
          ],
        },
      }),
      createBlock("source_reference", {
        data: {
          title: "Daftar Pustaka & Rujukan Primer",
          sources: [
            { label: "Sumber Primer / Buku / Arsip Resmi", url: "", note: "Tambahkan rujukan yang dapat diverifikasi." },
          ],
        },
      }),
    ],
  },
  {
    key: "opinion_editorial",
    name: "Opini, Kolom Ahli & Editorial",
    articleType: "opinion",
    recommendedLength: "600–1.200 kata",
    description: "Esai pendapat, perspektif pendidikan/teknologi/budaya, dan tajuk rencana redaksi dengan label opini tegas.",
    categorySlugs: ["opini", "editorial", "perspektif", "kolom"],
    buildBlocks: () => [
      createBlock("callout", {
        data: {
          title: "Catatan Perspektif",
          tone: "info",
          text: "Tulisan ini merupakan opini atau analisis perspektif penulis yang disajikan terpisah dari laporan berita faktual.",
        },
      }),
      createBlock("paragraph", {
        data: {
          lead: true,
          text: "Tesis utama penulis yang merumuskan persoalan penting dan sudut pandang yang ingin ditawarkan kepada pembaca.",
        },
      }),
      createBlock("heading", { data: { text: "Akar Masalah yang Perlu Dicermati" } }),
      createBlock("paragraph", {
        data: { text: "Uraikan argumen berbasis fakta lapangan, data publik, atau pengamatan langsung yang mendukung pandangan Anda." },
      }),
      createBlock("pull_quote", {
        data: {
          quote: "Gagasan utama yang paling mewakili sikap editorial atau esai ini.",
          speaker: "Penulis",
          role: "Opini / Kolom",
        },
      }),
      createBlock("heading", { data: { text: "Gagasan Solusi & Arah ke Depan" } }),
      createBlock("bullet_list", {
        data: {
          title: "Langkah Konstruktif yang Direkomendasikan",
          items: [
            "Rekomendasi kebijakan atau praktik komunitas pertama.",
            "Rekomendasi kedua yang realistis dijalankan.",
          ],
        },
      }),
      createBlock("paragraph", {
        data: { text: "Penutup reflektif yang mengajak dialog sehat di ruang publik." },
      }),
    ],
  },
];

export function matchTemplateForCategorySlug(categorySlug) {
  if (!categorySlug) return SYSTEM_TEMPLATES[4]; // regional_general
  const slug = String(categorySlug).toLowerCase();
  const exact = SYSTEM_TEMPLATES.find((t) => t.categorySlugs.includes(slug));
  if (exact) return exact;
  const matched = SYSTEM_TEMPLATES.find((t) =>
    t.categorySlugs.some((s) => slug.includes(s) || s.includes(slug))
  );
  return matched || SYSTEM_TEMPLATES[4];
}

export function getTemplateByKey(key) {
  return SYSTEM_TEMPLATES.find((t) => t.key === key) || null;
}
