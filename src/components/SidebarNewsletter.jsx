"use client";

import { useState } from "react";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SidebarNewsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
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
          setMessage("Fitur belum siap — tabel newsletter belum tersedia.");
        } else {
          setStatus("error");
          setMessage("Gagal mendaftar. Coba lagi nanti.");
        }
        return;
      }

      setStatus("success");
      setMessage("Terima kasih! Kamu terdaftar di buletin KEMUTNEWS.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Gagal mendaftar. Periksa koneksi internet kamu.");
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-night p-5 text-white shadow-md">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-primary opacity-30 blur-2xl" />

      <div className="relative z-10">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-brand-onPrimaryContainer">
          <Mail size={11} />
          Buletin Redaksi
        </div>
        <h3 className="font-headline text-base font-extrabold leading-snug">
          Kabar Pilihan Langsung ke Email
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-white/70">
          Ringkasan liputan penting dan agenda keluarga besar KEMUT tanpa spam.
        </p>

        {status === "success" ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand-primaryContainer/40 bg-white/10 p-3 text-xs text-white">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" />
            <span>{message}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={status === "loading"}
              placeholder="Alamat email kamu..."
              className="w-full rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs text-white placeholder:text-white/45 focus:border-brand-primaryContainer focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-brand-primaryContainer disabled:opacity-60"
            >
              {status === "loading" && <Loader2 size={13} className="animate-spin" />}
              {status === "loading" ? "Memproses..." : "Berlangganan Gratis"}
            </button>
          </form>
        )}

        {status === "error" && (
          <p className="mt-2 text-[11px] text-red-300">{message}</p>
        )}
      </div>
    </div>
  );
}
