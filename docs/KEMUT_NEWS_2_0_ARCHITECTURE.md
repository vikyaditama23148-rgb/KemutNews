# KEMUT NEWS 2.0 — International Digital Publishing & Knowledge Ecosystem

Dokumentasi arsitektur, migrasi database, variabel environment, dan panduan operasional platform KEMUTNEWS.

## 1. Arsitektur Publikasi & Divisi

KEMUTNEWS terbagi menjadi empat divisi editorial dengan kompatibilitas penuh terhadap seluruh artikel dan URL lama:

1. **Newsroom (`division: "newsroom"`)** — Pemberitaan aktual beranda & kategori (`/kategori/[slug]`, paginasi `?page=N`).
2. **Feature & Investigasi (`division: "feature"`)** — Laporan mendalam, wawancara, kisah human interest, dan investigasi.
3. **KEMUT Knowledge Center (`/pengetahuan`, `division: "knowledge"`)** — Dokumentasi pengetahuan terverifikasi sumber (Ensiklopedia Madura, Sejarah Indonesia, Kebudayaan Nusantara, Pendidikan, Teknologi Digital, Sains, Istilah & Definisi, Panduan/Tutorial, Dokumentasi Daerah).
4. **Opini & Editorial (`/opini`, `division: "opinion"`)** — Esai, kolom ahli, dan tajuk redaksi dengan label pemisah tegas dari berita faktual.

## 2. Dynamic Article Builder & Editorial Workflow

- Mendukung **14 tipe artikel** (`breaking_news`, `straight_news`, `feature`, `investigative_report`, `interview`, `special_report`, `analysis`, `opinion`, `editorial`, `explainer`, `reference_article`, `biography`, `historical_documentation`, `tutorial`).
- Status alur redaksi: `draft`, `in_review`, `revision_required`, `approved`, `scheduled`, `published`.
- **Internal Linking Intelligence** (`/api/admin/internal-links`): menganalisis fokus kata kunci, topik, entitas, tag, dan kategori untuk menyarankan tautan artikel internal yang relevan secara semantik.
- **Role-Based Permissions (`/admin/pengguna`)**: mendukung `super_admin`, `editor_in_chief`, `managing_editor`, `editor`, `journalist`, dan `contributor` melalui tabel `newsroom_roles`. Akun admin tunggal yang sudah ada tetap memiliki akses penuh secara default.
- **Penulis & Kolaborasi Eksternal**: memisahkan jabatan resmi Tim Redaksi KEMUTNEWS (`EDITORIAL_TEAM` di `src/lib/editorial/editorialTeam.js`) dan mendukung kolaborator pihak luar dengan badge dan afiliasi yang dibedakan jelas.

## 3. Topical Authority, Knowledge Graph & Author Authority

- **Topic Clusters (`/topik`, `/topik/[slug]`, `/admin/topik`)**: Halaman klaster topik beserta subtopik, deskripsi, dan artikel terkait.
- **Knowledge Entities (`/entitas`, `/entitas/[slug]`, `/admin/entitas`)**: Indeks entitas (`person`, `organization`, `location`, `institution`, `event`, `product`, `cultural_heritage`, `concept`). Halaman entitas tanpa artikel/deskripsi otomatis diset `noindex`.
- **Author Authority (`/penulis`, `/penulis/[slug]`, `/admin/penulis`, `/redaksi/pimpinan-redaksi`)**: Direktori & halaman profil penulis dengan `Person` JSON-LD schema.

## 4. Technical SEO, Sitemaps, Redirects & International SEO

- `/sitemap.xml` — Sitemap dinamis meliputi halaman statis, kategori, topik, entitas aktif, penulis aktif, tokoh, dan artikel terbit.
- `/news-sitemap.xml` dan `/sitemap-news.xml` — Google News Sitemap ketat 48 jam terakhir (`id`).
- `/robots.txt` — Mengizinkan crawling publik, memblokir `/admin`, dan mencantumkan seluruh sitemap.
- `/admin/seo` + `middleware.js` — Manajemen Redirect 301/302 permanen dari tabel `redirects`.
- **International SEO (`hreflang`)**: Didukung di `ArticleBuilder` (`language`, `translation_lang`, `translation_slug`) dan hanya mencetak `alternates.languages` apabila artikel benar-benar memiliki versi terjemahan terverifikasi.

## 5. Halaman Kepercayaan & Etika Redaksi

Seluruh halaman transparansi tersedia secara publik:
- `/tentang`, `/redaksi`, `/redaksi/pimpinan-redaksi`, `/kontak`, `/privasi`, `/ketentuan`
- `/pedoman-pemberitaan`, `/cek-fakta`, `/koreksi-dan-hak-jawab`, `/kebijakan-ai`, `/kebijakan-iklan`

## 6. Database Migrations (Supabase SQL Editor)

Jalankan secara berurutan di Supabase Dashboard -> SQL Editor (aman dijalankan ulang / idempoten):
1. `supabase/schema.sql` (skema dasar)
2. `supabase/migrations/20261212_hybrid_editorial_2_0.sql` (blok dinamis, revisi, review, media)
3. `supabase/migrations/20261214_ecosystem_2_0_expansion.sql` (topics, entities, redirects, newsroom_roles, kolom i18n & SEO)

> Catatan: Aplikasi tetap berjalan normal meski migrasi ke-3 belum dijalankan karena metadata artikel tersimpan ganda di envelope terstruktur `KEMUT_EDITORIAL_V2`.

## 7. Environment Variables

Wajib:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` (mis. `https://kemut-news.vercel.app`)

Opsional (Fitur Tambahan Server-Side):
- `GEMINI_API_KEY` (+ opsional `GEMINI_MODEL`) atau `OPENAI_API_KEY` — Asisten Editorial AI (`/api/admin/editorial-ai`)
- `GSC_SITE_URL`, `GSC_CLIENT_EMAIL`, `GSC_PRIVATE_KEY` — Integrasi Google Search Console API nyata di `/admin/analitik`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` — Push notifications
