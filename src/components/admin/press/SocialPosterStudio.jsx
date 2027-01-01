"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Sparkles } from "lucide-react";
import { SOCIAL_EXPORT_PRESETS, SOCIAL_POST_STYLES } from "@/lib/press/templateRegistry";
import { renderSocialGraphicToCanvas } from "@/lib/press/canvasCompositor";

export function SocialPosterCanvasPreview({
  composition,
  presetId = "ig_feed",
  styleId = "editorial_glass",
  options = {},
}) {
  const canvasRef = useRef(null);
  const imageCacheRef = useRef(new Map());
  const [rendering, setRendering] = useState(false);

  const preset =
    SOCIAL_EXPORT_PRESETS.find((p) => p.id === presetId) || SOCIAL_EXPORT_PRESETS[0];

  useEffect(() => {
    let cancelled = false;
    async function paint() {
      if (!canvasRef.current || !composition) return;
      setRendering(true);
      try {
        await renderSocialGraphicToCanvas(canvasRef.current, {
          composition,
          presetId,
          styleId,
          options,
          imageCache: imageCacheRef.current,
        });
      } finally {
        if (!cancelled) setRendering(false);
      }
    }
    paint();
    return () => {
      cancelled = true;
    };
  }, [composition, presetId, styleId, options]);

  const isLandscape = preset.width > preset.height;
  const isStory = preset.height / preset.width > 1.5;

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-stone">
        <span>{preset.label}</span>
        <span>·</span>
        <span className="font-mono">{preset.width}×{preset.height}px</span>
        {rendering && <Loader2 size={12} className="animate-spin text-brand-primary" />}
      </div>

      <div
        className={`relative overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/20 ${
          isLandscape
            ? "w-full max-w-[660px]"
            : isStory
              ? "w-full max-w-[330px]"
              : "w-full max-w-[440px]"
        }`}
      >
        <canvas
          ref={canvasRef}
          className="block h-auto w-full"
        />
      </div>
    </div>
  );
}

export function SocialPosterControlsSidebar({
  presetId,
  onChangePresetId,
  styleId,
  onChangeStyleId,
  options,
  onChangeOptions,
  exportProgress,
  onExportCurrent,
}) {
  const activePreset =
    SOCIAL_EXPORT_PRESETS.find((p) => p.id === presetId) || SOCIAL_EXPORT_PRESETS[0];

  return (
    <div className="space-y-3.5">
      {/* Platform Selector */}
      <div>
        <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-stone">
          1. Format Platform
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {SOCIAL_EXPORT_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangePresetId(preset.id)}
                className={`rounded-xl border px-2.5 py-2 text-left transition ${
                  active
                    ? "border-brand-primary bg-brand-primary/10 text-brand-primary ring-1 ring-brand-primary/30"
                    : "border-cream-line bg-brand-surfaceLow/60 text-ink hover:border-brand-primary/60"
                }`}
              >
                <div className="truncate text-[11px] font-bold">{preset.label}</div>
                <div className="font-mono text-[9px] text-stone">{preset.formatLabel}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modern Style Picker */}
      <div>
        <span className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-stone">
          <Sparkles size={11} className="text-brand-primary" /> 2. Gaya Desain Kekinian
        </span>
        <div className="space-y-1.5">
          {SOCIAL_POST_STYLES.map((st) => {
            const active = st.id === styleId;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onChangeStyleId(st.id)}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? "border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary/40"
                    : "border-cream-line bg-brand-surfaceLowest hover:border-brand-primary/50"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-ink">{st.label}</span>
                    <span className="rounded-full bg-brand-primary/15 px-1.5 py-0.5 text-[8.5px] font-bold uppercase text-brand-primary">
                      {st.badge}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-stone">{st.description}</p>
                </div>
                <div className="flex shrink-0 -space-x-1">
                  {st.previewColors.map((hex) => (
                    <span
                      key={hex}
                      className="h-4 w-4 rounded-full border border-black/20 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customization Toggles */}
      <div className="space-y-2 rounded-xl border border-cream-line bg-brand-surfaceLow/40 p-3">
        <span className="block text-[10px] font-bold uppercase tracking-wider text-stone">
          3. Kustomisasi Konten Poster
        </span>

        <div>
          <label className="mb-0.5 block text-[10px] font-semibold text-stone">
            Label Rubrik / Kicker (Opsional)
          </label>
          <input
            value={options.customBadge || ""}
            onChange={(e) =>
              onChangeOptions((prev) => ({ ...prev, customBadge: e.target.value }))
            }
            placeholder="Mis: LIPUTAN KHUSUS / BREAKING NEWS"
            className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1.5 text-[11px] text-ink"
          />
        </div>

        <label className="flex items-center gap-2 text-[11px] font-medium text-ink">
          <input
            type="checkbox"
            checked={options.showDeck !== false}
            onChange={(e) =>
              onChangeOptions((prev) => ({ ...prev, showDeck: e.target.checked }))
            }
            className="accent-brand-primary"
          />
          Tampilkan subjudul / teras berita
        </label>

        <label className="flex items-center gap-2 text-[11px] font-medium text-ink">
          <input
            type="checkbox"
            checked={options.showAuthor !== false}
            onChange={(e) =>
              onChangeOptions((prev) => ({ ...prev, showAuthor: e.target.checked }))
            }
            className="accent-brand-primary"
          />
          Tampilkan penulis &amp; estimasi baca
        </label>

        <label className="flex items-center gap-2 text-[11px] font-medium text-ink">
          <input
            type="checkbox"
            checked={options.showReadBadge !== false}
            onChange={(e) =>
              onChangeOptions((prev) => ({ ...prev, showReadBadge: e.target.checked }))
            }
            className="accent-brand-primary"
          />
          Tampilkan badge &ldquo;Baca Selengkapnya&rdquo;
        </label>
      </div>

      {/* Primary HD Export CTA */}
      <button
        type="button"
        disabled={Boolean(exportProgress)}
        onClick={() => onExportCurrent(presetId)}
        className="flex w-full items-center justify-between rounded-xl bg-brand-primary px-4 py-3 text-left text-white shadow-sm transition hover:bg-brand-primaryContainer disabled:opacity-50"
      >
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider">
            Unduh Poster {activePreset.label}
          </div>
          <div className="text-[10px] text-white/80">
            Resolusi HD {activePreset.width}×{activePreset.height} px · PNG
          </div>
        </div>
        <Download size={16} />
      </button>
    </div>
  );
}
