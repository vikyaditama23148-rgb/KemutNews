import crypto from "node:crypto";

/**
 * Integrasi Server-Side Google Search Console API (Search Analytics).
 * Menggunakan Google Service Account (RS256 JWT -> OAuth2 access token).
 * Kredensial hanya dibaca dari environment server dan tidak pernah dikirim ke browser.
 */

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function getGscEnvConfig() {
  const clientEmail = process.env.GSC_CLIENT_EMAIL?.trim() || "";
  const privateKeyRaw = process.env.GSC_PRIVATE_KEY?.trim() || "";
  const siteUrl = process.env.GSC_SITE_URL?.trim() || "";

  const privateKey = privateKeyRaw.replace(/\\n/g, "\n");
  const configured = Boolean(clientEmail && privateKey && siteUrl);

  return { configured, clientEmail, privateKey, siteUrl };
}

export function getSearchConsoleConfigStatus() {
  const { configured, clientEmail, siteUrl } = getGscEnvConfig();
  return {
    configured,
    siteUrlConfigured: Boolean(siteUrl),
    serviceAccountConfigured: Boolean(clientEmail),
    siteUrlPreview: siteUrl || null,
    requiredEnvVars: ["GSC_SITE_URL", "GSC_CLIENT_EMAIL", "GSC_PRIVATE_KEY"],
  };
}

async function fetchGoogleAccessToken(clientEmail, privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = {
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/webmasters.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const unsignedJwt = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(claimSet)
  )}`;

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  const signature = signer.sign(privateKey);
  const signedJwt = `${unsignedJwt}.${base64UrlEncode(signature)}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: signedJwt,
    }),
    cache: "no-store",
  });

  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(
      tokenJson?.error_description || tokenJson?.error || `OAuth HTTP ${tokenRes.status}`
    );
  }
  return tokenJson.access_token;
}

async function queryGscAnalytics(accessToken, siteUrl, payload) {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || `Search Console HTTP ${res.status}`);
  }
  return Array.isArray(json?.rows) ? json.rows : [];
}

/**
 * Mengambil metrik Search Console 28 hari terakhir secara real-time bila kredensial valid.
 * Mengembalikan status jujur bila belum terkonfigurasi atau terjadi error API.
 */
export async function fetchSearchConsoleSummary() {
  const cfg = getGscEnvConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      status: "not_configured",
      message:
        "Google Search Console API belum terhubung. Tambahkan GSC_SITE_URL, GSC_CLIENT_EMAIL, dan GSC_PRIVATE_KEY di environment server (Vercel / .env.local), lalu berikan izin Read pada email Service Account di properti Search Console.",
      totals: null,
      topQueries: [],
      topPages: [],
      discoverSummary: null,
    };
  }

  try {
    const endDate = new Date();
    const startDate = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000);
    const fmt = (d) => d.toISOString().slice(0, 10);

    const token = await fetchGoogleAccessToken(cfg.clientEmail, cfg.privateKey);
    const [overallRows, queryRows, pageRows, discoverRows] = await Promise.all([
      queryGscAnalytics(token, cfg.siteUrl, {
        startDate: fmt(startDate),
        endDate: fmt(endDate),
        type: "web",
      }),
      queryGscAnalytics(token, cfg.siteUrl, {
        startDate: fmt(startDate),
        endDate: fmt(endDate),
        dimensions: ["query"],
        rowLimit: 10,
      }),
      queryGscAnalytics(token, cfg.siteUrl, {
        startDate: fmt(startDate),
        endDate: fmt(endDate),
        dimensions: ["page"],
        rowLimit: 10,
      }),
      queryGscAnalytics(token, cfg.siteUrl, {
        startDate: fmt(startDate),
        endDate: fmt(endDate),
        type: "discover",
      }).catch(() => []),
    ]);

    const agg = overallRows[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const discoverAgg = discoverRows[0] || null;

    return {
      configured: true,
      status: "connected",
      siteUrl: cfg.siteUrl,
      range: { start: fmt(startDate), end: fmt(endDate) },
      totals: {
        clicks: agg.clicks || 0,
        impressions: agg.impressions || 0,
        ctr: Number(((agg.ctr || 0) * 100).toFixed(2)),
        position: Number((agg.position || 0).toFixed(1)),
      },
      discoverSummary: discoverAgg
        ? {
            clicks: discoverAgg.clicks || 0,
            impressions: discoverAgg.impressions || 0,
          }
        : null,
      topQueries: queryRows.map((r) => ({
        query: r.keys?.[0] || "",
        clicks: r.clicks || 0,
        impressions: r.impressions || 0,
        ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
        position: Number((r.position || 0).toFixed(1)),
      })),
      topPages: pageRows.map((r) => ({
        page: r.keys?.[0] || "",
        clicks: r.clicks || 0,
        impressions: r.impressions || 0,
        ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
        position: Number((r.position || 0).toFixed(1)),
      })),
    };
  } catch (err) {
    return {
      configured: true,
      status: "error",
      siteUrl: cfg.siteUrl,
      message: err?.message || "Gagal mengambil data dari Google Search Console API.",
      totals: null,
      topQueries: [],
      topPages: [],
      discoverSummary: null,
    };
  }
}
