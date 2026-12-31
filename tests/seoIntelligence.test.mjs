import test from "node:test";
import assert from "node:assert/strict";

import { evaluateArticleSeoIntelligence } from "../src/lib/seo/seoIntelligence.js";
import { checkSeoAiRateLimit, runSeoAiAssistant } from "../src/lib/seo/seoAiService.js";

function basePublishedArticle(overrides = {}) {
  return {
    title: "Festival Literasi Pelajar Sumenep 2026 Dorong Minat Baca Warga",
    subheadline: "Ratusan pelajar dan pegiat komunitas berkumpul di Pendopo Keraton",
    excerpt:
      "Kegiatan Festival Literasi Pelajar Sumenep 2026 mempertemukan pegiat komunitas dan pelajar untuk membangun budaya baca dan jurnalisme warga.",
    slug: "festival-literasi-pelajar-sumenep-2026",
    coverUrl: "https://cdn.kemut.id/covers/festival-literasi.jpg",
    imageCaption: "Pelajar membaca buku di stan Festival Literasi Sumenep",
    imageCredit: "Tim Redaksi",
    seoTitle: "Festival Literasi Pelajar Sumenep 2026 Dorong Minat Baca",
    metaDescription:
      "Festival Literasi Pelajar Sumenep 2026 mempertemukan pegiat literasi dan pelajar untuk membangun budaya baca di Kabupaten Sumenep.",
    canonicalUrl: "",
    focusKeyword: "festival literasi pelajar sumenep",
    robotsDirective: "index, follow",
    editorialStatus: "published",
    division: "newsroom",
    articleType: "straight_news",
    categoryId: "cat-1",
    categoryName: "Kabar KEMUT",
    categorySlug: "kabar-kemut",
    authorName: "Viky Aditama",
    sources: [{ label: "Dinas Pendidikan Sumenep", url: "https://sumenepkab.go.id" }],
    blocks: [
      {
        id: "b1",
        type: "paragraph",
        settings: { visible: true },
        data: {
          text: "Festival literasi pelajar Sumenep tahun ini menghadirkan diskusi buku dan lokakarya menulis berita warga yang diikuti ratusan peserta dari berbagai kecamatan di Madura.",
        },
      },
      {
        id: "b2",
        type: "heading",
        settings: { visible: true },
        data: { text: "Kolaborasi Komunitas dan Sekolah" },
      },
      {
        id: "b3",
        type: "paragraph",
        settings: { visible: true },
        data: {
          text: "Selain pameran buku, acara juga menggelar sesi berbagi pengalaman menulis laporan kegiatan bersama tim redaksi dan pustakawan daerah secara terbuka bagi seluruh siswa.",
        },
      },
      {
        id: "b4",
        type: "single_image",
        settings: { visible: true },
        data: {
          url: "https://cdn.kemut.id/articles/diskusi-literasi.jpg",
          alt: "Peserta lokakarya menulis berita bersama pengajar komunitas",
          caption: "Suasana diskusi",
        },
      },
      {
        id: "b5",
        type: "related_articles",
        settings: { visible: true },
        data: {
          title: "Baca Juga",
          articles: [{ title: "Perpustakaan Komunitas KEMUT", url: "/artikel/perpustakaan-komunitas-kemut" }],
        },
      },
    ],
    ...overrides,
  };
}

const getCheck = (ev, id) => ev.checks.find((c) => c.id === id);

test("1. Judul kosong memicu check merah dan technical blocker", () => {
  const ev = evaluateArticleSeoIntelligence(basePublishedArticle({ title: "", seoTitle: "" }));
  assert.equal(getCheck(ev, "seo_title").status, "red");
  assert.ok(ev.technicalBlockers.some((b) => b.id === "blocker_title"));
});

test("2. Judul terlalu panjang (>75 karakter) mendapat peringatan kuning tanpa blokir fatal", () => {
  const longTitle =
    "Laporan Lengkap Rangkaian Kegiatan Festival Literasi dan Kebudayaan Masyarakat Nusantara di Kabupaten Sumenep Tahun Anggaran Berjalan";
  const ev = evaluateArticleSeoIntelligence(basePublishedArticle({ title: longTitle, seoTitle: "" }));
  const check = getCheck(ev, "seo_title");
  assert.equal(check.status, "yellow");
  assert.match(check.description, /panjang/i);
});

test("3. Focus keyword tidak ditemukan di judul & isi terdeteksi merah", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({ focusKeyword: "ekonomi maritim kalimantan" })
  );
  const check = getCheck(ev, "focus_keyword");
  assert.equal(check.status, "red");
  assert.equal(ev.keywordAnalysis.placement.title, false);
  assert.equal(ev.keywordAnalysis.placement.body, false);
});

test("4. Meta description kosong (tanpa excerpt) memicu indikator merah", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({ metaDescription: "", excerpt: "" })
  );
  assert.equal(getCheck(ev, "meta_description").status, "red");
  assert.equal(ev.metrics.hasMetaDescription, false);
});

