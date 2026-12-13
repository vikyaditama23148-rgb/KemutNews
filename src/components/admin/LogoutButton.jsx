"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/lib/admin/actions";

export default function LogoutButton({ compact = false }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        title="Keluar"
        aria-label="Keluar"
        className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/60 transition hover:text-gold ${
          compact ? "mx-auto justify-center rounded-lg p-2 hover:bg-white/10" : "mt-2"
        }`}
      >
        <LogOut size={15} strokeWidth={1.75} />
        {!compact && <span>Keluar</span>}
      </button>
    </form>
  );
}
