import test from "node:test";
import assert from "node:assert/strict";

import { adaptArticleForPress } from "../src/lib/press/articleAdapter.js";
import { analyzeArticleContent } from "../src/lib/press/contentAnalyzer.js";
import {
  buildSingleArticleComposition,
  buildEditionComposition,
} from "../src/lib/press/adaptiveLayoutEngine.js";
import { paginateNewspaper } from "../src/lib/press/paginationEngine.js";
import { compileJpegPagesToPdf } from "../src/lib/press/pdfRenderer.js";

function makeLongBody(paragraphCount = 16) {
  const chunks = [];
  for (let i = 1; i <= paragraphCount; i++) {
    chunks.push(
      `Paragraf liputan mendalam ke-${i}: Keluarga besar KEMUT terus memperkuat dokumentasi digital serta literasi jurnalisme komunitas yang lugas, akurat, dan terverifikasi di berbagai wilayah Nusantara melalui kolaborasi lintas generasi dan pengarsipan sejarah lokal.`
    );
    if (i % 4 === 0) {
      chunks.push(`## Subjudul Bagian ${i / 4}`);
    }
    if (i === 5) {
      chunks.push(`> "Dokumentasi yang baik hari ini adalah warisan bagi generasi berikutnya."`);
    }
  }
  return chunks.join("\n\n");
}

test("1. Short article generates compact single-page newspaper without artificial expansion", () => {
  const originalSnapshot = {
    id: "art-short",
    slug: "kabar-singkat",
    title: "Rapat Koordinasi Warga KEMUT Berjalan Lancar",
    excerpt: "Pertemuan rutin membahas agenda sosial bulan depan.",
    content:
      "Pertemuan koordinasi warga KEMUT dilaksanakan dengan lancar dan penuh kehangatan.\n\nSeluruh perwakilan divisi menyepakati jadwal bakti sosial pada akhir bulan.",
    cover_image_url: null,
    categories: { slug: "kabar-kemut", name: "Kabar KEMUT" },
    authors: { name: "Viky Aditama", role: "Pimpinan Redaksi" },
    published_at: "2026-12-20T08:00:00Z",
  };
  const copyBefore = JSON.stringify(originalSnapshot);

  const adapted = adaptArticleForPress(originalSnapshot);
  const analysis = analyzeArticleContent(adapted);
  assert.equal(analysis.lengthTier, "short");
  assert.equal(analysis.recommendedArchetype, "compact_news");
  assert.equal(analysis.imageCount, 0);

  const comp = buildSingleArticleComposition({ rawArticle: originalSnapshot });
  const paged = paginateNewspaper(comp);

  assert.equal(paged.totalPages, 1);
  assert.equal(paged.pages[0].pageNumber, 1);
  assert.equal(paged.pages[0].archetype, "compact_news");
  // Original CMS article object must remain untouched
  assert.equal(JSON.stringify(originalSnapshot), copyBefore);
});

test("2. Long article with headings and quotes paginates into multiple pages with zero empty pages", () => {
  const longArticle = {
    id: "art-long",
    slug: "laporan-mendalam-kemut",
    title:
      "Transformasi Digitalisasi Arsip Komunitas KEMUT dan Pelestarian Sejarah Daerah Melalui Platform Berita Independen Modern",
    excerpt: "Laporan panjang mengenai dokumentasi digital dan jurnalisme warga.",
    content: makeLongBody(22),
    cover_image_url: "https://example.com/hero.jpg",
    categories: { slug: "kabar-kemut", name: "Kabar KEMUT" },
    authors: { name: "Viky Aditama", role: "Pimpinan Redaksi" },
    published_at: "2026-12-20T08:00:00Z",
  };

  const adapted = adaptArticleForPress(longArticle);
  const analysis = analyzeArticleContent(adapted);
  assert.equal(analysis.lengthTier, "long");
  assert.ok(analysis.blockquoteCount >= 1, "Authentic quote extracted");
  assert.ok(analysis.headlineCharLength > 100, "Long headline measured");

  const comp = buildSingleArticleComposition({
    rawArticle: longArticle,
    config: { paperSize: "A4", orientation: "portrait" },
  });
  // Long headlines should scale smaller cleanly
  assert.ok(comp.headlineFontSize < 34, "Long headline scaled appropriately");

  const paged = paginateNewspaper(comp);
  assert.ok(paged.totalPages >= 2, `Expected multi-page pagination, got ${paged.totalPages}`);

  paged.pages.forEach((p, idx) => {
    assert.equal(p.pageNumber, idx + 1);
    assert.equal(p.totalPages, paged.totalPages);
    const blockCount = p.columnSlots.reduce((sum, col) => sum + col.length, 0);
    assert.ok(blockCount > 0 || Boolean(p.storyHeader), "No empty error pages");
  });
});

