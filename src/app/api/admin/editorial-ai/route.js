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

  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openAiKey) {
    return NextResponse.json({
      available: false,
      message:
        "Provider AI eksternal belum dikonfigurasi (GEMINI_API_KEY atau OPENAI_API_KEY tidak ditemukan di environment server). Gunakan analisis struktur, keterbacaan, SEO, dan cek fakta lokal di panel sebelah kiri.",
    });
  }

  const prompt = `Sebagai asisten editor berita profesional berbahasa Indonesia (tanpa mengarang fakta, sumber, atau kutipan baru), berikan 3 saran ringkas perbaikan struktur, kejelasan headline, dan peluang penyajian tabel/poin untuk draf artikel berikut:\n\nJudul: ${body?.title || "-"}\nRingkasan: ${body?.excerpt || "-"}\nIsi:\n${String(body?.content || "").slice(0, 3000)}`;

  try {
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "Tidak ada respons.";
      return NextResponse.json({ available: true, provider: "Google Gemini", suggestion: text });
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 450,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || "Tidak ada respons.";
    return NextResponse.json({ available: true, provider: "OpenAI", suggestion: text });
  } catch (err) {
    return NextResponse.json({
      available: false,
      message: `Gagal menghubungi provider AI eksternal: ${err.message}`,
    });
  }
}
