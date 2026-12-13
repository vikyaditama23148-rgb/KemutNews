"use client";

import { useState } from "react";
import { Plus, Trash2, UploadCloud, Eye, EyeOff, AlertCircle, SlidersHorizontal } from "lucide-react";
import { BLOCK_DEFINITIONS, validateBlock } from "@/lib/editorial/blockSchema";
import { createClient } from "@/lib/supabase/client";
import CoverImageAdjuster from "@/components/admin/CoverImageAdjuster";

const INPUT_CLS =
  "w-full rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-2 text-xs text-ink focus:border-gold focus:outline-none";
const LABEL_CLS = "mb-1 block text-[11px] font-semibold uppercase tracking-wide text-stone";

function ArrayStringEditor({ label, items = [], onChange, placeholder = "Tulis item..." }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className={LABEL_CLS}>{label}</span>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-deep hover:underline"
        >
          <Plus size={12} /> Tambah
        </button>
      </div>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              value={item}
              onChange={(e) => {
                const next = [...items];
                next[idx] = e.target.value;
                onChange(next);
              }}
              placeholder={placeholder}
              className={INPUT_CLS}
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              aria-label="Hapus item"
              className="rounded p-1.5 text-stone hover:bg-red-50 dark:bg-red-950/40 hover:text-red-600"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ImageUploadButton({ onUploaded, onOpenAdjuster, currentUrl, folder = "articles" }) {
  const [uploading, setUploading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    setErrMsg("");

    try {
      const supabase = createClient();
      const safeName = file.name.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9._-]/g, "");
      const path = `${folder}/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage.from("kemutnews-media").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "image/jpeg",
      });
      if (error) throw error;
      const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
      onUploaded(data.publicUrl);
    } catch (err) {
      setErrMsg(err?.message || "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cream-line bg-brand-surfaceLowest px-3 py-1.5 text-[11px] font-semibold text-ink hover:border-gold">
          <UploadCloud size={13} />
          {uploading ? "Mengunggah..." : "Unggah Gambar"}
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" disabled={uploading} />
        </label>
        {currentUrl && onOpenAdjuster && (
          <button
            type="button"
            onClick={() => onOpenAdjuster(currentUrl)}
            className="inline-flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-[11px] font-semibold text-cream hover:bg-gold hover:text-ink"
          >
            <SlidersHorizontal size={12} /> Sesuaikan
          </button>
        )}
      </div>
      {errMsg && <p className="mt-1 text-[11px] text-red-600">{errMsg}</p>}
    </div>
  );
}

export default function BlockInspector({ block, onChange }) {
  const [adjustSrc, setAdjustSrc] = useState("");
  const [adjustTargetCb, setAdjustTargetCb] = useState(null);

  if (!block) {
    return (
      <div className="rounded-xl border border-dashed border-cream-line bg-cream-soft/50 p-5 text-center">
        <p className="text-xs font-bold text-ink">Block Inspector</p>
        <p className="mt-1 text-[11px] leading-relaxed text-stone">
          Klik salah satu blok di kanvas tengah untuk mengatur konten, media, tabel, grafik, atau pengaturannya di sini.
        </p>
      </div>
    );
  }

  const def = BLOCK_DEFINITIONS[block.type];
  const d = block.data || {};
  const issues = validateBlock(block);
  const visible = block.settings?.visible !== false;

  const updateData = (patch) => {
    onChange({ ...block, data: { ...d, ...patch } });
  };

  const updateSettings = (patch) => {
    onChange({ ...block, settings: { ...(block.settings || {}), ...patch } });
  };

  function openAdjuster(url, onDone) {
    setAdjustSrc(url);
    setAdjustTargetCb(() => onDone);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2 border-b border-cream-line pb-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-gold-deep">
            {def?.category || "Blok"}
          </span>
          <h3 className="text-sm font-bold text-ink">{def?.label || block.type}</h3>
        </div>
        <button
          type="button"
          onClick={() => updateSettings({ visible: !visible })}
          title={visible ? "Sembunyikan blok sementara" : "Tampilkan blok"}
          className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
            visible
              ? "border-cream-line bg-brand-surfaceLowest text-ink"
              : "border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
          }`}
        >
          {visible ? <Eye size={11} /> : <EyeOff size={11} />}
          {visible ? "Tampil" : "Tersembunyi"}
        </button>
      </div>

      {issues.length > 0 && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
          <div className="mb-1 flex items-center gap-1 font-bold">
            <AlertCircle size={12} /> Perlu Dilengkapi:
          </div>
          <ul className="list-disc pl-4">
            {issues.map((msg, i) => (
              <li key={i}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Dynamic Fields per Block Type */}
      {block.type === "paragraph" && (
        <>
          <div>
            <label className={LABEL_CLS}>Teks Paragraf</label>
            <textarea
              rows={5}
              value={d.text || ""}
              onChange={(e) => updateData({ text: e.target.value })}
              className={INPUT_CLS}
              placeholder="Tulis paragraf berita..."
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={Boolean(d.lead)}
              onChange={(e) => updateData({ lead: e.target.checked })}
              className="h-4 w-4 accent-ink"
            />
            Jadikan Paragraf Pembuka (Lead)
          </label>
        </>
      )}

      {(block.type === "heading" || block.type === "subheading") && (
        <div>
          <label className={LABEL_CLS}>Teks Judul</label>
          <input
            value={d.text || ""}
            onChange={(e) => updateData({ text: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
      )}

      {(block.type === "bullet_list" || block.type === "numbered_list" || block.type === "key_takeaways") && (
        <>
          <div>
            <label className={LABEL_CLS}>Judul Daftar (Opsional)</label>
            <input
              value={d.title || ""}
              onChange={(e) => updateData({ title: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <ArrayStringEditor
            label="Daftar Poin"
            items={d.items || []}
            onChange={(items) => updateData({ items })}
          />
        </>
      )}

      {block.type === "divider" && (
        <div>
          <label className={LABEL_CLS}>Label Pemisah (Opsional)</label>
          <input
            value={d.label || ""}
            onChange={(e) => updateData({ label: e.target.value })}
            placeholder="Contoh: Bagian Kedua"
            className={INPUT_CLS}
          />
        </div>
      )}

      {block.type === "callout" && (
        <>
          <div>
            <label className={LABEL_CLS}>Judul Callout</label>
            <input
              value={d.title || ""}
              onChange={(e) => updateData({ title: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Nada / Jenis</label>
            <select
              value={d.tone || "info"}
              onChange={(e) => updateData({ tone: e.target.value })}
              className={INPUT_CLS}
            >
              <option value="info">Informasi (Default)</option>
              <option value="important">Penting (Aksen Utama)</option>
              <option value="warning">Peringatan (Kuning)</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>Isi Pesan</label>
            <textarea
              rows={4}
              value={d.text || ""}
              onChange={(e) => updateData({ text: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
        </>
      )}

      {block.type === "read_more" && (
        <>
          <div>
            <label className={LABEL_CLS}>Label</label>
            <input value={d.label || ""} onChange={(e) => updateData({ label: e.target.value })} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Judul Artikel Tujuan</label>
            <input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>URL / Path Artikel</label>
            <input value={d.url || ""} onChange={(e) => updateData({ url: e.target.value })} placeholder="/artikel/slug" className={INPUT_CLS} />
          </div>
        </>
      )}

      {block.type === "single_image" && (
        <>
          <ImageUploadButton
            currentUrl={d.url}
            onUploaded={(url) => updateData({ url })}
            onOpenAdjuster={(url) => openAdjuster(url, (newUrl) => updateData({ url: newUrl }))}
          />
          <div>
            <label className={LABEL_CLS}>URL Gambar</label>
            <input value={d.url || ""} onChange={(e) => updateData({ url: e.target.value })} placeholder="https://..." className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Alt Text (SEO &amp; Aksesibilitas)</label>
            <input value={d.alt || ""} onChange={(e) => updateData({ alt: e.target.value })} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Keterangan Foto (Caption)</label>
            <input value={d.caption || ""} onChange={(e) => updateData({ caption: e.target.value })} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Kredit / Sumber Foto</label>
            <input value={d.credit || ""} onChange={(e) => updateData({ credit: e.target.value })} className={INPUT_CLS} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={LABEL_CLS}>Perataan</label>
              <select value={d.align || "center"} onChange={(e) => updateData({ align: e.target.value })} className={INPUT_CLS}>
                <option value="center">Tengah</option>
                <option value="left">Kiri</option>
                <option value="right">Kanan</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Rasio</label>
              <select value={d.ratio || "auto"} onChange={(e) => updateData({ ratio: e.target.value })} className={INPUT_CLS}>
                <option value="auto">Asli</option>
                <option value="16:9">16:9</option>
                <option value="4:3">4:3</option>
                <option value="1:1">1:1</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Ukuran</label>
              <select value={d.size || "full"} onChange={(e) => updateData({ size: e.target.value })} className={INPUT_CLS}>
                <option value="full">Penuh</option>
                <option value="medium">Sedang</option>
                <option value="compact">Ringkas</option>
              </select>
            </div>
          </div>
        </>
      )}

      {block.type === "image_gallery" && (
        <>
          <div>
            <label className={LABEL_CLS}>Judul Galeri</label>
            <input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Kolom Grid</label>
            <select value={d.columns || 2} onChange={(e) => updateData({ columns: Number(e.target.value) })} className={INPUT_CLS}>
              <option value={2}>2 Kolom</option>
              <option value={3}>3 Kolom</option>
            </select>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Daftar Foto</span>
              <button
                type="button"
                onClick={() => updateData({ images: [...(d.images || []), { url: "", alt: "", caption: "", credit: "" }] })}
                className="text-[11px] font-semibold text-gold-deep hover:underline"
              >
                + Tambah Foto
              </button>
            </div>
            {(d.images || []).map((img, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Foto #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => updateData({ images: (d.images || []).filter((_, i) => i !== idx) })}
                    className="text-red-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
                <ImageUploadButton
                  currentUrl={img.url}
                  onUploaded={(url) => {
                    const next = [...(d.images || [])];
                    next[idx] = { ...img, url };
                    updateData({ images: next });
                  }}
                />
                <input
                  value={img.url || ""}
                  onChange={(e) => {
                    const next = [...(d.images || [])];
                    next[idx] = { ...img, url: e.target.value };
                    updateData({ images: next });
                  }}
                  placeholder="URL Gambar"
                  className={INPUT_CLS}
                />
                <input
                  value={img.caption || ""}
                  onChange={(e) => {
                    const next = [...(d.images || [])];
                    next[idx] = { ...img, caption: e.target.value };
                    updateData({ images: next });
                  }}
                  placeholder="Caption foto"
                  className={INPUT_CLS}
                />
                <input
                  value={img.credit || ""}
                  onChange={(e) => {
                    const next = [...(d.images || [])];
                    next[idx] = { ...img, credit: e.target.value };
                    updateData({ images: next });
                  }}
                  placeholder="Kredit foto"
                  className={INPUT_CLS}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "image_comparison" && (
        <>
          <div>
            <label className={LABEL_CLS}>Judul Perbandingan</label>
            <input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} />
          </div>
          <div className="space-y-2 rounded-lg border border-cream-line bg-cream-soft p-2.5">
            <span className={LABEL_CLS}>Foto Sebelum</span>
            <ImageUploadButton currentUrl={d.beforeUrl} onUploaded={(url) => updateData({ beforeUrl: url })} />
            <input value={d.beforeUrl || ""} onChange={(e) => updateData({ beforeUrl: e.target.value })} placeholder="URL Sebelum" className={INPUT_CLS} />
            <input value={d.beforeLabel || ""} onChange={(e) => updateData({ beforeLabel: e.target.value })} placeholder="Label Sebelum" className={INPUT_CLS} />
          </div>
          <div className="space-y-2 rounded-lg border border-cream-line bg-cream-soft p-2.5">
            <span className={LABEL_CLS}>Foto Sesudah</span>
            <ImageUploadButton currentUrl={d.afterUrl} onUploaded={(url) => updateData({ afterUrl: url })} />
            <input value={d.afterUrl || ""} onChange={(e) => updateData({ afterUrl: e.target.value })} placeholder="URL Sesudah" className={INPUT_CLS} />
            <input value={d.afterLabel || ""} onChange={(e) => updateData({ afterLabel: e.target.value })} placeholder="Label Sesudah" className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>Caption</label>
            <input value={d.caption || ""} onChange={(e) => updateData({ caption: e.target.value })} className={INPUT_CLS} />
          </div>
        </>
      )}

      {(block.type === "video_embed" || block.type === "audio_embed") && (
        <>
          <div>
            <label className={LABEL_CLS}>Judul</label>
            <input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} />
          </div>
          <div>
            <label className={LABEL_CLS}>URL Media</label>
            <input
              value={d.url || ""}
              onChange={(e) => updateData({ url: e.target.value })}
              placeholder={block.type === "video_embed" ? "https://youtube.com/watch?v=..." : "https://.../audio.mp3"}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Keterangan</label>
            <input value={d.caption || ""} onChange={(e) => updateData({ caption: e.target.value })} className={INPUT_CLS} />
          </div>
        </>
      )}

      {block.type === "document_embed" && (
        <>
          <div><label className={LABEL_CLS}>Judul Dokumen</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>URL Dokumen (PDF/Link)</label><input value={d.url || ""} onChange={(e) => updateData({ url: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Penerbit / Sumber</label><input value={d.source || ""} onChange={(e) => updateData({ source: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Ringkasan</label><textarea rows={2} value={d.summary || ""} onChange={(e) => updateData({ summary: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {(block.type === "fact_box" || block.type === "technical_spec") && (() => {
        const field = block.type === "fact_box" ? "facts" : "specs";
        const k1 = block.type === "fact_box" ? "label" : "key";
        const list = d[field] || [];
        return (
          <>
            <div>
              <label className={LABEL_CLS}>Judul Blok</label>
              <input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={LABEL_CLS}>Pasangan Data</span>
                <button
                  type="button"
                  onClick={() => updateData({ [field]: [...list, { [k1]: "", value: "" }] })}
                  className="text-[11px] font-semibold text-gold-deep hover:underline"
                >
                  + Tambah Baris
                </button>
              </div>
              {list.map((row, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                  <input
                    value={row[k1] || ""}
                    onChange={(e) => {
                      const next = [...list];
                      next[idx] = { ...row, [k1]: e.target.value };
                      updateData({ [field]: next });
                    }}
                    placeholder="Label"
                    className={INPUT_CLS}
                  />
                  <input
                    value={row.value || ""}
                    onChange={(e) => {
                      const next = [...list];
                      next[idx] = { ...row, value: e.target.value };
                      updateData({ [field]: next });
                    }}
                    placeholder="Nilai"
                    className={INPUT_CLS}
                  />
                  <button
                    type="button"
                    onClick={() => updateData({ [field]: list.filter((_, i) => i !== idx) })}
                    className="rounded p-1.5 text-stone hover:text-red-600"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </>
        );
      })()}

      {block.type === "data_table" && (() => {
        const headers = d.headers || [];
        const rows = d.rows || [];
        return (
          <>
            <div>
              <label className={LABEL_CLS}>Judul Tabel</label>
              <input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} />
            </div>
            <label className="flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={d.hasHeader !== false}
                onChange={(e) => updateData({ hasHeader: e.target.checked })}
                className="h-4 w-4 accent-ink"
              />
              Gunakan Baris Header
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextHeaders = [...headers, `Kolom ${headers.length + 1}`];
                  const nextRows = rows.map((r) => [...r, ""]);
                  updateData({ headers: nextHeaders, rows: nextRows });
                }}
                className="rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-semibold hover:border-gold"
              >
                + Kolom
              </button>
              <button
                type="button"
                onClick={() => {
                  if (headers.length <= 1) return;
                  updateData({
                    headers: headers.slice(0, -1),
                    rows: rows.map((r) => r.slice(0, -1)),
                  });
                }}
                className="rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-semibold text-stone hover:text-red-600"
              >
                − Kolom
              </button>
              <button
                type="button"
                onClick={() => updateData({ rows: [...rows, headers.map(() => "")] })}
                className="rounded border border-cream-line bg-brand-surfaceLowest px-2.5 py-1 text-[11px] font-semibold hover:border-gold"
              >
                + Baris
              </button>
            </div>
            <div className="overflow-x-auto rounded-lg border border-cream-line bg-cream-soft p-2">
              <table className="w-full min-w-[280px] text-[11px]">
                <thead>
                  <tr>
                    {headers.map((h, cIdx) => (
                      <th key={cIdx} className="p-1">
                        <input
                          value={h}
                          onChange={(e) => {
                            const next = [...headers];
                            next[cIdx] = e.target.value;
                            updateData({ headers: next });
                          }}
                          className="w-full rounded border border-cream-line bg-brand-surfaceLowest px-2 py-1 font-bold"
                        />
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {headers.map((_, cIdx) => (
                        <td key={cIdx} className="p-1">
                          <input
                            value={row[cIdx] || ""}
                            onChange={(e) => {
                              const nextRows = rows.map((r) => [...r]);
                              nextRows[rIdx][cIdx] = e.target.value;
                              updateData({ rows: nextRows });
                            }}
                            className="w-full rounded border border-cream-line bg-brand-surfaceLowest px-2 py-1"
                          />
                        </td>
                      ))}
                      <td className="p-1">
                        <button
                          type="button"
                          onClick={() => updateData({ rows: rows.filter((_, i) => i !== rIdx) })}
                          className="text-stone hover:text-red-600"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <label className={LABEL_CLS}>Keterangan Tabel (Caption)</label>
              <input value={d.caption || ""} onChange={(e) => updateData({ caption: e.target.value })} className={INPUT_CLS} />
            </div>
          </>
        );
      })()}

      {block.type === "feature_list" && (
        <>
          <div><label className={LABEL_CLS}>Judul Bagian</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div>
            <label className={LABEL_CLS}>Jumlah Kolom</label>
            <select value={d.columns || 2} onChange={(e) => updateData({ columns: Number(e.target.value) })} className={INPUT_CLS}>
              <option value={2}>2 Kolom</option>
              <option value={3}>3 Kolom</option>
            </select>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Kartu Fitur</span>
              <button
                type="button"
                onClick={() => updateData({ items: [...(d.items || []), { title: "", description: "" }] })}
                className="text-[11px] font-semibold text-gold-deep hover:underline"
              >
                + Tambah
              </button>
            </div>
            {(d.items || []).map((item, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <div className="flex justify-between">
                  <span className="text-[10px] font-bold">Item #{idx + 1}</span>
                  <button type="button" onClick={() => updateData({ items: d.items.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
                </div>
                <input
                  value={item.title || ""}
                  onChange={(e) => {
                    const next = [...d.items];
                    next[idx] = { ...item, title: e.target.value };
                    updateData({ items: next });
                  }}
                  placeholder="Judul fitur"
                  className={INPUT_CLS}
                />
                <textarea
                  rows={2}
                  value={item.description || ""}
                  onChange={(e) => {
                    const next = [...d.items];
                    next[idx] = { ...item, description: e.target.value };
                    updateData({ items: next });
                  }}
                  placeholder="Penjelasan"
                  className={INPUT_CLS}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "pros_cons" && (
        <>
          <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <ArrayStringEditor label={d.prosTitle || "Keunggulan"} items={d.pros || []} onChange={(pros) => updateData({ pros })} />
          <ArrayStringEditor label={d.consTitle || "Tantangan"} items={d.cons || []} onChange={(cons) => updateData({ cons })} />
        </>
      )}

      {(block.type === "timeline" || block.type === "event_chronology") && (() => {
        const field = block.type === "timeline" ? "events" : "items";
        const timeKey = block.type === "timeline" ? "date" : "time";
        const descKey = block.type === "timeline" ? "description" : "detail";
        const list = d[field] || [];
        return (
          <>
            <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={LABEL_CLS}>Daftar Tahap / Waktu</span>
                <button
                  type="button"
                  onClick={() => updateData({ [field]: [...list, { [timeKey]: "", title: "", [descKey]: "" }] })}
                  className="text-[11px] font-semibold text-gold-deep hover:underline"
                >
                  + Tambah
                </button>
              </div>
              {list.map((ev, idx) => (
                <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>#{idx + 1}</span>
                    <button type="button" onClick={() => updateData({ [field]: list.filter((_, i) => i !== idx) })} className="text-red-600">Hapus</button>
                  </div>
                  <input
                    value={ev[timeKey] || ""}
                    onChange={(e) => {
                      const next = [...list];
                      next[idx] = { ...ev, [timeKey]: e.target.value };
                      updateData({ [field]: next });
                    }}
                    placeholder="Waktu / Tahap"
                    className={INPUT_CLS}
                  />
                  <input
                    value={ev.title || ""}
                    onChange={(e) => {
                      const next = [...list];
                      next[idx] = { ...ev, title: e.target.value };
                      updateData({ [field]: next });
                    }}
                    placeholder="Judul peristiwa"
                    className={INPUT_CLS}
                  />
                  <textarea
                    rows={2}
                    value={ev[descKey] || ""}
                    onChange={(e) => {
                      const next = [...list];
                      next[idx] = { ...ev, [descKey]: e.target.value };
                      updateData({ [field]: next });
                    }}
                    placeholder="Keterangan"
                    className={INPUT_CLS}
                  />
                </div>
              ))}
            </div>
          </>
        );
      })()}

      {block.type === "statistics" && (
        <>
          <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Sumber Data</label><input value={d.source || ""} onChange={(e) => updateData({ source: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Angka Statistik</span>
              <button type="button" onClick={() => updateData({ items: [...(d.items || []), { value: "", label: "", note: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Tambah</button>
            </div>
            {(d.items || []).map((st, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <div className="flex justify-between text-[10px] font-bold">
                  <span>Metrik #{idx + 1}</span>
                  <button type="button" onClick={() => updateData({ items: d.items.filter((_, i) => i !== idx) })} className="text-red-600">Hapus</button>
                </div>
                <input value={st.value || ""} onChange={(e) => { const n = [...d.items]; n[idx] = { ...st, value: e.target.value }; updateData({ items: n }); }} placeholder="Angka (mis. 85%)" className={INPUT_CLS} />
                <input value={st.label || ""} onChange={(e) => { const n = [...d.items]; n[idx] = { ...st, label: e.target.value }; updateData({ items: n }); }} placeholder="Label metrik" className={INPUT_CLS} />
                <input value={st.note || ""} onChange={(e) => { const n = [...d.items]; n[idx] = { ...st, note: e.target.value }; updateData({ items: n }); }} placeholder="Catatan singkat" className={INPUT_CLS} />
              </div>
            ))}
          </div>
        </>
      )}

      {(block.type === "bar_chart" || block.type === "line_chart" || block.type === "pie_chart") && (
        <>
          <div><label className={LABEL_CLS}>Judul Grafik</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          {block.type !== "pie_chart" && (
            <div><label className={LABEL_CLS}>Satuan (Opsional)</label><input value={d.unit || ""} onChange={(e) => updateData({ unit: e.target.value })} placeholder="mis. % atau orang" className={INPUT_CLS} /></div>
          )}
          <div><label className={LABEL_CLS}>Sumber Data</label><input value={d.source || ""} onChange={(e) => updateData({ source: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Titik Data</span>
              <button type="button" onClick={() => updateData({ items: [...(d.items || []), { label: "Baru", value: 10 }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Data</button>
            </div>
            {(d.items || []).map((pt, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_80px_auto] gap-1.5">
                <input value={pt.label || ""} onChange={(e) => { const n = [...d.items]; n[idx] = { ...pt, label: e.target.value }; updateData({ items: n }); }} placeholder="Label" className={INPUT_CLS} />
                <input type="number" value={pt.value ?? 0} onChange={(e) => { const n = [...d.items]; n[idx] = { ...pt, value: Number(e.target.value) }; updateData({ items: n }); }} className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ items: d.items.filter((_, i) => i !== idx) })} className="p-1 text-stone hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "infographic" && (
        <>
          <div><label className={LABEL_CLS}>Judul Infografik</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Subjudul</label><input value={d.subtitle || ""} onChange={(e) => updateData({ subtitle: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Sumber</label><input value={d.source || ""} onChange={(e) => updateData({ source: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Sorotan Visual</span>
              <button type="button" onClick={() => updateData({ highlights: [...(d.highlights || []), { metric: "0", label: "", detail: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Sorotan</button>
            </div>
            {(d.highlights || []).map((h, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <input value={h.metric || ""} onChange={(e) => { const n = [...d.highlights]; n[idx] = { ...h, metric: e.target.value }; updateData({ highlights: n }); }} placeholder="Angka/Sorotan" className={INPUT_CLS} />
                <input value={h.label || ""} onChange={(e) => { const n = [...d.highlights]; n[idx] = { ...h, label: e.target.value }; updateData({ highlights: n }); }} placeholder="Judul singkat" className={INPUT_CLS} />
                <input value={h.detail || ""} onChange={(e) => { const n = [...d.highlights]; n[idx] = { ...h, detail: e.target.value }; updateData({ highlights: n }); }} placeholder="Keterangan" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ highlights: d.highlights.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "process_flow" && (
        <>
          <div><label className={LABEL_CLS}>Judul Alur Proses</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Langkah-langkah</span>
              <button type="button" onClick={() => updateData({ steps: [...(d.steps || []), { step: String((d.steps || []).length + 1), title: "", description: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Langkah</button>
            </div>
            {(d.steps || []).map((s, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <div className="flex justify-between text-[10px] font-bold"><span>Langkah #{idx + 1}</span><button type="button" onClick={() => updateData({ steps: d.steps.filter((_, i) => i !== idx) })} className="text-red-600">Hapus</button></div>
                <input value={s.title || ""} onChange={(e) => { const n = [...d.steps]; n[idx] = { ...s, title: e.target.value }; updateData({ steps: n }); }} placeholder="Judul langkah" className={INPUT_CLS} />
                <textarea rows={2} value={s.description || ""} onChange={(e) => { const n = [...d.steps]; n[idx] = { ...s, description: e.target.value }; updateData({ steps: n }); }} placeholder="Penjelasan" className={INPUT_CLS} />
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "architecture_diagram" && (
        <>
          <div><label className={LABEL_CLS}>Judul Diagram</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Lapisan (Layers)</span>
              <button type="button" onClick={() => updateData({ layers: [...(d.layers || []), { name: "Lapisan Baru", nodes: ["Komponen"] }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Lapisan</button>
            </div>
            {(d.layers || []).map((layer, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <div className="flex justify-between text-[10px] font-bold"><span>Layer #{idx + 1}</span><button type="button" onClick={() => updateData({ layers: d.layers.filter((_, i) => i !== idx) })} className="text-red-600">Hapus</button></div>
                <input value={layer.name || ""} onChange={(e) => { const n = [...d.layers]; n[idx] = { ...layer, name: e.target.value }; updateData({ layers: n }); }} placeholder="Nama lapisan" className={INPUT_CLS} />
                <input
                  value={(layer.nodes || []).join(", ")}
                  onChange={(e) => {
                    const n = [...d.layers];
                    n[idx] = { ...layer, nodes: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) };
                    updateData({ layers: n });
                  }}
                  placeholder="Komponen (pisahkan dengan koma)"
                  className={INPUT_CLS}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "pull_quote" && (
        <>
          <div><label className={LABEL_CLS}>Isi Kutipan</label><textarea rows={3} value={d.quote || ""} onChange={(e) => updateData({ quote: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Nama Narasumber</label><input value={d.speaker || ""} onChange={(e) => updateData({ speaker: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Jabatan / Peran</label><input value={d.role || ""} onChange={(e) => updateData({ role: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "interview" && (
        <>
          <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={LABEL_CLS}>Narasumber</label><input value={d.interviewee || ""} onChange={(e) => updateData({ interviewee: e.target.value })} className={INPUT_CLS} /></div>
            <div><label className={LABEL_CLS}>Jabatan</label><input value={d.role || ""} onChange={(e) => updateData({ role: e.target.value })} className={INPUT_CLS} /></div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Tanya Jawab</span>
              <button type="button" onClick={() => updateData({ qa: [...(d.qa || []), { question: "", answer: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Q&amp;A</button>
            </div>
            {(d.qa || []).map((item, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <input value={item.question || ""} onChange={(e) => { const n = [...d.qa]; n[idx] = { ...item, question: e.target.value }; updateData({ qa: n }); }} placeholder="Pertanyaan" className={INPUT_CLS} />
                <textarea rows={2} value={item.answer || ""} onChange={(e) => { const n = [...d.qa]; n[idx] = { ...item, answer: e.target.value }; updateData({ qa: n }); }} placeholder="Jawaban" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ qa: d.qa.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "source_reference" && (
        <>
          <div><label className={LABEL_CLS}>Judul Blok Sumber</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Daftar Sumber</span>
              <button type="button" onClick={() => updateData({ sources: [...(d.sources || []), { label: "", url: "", note: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Sumber</button>
            </div>
            {(d.sources || []).map((s, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <input value={s.label || ""} onChange={(e) => { const n = [...d.sources]; n[idx] = { ...s, label: e.target.value }; updateData({ sources: n }); }} placeholder="Nama sumber / publikasi" className={INPUT_CLS} />
                <input value={s.url || ""} onChange={(e) => { const n = [...d.sources]; n[idx] = { ...s, url: e.target.value }; updateData({ sources: n }); }} placeholder="URL (opsional)" className={INPUT_CLS} />
                <input value={s.note || ""} onChange={(e) => { const n = [...d.sources]; n[idx] = { ...s, note: e.target.value }; updateData({ sources: n }); }} placeholder="Keterangan" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ sources: d.sources.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "fact_check" && (
        <>
          <div><label className={LABEL_CLS}>Klaim yang Diperiksa</label><textarea rows={2} value={d.claim || ""} onChange={(e) => updateData({ claim: e.target.value })} className={INPUT_CLS} /></div>
          <div>
            <label className={LABEL_CLS}>Status Verifikasi</label>
            <select value={d.verdict || "Terverifikasi"} onChange={(e) => updateData({ verdict: e.target.value })} className={INPUT_CLS}>
              <option value="Terverifikasi">Terverifikasi</option>
              <option value="Sebagian Benar">Sebagian Benar</option>
              <option value="Perlu Klarifikasi">Perlu Klarifikasi</option>
              <option value="Tidak Terbukti">Tidak Terbukti</option>
            </select>
          </div>
          <div><label className={LABEL_CLS}>Penjelasan &amp; Bukti</label><textarea rows={3} value={d.explanation || ""} onChange={(e) => updateData({ explanation: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Sumber Rujukan</label><input value={d.source || ""} onChange={(e) => updateData({ source: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "location_info" && (
        <>
          <div><label className={LABEL_CLS}>Nama Lokasi / Tempat</label><input value={d.place || ""} onChange={(e) => updateData({ place: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Alamat</label><input value={d.address || ""} onChange={(e) => updateData({ address: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Wilayah / Daerah</label><input value={d.region || ""} onChange={(e) => updateData({ region: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Koordinat (Opsional)</label><input value={d.coordinates || ""} onChange={(e) => updateData({ coordinates: e.target.value })} placeholder="-7.0051, 113.8576" className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Catatan</label><input value={d.notes || ""} onChange={(e) => updateData({ notes: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "correction_notice" && (
        <>
          <div><label className={LABEL_CLS}>Tanggal Koreksi</label><input type="date" value={d.date || ""} onChange={(e) => updateData({ date: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Isi Ralat / Pembaruan</label><textarea rows={3} value={d.text || ""} onChange={(e) => updateData({ text: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "interactive_map" && (
        <>
          <div><label className={LABEL_CLS}>Judul Peta</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><label className={LABEL_CLS}>Latitude</label><input value={d.lat || ""} onChange={(e) => updateData({ lat: e.target.value })} className={INPUT_CLS} /></div>
            <div><label className={LABEL_CLS}>Longitude</label><input value={d.lng || ""} onChange={(e) => updateData({ lng: e.target.value })} className={INPUT_CLS} /></div>
            <div><label className={LABEL_CLS}>Zoom</label><input type="number" min="4" max="18" value={d.zoom || 13} onChange={(e) => updateData({ zoom: Number(e.target.value) })} className={INPUT_CLS} /></div>
          </div>
          <div><label className={LABEL_CLS}>Keterangan Peta</label><input value={d.caption || ""} onChange={(e) => updateData({ caption: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "expandable_details" && (
        <>
          <div><label className={LABEL_CLS}>Judul Tombol Lipat</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Isi Detail</label><textarea rows={4} value={d.body || ""} onChange={(e) => updateData({ body: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "faq" && (
        <>
          <div><label className={LABEL_CLS}>Judul FAQ</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Pertanyaan</span>
              <button type="button" onClick={() => updateData({ items: [...(d.items || []), { question: "", answer: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ FAQ</button>
            </div>
            {(d.items || []).map((item, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-cream-line bg-cream-soft p-2.5">
                <input value={item.question || ""} onChange={(e) => { const n = [...d.items]; n[idx] = { ...item, question: e.target.value }; updateData({ items: n }); }} placeholder="Pertanyaan" className={INPUT_CLS} />
                <textarea rows={2} value={item.answer || ""} onChange={(e) => { const n = [...d.items]; n[idx] = { ...item, answer: e.target.value }; updateData({ items: n }); }} placeholder="Jawaban" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ items: d.items.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "related_articles" && (
        <>
          <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Tautan</span>
              <button type="button" onClick={() => updateData({ links: [...(d.links || []), { title: "", url: "/artikel/" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Tautan</button>
            </div>
            {(d.links || []).map((l, idx) => (
              <div key={idx} className="space-y-1 rounded-lg border border-cream-line bg-cream-soft p-2">
                <input value={l.title || ""} onChange={(e) => { const n = [...d.links]; n[idx] = { ...l, title: e.target.value }; updateData({ links: n }); }} placeholder="Judul artikel" className={INPUT_CLS} />
                <input value={l.url || ""} onChange={(e) => { const n = [...d.links]; n[idx] = { ...l, url: e.target.value }; updateData({ links: n }); }} placeholder="/artikel/slug" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ links: d.links.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
              </div>
            ))}
          </div>
        </>
      )}

      {block.type === "social_embed" && (
        <>
          <div><label className={LABEL_CLS}>Platform</label><input value={d.platform || ""} onChange={(e) => updateData({ platform: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Akun</label><input value={d.account || ""} onChange={(e) => updateData({ account: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Kutipan Unggahan</label><textarea rows={3} value={d.excerpt || ""} onChange={(e) => updateData({ excerpt: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>URL Unggahan</label><input value={d.url || ""} onChange={(e) => updateData({ url: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "author_profile" && (
        <>
          <div><label className={LABEL_CLS}>Judul Tim</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Anggota Tim</span>
              <button type="button" onClick={() => updateData({ members: [...(d.members || []), { name: "", role: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Anggota</button>
            </div>
            {(d.members || []).map((m, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                <input value={m.name || ""} onChange={(e) => { const n = [...d.members]; n[idx] = { ...m, name: e.target.value }; updateData({ members: n }); }} placeholder="Nama" className={INPUT_CLS} />
                <input value={m.role || ""} onChange={(e) => { const n = [...d.members]; n[idx] = { ...m, role: e.target.value }; updateData({ members: n }); }} placeholder="Peran" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ members: d.members.filter((_, i) => i !== idx) })} className="p-1 text-stone hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </>
      )}

      {(block.type === "editor_note" || block.type === "article_summary" || block.type === "editorial_disclosure") && (
        <>
          <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div><label className={LABEL_CLS}>Isi Teks</label><textarea rows={4} value={d.text || ""} onChange={(e) => updateData({ text: e.target.value })} className={INPUT_CLS} /></div>
        </>
      )}

      {block.type === "update_history" && (
        <>
          <div><label className={LABEL_CLS}>Judul</label><input value={d.title || ""} onChange={(e) => updateData({ title: e.target.value })} className={INPUT_CLS} /></div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLS}>Catatan Pembaruan</span>
              <button type="button" onClick={() => updateData({ entries: [...(d.entries || []), { date: new Date().toISOString().slice(0, 10), note: "" }] })} className="text-[11px] font-semibold text-gold-deep hover:underline">+ Catatan</button>
            </div>
            {(d.entries || []).map((en, idx) => (
              <div key={idx} className="space-y-1 rounded-lg border border-cream-line bg-cream-soft p-2">
                <input type="date" value={en.date || ""} onChange={(e) => { const n = [...d.entries]; n[idx] = { ...en, date: e.target.value }; updateData({ entries: n }); }} className={INPUT_CLS} />
                <input value={en.note || ""} onChange={(e) => { const n = [...d.entries]; n[idx] = { ...en, note: e.target.value }; updateData({ entries: n }); }} placeholder="Catatan pembaruan" className={INPUT_CLS} />
                <button type="button" onClick={() => updateData({ entries: d.entries.filter((_, i) => i !== idx) })} className="text-[10px] text-red-600">Hapus</button>
              </div>
            ))}
          </div>
        </>
      )}

      {adjustSrc && (
        <CoverImageAdjuster
          src={adjustSrc}
          title={d.caption || d.alt || "Foto Artikel"}
          onCancel={() => setAdjustSrc("")}
          onConfirm={async (blob) => {
            const supabase = createClient();
            const path = `articles/${Date.now()}-adjusted.jpg`;
            const { error } = await supabase.storage.from("kemutnews-media").upload(path, blob, {
              cacheControl: "3600",
              upsert: false,
              contentType: "image/jpeg",
            });
            if (!error) {
              const { data } = supabase.storage.from("kemutnews-media").getPublicUrl(path);
              adjustTargetCb?.(data.publicUrl);
            }
            setAdjustSrc("");
          }}
        />
      )}
    </div>
  );
}