test("3. Multi-photo article selects photo_editorial archetype and preserves captions", () => {
  const photoArticle = {
    id: "art-photo",
    slug: "galeri-kegiatan",
    title: "Dokumentasi Bakti Sosial KEMUT",
    excerpt: "Rangkaian potret kegiatan bersama masyarakat.",
    cover_image_url: "https://example.com/cover.jpg",
    image_caption: "Suasana pembukaan acara",
    image_credit: "Tim Dokumentasi",
    blocks: [
      { id: "b1", type: "paragraph", data: { text: "Kegiatan sosial ini diikuti antusias ratusan peserta." }, settings: { visible: true } },
      { id: "b2", type: "single_image", data: { url: "https://example.com/2.jpg", caption: "Pembagian paket", credit: "Redaksi" }, settings: { visible: true } },
      { id: "b3", type: "single_image", data: { url: "https://example.com/3.jpg", caption: "Foto bersama relawan", credit: "Redaksi" }, settings: { visible: true } },
      { id: "b4", type: "paragraph", data: { text: "Penutupan acara berlangsung tertib di halaman sekretariat." }, settings: { visible: true } },
    ],
    categories: { slug: "kegiatan", name: "Kegiatan" },
    authors: { name: "Redaksi KEMUTNEWS", role: "Tim Redaksi" },
    published_at: "2026-12-20T08:00:00Z",
  };

  const adapted = adaptArticleForPress(photoArticle);
  const analysis = analyzeArticleContent(adapted);
  assert.equal(analysis.imageCount, 3);
  assert.equal(analysis.captionCount, 3);
  assert.equal(analysis.recommendedArchetype, "photo_editorial");
});

test("4. Multi-article Edition composes front page, supporting teasers, and internal pages", () => {
  const a1 = {
    id: "e1",
    slug: "berita-1",
    title: "Headline Utama Edisi",
    excerpt: "Ringkasan berita utama.",
    content: makeLongBody(5),
    cover_image_url: "https://example.com/e1.jpg",
    categories: { slug: "kabar-kemut", name: "Kabar KEMUT" },
    authors: { name: "Viky Aditama", role: "Pimpinan Redaksi" },
    published_at: "2026-12-20T08:00:00Z",
  };
  const a2 = {
    id: "e2",
    slug: "berita-2",
    title: "Berita Pendukung Kedua",
    excerpt: "Sorotan kedua.",
    content: makeLongBody(4),
    categories: { slug: "opini", name: "Opini" },
    authors: { name: "Penulis Tamu", role: "Kontributor" },
    published_at: "2026-12-20T08:00:00Z",
  };
  const a3 = {
    id: "e3",
    slug: "berita-3",
    title: "Liputan Rubrik Budaya",
    excerpt: "Liputan dalam.",
    content: makeLongBody(4),
    categories: { slug: "budaya", name: "Budaya" },
    authors: { name: "Redaksi", role: "Editor" },
    published_at: "2026-12-20T08:00:00Z",
  };

  const comp = buildEditionComposition({
    editionMeta: {
      editionTitle: "KEMUT Edisi Akhir Tahun",
      editionNumber: "Ed. 12",
      publicationDate: "2026-12-21",
    },
    articleEntries: [
      { article_id: "e1", role: "headline", rawArticle: a1, position: 0 },
      { article_id: "e2", role: "supporting", rawArticle: a2, position: 1 },
      { article_id: "e3", role: "section", rawArticle: a3, position: 2 },
    ],
    config: { paperSize: "A3", orientation: "portrait" },
  });

  const paged = paginateNewspaper(comp);
  assert.ok(paged.totalPages >= 3, "Edition generates front page + internal story pages");
  assert.equal(paged.pages[0].isFirstPage, true);
  assert.equal(paged.pages[0].paper.id, "A3");
  assert.ok(paged.pages[0].supportingTeasers.length >= 1, "Front page lists supporting teasers");
});

