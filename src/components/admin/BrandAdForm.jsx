"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { UploadCloud, Loader2, ExternalLink, Sparkles, Megaphone, SlidersHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AD_PLACEMENTS, AD_BADGE_LABELS } from "@/lib/adsConfig";
import CoverImageAdjuster from "@/components/admin/CoverImageAdjuster";

function compressImage(file, maxWidth = 1200, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Gagal memproses gambar"));
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => reject(new Error("Gagal memuat gambar"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.readAsDataURL(file);
  });
}

function SubmitButton({ label }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-card bg-ink px-6 py-3 text-xs font-bold uppercase tracking-wide text-cream transition hover:bg-gold hover:text-ink disabled:opacity-50"
    >
      {pending && <Loader2 size={14} className="animate-spin" />}
      {pending ? "Menyimpan..." : label}
    </button>
  );
}

export default function BrandAdForm({ action, initialData, errorMessage }) {
  const [brandName, setBrandName] = useState(initialData?.brand_name || "");
  const [title, setTitle] = useState(initialData?.title || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [badgeLabel, setBadgeLabel] = useState(initialData?.badge_label || "Mitra Brand");
  const [imageUrl, setImageUrl] = useState(initialData?.image_url || "");
  const [targetUrl, setTargetUrl] = useState(initialData?.target_url || "");
  const [ctaText, setCtaText] = useState(initialData?.cta_text || "Kunjungi Mitra");
  const [placement, setPlacement] = useState(initialData?.placement || "homepage_sidebar");
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);
  const [priority, setPriority] = useState(initialData?.priority ?? 10);
  const [startDate, setStartDate] = useState(initialData?.start_date || "");
  const [endDate, setEndDate] = useState(initialData?.end_date || "");

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [adjusterSrc, setAdjusterSrc] = useState("");
  const [pendingFileName, setPendingFileName] = useState("brand-banner");
  const [pendingIsObjectUrl, setPendingIsObjectUrl] = useState(false);

  function closeAdjuster() {
    if (pendingIsObjectUrl && adjusterSrc) {
      URL.revokeObjectURL(adjusterSrc);
    }
    setAdjusterSrc("");
    setPendingIsObjectUrl(false);
  }

  async function uploadBlobToSupabase(blob, baseNameInput = "brand-banner") {
    setUploading(true);
    setUploadError("");

    try {
      const supabase = createClient();
      const baseName =
        String(baseNameInput || "brand-banner")
          .replace(/\s+/g, "-")
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9-_]/g, "") || "brand-banner";
      const path = `ads/${Date.now()}-${baseName}.jpg`;

      const { error } = await supabase.storage.from("kemutnews-media").upload(path, blob, {
        cacheControl: "3600",
        upsert: false,
        contentType: "image/jpeg",
      });
      if (error) throw error;

      const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
      setImageUrl(data.publicUrl);
    } catch (err) {
      setUploadError(
        err.message?.includes("Bucket not found")
          ? "Storage bucket 'kemutnews-media' belum dibuat. Jalankan ulang supabase/schema.sql."
          : `Upload gagal: ${err.message}`
      );
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploadError("");

    const objectUrl = URL.createObjectURL(file);
    setPendingFileName(file.name);
    setPendingIsObjectUrl(true);
    setAdjusterSrc(objectUrl);
  }

  function handleOpenExistingAdjuster() {
    if (!imageUrl) return;
    setUploadError("");
    setPendingFileName(brandName || "brand-banner");
    setPendingIsObjectUrl(false);
    setAdjusterSrc(imageUrl);
  }

  async function handleQuickUploadRaw(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    setUploadError("");
    try {
      const compressedBlob = await compressImage(file, 1200, 0.84);
      await uploadBlobToSupabase(compressedBlob, file.name);
    } catch (err) {
      setUploadError(`Upload gagal: ${err.message}`);
      setUploading(false);
    }
  }

  const selectedPlacement =
    AD_PLACEMENTS.find((p) => p.value === placement) || AD_PLACEMENTS[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <form
        action={action}
        className="space-y-5 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-sm"
      >
        {errorMessage && (
          <div className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Nama Brand / Mitra <span className="text-red-500">*</span>
            </label>
            <input
              name="brand_name"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Contoh: Kopi Nusantara"
              className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Label Transparansi
            </label>
            <select
              name="badge_label"
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
            >
              {AD_BADGE_LABELS.map((lbl) => (
                <option key={lbl} value={lbl}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
            Judul Penawaran / Kampanye <span className="text-red-500">*</span>
          </label>
          <input
            name="title"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Singkat & elegan, mis: Hadirkan Rasa Autentik di Setiap Pertemuan"
            className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-stone">
            Disarankan maksimal 70 karakter agar ringkas dan nyaman dilihat pembaca.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
            Deskripsi Singkat (Opsional)
          </label>
          <textarea
            name="description"
            rows={2}
            maxLength={180}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Penjelasan 1-2 kalimat tentang produk, promo, atau kolaborasi brand..."
            className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
        </div>

        {/* Gambar / Banner Brand */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
            Gambar Banner / Visual Brand (Opsional)
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt="Preview Banner Brand"
                className="h-24 w-40 shrink-0 rounded-xl border border-cream-line bg-slate-900/5 object-contain"
              />
            ) : (
              <div className="flex h-24 w-40 shrink-0 items-center justify-center rounded-xl border border-dashed border-cream-line text-stone-light">
                <UploadCloud size={22} strokeWidth={1.5} />
              </div>
            )}

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cream-line bg-brand-surfaceLow px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-gold">
                  {uploading ? <Loader2 size={13} className="animate-spin" /> : <UploadCloud size={13} />}
                  {uploading ? "Memproses & mengunggah..." : "Pilih & Atur Gambar"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>

                {imageUrl && (
                  <button
                    type="button"
                    onClick={handleOpenExistingAdjuster}
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-ink bg-ink px-3.5 py-2 text-xs font-semibold text-cream transition hover:bg-gold hover:text-ink disabled:opacity-50"
                  >
                    <SlidersHorizontal size={13} />
                    Sesuaikan Foto
                  </button>
                )}

                <label className="inline-flex cursor-pointer items-center rounded-xl border border-dashed border-cream-line px-3 py-2 text-[11px] font-medium text-stone transition hover:border-ink hover:text-ink">
                  Upload Cepat (Otomatis)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQuickUploadRaw}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>

                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="text-xs font-semibold text-red-600 hover:underline dark:text-red-300"
                  >
                    Hapus Gambar
                  </button>
                )}
              </div>
              <p className="text-[11px] text-stone">
                Gunakan <strong>Pilih &amp; Atur Gambar</strong> atau <strong>Sesuaikan Foto</strong> untuk mengatur zoom, posisi, rasio (16:9 / 4:3 / 1:1 / potret), atau mode utuh + blur agar banner mitra tampil pas.
              </p>
              <input
                name="image_url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Atau tempel URL gambar banner secara langsung..."
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
              />
              {uploadError && <p className="text-xs text-red-600 dark:text-red-300">{uploadError}</p>}
            </div>
          </div>
        </div>

        {/* Tautan & CTA */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Tautan Tujuan Brand <span className="text-red-500">*</span>
            </label>
            <input
              name="target_url"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://brandanda.com/promo"
              className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Teks Tombol CTA
            </label>
            <input
              name="cta_text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              placeholder="Contoh: Kunjungi Mitra"
              className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Penempatan Slot Non-Intrusif */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
            Posisi Penempatan (Non-Intrusif)
          </label>
          <select
            name="placement"
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
            className="w-full rounded-xl border border-cream-line px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          >
            {AD_PLACEMENTS.map((slot) => (
              <option key={slot.value} value={slot.value}>
                {slot.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-stone">
            {selectedPlacement.hint}
          </p>
        </div>

        {/* Jadwal & Prioritas */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Mulai Tayang (Opsional)
            </label>
            <input
              type="date"
              name="start_date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Selesai Tayang (Opsional)
            </label>
            <input
              type="date"
              name="end_date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone">
              Prioritas Tampil
            </label>
            <input
              type="number"
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full rounded-xl border border-cream-line px-3 py-2 text-xs focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Toggle Aktif */}
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cream-line bg-brand-surfaceLow/60 p-3.5">
          <input
            type="checkbox"
            name="is_active"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-brand-primary"
          />
          <div>
            <span className="block text-xs font-bold text-ink">Aktifkan Penayangan Iklan Ini</span>
            <span className="block text-[11px] text-stone">
              Jika dimatikan, iklan tidak muncul di halaman publik tanpa perlu menghapus datanya.
            </span>
          </div>
        </label>

        <div className="pt-2">
          <SubmitButton label={initialData ? "Simpan Perubahan Iklan" : "Simpan & Tayangkan"} />
        </div>
      </form>

      {/* Live Preview Non-Intrusive Card */}
      <aside className="space-y-4">
        <div className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gold-deep">
            <Sparkles size={13} /> Preview Tampilan Publik
          </div>
          <p className="mb-4 text-xs text-stone">
            Desain kartu dibuat menyatu dengan gaya editorial KEMUTNEWS agar tidak mengganggu pengalaman membaca.
          </p>

          <div className="rounded-2xl border border-brand-outlineVariant/45 bg-brand-surfaceLow/40 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-primary/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-primary">
                <Megaphone size={10} />
                {badgeLabel || "Mitra Brand"}
              </span>
              <span className="text-[10px] text-stone">{brandName || "Nama Brand"}</span>
            </div>

            {imageUrl && (
              <div className="relative mb-3 aspect-[16/10] w-full overflow-hidden rounded-xl bg-brand-surfaceContainer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="Preview" className="h-full w-full object-cover" />
              </div>
            )}

            <h4 className="font-headline text-sm font-extrabold leading-snug text-ink">
              {title || "Judul penawaran menarik untuk pembaca KEMUTNEWS"}
            </h4>

            {description && (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone">
                {description}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-cream-line/60 pt-2.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-primary">
                {ctaText || "Kunjungi Mitra"}
                <ExternalLink size={11} />
              </span>
              <span className="text-[10px] text-stone">Info Iklan</span>
            </div>
          </div>
        </div>
      </aside>

      {adjusterSrc && (
        <CoverImageAdjuster
          src={adjusterSrc}
          title={title || brandName || "Banner Mitra Brand"}
          onCancel={closeAdjuster}
          onConfirm={async (blob) => {
            await uploadBlobToSupabase(blob, pendingFileName);
            closeAdjuster();
          }}
        />
      )}
    </div>
  );
}
