// KEMUT SEO Intelligence — Modular Optional AI SEO Assistant Adapter
// Mendukung Gemini dan OpenAI secara opsional di sisi server dengan rate limit,
// timeout, retry 1x pada gangguan sementara, kesadaran token, dan guardrail jurnalistik ketat.

const DEFAULT_GEMINI_MODELS = [
  "gemini-3.1-flash-lite-preview",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
  "gemini-flash-latest",
];

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const userRateBuckets = new Map();

export function checkSeoAiRateLimit(userKey, nowMs = Date.now()) {
  const key = String(userKey || "anonymous").toLowerCase();
  const prev = userRateBuckets.get(key) || [];
  const fresh = prev.filter((ts) => nowMs - ts < RATE_WINDOW_MS);
  if (fresh.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = fresh[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (nowMs - oldest)) / 1000));
    userRateBuckets.set(key, fresh);
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  fresh.push(nowMs);
  userRateBuckets.set(key, fresh);
  return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - fresh.length, retryAfterSec: 0 };
}

export function getAiProviderConfig(env = process.env) {
  const geminiKey = String(env?.GEMINI_API_KEY || "").trim();
  const openAiKey = String(env?.OPENAI_API_KEY || "").trim();
  const geminiModel = String(env?.GEMINI_MODEL || "").trim().replace(/^models\//i, "");
  return {
    configured: Boolean(geminiKey || openAiKey),
    geminiKey,
    openAiKey,
    geminiModel,
  };
}

function buildActionInstructions(action, payload, candidates = []) {
  const title = String(payload?.title || "").trim() || "(Belum ada judul)";
  const excerpt = String(payload?.excerpt || "").trim() || "(Belum ada ringkasan)";
  const focusKeyword = String(payload?.focusKeyword || "").trim() || "(Belum ditentukan)";
  const articleTypeLabel = String(payload?.articleTypeLabel || "Berita Aktual").trim();
  const categoryName = String(payload?.categoryName || "").trim() || "Umum";
  const bodySnippet = String(payload?.content || "").replace(/\s+/g, " ").trim().slice(0, 3800);

  const sharedRules = `PRINSIP WAJIB GOOGLE SEARCH CENTRAL & JURNALISTIK:
1. Jangan pernah mengarang fakta, angka, narasumber, atau kutipan yang tidak ada dalam draf.
2. Jangan menyarankan keyword stuffing; utamakan bahasa Indonesia yang natural dan jelas.
3. Jangan mengklaim artikel pasti terindeks Google atau pasti masuk peringkat #1.
4. Sertakan alasan singkat dan konkret untuk setiap rekomendasi.
5. Gunakan Bahasa Indonesia editorial yang ringkas dan langsung dapat ditindaklanjuti.`;

  const contextBlock = `Jenis Artikel: ${articleTypeLabel}
Kategori: ${categoryName}
Focus Keyword Saat Ini: ${focusKeyword}
Judul Saat Ini: ${title}
Meta/Excerpt Saat Ini: ${excerpt}
Kutipan Isi Draf:
${bodySnippet || "(Isi masih kosong)"}`;

  switch (action) {
    case "suggest_title":
      return `${sharedRules}\n\nTugas: Berikan 3 alternatif SEO Title (kisaran 40-65 karakter) yang akurat sesuai isi draf tanpa clickbait.\nFormat JSON:\n{"summary":"...","items":[{"title":"...","reason":"..."}]}\n\n${contextBlock}`;

    case "generate_meta":
      return `${sharedRules}\n\nTugas: Buat 2 opsi Meta Description (kisaran 120-160 karakter) yang merangkum inti berita secara jujur.\nFormat JSON:\n{"summary":"...","items":[{"description":"...","reason":"..."}]}\n\n${contextBlock}`;

    case "suggest_keywords":
      return `${sharedRules}\n\nTugas: Tentukan 1 Focus Keyword utama dan 4 istilah semantik terkait yang benar-benar relevan dengan teks draf.\nFormat JSON:\n{"summary":"...","primaryKeyword":"...","relatedTerms":[{"term":"...","reason":"..."}]}\n\n${contextBlock}`;

    case "improve_headings":
      return `${sharedRules}\n\nTugas: Evaluasi struktur heading (H2/H3) dari draf dan sarankan maksimal 4 perbaikan subjudul yang membantu pembaca memindai isi.\nFormat JSON:\n{"summary":"...","items":[{"heading":"...","level":"H2","reason":"..."}]}\n\n${contextBlock}`;

    case "suggest_internal_links": {
      const candidateLines = (candidates || [])
        .slice(0, 6)
        .map((c, idx) => `${idx + 1}. "${c.title}" (${c.url})`)
        .join("\n");
      return `${sharedRules}\n\nTugas: Pilih artikel terbaik HANYA dari daftar kandidat resmi berikut dan jelaskan alasan relevansinya serta saran anchor text.\nDaftar Kandidat Resmi:\n${candidateLines || "(Tidak ada kandidat)"}\nFormat JSON:\n{"summary":"...","items":[{"url":"...","anchor":"...","reason":"..."}]}\n\n${contextBlock}`;
    }

    default:
      return `${sharedRules}\n\nTugas: Lakukan analisis Search Intent, relevansi semantik, keterbacaan, serta 3 rekomendasi prioritas perbaikan artikel.\nFormat JSON:\n{"searchIntent":"...","semanticSummary":"...","readabilityNote":"...","recommendations":[{"title":"...","detail":"...","reason":"..."}]}\n\n${contextBlock}`;
  }
}

function parseAiJsonSafely(rawText) {
  const raw = String(rawText || "").trim();
  if (!raw) return null;
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw;
  try {
    return JSON.parse(candidate);
  } catch {
    return { rawText: raw };
  }
}

async function fetchWithTimeout(fetchFn, url, init, timeoutMs = 11000) {
  return await fetchFn(url, {
    ...init,
    signal: init?.signal || AbortSignal.timeout(timeoutMs),
  });
}

async function discoverFastGeminiModels(geminiKey, fetchFn) {
  try {
    const res = await fetchWithTimeout(
      fetchFn,
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}`,
      { method: "GET" },
      6000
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
        return !/(embedding|aqa|imagen|veo|tts|robotics|computer-use|native-audio|live|image|transcribe)/i.test(name);
      })
      .sort((a, b) => {
        const score = (n) =>
          /flash-lite/i.test(n) ? 0 : /3.*flash/i.test(n) ? 1 : /flash/i.test(n) ? 2 : 3;
        return score(a.name) - score(b.name);
      })
      .map((m) => String(m.name || "").replace(/^models\//i, ""))
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function callGeminiSeo(geminiKey, preferredModel, prompt, fetchFn) {
  const candidates = [preferredModel, ...DEFAULT_GEMINI_MODELS].filter(
    (m, i, arr) => Boolean(m) && arr.indexOf(m) === i
  );
  const tried = new Set();
  let lastErrMsg = "Gemini tidak merespons.";

  const tryModels = async (modelList) => {
    for (const model of modelList) {
      if (tried.has(model)) continue;
      tried.add(model);

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

      try {
        const res = await fetchWithTimeout(
          fetchFn,
          endpoint,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.35, maxOutputTokens: 900 },
            }),
          },
          11000
        );

        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          return {
            provider: `Google Gemini (${model})`,
            rawText: text,
            structured: parseAiJsonSafely(text),
            usage: json?.usageMetadata
              ? {
                  promptTokens: json.usageMetadata.promptTokenCount || null,
                  outputTokens: json.usageMetadata.candidatesTokenCount || null,
                  totalTokens: json.usageMetadata.totalTokenCount || null,
                }
              : null,
          };
        }

        lastErrMsg = `Gemini HTTP ${res.status}${json?.error?.message ? `: ${json.error.message}` : ""}`;
        // Lanjut ke model cadangan bila model tidak tersedia (404), kuota/limit (429), atau overload (5xx)
        if (![404, 429, 500, 502, 503, 504].includes(res.status)) {
          throw new Error(lastErrMsg);
        }
      } catch (err) {
        lastErrMsg = err?.message || "Permintaan ke model Gemini terputus.";
        // Jika timeout atau gangguan jaringan pada satu model, coba model berikutnya daripada gagal total
        if (!/timeout|abort|network|fetch|404|429|5\d\d/i.test(lastErrMsg)) {
          throw err;
        }
      }
    }
    return null;
  };

  const primaryHit = await tryModels(candidates);
  if (primaryHit) return primaryHit;

  const discovered = await discoverFastGeminiModels(geminiKey, fetchFn);
  const discoveredHit = await tryModels(discovered.slice(0, 4));
  if (discoveredHit) return discoveredHit;

  throw new Error(lastErrMsg);
}

async function callOpenAiSeo(openAiKey, prompt, fetchFn) {
  let res = null;
  let lastErr = null;
  for (let attempt = 0; attempt <= 1; attempt++) {
    try {
      res = await fetchWithTimeout(
        fetchFn,
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            temperature: 0.35,
            max_tokens: 900,
            messages: [{ role: "user", content: prompt }],
          }),
        },
        15000
      );
      if (res.ok || (res.status < 500 && res.status !== 429) || attempt === 1) break;
    } catch (err) {
      lastErr = err;
      if (attempt === 1) throw err;
    }
  }
  if (!res) throw lastErr || new Error("Gagal menghubungi OpenAI.");

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}${json?.error?.message ? `: ${json.error.message}` : ""}`);
  }

  const text = json?.choices?.[0]?.message?.content || "";
  return {
    provider: "OpenAI (gpt-4o-mini)",
    rawText: text,
    structured: parseAiJsonSafely(text),
    usage: json?.usage
      ? {
          promptTokens: json.usage.prompt_tokens || null,
          outputTokens: json.usage.completion_tokens || null,
          totalTokens: json.usage.total_tokens || null,
        }
      : null,
  };
}

