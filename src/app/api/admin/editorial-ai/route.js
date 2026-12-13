import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const DEFAULT_GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
];

/** Strip whitespace and any leading `models/` prefix from a Gemini model ID. */
function normalizeGeminiModel(model) {
  return String(model || "")
    .trim()
    .replace(/^models\//i, "");
}

function formatGeminiError(result) {
  return `Gemini HTTP ${result?.status || 404}${result?.errorMessage ? `: ${result.errorMessage}` : ""}`;
}

/** Invoke Gemini `generateContent` for a single model ID. */
async function callGeminiGenerate(geminiKey, model, prompt) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      errorMessage: json?.error?.message || "",
    };
  }

  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "Tidak ada respons.";
  return { ok: true, status: res.status, text };
}

/** Query available `generateContent`-capable Gemini text models for the configured API key. */
async function discoverGeminiModels(geminiKey) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}`
  );
  if (!res.ok) return [];

  const json = await res.json().catch(() => ({}));
  const models = Array.isArray(json?.models) ? json.models : [];

  return models
    .filter((m) => {
      const name = String(m?.name || "").toLowerCase();
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      if (!methods.includes("generateContent")) return false;
      if (!name.includes("gemini")) return false;
      return !/(embedding|aqa|imagen|veo|tts|robotics|computer-use|native-audio|live|image)/i.test(name);
    })
    .sort((a, b) => {
      const aFlash = /flash/i.test(a.name) ? 0 : 1;
      const bFlash = /flash/i.test(b.name) ? 0 : 1;
      return aFlash - bFlash;
    })
    .map((m) => normalizeGeminiModel(m.name))
    .filter(Boolean);
}

/** Try preferred/active Gemini models first, falling back to key-discovered models on HTTP 404. */
async function callGeminiWithFallback(geminiKey, prompt) {
  const preferredModel = normalizeGeminiModel(process.env.GEMINI_MODEL);
  const candidates = [preferredModel, ...DEFAULT_GEMINI_MODELS].filter(
    (model, idx, arr) => Boolean(model) && arr.indexOf(model) === idx
  );

  const tried = new Set();
  let lastError = null;

  const tryModels = async (models) => {
    for (const model of models) {
      if (tried.has(model)) continue;
      tried.add(model);
      const result = await callGeminiGenerate(geminiKey, model, prompt);
      if (result.ok) {
        return { provider: `Google Gemini (${model})`, suggestion: result.text };
      }
      lastError = result;
      if (result.status !== 404) {
        throw new Error(formatGeminiError(result));
      }
    }
    return null;
  };

  const primaryHit = await tryModels(candidates);
  if (primaryHit) return primaryHit;

  const discovered = await discoverGeminiModels(geminiKey);
  const discoveredHit = await tryModels(discovered.slice(0, 5));
  if (discoveredHit) return discoveredHit;

  throw new Error(formatGeminiError(lastError));
}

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

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openAiKey) {
    return NextResponse.json({
      available: false,
      statusLabel: "Belum Dikonfigurasi",
      message:
        "Provider AI eksternal belum dikonfigurasi (GEMINI_API_KEY atau OPENAI_API_KEY tidak ditemukan di environment server). Gunakan analisis struktur, keterbacaan, SEO, dan cek fakta lokal di panel sebelah kiri.",
    });
  }

  const prompt = `Sebagai asisten editor berita profesional berbahasa Indonesia (tanpa mengarang fakta, sumber, atau kutipan baru), berikan 3 saran ringkas perbaikan struktur, kejelasan headline, dan peluang penyajian tabel/poin untuk draf artikel berikut:\n\nJudul: ${body?.title || "-"}\nRingkasan: ${body?.excerpt || "-"}\nIsi:\n${String(body?.content || "").slice(0, 3000)}`;

  try {
    if (geminiKey) {
      try {
        const geminiResult = await callGeminiWithFallback(geminiKey, prompt);
        return NextResponse.json({
          available: true,
          provider: geminiResult.provider,
          suggestion: geminiResult.suggestion,
        });
      } catch (geminiErr) {
        if (!openAiKey) throw geminiErr;
      }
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
      statusLabel: "Gagal Terhubung",
      message: `Gagal menghubungi provider AI eksternal: ${err.message}`,
    });
  }
}
