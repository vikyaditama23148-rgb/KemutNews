"use client";

import { useState } from "react";
import { Copy, Plus, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { SYSTEM_TEMPLATES } from "@/lib/editorial/templates";
import { BLOCK_DEFINITIONS } from "@/lib/editorial/blockSchema";
import { saveTemplateAction, deleteTemplateAction } from "@/lib/admin/actions";

export default function TemplateManager({ initialCustomTemplates = [] }) {
  const [customTemplates, setCustomTemplates] = useState(initialCustomTemplates);
  const [editing, setEditing] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  function handleDuplicateSystem(tpl) {
    const blocks = tpl.buildBlocks();
    setEditing({
      name: `${tpl.name} (Salinan)`,
      key: `${tpl.key}-custom-${Date.now().toString().slice(-4)}`,
      description: tpl.description,
      recommended_length: tpl.recommendedLength,
      category_slug: tpl.categorySlugs?.[0] || "",
      blocks,
    });
    setStatusMsg("");
    setErrorMsg("");
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");

    const fd = new FormData();
    fd.set("name", editing.name);
    fd.set("key", editing.key);
    fd.set("description", editing.description || "");
    fd.set("recommended_length", editing.recommended_length || "500–800 kata");
    fd.set("category_slug", editing.category_slug || "");
    fd.set("blocks", JSON.stringify(editing.blocks || []));

    const res = await saveTemplateAction(fd);
    setSaving(false);

    if (res?.error) {
      setErrorMsg(
        res.error.includes("relation") || res.error.includes("article_templates")
          ? "Tabel 'article_templates' belum dibuat di Supabase. Jalankan file migrasi SQL di supabase/migrations/20261212_hybrid_editorial_2_0.sql terlebih dahulu."
          : res.error
      );
      return;
    }

    setStatusMsg(`Template "${editing.name}" berhasil disimpan.`);
    setCustomTemplates((prev) => {
      const exists = prev.some((p) => p.key === editing.key);
      if (exists) return prev.map((p) => (p.key === editing.key ? { ...p, ...editing } : p));
      return [{ ...editing, id: editing.key }, ...prev];
    });
    setEditing(null);
  }

  async function handleDelete(tpl) {
    if (!window.confirm(`Hapus template kustom "${tpl.name}"?`)) return;
    const res = await deleteTemplateAction(tpl.id);
    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setCustomTemplates((prev) => prev.filter((p) => p.id !== tpl.id));
  }

  return (
    <div className="space-y-8">
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 size={15} /> {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
          <AlertCircle size={15} /> {errorMsg}
        </div>
      )}

      {/* Custom Template Editor Modal/Card */}
      {editing && (
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border-2 border-gold bg-brand-surfaceLowest p-6 shadow-md">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              Simpan / Ubah Template Kustom
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold text-stone hover:text-ink">
              Tutup
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">Nama Template</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">Kunci Unik (Slug)</label>
              <input
                required
                value={editing.key}
                onChange={(e) => setEditing({ ...editing, key: e.target.value })}
                className="w-full rounded-xl border border-cream-line px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">Rekomendasi Panjang</label>
              <input
                value={editing.recommended_length}
                onChange={(e) => setEditing({ ...editing, recommended_length: e.target.value })}
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">Slug Kategori Terkait</label>
              <input
                value={editing.category_slug || ""}
                onChange={(e) => setEditing({ ...editing, category_slug: e.target.value })}
                placeholder="mis. kabar-kemut"
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase text-stone">Deskripsi</label>
              <textarea
                rows={2}
                value={editing.description || ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-xl border border-cream-line px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase text-stone">
              Susunan Blok ({(editing.blocks || []).length} blok)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(editing.blocks || []).map((b, i) => (
                <span key={i} className="inline-flex items-center gap-1 rounded-full bg-cream-soft px-3 py-1 text-xs font-medium text-ink">
                  {BLOCK_DEFINITIONS[b.type]?.label || b.type}
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        blocks: editing.blocks.filter((_, idx) => idx !== i),
                      })
                    }
                    className="text-stone hover:text-red-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold uppercase tracking-wide text-cream hover:bg-gold hover:text-ink disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan Template Kustom"}
          </button>
        </form>
      )}

      {/* System Editorial Templates */}
      <div>
        <h2 className="mb-4 font-display text-lg font-bold text-ink">
          {SYSTEM_TEMPLATES.length} Template Editorial Standar KEMUTNEWS
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SYSTEM_TEMPLATES.map((tpl) => {
            const blocks = tpl.buildBlocks();
            return (
              <div key={tpl.key} className="flex flex-col rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-cream-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-gold-deep">
                    {tpl.recommendedLength}
                  </span>
                  <span className="text-[11px] font-semibold text-stone">{blocks.length} blok</span>
                </div>
                <h3 className="font-display text-base font-bold text-ink">{tpl.name}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-stone">{tpl.description}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {blocks.slice(0, 5).map((b, i) => (
                    <span key={i} className="rounded bg-cream-soft px-2 py-0.5 text-[10px] text-stone">
                      {BLOCK_DEFINITIONS[b.type]?.label || b.type}
                    </span>
                  ))}
                  {blocks.length > 5 && (
                    <span className="text-[10px] text-stone-light">+{blocks.length - 5} lainnya</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDuplicateSystem(tpl)}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full border border-cream-line py-2 text-xs font-semibold text-ink transition hover:border-gold hover:text-gold-deep"
                >
                  <Copy size={13} /> Duplikasi sebagai Template Kustom
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Templates */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            Template Kustom Redaksi ({customTemplates.length})
          </h2>
          <button
            type="button"
            onClick={() => handleDuplicateSystem(SYSTEM_TEMPLATES[4])}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream hover:bg-gold hover:text-ink"
          >
            <Plus size={14} /> Buat Template Kustom
          </button>
        </div>

        {customTemplates.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-cream-line bg-brand-surfaceLowest p-8 text-center text-xs text-stone">
            Belum ada template kustom tersimpan. Klik &ldquo;Duplikasi sebagai Template Kustom&rdquo; pada salah satu template di atas.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {customTemplates.map((tpl) => (
              <div key={tpl.id || tpl.key} className="rounded-2xl border border-cream-line bg-brand-surfaceLowest p-5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-ink">{tpl.name}</h3>
                    <p className="font-mono text-[10px] text-stone-light">{tpl.key}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(tpl)}
                    className="rounded p-1.5 text-stone hover:bg-red-50 dark:bg-red-950/40 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="mt-2 text-xs text-stone">{tpl.description}</p>
                <p className="mt-2 text-[11px] font-semibold text-gold-deep">
                  {(tpl.blocks || []).length} blok · {tpl.recommended_length}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
