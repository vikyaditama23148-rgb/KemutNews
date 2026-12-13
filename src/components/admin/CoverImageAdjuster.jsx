"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Check,
  Move,
  Maximize2,
  Sparkles,
  Grid3X3,
} from "lucide-react";

const ASPECT_PRESETS = [
  { id: "16:9", label: "16:9 Berita & Share", ratio: 16 / 9 },
  { id: "4:3", label: "4:3 Klasik", ratio: 4 / 3 },
  { id: "1:1", label: "1:1 Persegi", ratio: 1 },
  { id: "3:4", label: "3:4 Potret", ratio: 3 / 4 },
  { id: "original", label: "Asli Foto", ratio: null },
];

const FIT_MODES = [
  { id: "cover", label: "Potong & Isi (Crop)" },
  { id: "contain-blur", label: "Utuh + Latar Blur" },
  { id: "contain-dark", label: "Utuh + Latar Gelap" },
  { id: "contain-light", label: "Utuh + Latar Terang" },
];

function computeOutputDimensions(imgWidth, imgHeight, rotation, ratio) {
  const isRotated = rotation === 90 || rotation === 270;
  const effW = isRotated ? imgHeight : imgWidth;
  const effH = isRotated ? imgWidth : imgHeight;

  const targetRatio = ratio || effW / effH || 16 / 9;
  const maxWidth = 1200;
  const maxHeight = 1400;

  let outW = maxWidth;
  let outH = Math.round(outW / targetRatio);

  if (outH > maxHeight) {
    outH = maxHeight;
    outW = Math.round(outH * targetRatio);
  }

  return { outW, outH, effW, effH };
}

