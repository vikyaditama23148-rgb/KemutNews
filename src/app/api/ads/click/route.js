import { NextResponse } from "next/server";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";

export async function POST(request) {
  try {
    if (!isSupabaseConfigured || !supabase) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const body = await request.json().catch(() => ({}));
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await supabase.rpc("increment_brand_ad_click", { ad_id: id });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
