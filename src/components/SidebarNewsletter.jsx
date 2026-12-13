"use client";

import { useState } from "react";
import { Mail, ArrowRight, Lock, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SidebarNewsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    setStatus("loading");
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email: trimmed });

      if (error) {
        if (error.code === "23505") {
          setStatus("error");
          setMessage("Email ini sudah terdaftar sebelumnya.");
        } else if (error.message?.includes("relation") || error.code === "42P01") {
          setStatus("error");
          setMessage("Fitur newsletter belum siap di database.");
        } else {
          setStatus("error");
          setMessage("Gagal mendaftar. Coba beberapa saat lagi.");
        }
        return;
      }

      setStatus("success");
      setMessage("Terima kasih! Email kamu berhasil terdaftar.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Gagal mendaftar. Periksa koneksi internet kamu.");
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6def2] bg-[#eef2fb] p-6 shadow-sm dark:border-brand-outlineVariant/50 dark:bg-brand-surfaceLowest">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
        <Mail size={18} strokeWidth={2} />
      </div>
      <h3 className="mb-1.5 font-headline text-base font-bold text-brand-ink">Newsletter</h3>
      <h4 className="mb-2.5 text-sm font-bold text-brand-ink">Dapatkan Berita Terbaru</h4>
      <p className="mb-5 text-[12px] leading-relaxed text-brand-secondary">
        Berlangganan kabar KEMUTNEWS untuk mendapatkan liputan, agenda komunitas, dan artikel pilihan langsung ke email Anda.
      </p>

      {status === "success" ? (
        <div className="flex items-center gap-2 rounded-xl bg-brand-surfaceLow p-3.5 text-xs font-medium text-brand-ink">
          <CheckCircle2 size={16} className="shrink-0 text-brand-primary" />
          <span>{message}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === "loading"}
            placeholder="Masukkan email Anda"
            className="w-full rounded-xl border border-brand-outlineVariant/60 bg-white px-4 py-3 text-xs text-brand-ink placeholder:text-brand-secondary/60 focus:border-brand-primary focus:outline-none disabled:opacity-50 dark:bg-brand-surfaceLow"
          />
          {status === "error" && (
            <p className="text-[11px] font-medium text-red-600">{message}</p>
          )}
          <button
            type="submit"
            disabled={status === "loading"}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-3 text-xs font-semibold text-white transition hover:bg-brand-primaryContainer disabled:opacity-60"
          >
            {status === "loading" ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                Berlangganan
                <ArrowRight size={13} />
              </>
            )}
          </button>
        </form>
      )}

      <div className="mt-4 flex items-center gap-2 text-[11px] text-brand-secondary/80">
        <Lock size={11} className="shrink-0" />
        <span>Kami menghargai privasi Anda. Tanpa spam, hanya berita berkualitas.</span>
      </div>
    </div>
  );
}
