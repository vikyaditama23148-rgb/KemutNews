import {
  getCategories,
  getAllArticlesForSitemap,
  getTokohList,
  getPublicTopics,
  getPublicEntities,
  getPublicAuthors,
} from "@/lib/data";
import { SITE_URL } from "@/lib/siteConfig";
import { buildSitemapEntries, renderSitemapXml } from "@/lib/seo/sitemapBuilder";

export const dynamic = "force-dynamic";

// Rute XML Sitemap utama di /sitemap.xml
export async function GET() {
  const [categories, articles, tokoh, topics, entities, authors] = await Promise.all([
    getCategories(),
    getAllArticlesForSitemap(),
    getTokohList(),
    getPublicTopics(),
    getPublicEntities(),
    getPublicAuthors(),
  ]);

  const entries = buildSitemapEntries({
    siteUrl: SITE_URL,
    articles,
    categories,
    topics,
    entities,
    authors,
    tokoh,
  });

  const xml = renderSitemapXml(entries);

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