function drawAdjustedToCanvas(canvas, img, options) {
  const { ratio, fitMode, zoom, panX, panY, rotation, showGrid } = options;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { outW, outH, effW, effH } = computeOutputDimensions(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    rotation,
    ratio
  );

  canvas.width = outW;
  canvas.height = outH;

  ctx.clearRect(0, 0, outW, outH);

  // Background for contain modes
  if (fitMode === "contain-dark") {
    ctx.fillStyle = "#141b2b";
    ctx.fillRect(0, 0, outW, outH);
  } else if (fitMode === "contain-light") {
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, outW, outH);
  } else if (fitMode === "contain-blur") {
    ctx.save();
    const bgScale = Math.max(outW / effW, outH / effH) * 1.12;
    ctx.filter = "blur(26px) brightness(0.78)";
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(
      img,
      (-img.naturalWidth * bgScale) / 2,
      (-img.naturalHeight * bgScale) / 2,
      img.naturalWidth * bgScale,
      img.naturalHeight * bgScale
    );
    ctx.restore();
  } else {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, outW, outH);
  }

  // Compute main image scale
  const baseScale =
    fitMode === "cover"
      ? Math.max(outW / effW, outH / effH)
      : Math.min(outW / effW, outH / effH);

  const scale = baseScale * zoom;
  const drawnW = effW * scale;
  const drawnH = effH * scale;

  // Pan bounds: allow free framing within available slack (or slight nudge in contain)
  const maxOffsetX = Math.max(Math.abs(drawnW - outW) / 2, outW * 0.25);
  const maxOffsetY = Math.max(Math.abs(drawnH - outH) / 2, outH * 0.25);

  const clampedX =
    fitMode === "cover"
      ? Math.max(-Math.max(0, (drawnW - outW) / 2), Math.min(Math.max(0, (drawnW - outW) / 2), panX * maxOffsetX))
      : panX * maxOffsetX;
  const clampedY =
    fitMode === "cover"
      ? Math.max(-Math.max(0, (drawnH - outH) / 2), Math.min(Math.max(0, (drawnH - outH) / 2), panY * maxOffsetY))
      : panY * maxOffsetY;

  ctx.save();
  ctx.translate(outW / 2 + clampedX, outH / 2 + clampedY);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(
    img,
    (-img.naturalWidth * scale) / 2,
    (-img.naturalHeight * scale) / 2,
    img.naturalWidth * scale,
    img.naturalHeight * scale
  );
  ctx.restore();

  if (showGrid) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.lineWidth = Math.max(1, outW / 400);
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo((outW * i) / 3, 0);
      ctx.lineTo((outW * i) / 3, outH);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, (outH * i) / 3);
      ctx.lineTo(outW, (outH * i) / 3);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export default function CoverImageAdjuster({ src, title, onCancel, onConfirm }) {
  const [img, setImg] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [aspectId, setAspectId] = useState("16:9");
  const [fitMode, setFitMode] = useState("cover");
  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0); // normalized -1 .. 1
  const [panY, setPanY] = useState(0); // normalized -1 .. 1
  const [rotation, setRotation] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [exporting, setExporting] = useState(false);

  const stageCanvasRef = useRef(null);
  const cardPreviewCanvasRef = useRef(null);
  const dragState = useRef(null);

  // Load image safely with CORS support
  useEffect(() => {
    if (!src) return;
    setLoadError("");
    setImg(null);

    const image = new window.Image();
    if (/^https?:\/\//i.test(src)) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => {
      setImg(image);
      // Auto-select helpful default if portrait image is loaded
      if (image.naturalHeight > image.naturalWidth) {
        setPanY(-0.55); // bias slightly toward top so faces aren't cut off
      } else {
        setPanY(0);
      }
      setPanX(0);
      setZoom(1);
      setRotation(0);
    };
    image.onerror = () => {
      setLoadError(
        "Gagal memuat gambar untuk disesuaikan. Jika foto berasal dari URL eksternal, silakan unduh lalu unggah melalui tombol Pilih Gambar."
      );
    };
    image.src = src;
  }, [src]);

  const activePreset = ASPECT_PRESETS.find((p) => p.id === aspectId) || ASPECT_PRESETS[0];

  // Redraw interactive stage + live card/share preview whenever controls change
  useEffect(() => {
    if (!img) return;
    const opts = {
      ratio: activePreset.ratio,
      fitMode,
      zoom,
      panX,
      panY,
      rotation,
      showGrid,
    };
    if (stageCanvasRef.current) {
      drawAdjustedToCanvas(stageCanvasRef.current, img, opts);
    }
    if (cardPreviewCanvasRef.current) {
      drawAdjustedToCanvas(cardPreviewCanvasRef.current, img, {
        ...opts,
        showGrid: false,
      });
    }
  }, [img, activePreset.ratio, fitMode, zoom, panX, panY, rotation, showGrid]);

  const handlePointerDown = useCallback((e) => {
    if (!stageCanvasRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanY: panY,
      rect: stageCanvasRef.current.getBoundingClientRect(),
    };
  }, [panX, panY]);

  const handlePointerMove = useCallback((e) => {
    if (!dragState.current) return;
    const { startX, startY, origPanX, origPanY, rect } = dragState.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const sensitivityX = rect.width ? (dx / rect.width) * 2.5 : 0;
    const sensitivityY = rect.height ? (dy / rect.height) * 2.5 : 0;
    setPanX(Math.max(-1, Math.min(1, origPanX + sensitivityX)));
    setPanY(Math.max(-1, Math.min(1, origPanY + sensitivityY)));
  }, []);

  const handlePointerUp = useCallback(() => {
    dragState.current = null;
  }, []);

  function handleReset() {
    setAspectId("16:9");
    setFitMode("cover");
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
  }

  async function handleConfirm() {
    if (!img || exporting) return;
    setExporting(true);
    setLoadError("");

    try {
      const exportCanvas = document.createElement("canvas");
      drawAdjustedToCanvas(exportCanvas, img, {
        ratio: activePreset.ratio,
        fitMode,
        zoom,
        panX,
        panY,
        rotation,
        showGrid: false,
      });

      const blob = await new Promise((resolve, reject) => {
        try {
          exportCanvas.toBlob(
            (b) => {
              if (b) resolve(b);
              else reject(new Error("Gagal mengekspor gambar"));
            },
            "image/jpeg",
            0.85
          );
        } catch (err) {
          reject(err);
        }
      });

      await onConfirm(blob);
    } catch (err) {
      setLoadError(
        err?.name === "SecurityError"
          ? "URL gambar eksternal tidak mengizinkan ekspor langsung (CORS). Unggah file gambar langsung dari perangkat Anda."
          : `Gagal menyimpan penyesuaian foto: ${err.message}`
      );
      setExporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Sesuaikan Tampilan Foto Berita"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-cream-line bg-brand-surfaceLowest text-ink shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cream-line px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Sesuaikan Tampilan Foto Berita
            </h2>
            <p className="text-xs text-stone">
              Geser, perbesar, pilih rasio atau tampilkan foto potret/landscape secara utuh agar preview berita &amp; share WhatsApp pas.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-cream-line text-stone transition hover:border-ink hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-[1.35fr_1fr]">
          {/* Left: Interactive Stage + Controls */}
          <div className="flex flex-col gap-4">
            {/* Interactive Canvas */}
            <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl border border-cream-line bg-slate-900 p-3 sm:min-h-[320px]">
              {loadError ? (
                <p className="max-w-md text-center text-xs leading-relaxed text-red-300">
                  {loadError}
                </p>
              ) : !img ? (
                <p className="text-xs text-slate-300">Memuat foto...</p>
              ) : (
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="relative flex max-h-[360px] w-full cursor-grab items-center justify-center touch-none select-none active:cursor-grabbing"
                >
                  <canvas
                    ref={stageCanvasRef}
                    className="max-h-[340px] max-w-full rounded-lg shadow-lg"
                  />
                  <span className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur">
                    <Move size={11} />
                    Geser foto untuk atur posisi
                  </span>
                </div>
              )}
            </div>

            {/* Aspect Ratio Presets */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-stone">
                1. Rasio Bingkai
              </label>
              <div className="flex flex-wrap gap-2">
                {ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAspectId(preset.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      aspectId === preset.id
                        ? "border-ink bg-ink text-cream"
                        : "border-cream-line bg-brand-surfaceLowest text-ink hover:border-gold"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fit Mode */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-stone">
                2. Mode Tampilan (Potret / Landscape)
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {FIT_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setFitMode(m.id)}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition ${
                      fitMode === m.id
                        ? "border-gold-deep bg-gold/15 text-ink"
                        : "border-cream-line bg-brand-surfaceLowest text-stone hover:border-ink/40"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Zoom, Quick Position, Rotate, Grid */}
            <div className="grid gap-4 rounded-xl border border-cream-line bg-cream-soft p-3.5 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-stone">
                  <span>Perbesar (Zoom)</span>
                  <span className="font-mono text-ink">{zoom.toFixed(2)}x</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
                    aria-label="Perkecil"
                    className="rounded border border-cream-line bg-brand-surfaceLowest p-1.5 text-ink hover:border-gold"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                    aria-label="Perbesar"
                    className="rounded border border-cream-line bg-brand-surfaceLowest p-1.5 text-ink hover:border-gold"
                  >
                    <ZoomIn size={14} />
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-stone">
                  Posisi Cepat &amp; Putar
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setPanX(0); setPanY(-0.85); }}
                    className="rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-medium hover:border-gold"
                  >
                    Atas
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPanX(0); setPanY(0); }}
                    className="rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-medium hover:border-gold"
                  >
                    Tengah
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPanX(0); setPanY(0.85); }}
                    className="rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-medium hover:border-gold"
                  >
                    Bawah
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    title="Putar 90°"
                    className="ml-auto flex items-center gap-1 rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-medium hover:border-gold"
                  >
                    <RotateCw size={12} /> Putar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((g) => !g)}
                    title="Tampilkan / Sembunyikan Garis Bantu"
                    className={`rounded border px-2 py-1 text-[11px] ${
                      showGrid ? "border-ink bg-ink text-cream" : "border-cream-line bg-brand-surfaceLowest text-stone"
                    }`}
                  >
                    <Grid3X3 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    title="Reset"
                    className="rounded border border-cream-line bg-brand-surfaceLowest p-1 text-stone hover:text-ink"
                  >
                    <RotateCcw size={12} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Share & Card Previews */}
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-cream-line bg-cream-soft p-4">
              <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-stone">
                <Sparkles size={13} className="text-gold-deep" />
                Simulasi Preview Share WhatsApp / Berita
              </div>

              <div className="overflow-hidden rounded-xl border border-cream-line bg-brand-surfaceLowest shadow-sm">
                <div className="flex items-center justify-center bg-slate-950">
                  <canvas
                    ref={cardPreviewCanvasRef}
                    className="max-h-[210px] w-full object-contain"
                  />
                </div>
                <div className="p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-light">
                    KEMUTNEWS · Preview Tautan
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-ink">
                    {title?.trim() || "Judul Berita KEMUTNEWS akan tampil di sini"}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-stone">
                <p className="flex items-start gap-1.5">
                  <Maximize2 size={12} className="mt-0.5 shrink-0 text-gold-deep" />
                  <span>
                    <strong>Tips Foto Potret:</strong> Pilih rasio <strong>16:9</strong> dengan mode{" "}
                    <strong>Utuh + Latar Blur</strong> agar foto vertikal tetap tampil penuh saat
                    dibagikan ke WhatsApp.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-cream-line bg-cream-soft px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            className="rounded-card border border-cream-line bg-brand-surfaceLowest px-4 py-2 text-xs font-semibold text-stone transition hover:text-ink disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!img || exporting || Boolean(loadError)}
            className="flex items-center gap-2 rounded-card bg-ink px-5 py-2 text-xs font-bold uppercase tracking-wide text-cream transition hover:bg-gold hover:text-ink disabled:opacity-50"
          >
            <Check size={14} />
            {exporting ? "Menyimpan & Mengunggah..." : "Terapkan & Unggah Foto"}
          </button>
        </div>
      </div>
    </div>
  );
}
