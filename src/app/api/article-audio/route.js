import { NextResponse } from "next/server";

const ALLOWED_LANGS = new Set(["id", "en"]);
const MAX_QUERY_CHARS = 200;

/**
 * Proxy audio TTS ringan untuk frasa berita pendek (<= 200 karakter).
 * Digunakan otomatis saat browser pengunjung tidak memiliki suara Bahasa Indonesia alami,
 * atau ketika pembaca memilih mode Suara Cloud di pemutar artikel.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawText = String(searchParams.get("q") || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_QUERY_CHARS);
    const rawLang = String(searchParams.get("lang") || "id").toLowerCase();
    const tl = ALLOWED_LANGS.has(rawLang) ? rawLang : "id";

    if (!rawText) {
      return NextResponse.json({ error: "Parameter teks audio wajib diisi." }, { status: 400 });
    }

    const upstreamUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(
      tl
    )}&client=tw-ob&q=${encodeURIComponent(rawText)}`;

    const upstream = await fetch(upstreamUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "audio/mpeg, audio/*;q=0.9",
        Referer: "https://translate.google.com/",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Layanan audio sementara tidak tersedia." },
        { status: 502 }
      );
    }

    const audioBuffer = await upstream.arrayBuffer();
    if (!audioBuffer || audioBuffer.byteLength < 128) {
      return NextResponse.json({ error: "Data audio tidak valid." }, { status: 502 });
    }

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Gagal memproses permintaan audio berita." },
      { status: 500 }
    );
  }
}
