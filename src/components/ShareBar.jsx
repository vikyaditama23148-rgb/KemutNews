"use client";

import { useState } from "react";
import { Share2, Check, MessageCircle, Facebook, Twitter, Linkedin } from "lucide-react";

export default function ShareBar({ title, excerpt, showLabel = false }) {
  const [copied, setCopied] = useState(false);

  function shareTo(platform) {
    const url = window.location.href;
    const text = encodeURIComponent(excerpt ? `${title} - ${excerpt}` : title);
    const encodedUrl = encodeURIComponent(url);

    const links = {
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${text}&url=${encodedUrl}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title}\n\nBaca selengkapnya: ${url}`)}`,
    };

    window.open(links[platform], "_blank", "noopener,noreferrer,width=600,height=500");
  }

  async function handleCopyOrNativeShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: excerpt || title, url });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan bila clipboard tidak tersedia
    }
  }

  const btnClass =
    "flex h-9 w-9 items-center justify-center rounded-full border border-brand-outlineVariant/60 bg-brand-surfaceLowest text-brand-secondary transition-all duration-200 hover:border-brand-primary hover:bg-brand-primary/5 hover:text-brand-primary";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showLabel && (
        <span className="mr-1 text-xs font-bold text-brand-ink">Bagikan:</span>
      )}
      <button
        type="button"
        onClick={() => shareTo("linkedin")}
        aria-label="Bagikan ke LinkedIn"
        className={btnClass}
      >
        <Linkedin size={15} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        onClick={() => shareTo("facebook")}
        aria-label="Bagikan ke Facebook"
        className={btnClass}
      >
        <Facebook size={15} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        onClick={() => shareTo("twitter")}
        aria-label="Bagikan ke X (Twitter)"
        className={btnClass}
      >
        <Twitter size={15} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        onClick={() => shareTo("whatsapp")}
        aria-label="Bagikan ke WhatsApp"
        className={btnClass}
      >
        <MessageCircle size={15} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        onClick={handleCopyOrNativeShare}
        aria-label="Salin tautan atau bagikan"
        title={copied ? "Tautan tersalin!" : "Salin tautan"}
        className={btnClass}
      >
        {copied ? <Check size={15} className="text-brand-primary" /> : <Share2 size={15} strokeWidth={1.9} />}
      </button>
    </div>
  );
}
