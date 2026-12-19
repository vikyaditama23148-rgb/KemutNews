"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2, Eye, EyeOff } from "lucide-react";
import { deleteAdAction, toggleAdStatusAction } from "@/lib/admin/actions";

export function ToggleAdStatusButton({ id, isActive }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      await toggleAdStatusAction(id, !isActive);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition disabled:opacity-50 ${
        isActive
          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          : "border-cream-line bg-brand-surfaceLow text-stone hover:border-gold hover:text-ink"
      }`}
    >
      {isPending ? (
        <Loader2 size={12} className="animate-spin" />
      ) : isActive ? (
        <Eye size={12} />
      ) : (
        <EyeOff size={12} />
      )}
      {isActive ? "Aktif Tayang" : "Dijeda"}
    </button>
  );
}

export function DeleteAdButton({ id, brandName }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (
      !confirm(
        `Hapus iklan mitra "${brandName}"? Data kampanye dan statistik kliknya akan dihapus permanen.`
      )
    ) {
      return;
    }
    startTransition(async () => {
      await deleteAdAction(id);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 transition hover:text-red-700 disabled:opacity-50 dark:text-red-300"
    >
      {isPending ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
      Hapus
    </button>
  );
}
