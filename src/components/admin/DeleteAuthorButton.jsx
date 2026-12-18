"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, AlertTriangle, Loader2, ShieldAlert, X } from "lucide-react";
import { deleteAuthorAction } from "@/lib/admin/actions";

/**
 * Tombol hapus penulis dengan pengaman berlapis agar salah pencet tidak langsung
 * menghapus data dari database:
 * 1) Klik tombol Hapus hanya membuka modal dialog (bukan eksekusi langsung).
 * 2) Menampilkan dampak penghapusan (jumlah artikel terhubung & status tim inti).
 * 3) Wajib mencentang persetujuan konfirmasi.
 * 4) Wajib mengetik ulang nama lengkap penulis sebelum tombol final aktif.
 */
export default function DeleteAuthorButton({
  id,
  name,
  role = "Penulis",
  articleCount = 0,
  isEditorialCore = false,
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const normalizedTarget = String(name || "").trim();
  const isNameMatched =
    Boolean(normalizedTarget) &&
    typedName.trim().toLowerCase() === normalizedTarget.toLowerCase();
  const canConfirmDelete = acknowledged && isNameMatched && !isPending;

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape" && !isPending) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isPending]);

  function openModal() {
    setAcknowledged(false);
    setTypedName("");
    setErrorMsg("");
    setOpen(true);
  }

  function closeModal() {
    if (isPending) return;
    setOpen(false);
  }

  function handleConfirmDelete(e) {
    e.preventDefault();
    if (!canConfirmDelete) return;
    setErrorMsg("");

    startTransition(async () => {
      const res = await deleteAuthorAction(id, typedName);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }
      setOpen(false);
      router.replace(
        `/admin/penulis?deleted=${encodeURIComponent(res?.deletedName || normalizedTarget)}`
      );
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label={`Hapus penulis ${name}`}
        className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800/60 dark:text-red-300 dark:hover:bg-red-950/40"
      >
        <Trash2 size={12} />
        Hapus
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-author-title-${id}`}
          onClick={closeModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-cream-line bg-brand-surfaceLowest p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500/15">
                  <ShieldAlert size={18} />
                </span>
                <div>
                  <h3
                    id={`delete-author-title-${id}`}
                    className="font-display text-base font-bold text-ink"
                  >
                    Konfirmasi Hapus Penulis
                  </h3>
                  <p className="text-[11px] text-stone">
                    Verifikasi berlapis untuk mencegah penghapusan tidak sengaja
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                aria-label="Tutup dialog"
                className="rounded-lg p-1 text-stone hover:bg-cream-soft hover:text-ink disabled:opacity-40"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl border border-cream-line bg-cream-soft/70 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-ink">{normalizedTarget}</span>
                <span className="rounded-full bg-brand-surfaceLowest px-2.5 py-0.5 text-[10px] font-bold text-gold-deep">
                  {role || "Penulis"}
                </span>
              </div>
              <p className="leading-relaxed text-stone">
                Profil penulis ini akan dihapus dari tabel database{" "}
                <code>authors</code>.{" "}
                {articleCount > 0 ? (
                  <>
                    Terdapat <strong className="text-ink">{articleCount} artikel</strong>{" "}
                    yang terhubung — artikel tidak ikut dihapus dan atribusinya akan
                    beralih ke <strong>Redaksi KEMUTNEWS</strong>.
                  </>
                ) : (
                  "Belum ada artikel yang terikat pada profil database ini."
                )}
              </p>
              {isEditorialCore && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>
                    Nama ini terdaftar sebagai anggota <strong>Tim Redaksi Inti</strong>.
                    Menghapus dari database akan menghapus bio/avatar kustomnya, namun
                    entri susunan redaksi inti di halaman <code>/redaksi</code> tetap
                    aktif.
                  </span>
                </div>
              )}
            </div>

            <form onSubmit={handleConfirmDelete} className="mt-4 space-y-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  disabled={isPending}
                  className="mt-0.5 h-4 w-4 accent-red-600"
                />
                <span>
                  Saya menyadari tindakan ini bersifat permanen dan benar-benar ingin
                  menghapus profil <strong>{normalizedTarget}</strong>.
                </span>
              </label>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-stone">
                  Ketik ulang nama penulis{" "}
                  <code className="rounded bg-cream-soft px-1.5 py-0.5 font-mono text-ink">
                    {normalizedTarget}
                  </code>{" "}
                  untuk mengaktifkan tombol hapus:
                </label>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  disabled={isPending}
                  autoComplete="off"
                  placeholder={normalizedTarget}
                  className="w-full rounded-xl border border-cream-line bg-brand-surfaceLowest px-3 py-2 text-xs text-ink focus:border-red-500 focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isPending}
                  className="rounded-full border border-cream-line px-4 py-2 text-xs font-semibold text-ink hover:border-ink/40 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!canConfirmDelete}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isPending ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Menghapus...
                    </>
                  ) : (
                    <>
                      <Trash2 size={13} /> Hapus Penulis Permanen
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
