"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Lock } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);

    if (signInError) {
      setError("Email atau password salah. Coba lagi.");
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-brand-surface px-5 text-brand-ink">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="font-display text-3xl font-bold text-brand-ink">
            KEMUT<span className="text-gold">NEWS</span>
          </span>
          <p className="mt-2 text-xs uppercase tracking-wide text-brand-secondary">Admin Panel</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-card border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-7 shadow-lg">
          <div className="mb-5 flex items-center justify-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/10">
              <Lock size={18} className="text-gold-deep" strokeWidth={1.75} />
            </span>
          </div>

          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-secondary">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mb-4 w-full rounded-card border border-brand-outlineVariant/50 bg-transparent px-3.5 py-2.5 text-sm text-brand-ink placeholder:text-brand-secondary/50 focus:border-gold focus:outline-none"
            placeholder="admin@kemutnews.id"
          />

          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-secondary">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mb-2 w-full rounded-card border border-brand-outlineVariant/50 bg-transparent px-3.5 py-2.5 text-sm text-brand-ink placeholder:text-brand-secondary/50 focus:border-gold focus:outline-none"
            placeholder="••••••••"
          />

          {error && <p className="mb-3 text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 w-full rounded-card bg-gold py-2.5 text-xs font-bold uppercase tracking-wide text-[#141b2b] transition hover:bg-gold-bright disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-brand-secondary/70">
          Akses terbatas untuk redaksi KEMUTNEWS. Hubungi admin sistem bila belum punya akun.
        </p>
      </div>
    </div>
  );
}