/**
 * Menjalankan analisis AI SEO secara aman di server.
 * Jika API key belum tersedia atau provider error, mengembalikan respons graceful
 * agar editor & Rule-Based SEO Engine tetap berjalan tanpa terganggu.
 */
export async function runSeoAiAssistant({
  action = "analyze",
  payload = {},
  internalLinkCandidates = [],
  env = process.env,
  fetchFn = fetch,
} = {}) {
  const cfg = getAiProviderConfig(env);

  if (!cfg.configured) {
    return {
      ok: false,
      available: false,
      statusLabel: "Belum Dikonfigurasi",
      action,
      message:
        "Asisten AI SEO bersifat opsional dan belum aktif karena GEMINI_API_KEY atau OPENAI_API_KEY belum dikonfigurasi di server. Seluruh penilaian Rule-Based SEO tetap berjalan normal.",
      internalLinkCandidates,
    };
  }

  const prompt = buildActionInstructions(action, payload, internalLinkCandidates);

  try {
    if (cfg.geminiKey) {
      try {
        const result = await callGeminiSeo(cfg.geminiKey, cfg.geminiModel, prompt, fetchFn);
        return {
          ok: true,
          available: true,
          action,
          ...result,
          internalLinkCandidates,
        };
      } catch (geminiErr) {
        if (!cfg.openAiKey) throw geminiErr;
      }
    }

    const openAiResult = await callOpenAiSeo(cfg.openAiKey, prompt, fetchFn);
    return {
      ok: true,
      available: true,
      action,
      ...openAiResult,
      internalLinkCandidates,
    };
  } catch (err) {
    return {
      ok: false,
      available: false,
      statusLabel: "Gagal Terhubung",
      action,
      message: `Layanan AI eksternal gagal merespons (${err?.message || "unknown error"}). Rule-Based SEO Engine tetap aktif dan berfungsi normal.`,
      internalLinkCandidates,
    };
  }
}