test("5. Slug tidak valid terdeteksi merah dan masuk technical blocker", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({ slug: "Berita Tidak Valid!!" })
  );
  assert.equal(getCheck(ev, "url_slug").status, "red");
  assert.ok(ev.technicalBlockers.some((b) => b.id === "blocker_slug"));
});

test("6. Artikel tanpa gambar sampul memicu indikator merah pada Image SEO", () => {
  const ev = evaluateArticleSeoIntelligence(basePublishedArticle({ coverUrl: "" }));
  assert.equal(getCheck(ev, "image_seo").status, "red");
});

test("7. Gambar inline tanpa alt text terdeteksi kuning pada Image SEO", () => {
  const base = basePublishedArticle();
  const modifiedBlocks = base.blocks.map((b) =>
    b.type === "single_image" ? { ...b, data: { ...b.data, alt: "" } } : b
  );
  const ev = evaluateArticleSeoIntelligence(basePublishedArticle({ blocks: modifiedBlocks }));
  const check = getCheck(ev, "image_seo");
  assert.equal(check.status, "yellow");
  assert.ok(ev.metrics.missingImageAltCount >= 1);
});

test("8. Artikel panjang tanpa heading H2 disarankan menambah heading, sedangkan berita singkat tidak dipaksa", () => {
  const longPara = Array(95).fill("Kalimat liputan pendidikan daerah yang faktual dan berimbang.").join(" ");
  const longNoHeading = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      blocks: [{ id: "p", type: "paragraph", settings: { visible: true }, data: { text: longPara } }],
    })
  );
  assert.equal(getCheck(longNoHeading, "heading_structure").status, "yellow");

  const shortNews = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      articleType: "breaking_news",
      blocks: [
        {
          id: "p1",
          type: "paragraph",
          settings: { visible: true },
          data: { text: "Hujan deras mengguyur wilayah kota sejak pagi hari dan warga diimbau berhati-hati saat berkendara menuju sekolah dan kantor." },
        },
      ],
    })
  );
  assert.equal(getCheck(shortNews, "heading_structure").status, "green");
});

test("9. Artikel tanpa internal links mendapat status kuning dengan saran tautan kontekstual", () => {
  const base = basePublishedArticle();
  const noLinkBlocks = base.blocks.filter((b) => b.type !== "related_articles");
  const ev = evaluateArticleSeoIntelligence(basePublishedArticle({ blocks: noLinkBlocks }));
  const check = getCheck(ev, "internal_linking");
  assert.equal(check.status, "yellow");
  assert.equal(ev.metrics.internalLinksCount, 0);
});

test("10. Artikel noindex memicu Technical Blocker terpisah meskipun skor editorial tinggi", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({ robotsDirective: "noindex, follow" })
  );
  assert.ok(ev.score >= 70, `Skor editorial tetap terukur (${ev.score})`);
  assert.equal(getCheck(ev, "robots_directive").status, "red");
  assert.ok(ev.technicalBlockers.some((b) => b.id === "blocker_noindex"));
});

test("11. Artikel draft ditandai sebagai Technical Blocker status publikasi", () => {
  const ev = evaluateArticleSeoIntelligence(basePublishedArticle({ editorialStatus: "draft" }));
  assert.equal(ev.metrics.isPublishedLive, false);
  assert.ok(ev.technicalBlockers.some((b) => b.id === "blocker_status"));
});

test("12. Artikel scheduled masa depan mendapat blocker belum tayang, scheduled lampau dianggap tayang", () => {
  const nowMs = Date.parse("2026-12-31T08:00:00Z");
  const future = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      editorialStatus: "scheduled",
      scheduledAt: "2027-01-10T08:00:00Z",
      nowMs,
    })
  );
  assert.equal(future.metrics.isPublishedLive, false);
  assert.ok(future.technicalBlockers.some((b) => b.id === "blocker_status"));

  const past = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      editorialStatus: "scheduled",
      scheduledAt: "2026-12-30T08:00:00Z",
      nowMs,
    })
  );
  assert.equal(past.metrics.isPublishedLive, true);
  assert.ok(!past.technicalBlockers.some((b) => b.id === "blocker_status"));
});

test("13. Artikel published lengkap mencapai skor Excellent (>= 80) dan bebas Technical Blocker", () => {
  const richParagraph = Array(40)
    .fill("Festival literasi pelajar Sumenep membuka akses bacaan bermutu bagi masyarakat Madura.")
    .join(" ");
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      blocks: [
        { id: "p1", type: "paragraph", settings: { visible: true }, data: { text: richParagraph } },
        ...basePublishedArticle().blocks.slice(1),
      ],
    })
  );
  assert.ok(ev.score >= 80, `Expected Excellent >= 80, got ${ev.score}`);
  assert.equal(ev.grade, "Excellent");
  assert.equal(ev.color, "green");
  assert.equal(ev.technicalBlockers.length, 0);
});