test("5. PDF 1.4 compiler emits valid binary PDFs for A4 and A3 dimensions", () => {
  const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);

  const a4Bytes = compileJpegPagesToPdf(
    [{ jpegBytes: dummyJpeg, widthPx: 794, heightPx: 1123, ptWidth: 595.28, ptHeight: 841.89 }],
    { title: "Test A4", author: "Viky Aditama" }
  );
  const a4Text = new TextDecoder().decode(a4Bytes);
  assert.ok(a4Text.startsWith("%PDF-1.4"), "Valid PDF 1.4 header");
  assert.ok(a4Text.includes("/MediaBox [0 0 595.28 841.89]"), "Exact A4 MediaBox points");
  assert.ok(a4Text.includes("/Count 1"), "Exact page count");
  assert.ok(a4Text.trimEnd().endsWith("%%EOF"), "Valid PDF EOF marker");

  const a3BleedBytes = compileJpegPagesToPdf(
    [
      { jpegBytes: dummyJpeg, widthPx: 1123, heightPx: 1587, ptWidth: 841.89, ptHeight: 1190.55, bleedMm: 3 },
      { jpegBytes: dummyJpeg, widthPx: 1123, heightPx: 1587, ptWidth: 841.89, ptHeight: 1190.55, bleedMm: 3 },
    ],
    { title: "Test A3 Bleed" }
  );
  const a3Text = new TextDecoder().decode(a3BleedBytes);
  assert.ok(a3Text.includes("/Count 2"), "Multi-page A3 count");
  assert.ok(a3Text.includes("/MediaBox [0 0 858.9 1207.56]"), "Exact A3 + 3mm bleed dimensions");
});

import {
  resolveFramedBoxMetrics,
  getImageRenderStyles,
} from "../src/lib/press/photoFraming.js";

