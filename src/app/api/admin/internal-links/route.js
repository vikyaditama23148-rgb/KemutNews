import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAllPublicArticles } from "@/lib/data";
import { suggestInternalLinks } from "@/lib/editorial/internalLinking";

export async function POST(req) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const articles = await getAllPublicArticles(80);
    const suggestions = suggestInternalLinks(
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
      articles,
      6
    );
    return NextResponse.json({ suggestions });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Gagal memproses rekomendasi tautan." },
      { status: 500 }
    );
  }
}
