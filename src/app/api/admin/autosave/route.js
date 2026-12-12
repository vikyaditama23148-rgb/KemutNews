import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { id, title, excerpt, content, blocks, subheadline, tags, seo_title, meta_description } = body || {};
  if (!id || !title) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Try extended update first; if DB migration hasn't run yet, fallback to core columns
  const { error: extError } = await supabase
    .from("articles")
    .update({
      title,
      excerpt: excerpt || "",
      content: content || "",
      blocks: Array.isArray(blocks) ? blocks : [],
      subheadline: subheadline || null,
      tags: Array.isArray(tags) ? tags : [],
      seo_title: seo_title || null,
      meta_description: meta_description || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (extError) {
    const { error: coreError } = await supabase
      .from("articles")
      .update({
        title,
        excerpt: excerpt || "",
        content: content || "",
      })
      .eq("id", id);

    if (coreError) {
      return NextResponse.json({ error: coreError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
}
