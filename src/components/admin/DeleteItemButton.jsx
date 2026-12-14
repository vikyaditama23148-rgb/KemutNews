"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";

export default function DeleteItemButton({ id, action, confirmMessage = "Yakin ingin menghapus data ini?" }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(confirmMessage)) return;
        startTransition(async () => {
          await action(id);
        });
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-800/60 dark:hover:bg-red-950/40"
    >
      <Trash2 size={12} />
      {pending ? "Menghapus..." : "Hapus"}
    </button>
  );
}
