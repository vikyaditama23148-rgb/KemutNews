"use client";

import { useRef, useState } from "react";
import {
  Crop,
  Image as ImageIcon,
  Loader2,
  Move,
  RotateCcw,
  Upload,
  Link2,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import CoverImageAdjuster from "@/components/admin/CoverImageAdjuster";
import {
  DEFAULT_PHOTO_ADJUSTMENT,
  PRESS_ALIGN_OPTIONS,
  PRESS_FIT_MODES,
  PRESS_PHOTO_ASPECT_PRESETS,
  getAspectPresetRatio,
  getImageRenderStyles,
} from "@/lib/press/photoFraming";

function toProxySafeSrc(url) {
  if (!url) return "";
  if (url.startsWith("/") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  if (/^https?:\/\//i.test(url)) {
    return `/api/admin/press/image-proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

export default function PressPhotoControls({
  publicationId,
  headlineTitle = "",
  isPublished = false,
  imagePosition = "top",
  onChangeImagePosition,
  selectedImageUrl,
  onChangeSelectedImageUrl,
  availableImages = [],
  photoTargets = [],
  activeSlotKey = "lead",
  onChangeActiveSlotKey,
  photoAdjustments = {},
  onChangePhotoAdjustments,
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");
  const [customUrlInput, setCustomUrlInput] = useState("");
  const [cropperSrc, setCropperSrc] = useState("");

  const stageRef = useRef(null);
  const draggingRef = useRef(false);
  const fileInputRef = useRef(null);

  const activeTarget =
    photoTargets.find((t) => t.slotKey === activeSlotKey) ||
    photoTargets[0] || {
      slotKey: "lead",
      label: "Foto Utama",
      image: null,
    };

  const targetKey = activeTarget.slotKey || "lead";
  const currentImg = activeTarget.image || null;
  const rawAdj = photoAdjustments[targetKey] || {};
  const adj = {
    ...DEFAULT_PHOTO_ADJUSTMENT,
    ...rawAdj,
  };

  function updateSlotAdjustment(patch) {
    onChangePhotoAdjustments((prev) => ({
      ...(prev || {}),
      [targetKey]: {
        ...(prev?.[targetKey] || {}),
        ...patch,
      },
    }));
  }

  function resetSlotAdjustment() {
    onChangePhotoAdjustments((prev) => {
      const next = { ...(prev || {}) };
      delete next[targetKey];
      return next;
    });
  }

  async function uploadPhotoBlob(blob, fileName = "press-photo.jpg") {
    setUploading(true);
    setUploadErr("");
    try {
      const supabase = createClient();
      const cleanName =
        String(fileName)
          .replace(/\s+/g, "-")
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9-_]/g, "") || "press-photo";
      const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
      const path = `press/${publicationId || "draft"}/photos/${Date.now()}-${cleanName}.${ext}`;

      const { error } = await supabase.storage.from("kemutnews-media").upload(path, blob, {
        cacheControl: "3600",
        upsert: false,
        contentType: blob.type || "image/jpeg",
      });
      if (error) throw error;

      const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
      const publicUrl = data?.publicUrl;
      if (!publicUrl) throw new Error("URL publik foto tidak tersedia.");

      if (targetKey === "lead") {
        onChangeSelectedImageUrl(publicUrl);
        updateSlotAdjustment({ url: publicUrl });
      } else {
        updateSlotAdjustment({ url: publicUrl });
      }
    } catch (err) {
      setUploadErr(err?.message || "Gagal mengunggah foto ke penyimpanan.");
    } finally {
      setUploading(false);
    }
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    // Izinkan langsung pangkas / sesuaikan file yang baru dipilih
    const objectUrl = URL.createObjectURL(file);
    setCropperSrc(objectUrl);
  }

  function applyCustomUrl() {
    const trimmed = customUrlInput.trim();
    if (!trimmed) return;
    if (targetKey === "lead") {
      onChangeSelectedImageUrl(trimmed);
    }
    updateSlotAdjustment({ url: trimmed });
    setCustomUrlInput("");
  }

  function updateFocalFromPointer(clientX, clientY) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const fx = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
    const fy = Math.max(0, Math.min(100, Math.round(((clientY - rect.top) / rect.height) * 100)));
    updateSlotAdjustment({ focalX: fx, focalY: fy });
  }

  const previewUrl = currentImg?.url || "";
  const previewAspect = getAspectPresetRatio(adj.aspectPreset, currentImg?.aspectRatio || 16 / 9);
  const previewImgStyle = getImageRenderStyles({
    ...adj,
    fitMode: adj.fitMode,
    focalX: adj.focalX,
    focalY: adj.focalY,
    zoom: adj.zoom,
  });

  return (
    <div className="space-y-4">
      {isPublished && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
          Edisi sedang berstatus <strong>Diterbitkan</strong>. Arsipkan dahulu jika ingin menerapkan perubahan foto ke snapshot koran.
        </div>
      )}

      {/* Multi-photo Target Switcher */}
      {photoTargets.length > 1 && (
        <div>
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-brand-primary">
            Pilih Slot Foto yang Diatur ({photoTargets.length})
          </span>
          <div className="flex flex-wrap gap-1.5">
            {photoTargets.map((t) => {
              const active = t.slotKey === targetKey;
              return (
                <button
                  key={t.slotKey}
                  type="button"
                  onClick={() => onChangeActiveSlotKey(t.slotKey)}
                  className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                    active
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-cream-line bg-brand-surfaceLow text-ink hover:border-brand-primary"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Lead Image Layout Position */}
      {targetKey === "lead" && (
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-stone">
            Posisi Foto Utama di Halaman Muka
          </label>
          <select
            value={imagePosition}
            onChange={(e) => onChangeImagePosition(e.target.value)}
            className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3 py-2 text-xs text-ink"
          >
            <option value="top">Penuh di Atas Kolom (Editorial Standar)</option>
            <option value="side">Samping Kanan Headline (Majalah/Feature)</option>
            <option value="lead-column">Di Dalam Kolom Pertama</option>
          </select>
        </div>
      )}

      {/* Photo Source Selection & Upload */}
      <div className="space-y-2 rounded-xl border border-cream-line bg-brand-surfaceLow/50 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            <ImageIcon size={13} className="text-brand-primary" /> Sumber Foto ({activeTarget.label})
          </span>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-night px-2.5 py-1 text-[10px] font-bold text-white hover:bg-brand-primary disabled:opacity-50"
          >
            {uploading ? <Loader2 size={11} className="animate-spin" /> : <Upload size={11} />}
            Unggah Foto Baru
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* URL paste field */}
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Link2 size={12} className="pointer-events-none absolute left-2.5 top-2.5 text-stone" />
            <input
              type="url"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              placeholder="Atau tempel URL foto lain khusus koran..."
              className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest py-1.5 pl-7 pr-2 text-[11px] text-ink"
            />
          </div>
          <button
            type="button"
            onClick={applyCustomUrl}
            disabled={!customUrlInput.trim()}
            className="rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[10px] font-bold text-ink hover:border-brand-primary disabled:opacity-40"
          >
            Pakai
          </button>
        </div>

        {/* CMS thumbnails when editing Lead */}
        {targetKey === "lead" && (availableImages.length > 0 || selectedImageUrl) && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {availableImages.map((url) => {
              const active = (selectedImageUrl || availableImages[0]) === url;
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => {
                    onChangeSelectedImageUrl(url);
                    updateSlotAdjustment({ url });
                  }}
                  className={`overflow-hidden rounded-lg border-2 transition ${
                    active ? "border-brand-primary ring-1 ring-brand-primary" : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="Opsi foto" className="h-12 w-full object-cover" />
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onChangeSelectedImageUrl("");
                updateSlotAdjustment({ url: "" });
              }}
              className={`flex h-12 items-center justify-center rounded-lg border text-[10px] font-bold transition ${
                selectedImageUrl === ""
                  ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                  : "border-cream-line bg-brand-surfaceLowest text-stone hover:text-ink"
              }`}
            >
              Tanpa Foto
            </button>
          </div>
        )}

        {uploadErr && <p className="text-[11px] font-semibold text-red-600">{uploadErr}</p>}
      </div>

      {/* Interactive Focal Point + Crop + Dimensions Studio */}
      {previewUrl ? (
        <div className="space-y-3 rounded-xl border border-cream-line bg-brand-surfaceLow/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-primary">
              <Move size={13} /> Atur Bingkai &amp; Titik Fokus
            </span>
            <button
              type="button"
              onClick={resetSlotAdjustment}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-stone hover:text-brand-primary"
            >
              <RotateCcw size={11} /> Reset Foto
            </button>
          </div>

          <p className="text-[10px] text-stone">
            Klik atau seret di dalam kotak di bawah untuk memindahkan fokus wajah/objek agar tidak terpotong di halaman koran.
          </p>

          {/* Interactive Drag Focal Box */}
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              draggingRef.current = true;
              updateFocalFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updateFocalFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            className="relative mx-auto w-full max-w-[300px] cursor-crosshair touch-none overflow-hidden rounded-lg border border-[#d8d3c8] bg-[#f4f1ea] shadow-inner select-none"
            style={{
              aspectRatio: String(previewAspect),
              maxHeight: "240px",
            }}
          >
            {adj.fitMode === "contain-blur" && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={previewUrl}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-80 blur-md brightness-75"
              />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Preview fokus foto"
              draggable={false}
              className="pointer-events-none relative z-10 h-full w-full transition-none"
              style={previewImgStyle}
            />

            {/* Rule of thirds guide + active focal crosshair */}
            <div className="pointer-events-none absolute inset-0 z-20 grid grid-cols-3 grid-rows-3 opacity-35">
              <div className="border-r border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-r border-b border-white/60" />
              <div className="border-b border-white/60" />
              <div className="border-r border-white/60" />
              <div className="border-r border-white/60" />
              <div />
            </div>

            <div
              className="pointer-events-none absolute z-30 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-primary/85 shadow-md ring-2 ring-black/30"
              style={{ left: `${adj.focalX}%`, top: `${adj.focalY}%` }}
            />
          </div>

          {/* Quick Anchor Presets + Full Modal Crop/Rotate */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1">
              {[
                { label: "Atas", fx: 50, fy: 15 },
                { label: "Tengah", fx: 50, fy: 50 },
                { label: "Bawah", fx: 50, fy: 85 },
                { label: "Kiri", fx: 15, fy: 50 },
                { label: "Kanan", fx: 85, fy: 50 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updateSlotAdjustment({ focalX: preset.fx, focalY: preset.fy })}
                  className="rounded border border-cream-line bg-brand-surfaceLowest px-2 py-0.5 text-[10px] font-semibold text-ink hover:border-brand-primary"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={uploading}
              onClick={() => setCropperSrc(toProxySafeSrc(previewUrl))}
              className="inline-flex items-center gap-1 rounded-lg border border-brand-primary/40 bg-brand-primary/10 px-2.5 py-1 text-[10px] font-bold text-brand-primary hover:bg-brand-primary hover:text-white"
            >
              <Crop size={11} /> Potong / Putar...
            </button>
          </div>

          {/* Aspect Ratio Presets */}
          <div>
            <div className="mb-1 text-[10px] font-bold uppercase text-stone">
              Rasio Bingkai Foto
            </div>
            <div className="grid grid-cols-4 gap-1">
              {PRESS_PHOTO_ASPECT_PRESETS.map((preset) => {
                const active = adj.aspectPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateSlotAdjustment({ aspectPreset: preset.id })}
                    className={`rounded-lg border px-1.5 py-1 text-[10px] font-bold transition ${
                      active
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-cream-line bg-brand-surfaceLowest text-ink hover:border-brand-primary"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fit Mode Presets */}
          <div>
            <div className="mb-1 text-[10px] font-bold uppercase text-stone">
              Mode Pengisian Bingkai
            </div>
            <div className="grid grid-cols-3 gap-1">
              {PRESS_FIT_MODES.map((mode) => {
                const active = adj.fitMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => updateSlotAdjustment({ fitMode: mode.id })}
                    className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                      active
                        ? "border-brand-night bg-brand-night text-white dark:border-brand-primary dark:bg-brand-primary"
                        : "border-cream-line bg-brand-surfaceLowest text-ink hover:border-brand-primary"
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders: Zoom, Width%, Alignment, Height Scale */}
          <div className="space-y-2 pt-1">
            <div>
              <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-ink">
                <span>Zoom Foto</span>
                <span className="font-mono">{Math.round(adj.zoom * 100)}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="2.2"
                step="0.05"
                value={adj.zoom}
                onChange={(e) => updateSlotAdjustment({ zoom: Number(e.target.value) })}
                className="w-full accent-brand-primary"
              />
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-ink">
                <span>Lebar Foto ({adj.widthPercent}%)</span>
                {adj.widthPercent < 100 && (
                  <span className="inline-flex items-center gap-1">
                    {PRESS_ALIGN_OPTIONS.map((al) => {
                      const Icon =
                        al.id === "left" ? AlignLeft : al.id === "right" ? AlignRight : AlignCenter;
                      const active = adj.align === al.id;
                      return (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => updateSlotAdjustment({ align: al.id })}
                          title={`Rata ${al.label}`}
                          className={`rounded p-0.5 ${
                            active ? "bg-brand-primary text-white" : "text-stone hover:text-ink"
                          }`}
                        >
                          <Icon size={11} />
                        </button>
                      );
                    })}
                  </span>
                )}
              </div>
              <input
                type="range"
                min="50"
                max="100"
                step="5"
                value={adj.widthPercent}
                onChange={(e) => updateSlotAdjustment({ widthPercent: Number(e.target.value) })}
                className="w-full accent-brand-primary"
              />
            </div>

            <div>
              <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-ink">
                <span>Tinggi Maksimal</span>
                <span className="font-mono">{Math.round(adj.heightScale * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.65"
                max="1.45"
                step="0.05"
                value={adj.heightScale}
                onChange={(e) => updateSlotAdjustment({ heightScale: Number(e.target.value) })}
                className="w-full accent-brand-primary"
              />
            </div>
          </div>

          {/* Newspaper-only Caption & Photo Credit Overrides */}
          <div className="space-y-1.5 border-t border-cream-line pt-2.5">
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold text-stone">
                Keterangan Foto Koran (Opsional)
              </label>
              <input
                value={adj.caption !== undefined && rawAdj.caption !== undefined ? rawAdj.caption : currentImg?.caption || ""}
                onChange={(e) => updateSlotAdjustment({ caption: e.target.value })}
                placeholder="Isi keterangan khusus edisi cetak..."
                className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1.5 text-[11px] text-ink"
              />
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold text-stone">
                Kredit / Sumber Foto
              </label>
              <input
                value={adj.credit !== undefined && rawAdj.credit !== undefined ? rawAdj.credit : currentImg?.credit || ""}
                onChange={(e) => updateSlotAdjustment({ credit: e.target.value })}
                placeholder="Contoh: Dok. Redaksi KEMUTNEWS"
                className="w-full rounded-lg border border-cream-line bg-brand-surfaceLowest px-2.5 py-1.5 text-[11px] text-ink"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-cream-line p-4 text-center text-[11px] text-stone">
          Slot foto ini belum memiliki gambar. Unggah foto baru atau tempel URL foto di atas.
        </div>
      )}

      {/* Full Crop/Rotate Modal */}
      {cropperSrc && (
        <CoverImageAdjuster
          src={cropperSrc}
          title={headlineTitle || "Foto KEMUT PRESS"}
          onCancel={() => {
            if (cropperSrc.startsWith("blob:")) URL.revokeObjectURL(cropperSrc);
            setCropperSrc("");
          }}
          onConfirm={async (blob) => {
            await uploadPhotoBlob(blob, `${targetKey.replace(/[^a-z0-9]/gi, "-")}.jpg`);
            if (cropperSrc.startsWith("blob:")) URL.revokeObjectURL(cropperSrc);
            setCropperSrc("");
          }}
        />
      )}
    </div>
  );
}