test("6. Manual photo adjustments apply to lead and inline images without mutating source CMS article", () => {
  const sourceArticle = {
    id: "art-manual-photo",
    slug: "liputan-foto-manual",
    title: "Festival Budaya Pesisir KEMUT",
    excerpt: "Dokumentasi pentas seni warga.",
    cover_image_url: "https://example.com/hero.jpg",
    image_caption: "Caption Asli CMS",
    image_credit: "Kredit Asli",
    blocks: [
      { id: "p1", type: "paragraph", data: { text: "Paragraf pembuka liputan." }, settings: { visible: true } },
      {
        id: "img2",
        type: "single_image",
        data: { url: "https://example.com/second.jpg", caption: "Foto Kedua CMS", credit: "Tim A" },
        settings: { visible: true },
      },
      { id: "p2", type: "paragraph", data: { text: "Paragraf kedua penutup liputan." }, settings: { visible: true } },
      { id: "p3", type: "paragraph", data: { text: "Paragraf ketiga lanjutan liputan." }, settings: { visible: true } },
    ],
    categories: { slug: "kegiatan", name: "Kegiatan" },
    authors: { name: "Viky Aditama", role: "Pimpinan Redaksi" },
    published_at: "2026-12-30T08:00:00Z",
  };

  const snapshotBefore = JSON.stringify(sourceArticle);

  const comp = buildSingleArticleComposition({
    rawArticle: sourceArticle,
    config: {
      paperSize: "A4",
      orientation: "portrait",
      photoAdjustments: {
        lead: {
          aspectPreset: "3:4",
          fitMode: "contain-blur",
          focalX: 40,
          focalY: 20,
          zoom: 1.35,
          widthPercent: 60,
          align: "center",
          heightScale: 1.2,
          caption: "Caption Khusus Koran",
          credit: "Redaksi Cetak",
        },
        "inline:https://example.com/second.jpg": {
          aspectPreset: "1:1",
          fitMode: "contain-paper",
          focalX: 50,
          focalY: 15,
          widthPercent: 80,
          align: "right",
        },
      },
    },
  });

  // CMS article object stays immutable
  assert.equal(JSON.stringify(sourceArticle), snapshotBefore);

  // Lead image carries manual adjustments
  assert.equal(comp.leadStory.image.aspectPreset, "3:4");
  assert.ok(Math.abs(comp.leadStory.image.aspectRatio - 0.75) < 0.01);
  assert.equal(comp.leadStory.image.fitMode, "contain-blur");
  assert.equal(comp.leadStory.image.focalX, 40);
  assert.equal(comp.leadStory.image.focalY, 20);
  assert.equal(comp.leadStory.image.zoom, 1.35);
  assert.equal(comp.leadStory.image.widthPercent, 60);
  assert.equal(comp.leadStory.image.align, "center");
  assert.equal(comp.leadStory.image.caption, "Caption Khusus Koran");
  assert.equal(comp.leadStory.image.credit, "Redaksi Cetak");

  // Inline image inside bodyItems carries manual adjustments
  const inlineBlock = comp.leadStory.bodyItems.find((b) => b.type === "inline_image");
  assert.ok(inlineBlock, "Inline secondary image preserved");
  assert.equal(inlineBlock.image.fitMode, "contain-paper");
  assert.equal(inlineBlock.image.aspectRatio, 1);
  assert.equal(inlineBlock.image.widthPercent, 80);
  assert.equal(inlineBlock.image.align, "right");

  // Framing geometry & CSS transform math consistency
  const metrics = resolveFramedBoxMetrics(688, 300, comp.leadStory.image);
  assert.equal(metrics.boxW, Math.round(688 * 0.6));
  assert.ok(metrics.offsetX > 0, "Centered narrow box computes horizontal offset");
  const styles = getImageRenderStyles(comp.leadStory.image);
  assert.equal(styles.objectFit, "contain");
  assert.equal(styles.objectPosition, "40% 20%");
  assert.equal(styles.transform, "scale(1.35)");
  assert.equal(styles.transformOrigin, "40% 20%");

  const paged = paginateNewspaper(comp);
  assert.ok(paged.totalPages >= 1);
});

import {
  PRESS_THEMES,
  SOCIAL_POST_STYLES,
  getPressTheme,
  getSocialStyleMeta,
} from "../src/lib/press/templateRegistry.js";

test("7. Modern press themes and social post styles propagate cleanly through composition and pagination", () => {
  assert.equal(PRESS_THEMES.length, 3);
  assert.equal(SOCIAL_POST_STYLES.length, 4);
  assert.equal(getPressTheme("swiss_cobalt").palette.accentCrimson, "#1d4ed8");
  assert.equal(getSocialStyleMeta("broadsheet_zine").label, "Koran Modern Swiss");

  const comp = buildSingleArticleComposition({
    rawArticle: {
      id: "art-theme",
      slug: "uji-tema-modern",
      title: "Desain Surat Kabar Digital Modern KEMUT PRESS",
      excerpt: "Ringkasan laporan.",
      content: "Isi paragraf laporan modern untuk menguji propagasi tema koran digital.",
      categories: { slug: "kabar-kemut", name: "Kabar KEMUT" },
      authors: { name: "Viky Aditama", role: "Pimpinan Redaksi" },
      published_at: "2027-01-01T08:00:00Z",
    },
    config: { pressTheme: "swiss_cobalt" },
  });

  assert.equal(comp.pressTheme, "swiss_cobalt");
  const paged = paginateNewspaper(comp);
  assert.equal(paged.pages[0].pressTheme, "swiss_cobalt");
});
