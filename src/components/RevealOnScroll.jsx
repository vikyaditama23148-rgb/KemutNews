"use client";

import { useEffect, useRef, useState } from "react";

// Shared viewport observer singleton so dozens of revealed cards/blocks across a page
// reuse a single IntersectionObserver and a single passive scroll fallback listener.
const elementCallbacks = new Map();
let sharedObserver = null;
let scrollFallbackAttached = false;
let rafPending = false;

function triggerElement(el) {
  const cb = elementCallbacks.get(el);
  if (!cb) return;
  elementCallbacks.delete(el);
  if (sharedObserver) {
    sharedObserver.unobserve(el);
  }
  cb();
  if (elementCallbacks.size === 0 && scrollFallbackAttached && typeof window !== "undefined") {
    window.removeEventListener("scroll", scheduleScrollSweep);
    scrollFallbackAttached = false;
  }
}

function sweepVisibleElements() {
  rafPending = false;
  if (typeof window === "undefined") return;
  const thresholdY = window.innerHeight * 0.97;
  for (const el of Array.from(elementCallbacks.keys())) {
    if (!el.isConnected) {
      elementCallbacks.delete(el);
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top <= thresholdY) {
      triggerElement(el);
    }
  }
}

function scheduleScrollSweep() {
  if (rafPending || typeof window === "undefined") return;
  rafPending = true;
  window.requestAnimationFrame(sweepVisibleElements);
}

function observeRevealElement(el, onReveal) {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    onReveal();
    return () => {};
  }

  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            triggerElement(entry.target);
          }
        }
      },
      {
        threshold: 0.05,
        rootMargin: "0px 0px -32px 0px",
      }
    );
  }

  elementCallbacks.set(el, onReveal);
  sharedObserver.observe(el);

  if (!scrollFallbackAttached) {
    window.addEventListener("scroll", scheduleScrollSweep, { passive: true });
    scrollFallbackAttached = true;
  }

  return () => {
    elementCallbacks.delete(el);
    if (sharedObserver) {
      sharedObserver.unobserve(el);
    }
  };
}

const VARIANT_HIDDEN_CLASSES = {
  "fade-up": "opacity-0 translate-y-6",
  stagger: "opacity-0 translate-y-5",
  image: "opacity-0 scale-[0.975]",
  "slide-left": "opacity-0 -translate-x-5",
  "slide-right": "opacity-0 translate-x-5",
  scale: "opacity-0 scale-[0.95]",
};

const VARIANT_DURATION_CLASSES = {
  "fade-up": "duration-[650ms]",
  stagger: "duration-[620ms]",
  image: "duration-700",
  "slide-left": "duration-700",
  "slide-right": "duration-700",
  scale: "duration-[650ms]",
};

/**
 * KEMUT News — Multi-Style Scroll Reveal System
 *
 * Variasi animasi:
 * - "fade-up"     : Fade In Up (judul, deskripsi, metadata, teks umum)
 * - "stagger"     : Stagger Reveal (kartu berita, grid artikel, kategori)
 * - "image"       : Image Reveal (thumbnail, cover artikel, foto galeri/isi)
 * - "slide-left"  : Subtle Slide Reveal dari kiri (editorial highlight)
 * - "slide-right" : Subtle Slide Reveal dari kanan (editorial highlight)
 * - "scale"       : Scale Reveal ringan (panel pendukung visual/CTA/video)
 */
export default function RevealOnScroll({
  children,
  variant = "fade-up",
  delay = 0,
  disabled = false,
  className = "",
}) {
  const ref = useRef(null);
  // "init" (SSR & first hydration paint: visible, zero CLS/mismatch) ->
  // "hidden" (below fold after mount, instant 0ms) ->
  // "visible" (entering viewport with GPU transition) ->
  // "settled" (clean state without lingering transform/will-change)
  const [phase, setPhase] = useState(disabled ? "settled" : "init");

  useEffect(() => {
    if (disabled) {
      setPhase("settled");
      return undefined;
    }

    const el = ref.current;
    if (!el) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      setPhase("settled");
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      setPhase("settled");
      return undefined;
    }

    setPhase("hidden");

    const unobserve = observeRevealElement(el, () => {
      setPhase("visible");
    });

    return unobserve;
  }, [disabled]);

  useEffect(() => {
    if (phase !== "visible") return undefined;
    const totalMs = 760 + Math.max(0, delay);
    const timer = window.setTimeout(() => {
      setPhase("settled");
    }, totalMs);
    return () => window.clearTimeout(timer);
  }, [phase, delay]);

  const hiddenClass = VARIANT_HIDDEN_CLASSES[variant] || VARIANT_HIDDEN_CLASSES["fade-up"];
  const durationClass = VARIANT_DURATION_CLASSES[variant] || VARIANT_DURATION_CLASSES["fade-up"];

  let motionClass = "opacity-100";
  if (phase === "hidden") {
    motionClass = `duration-0 ${hiddenClass}`;
  } else if (phase === "visible") {
    motionClass = `transition-[opacity,transform] ${durationClass} ease-premium will-change-[opacity,transform] opacity-100 translate-y-0 translate-x-0 scale-100`;
  }

  return (
    <div
      ref={ref}
      style={
        phase === "visible" && delay > 0
          ? { transitionDelay: `${delay}ms` }
          : undefined
      }
      className={`${motionClass} ${className}`}
    >
      {children}
    </div>
  );
}
