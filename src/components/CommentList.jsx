import { MessageCircle } from "lucide-react";
import { formatDateLong } from "@/lib/format";

function normalizeUrl(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function getInitials(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export default function CommentList({ comments }) {
  if (!comments || comments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-brand-outlineVariant/60 bg-brand-surfaceLowest px-6 py-10 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
          <MessageCircle size={20} />
        </div>
        <p className="text-sm font-bold text-brand-ink">Belum ada komentar</p>
        <p className="mt-1 max-w-sm text-xs text-brand-secondary">
          Jadilah yang pertama berbagi pendapat atau tanggapan mengenai berita ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {comments.map((c) => {
        const url = normalizeUrl(c.website);
        return (
          <div
            key={c.id}
            className="rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-5 shadow-sm"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-xs font-bold text-brand-primary">
                {getInitials(c.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer nofollow"
                      className="text-sm font-bold text-brand-primary hover:underline"
                    >
                      {c.name}
                    </a>
                  ) : (
                    <p className="text-sm font-bold text-brand-ink">{c.name}</p>
                  )}
                  <p className="text-[11px] text-brand-secondary">{formatDateLong(c.created_at)}</p>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-secondary">
                  {c.content}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
