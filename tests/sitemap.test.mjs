import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_PRODUCTION_SITE_URL,
  MAX_SITEMAP_URLS,
  buildSitemapEntries,
  hasNoIndexDirective,
  prepareSitemapArticles,
  renderSitemapXml,
  resolveArticleLastModified,
  resolveArticleSitemapUrl,
  resolveValidImageUrl,
} from "../src/lib/seo/sitemapBuilder.js";
import { embedEditorialEnvelope, hydrateArticleEditorialData } from "../src/lib/editorial/articleCodec.js";

test("1. hasNoIndexDirective detects all noindex / none formats while allowing indexable directives", () => {
  assert.equal(hasNoIndexDirective("noindex, follow"), true);
  assert.equal(hasNoIndexDirective("noindex,nofollow"), true);
  assert.equal(hasNoIndexDirective("NOINDEX, FOLLOW"), true);
  assert.equal(hasNoIndexDirective("none"), true);
  assert.equal(hasNoIndexDirective("index, noindex"), true);

  assert.equal(hasNoIndexDirective("index, follow"), false);
  assert.equal(hasNoIndexDirective("index,follow"), false);
  assert.equal(hasNoIndexDirective(""), false);
  assert.equal(hasNoIndexDirective(null), false);
});

test("2. prepareSitemapArticles excludes draft, future scheduled, noindex, duplicates, and cross-domain canonicals", () => {
  const nowMs = Date.parse("2026-12-31T08:00:00.000Z");

  // Also test real envelope hydration path used by normalizeDbArticle
  const envelopeContent = embedEditorialEnvelope("Konten rahasia", {
    editorial_status: "published",
    robots_directive: "noindex,nofollow",
  });
  const hydratedHidden = hydrateArticleEditorialData({
    slug: "artikel-noindex-envelope",
    title: "Rahasia",
    content: envelopeContent,
    published_at: "2026-12-20T08:00:00.000Z",
  });

  const articles = [
    {
      slug: "berita-utama",
      title: "Berita Utama & Terpercaya",
      editorial_status: "published",
      robots_directive: "index, follow",
      published_at: "2026-12-20T08:00:00.000Z",
      updated_at: "2026-12-21T10:30:00.000Z",
      cover_image_url: "https://cdn.kemut.id/images/utama.jpg",
      image_caption: "Foto utama & kegiatan",
      category: { slug: "kabar-kemut" },
    },
    {
      // Duplicate slug should be deduplicated
      slug: "berita-utama",
      title: "Duplikat",
      editorial_status: "published",
      published_at: "2026-12-20T08:00:00.000Z",
    },
    {
      slug: "draf-redaksi",
      title: "Masih Draf",
      editorial_status: "draft",
      published_at: "2026-12-20T08:00:00.000Z",
    },
    {
      slug: "terjadwal-masa-depan",
      title: "Terjadwal Tahun Depan",
      editorial_status: "scheduled",
      scheduled_at: "2027-01-05T08:00:00.000Z",
      published_at: "2026-12-20T08:00:00.000Z",
    },
    {
      slug: "terjadwal-sudah-terbit",
      title: "Terjadwal Sudah Waktunya",
      editorial_status: "scheduled",
      scheduled_at: "2026-12-30T08:00:00.000Z",
      published_at: "2026-12-30T08:00:00.000Z",
    },
    {
      slug: "artikel-noindex-langsung",
      title: "Jangan Diindeks",
      editorial_status: "published",
      robots_directive: "noindex, follow",
      published_at: "2026-12-22T08:00:00.000Z",
    },
    {
      slug: "artikel-noindex-envelope",
      title: "Jangan Diindeks Envelope",
      ...hydratedHidden,
      published_at: "2026-12-20T08:00:00.000Z",
    },
    {
      slug: "sindikasi-eksternal",
      title: "Sindikasi Domain Lain",
      editorial_status: "published",
      canonical_url: "https://media-partner.example.com/berita-asli",
      published_at: "2026-12-20T08:00:00.000Z",
    },
  ];

  const prepared = prepareSitemapArticles(articles, {
    siteUrl: DEFAULT_PRODUCTION_SITE_URL,
    nowMs,
  });

  const slugs = prepared.map((a) => a.slug);
  assert.deepEqual(slugs, ["berita-utama", "terjadwal-sudah-terbit"]);
  assert.equal(prepared[0].lastModified, "2026-12-21T10:30:00.000Z");
  assert.equal(prepared[1].lastModified, "2026-12-30T08:00:00.000Z");
});

