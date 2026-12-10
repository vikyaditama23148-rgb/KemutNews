"use client";

import { useEffect, useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const STORAGE_KEY = "kemutnews_commenter_info";

export default function CommentForm({ articleSlug }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [content, setContent] = useState("");
  const [remember, setRemember] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");

  // Muat data tersimpan (kalau pernah centang "ingat saya" sebelumnya)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setName(parsed.name || "");
        setEmail(parsed.email || "");
        setWebsite(parsed.website || "");
        setRemember(true);
      }
    } catch {
      // localStorage tidak tersedia (mis. mode privat ketat) — abaikan saja
    }
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !content.trim()) return;

    setStatus("loading");
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.from("comments").insert({
        article_slug: articleSlug,
        name: name.trim(),
        email: email.trim() || null,
        website: website.trim() || null,
        content: content.trim(),
        status: "pending",
      });

      if (error) {
        setStatus("error");
        setMessage(
          error.message?.includes("relation") || error.code === "42P01"
            ? "Fitur komentar belum siap — tabel belum dibuat di database."
            : "Gagal mengirim komentar. Coba lagi beberapa saat lagi."
        );
        return;
      }

      // Simpan atau hapus data tersimpan sesuai centang "ingat saya"
      try {
        if (remember) {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ name: name.trim(), email: email.trim(), website: website.trim() })
          );
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // abaikan kalau localStorage tidak tersedia
      }

      setStatus("success");
      setMessage("Terima kasih! Komentar kamu akan tampil setelah disetujui redaksi.");
      setContent("");
    } catch {
      setStatus("error");
      setMessage("Gagal mengirim komentar. Periksa koneksi internet kamu.");
    }
  }

  if (status === "success") {
    return (
      <div className="flex items-start gap-2.5 rounded-xl bg-brand-surfaceLow p-4 text-xs leading-relaxed text-brand-ink">
        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand-primary" />
        <span>{message}</span>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-brand-outlineVariant/60 bg-brand-surfaceLowest px-3.5 py-2.5 text-[13px] text-brand-ink placeholder:text-brand-secondary/60 focus:border-brand-primary focus:outline-none disabled:opacity-50";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <div>
        <label htmlFor="comment-name" className="mb-1.5 block text-xs font-semibold text-brand-ink">
          Nama yang ditampilkan *
        </label>
        <input
          id="comment-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={status === "loading"}
          placeholder="Misalnya: Budi Santoso"
          className={inputClass}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
          <label htmlFor="comment-email" className="mb-1.5 block text-xs font-semibold text-brand-ink">
            Email (opsional)
          </label>
          <input
            id="comment-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === "loading"}
            placeholder="Tidak ditampilkan"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="comment-website" className="mb-1.5 block text-xs font-semibold text-brand-ink">
            Situs Web (opsional)
          </label>
          <input
            id="comment-website"
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            disabled={status === "loading"}
            placeholder="https://..."
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="comment-text" className="mb-1.5 block text-xs font-semibold text-brand-ink">
          Komentar *
        </label>
        <textarea
          id="comment-text"
          required
          rows={4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={status === "loading"}
          placeholder="Tulis pendapat atau tanggapan kamu..."
          className={`${inputClass} resize-none`}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-xs text-brand-secondary">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded accent-brand-primary"
        />
        <span>Ingat nama, email, dan situs saya di perangkat ini</span>
      </label>

      {status === "error" && <p className="text-xs font-medium text-red-600">{message}</p>}

      <button
        type="submit"
        disabled={status === "loading"}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-primary px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-primaryContainer disabled:opacity-60"
      >
        {status === "loading" && <Loader2 size={14} className="animate-spin" />}
        {status === "loading" ? "Mengirim..." : "Kirim Komentar"}
      </button>
    </form>
  );
}
