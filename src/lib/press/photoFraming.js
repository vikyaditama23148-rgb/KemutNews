// Shared manual photo adjustment model & math for KEMUT PRESS
// Ensures DOM live preview (NewspaperPageView) and Canvas/PDF/PNG/Social export
// (canvasCompositor) produce identical crop, focal point, zoom, aspect ratio, and size.

export const PRESS_PHOTO_ASPECT_PRESETS = [
  { id: "auto", label: "Adaptif", ratio: null },
  { id: "21:9", label: "21:9", ratio: 21 / 9 },
  { id: "16:9", label: "16:9", ratio: 16 / 9 },
  { id: "3:2", label: "3:2", ratio: 3 / 2 },
  { id: "4:3", label: "4:3", ratio: 4 / 3 },
  { id: "1:1", label: "1:1", ratio: 1 },
  { id: "4:5", label: "4:5", ratio: 4 / 5 },
  { id: "3:4", label: "3:4", ratio: 3 / 4 },
];

export const PRESS_FIT_MODES = [
  { id: "cover", label: "Potong Penuh" },
  { id: "contain-paper", label: "Utuh + Kertas" },
  { id: "contain-blur", label: "Utuh + Blur" },
];

export const PRESS_ALIGN_OPTIONS = [
  { id: "left", label: "Kiri" },
  { id: "center", label: "Tengah" },
  { id: "right", label: "Kanan" },
];

export const DEFAULT_PHOTO_ADJUSTMENT = {
  aspectPreset: "auto",
  fitMode: "cover",
  focalX: 50,
  focalY: 50,
  zoom: 1,
  heightScale: 1,
  widthPercent: 100,
  align: "center",
};

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function getAspectPresetRatio(presetId, fallbackRatio = 16 / 9) {
  const preset = PRESS_PHOTO_ASPECT_PRESETS.find((p) => p.id === presetId);
  if (preset && preset.ratio) {
    return clampNum(preset.ratio, 0.55, 2.5, fallbackRatio);
  }
  return clampNum(fallbackRatio, 0.55, 2.5, 16 / 9);
}

export function normalizePhotoAdjustment(raw = {}) {
  const safe = raw && typeof raw === "object" ? raw : {};
  const validPreset = PRESS_PHOTO_ASPECT_PRESETS.some((p) => p.id === safe.aspectPreset)
    ? safe.aspectPreset
    : "auto";
  const validFit = PRESS_FIT_MODES.some((f) => f.id === safe.fitMode)
    ? safe.fitMode
    : "cover";
  const validAlign = PRESS_ALIGN_OPTIONS.some((a) => a.id === safe.align)
    ? safe.align
    : "center";

  return {
    url: typeof safe.url === "string" ? safe.url.trim() : undefined,
    caption: typeof safe.caption === "string" ? safe.caption : undefined,
    credit: typeof safe.credit === "string" ? safe.credit : undefined,
    aspectPreset: validPreset,
    fitMode: validFit,
    focalX: Math.round(clampNum(safe.focalX, 0, 100, 50)),
    focalY: Math.round(clampNum(safe.focalY, 0, 100, 50)),
    zoom: Number(clampNum(safe.zoom, 1, 2.5, 1).toFixed(2)),
    heightScale: Number(clampNum(safe.heightScale, 0.6, 1.5, 1).toFixed(2)),
    widthPercent: Math.round(clampNum(safe.widthPercent, 45, 100, 100)),
    align: validAlign,
  };
}

/**
 * Merges a newspaper image object with any matching manual override stored in
 * layout_config.photoAdjustments. Checks slot key first (e.g. "lead"), then "url:<src>".
 */
export function applyPhotoAdjustment(image, photoAdjustments = {}, slotKeys = []) {
  if (!image && !slotKeys.some((k) => photoAdjustments?.[k]?.url)) return null;

  let mergedAdj = null;
  const keysToTry = [...slotKeys];
  if (image?.url) {
    keysToTry.push(`url:${image.url}`);
  }

  for (const key of keysToTry) {
    const candidate = photoAdjustments?.[key];
    if (candidate && typeof candidate === "object") {
      mergedAdj = candidate;
      break;
    }
  }

  const base = image || {};
  if (!mergedAdj) {
    return {
      ...base,
      aspectRatio: clampNum(base.aspectRatio, 0.55, 2.5, 16 / 9),
      fitMode: "cover",
      focalX: 50,
      focalY: 50,
      zoom: 1,
      heightScale: 1,
      widthPercent: 100,
      align: "center",
    };
  }

  const norm = normalizePhotoAdjustment(mergedAdj);
  const resolvedUrl = norm.url || base.url || "";
  if (!resolvedUrl) return null;

  const resolvedAspect =
    norm.aspectPreset && norm.aspectPreset !== "auto"
      ? getAspectPresetRatio(norm.aspectPreset, base.aspectRatio || 16 / 9)
      : clampNum(base.aspectRatio, 0.55, 2.5, 16 / 9);

  return {
    ...base,
    url: resolvedUrl,
    caption: norm.caption !== undefined ? norm.caption : base.caption || "",
    credit: norm.credit !== undefined ? norm.credit : base.credit || "",
    aspectPreset: norm.aspectPreset,
    aspectRatio: resolvedAspect,
    fitMode: norm.fitMode,
    focalX: norm.focalX,
    focalY: norm.focalY,
    zoom: norm.zoom,
    heightScale: norm.heightScale,
    widthPercent: norm.widthPercent,
    align: norm.align,
  };
}

/**
 * Computes consistent box geometry (horizontal alignment margins & dimensions)
 * used identically in Pagination Engine, NewspaperPageView, and Canvas Compositor.
 */
export function resolveFramedBoxMetrics(maxWidthPx, maxCapHeightPx, image = {}) {
  const widthPct = clampNum(image.widthPercent, 45, 100, 100);
  const heightScale = clampNum(image.heightScale, 0.6, 1.5, 1);
  const aspect = clampNum(image.aspectRatio, 0.55, 2.5, 16 / 9);

  const boxW = Math.round(maxWidthPx * (widthPct / 100));
  const scaledCapH = Math.round(maxCapHeightPx * heightScale);
  const boxH = Math.max(48, Math.min(scaledCapH, Math.round(boxW / aspect)));

  let offsetX = 0;
  if (widthPct < 100) {
    if (image.align === "center") offsetX = Math.round((maxWidthPx - boxW) / 2);
    else if (image.align === "right") offsetX = maxWidthPx - boxW;
  }

  return { boxW, boxH, offsetX, aspect, widthPct, heightScale };
}

/**
 * Produces CSS style properties for <img> inside an overflow-hidden frame,
 * matching Canvas drawFramedImage math down to sub-pixel focal anchor and zoom.
 */
export function getImageRenderStyles(image = {}) {
  const fitMode = image.fitMode || "cover";
  const focalX = clampNum(image.focalX, 0, 100, 50);
  const focalY = clampNum(image.focalY, 0, 100, 50);
  const zoom = clampNum(image.zoom, 1, 2.5, 1);
  const isContain = fitMode === "contain-paper" || fitMode === "contain-blur";

  return {
    objectFit: isContain ? "contain" : "cover",
    objectPosition: `${focalX}% ${focalY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${focalX}% ${focalY}%`,
  };
}
