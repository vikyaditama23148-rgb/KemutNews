"use client";

import { useState } from "react";
import { UploadCloud, Copy, Check, FolderOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const FOLDERS = [
  { id: "all", label: "Semua Folder" },
  { id: "covers", label: "Featured Images (covers)" },
  { id: "articles", label: "Article Images (articles)" },
  { id: "infographics", label: "Infographics" },
  { id: "avatars", label: "Author Avatars" },
  { id: "documents", label: "Supporting Documents" },
  { id: "tokoh", label: "Tokoh" },
  { id: "galeri", label: "Galeri" },
];

export default function MediaLibraryClient({ initialItems = [] }) {
  const [items, setItems] = useState(initialItems);
  const [folder, setFolder] = useState("all");
  const [uploadFolder, setUploadFolder] = useState("articles");
  const [uploading, setUploading] = useState(false);
  const [copiedPath, setCopiedPath] = useState("");
  const [errMsg, setErrMsg] = useState("");

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    setErrMsg("");

    try {
      const supabase = createClient();
      const safeName = file.name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9._-]/g, "");
      const path = `${uploadFolder}/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage.from("kemutnews-media").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "application/octet-stream",
      });
      if (error) throw error;
      const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
      setItems((prev) => [
        { folder: uploadFolder, name: safeName, path, url: data.publicUrl, created_at: new Date().toISOString() },
        ...prev,
      ]);
    } catch (err) {
      setErrMsg(err?.message || "Gagal mengunggah aset media.");
    } finally {
      setUploading(false);
    }
  }

  function handleCopy(url, path) {
    navigator.clipboard?.writeText(url);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(""), 1800);
  }

  const visible = folder === "all" ? items : items.filter((i) => i.folder === folder);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5">
        <div className="flex flex-wrap items-center gap-2">
          <FolderOpen size={16} className="text-gold-deep" />
          <select
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="rounded-xl border border-cream-line bg-cream-soft px-3 py-2 text-xs font-semibold text-ink"
          >
            {FOLDERS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <span className="text-xs text-stone">{visible.length} file</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            className="rounded-xl border border-cream-line px-3 py-2 text-xs font-semibold text-ink"
          >
            {FOLDERS.filter((f) => f.id !== "all").map((f) => (
              <option key={f.id} value={f.id}>
                Folder: {f.id}
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-cream hover:bg-gold hover:text-ink">
            <UploadCloud size={14} />
            {uploading ? "Mengunggah..." : "Unggah Aset Media"}
            <input type="file" onChange={handleUpload} className="hidden" disabled={uploading} />
          </label>
        </div>
      </div>

      {errMsg && <p className="text-xs text-red-600">{errMsg}</p>}

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cream-line bg-brand-surfaceLowest p-10 text-center text-xs text-stone">
          Belum ada aset di folder ini.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((item) => {
            const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(item.name);
            return (
              <div key={item.path} className="flex flex-col overflow-hidden rounded-2xl border border-cream-line bg-brand-surfaceLowest shadow-sm">
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-cream-soft">
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.url} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="px-3 text-center text-[11px] font-bold uppercase text-stone">
                      {item.name.split(".").pop()}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <span className="rounded bg-cream-soft px-1.5 py-0.5 text-[10px] font-bold uppercase text-gold-deep">
                      {item.folder}
                    </span>
                    <p className="mt-1 truncate text-xs font-semibold text-ink">{item.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.url, item.path)}
                    className="mt-3 flex items-center justify-center gap-1.5 rounded-lg border border-cream-line py-1.5 text-[11px] font-semibold text-ink hover:border-gold"
                  >
                    {copiedPath === item.path ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    {copiedPath === item.path ? "URL Tersalin!" : "Salin URL"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
