import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAllPublicArticles } from "@/lib/data";
import { suggestInternalLinks } from "@/lib/editorial/internalLinking";
import { checkSeoAiRateLimit, runSeoAiAssistant } from "@/lib/seo/seoAiService";

export const maxDuration = 60;

export async function POST(req) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rate = checkSeoAiRateLimit(user.email || user.id);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        available: false,
        statusLabel: "Batas Permintaan Tercapai",
        message: `Terlalu banyak permintaan AI dalam 1 menit. Tunggu ${rate.retryAfterSec} detik sebelum mencoba lagi.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const action = String(body?.action || "analyze");
  let linkCandidates = [];

  if (action === "suggest_internal_links" || action === "analyze") {
    try {
      const publicArticles = await getAllPublicArticles(80);
      linkCandidates = suggestInternalLinks(
        {
          currentSlug: body?.slug || "",
          title: body?.title || "",
          excerpt: body?.excerpt || "",
          categorySlug: body?.categorySlug || "",
          tags: Array.isArray(body?.tags) ? body.tags : [],
          topicSlugs: Array.isArray(body?.topicSlugs) ? body.topicSlugs : [],
          entitySlugs: Array.isArray(body?.entitySlugs) ? body.entitySlugs : [],
          focusKeyword: body?.focusKeyword || "",
        },
        publicArticles,
        6
      );
    } catch {
      linkCandidates = [];
    }
  }

  const result = await runSeoAiAssistant({
    action,
    payload: {
      title: body?.title || "",
      excerpt: body?.excerpt || "",
      focusKeyword: body?.focusKeyword || "",
      articleTypeLabel: body?.articleTypeLabel || "Berita Aktual",
      categoryName: body?.categoryName || "",
      content: body?.content || "",
    },
    internalLinkCandidates: linkCandidates,
  });

  return NextResponse.json(result, { status: 200 });
}
