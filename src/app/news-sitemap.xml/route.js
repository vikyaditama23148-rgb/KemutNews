import { getRecentNewsForNewsSitemap } from "@/lib/data";
import { SITE_URL, SITE_NAME } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Google News Sitemap: strictly articles published within the last 48 hours (2 days)
export async function GET() {
  const articles = await getRecentNewsForNewsSitemap();

  const itemsXml = articles
    .map((a) => {
      const pubDate = a.published_at ? new Date(a.published_at).toISOString() : new Date().toISOString();
      const keywords = Array.isArray(a.tags) && a.tags.length > 0
        ? `<news:keywords>${escapeXml(a.tags.join(", "))}</news:keywords>`
        : "";
      return `  <url>
    <loc>${escapeXml(`${SITE_URL}/artikel/${a.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>id</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
      ${keywords}
    </news:news>
  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${itemsXml}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