test("14. Canonical tidak valid memicu indikator merah & Technical Blocker", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({ canonicalUrl: "http://[invalid-host" })
  );
  assert.equal(getCheck(ev, "canonical_url").status, "red");
  assert.ok(ev.technicalBlockers.some((b) => b.id === "blocker_canonical_invalid"));
});

test("15. Konteks Artikel Opini tidak mewajibkan sumber atau banyak heading", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      division: "opinion",
      articleType: "opinion",
      sources: [],
      blocks: [
        {
          id: "p1",
          type: "paragraph",
          settings: { visible: true },
          data: {
            text: Array(45)
              .fill("Budaya membaca di ruang publik perlu ditumbuhkan dari keluarga dan sekolah secara konsisten.")
              .join(" "),
          },
        },
      ],
    })
  );
  assert.equal(ev.profile.id, "opinion");
  assert.equal(getCheck(ev, "editorial_metadata").status, "green");
  assert.equal(getCheck(ev, "heading_structure").status, "green");
});

test("16. Konteks Artikel Berita Aktual menggunakan profil Berita Aktual dan menilai kesesuaian NewsArticle", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({ division: "newsroom", articleType: "breaking_news" })
  );
  assert.equal(ev.profile.id, "actual_news");
  assert.equal(getCheck(ev, "structured_data").status, "green");
});

test("17. Konteks Artikel Profil Tokoh mengaktifkan profil Profil Tokoh & Biografi", () => {
  const ev = evaluateArticleSeoIntelligence(
    basePublishedArticle({
      division: "knowledge",
      articleType: "biography",
      title: "Biografi Ki Hajar Dewantara Pelopor Pendidikan Indonesia",
    })
  );
  assert.equal(ev.profile.id, "profile_tokoh");
});

test("18. AI provider tidak dikonfigurasi mengembalikan status aman tanpa crash", async () => {
  const res = await runSeoAiAssistant({
    action: "analyze",
    payload: { title: "Uji Coba", content: "Isi artikel berita." },
    env: {},
  });
  assert.equal(res.available, false);
  assert.equal(res.statusLabel, "Belum Dikonfigurasi");
  assert.match(res.message, /Rule-Based SEO/i);
});

test("19. AI provider error (HTTP 500) ditangani graceful dan menyertakan fallback pesan aman", async () => {
  const failingFetch = async () =>
    new Response(JSON.stringify({ error: { message: "Upstream error" } }), { status: 500 });

  const res = await runSeoAiAssistant({
    action: "suggest_title",
    payload: { title: "Uji Coba", content: "Isi artikel berita." },
    env: { GEMINI_API_KEY: "dummy-test-key" },
    fetchFn: failingFetch,
  });

  assert.equal(res.available, false);
  assert.equal(res.statusLabel, "Gagal Terhubung");
  assert.match(res.message, /Rule-Based SEO Engine tetap aktif/i);
});

test("20. Evaluasi real-time bersifat deterministik, bereaksi terhadap perubahan pengetikan, dan rate limiter AI berfungsi", () => {
  const inputBefore = basePublishedArticle({ metaDescription: "", excerpt: "" });
  const eval1 = evaluateArticleSeoIntelligence(inputBefore);
  const eval2 = evaluateArticleSeoIntelligence(inputBefore);
  assert.deepEqual(eval1.score, eval2.score);
  assert.deepEqual(eval1.checks, eval2.checks);

  const inputAfterTypingMeta = basePublishedArticle({
    metaDescription:
      "Festival Literasi Pelajar Sumenep 2026 mempertemukan pegiat komunitas dan pelajar guna memperkuat minat baca masyarakat.",
  });
  const evalAfter = evaluateArticleSeoIntelligence(inputAfterTypingMeta);
  assert.ok(evalAfter.score > eval1.score, "Skor SEO meningkat real-time setelah meta description diisi");

  // Verifikasi rate limiter per admin
  for (let i = 0; i < 12; i++) {
    assert.equal(checkSeoAiRateLimit("editor@kemut.id", 1_000_000).allowed, true);
  }
  const blocked = checkSeoAiRateLimit("editor@kemut.id", 1_000_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test("21. Model Gemini yang timeout otomatis fallback ke model cadangan yang sehat", async () => {
  let calls = 0;
  const fallbackFetch = async () => {
    calls += 1;
    if (calls === 1) {
      throw new Error("The operation was aborted due to timeout");
    }
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ summary: "OK", items: [{ title: "Judul Alternatif", reason: "Jelas" }] }) }],
            },
          },
        ],
        usageMetadata: { totalTokenCount: 120 },
      }),
      { status: 200 }
    );
  };

  const res = await runSeoAiAssistant({
    action: "suggest_title",
    payload: { title: "Judul Awal", content: "Isi berita singkat." },
    env: { GEMINI_API_KEY: "dummy-test-key" },
    fetchFn: fallbackFetch,
  });

  assert.equal(res.available, true);
  assert.equal(calls, 2);
  assert.equal(res.structured.items[0].title, "Judul Alternatif");
  assert.equal(res.usage.totalTokens, 120);
});