test("3. Canonical URLs normalize trailing slashes and enforce same-origin domain", () => {
  assert.equal(
    resolveArticleSitemapUrl({ slug: "/berita-test/", canonical_url: "" }, "https://kemut-news.vercel.app/"),
    "https://kemut-news.vercel.app/artikel/berita-test"
  );
  assert.equal(
    resolveArticleSitemapUrl(
      { slug: "a", canonical_url: "https://kemut-news.vercel.app/artikel/khusus/" },
      "https://kemut-news.vercel.app"
    ),
    "https://kemut-news.vercel.app/artikel/khusus"
  );
  assert.equal(
    resolveArticleSitemapUrl({ slug: "a", canonical_url: "/artikel/relatif/" }, "https://kemut-news.vercel.app"),
    "https://kemut-news.vercel.app/artikel/relatif"
  );
  assert.equal(
    resolveArticleSitemapUrl(
      { slug: "a", canonical_url: "https://outside.example.com/artikel/a" },
      "https://kemut-news.vercel.app"
    ),
    null
  );
  assert.equal(resolveArticleSitemapUrl({ slug: "   " }, "https://kemut-news.vercel.app"), null);
});

test("4. Image URL validation keeps valid absolute/relative URLs and drops broken/unsafe ones", () => {
  assert.equal(
    resolveValidImageUrl("https://cdn.example.com/photo.jpg?w=800&fit=crop", DEFAULT_PRODUCTION_SITE_URL),
    "https://cdn.example.com/photo.jpg?w=800&fit=crop"
  );
  assert.equal(
    resolveValidImageUrl("/images/cover.png", "https://kemut-news.vercel.app/"),
    "https://kemut-news.vercel.app/images/cover.png"
  );
  assert.equal(resolveValidImageUrl("", DEFAULT_PRODUCTION_SITE_URL), null);
  assert.equal(resolveValidImageUrl("data:image/png;base64,AAAA", DEFAULT_PRODUCTION_SITE_URL), null);
  assert.equal(resolveValidImageUrl("not-a-valid-url", DEFAULT_PRODUCTION_SITE_URL), null);
});

test("5. resolveArticleLastModified never fabricates current request timestamp", () => {
  assert.equal(
    resolveArticleLastModified({
      updated_at: "2026-12-25T12:00:00Z",
      published_at: "2026-12-20T08:00:00Z",
    }),
    "2026-12-25T12:00:00.000Z"
  );
  assert.equal(
    resolveArticleLastModified({
      updated_at: null,
      published_at: "2026-12-20T08:00:00Z",
    }),
    "2026-12-20T08:00:00.000Z"
  );
  assert.equal(resolveArticleLastModified({ updated_at: null, published_at: null }), null);
});

test("6. renderSitemapXml produces well-formed escaped XML with Image Sitemap namespace and enforces URL limit", () => {
  const articles = prepareSitemapArticles(
    [
      {
        slug: "laporan-spesial",
        title: `Inovasi "KEMUT" & Literasi <2026>`,
        editorial_status: "published",
        published_at: "2026-12-20T08:00:00Z",
        updated_at: "2026-12-24T09:15:00Z",
        cover_image_url: "https://cdn.kemut.id/foto.jpg?a=1&b=2",
        image_caption: "Suasana & dokumentasi",
        category: { slug: "edukasi" },
      },
    ],
    { siteUrl: DEFAULT_PRODUCTION_SITE_URL }
  );

  const entries = buildSitemapEntries({
    siteUrl: DEFAULT_PRODUCTION_SITE_URL,
    articles,
    categories: [{ slug: "edukasi" }],
    topics: [{ slug: "literasi" }],
    entities: [{ slug: "kemut", articleCount: 1 }],
    authors: [{ profileHref: "/penulis/andi", articleCount: 1 }],
    tokoh: [{ slug: "tokoh-1", name: "Tokoh & Warga", photo_url: "/tokoh.jpg" }],
  });

  const xml = renderSitemapXml(entries);

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(xml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  assert.ok(xml.includes("<loc>https://kemut-news.vercel.app/artikel/laporan-spesial</loc>"));
  assert.ok(xml.includes("<lastmod>2026-12-24T09:15:00.000Z</lastmod>"));
  assert.ok(xml.includes("<image:loc>https://cdn.kemut.id/foto.jpg?a=1&amp;b=2</image:loc>"));
  assert.ok(xml.includes("<image:title>Inovasi &quot;KEMUT&quot; &amp; Literasi &lt;2026&gt;</image:title>"));
  assert.ok(xml.includes("<image:caption>Suasana &amp; dokumentasi</image:caption>"));
  assert.ok(xml.endsWith("</urlset>\n"));

  // Ensure static pages without timestamps did not fabricate today's date in <lastmod>
  const staticPrivacyBlock = xml.match(/<url>\s*<loc>https:\/\/kemut-news\.vercel\.app\/privasi<\/loc>[\s\S]*?<\/url>/);
  assert.ok(staticPrivacyBlock && !staticPrivacyBlock[0].includes("<lastmod>"));

  // Ensure URL cap enforcement at 50,000
  const hugeEntries = Array.from({ length: 50050 }, (_, i) => ({
    url: `https://kemut-news.vercel.app/artikel/item-${i}`,
  }));
  const hugeXml = renderSitemapXml(hugeEntries);
  const locCount = (hugeXml.match(/<loc>/g) || []).length;
  assert.equal(locCount, MAX_SITEMAP_URLS);
});
