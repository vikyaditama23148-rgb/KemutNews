import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeSpokenText,
  splitIntoNaturalPhrases,
  buildNewsreaderScript,
} from "./newsreaderScript.js";

test("normalizeSpokenText expands Indonesian abbreviations, brand names, currency, and percentages", () => {
  const input =
    "KEMUTNEWS — Acara di Jl. Kapten Tesna No. 21 Kab. Sumenep dihadiri 85% warga dgn anggaran Rp 150.000 (tahap awal).";
  const result = normalizeSpokenText(input, "id");

  assert.match(result, /Kemut News/);
  assert.match(result, /Jalan Kapten Tesna Nomor 21 Kabupaten Sumenep/);
  assert.match(result, /85 persen/);
  assert.match(result, /150\.000 rupiah/);
  assert.doesNotMatch(result, /\(/);
});

test("normalizeSpokenText strips markdown and raw URLs cleanly", () => {
  const input = "**Laporan Utama**: Baca [sumber resmi](https://kemut.id/doc) di https://example.com [1].";
  const result = normalizeSpokenText(input, "id");

  assert.match(result, /Laporan Utama/);
  assert.match(result, /sumber resmi/);
  assert.doesNotMatch(result, /https?:\/\//);
  assert.doesNotMatch(result, /\[1\]/);
});

test("splitIntoNaturalPhrases respects maxChars and splits on sentence/clause boundaries without cutting words", () => {
  const longSentence =
    "Redaksi Kemut News terus memperkuat standar verifikasi berita di lapangan, namun seluruh penulis juga diminta menjaga kejelasan bahasa, sehingga pembaca memperoleh informasi yang utuh dan berimbang setiap hari.";
  const phrases = splitIntoNaturalPhrases(longSentence, 120);

  assert.ok(phrases.length >= 2);
  for (const p of phrases) {
    assert.ok(p.text.length <= 125, `phrase too long: ${p.text.length}`);
  }
  assert.equal(phrases[phrases.length - 1].isSentenceEnd, true);
});

test("buildNewsreaderScript builds structured Indonesian broadcast segments from blocks with pauses and modulation", () => {
  const units = buildNewsreaderScript({
    title: "Inovasi Pers Sekolah Sumenep 2026",
    subheadline: "Kolaborasi liputan lintas kelas mulai digelar",
    categoryName: "Kabar Kemut",
    authorName: "Viky Aditama",
    blocks: [
      { type: "heading", settings: { visible: true }, data: { text: "Latar Belakang Program" } },
      {
        type: "paragraph",
        settings: { visible: true },
        data: { text: "Tim redaksi KEMUTNEWS menyiapkan pelatihan penulisan berita di Jl. Merdeka No. 5." },
      },
      {
        type: "pull_quote",
        settings: { visible: true },
        data: { speaker: "Ketua Redaksi", quote: "Jurnalisme harus jernih dan berpihak pada fakta." },
      },
      {
        type: "read_more",
        settings: { visible: true },
        data: { title: "Artikel Lain", url: "/kategori/opini" },
      },
    ],
    language: "id",
  });

  assert.ok(units.some((u) => u.kind === "intro" && u.text.includes("kanal Kabar Kemut")));
  assert.ok(units.some((u) => u.kind === "headline" && u.rateFactor < 0.95 && u.pauseAfterMs >= 500));
  assert.ok(units.some((u) => u.kind === "quote" && u.text.includes("Kutipan dari Ketua Redaksi")));
  assert.ok(!units.some((u) => u.text.includes("Artikel Lain")));
  assert.ok(units.some((u) => u.kind === "outro" && u.text.includes("Demikian laporan")));
});

test("buildNewsreaderScript falls back gracefully to markdown content", () => {
  const units = buildNewsreaderScript({
    title: "Laporan Khusus",
    content: "## Bagian Satu\n\nParagraf pembuka berita.\n\n> Kutipan penting narasumber.\n\n- Poin kesatu\n- Poin kedua",
    language: "id",
  });

  assert.ok(units.some((u) => u.kind === "heading" && u.text === "Bagian Satu."));
  assert.ok(units.some((u) => u.kind === "quote" && u.text === "Kutipan penting narasumber."));
  assert.ok(units.filter((u) => u.kind === "list_item").length === 2);
});
