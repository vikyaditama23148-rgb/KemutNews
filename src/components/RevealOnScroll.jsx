"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Komponen animasi muncul bertahap saat halaman di-scroll ke bawah.
 * Elemen yang sudah terlihat di viewport awal tetap tampil langsung tanpa kedip,
 * sedangkan panel di bawah layar akan masuk halus satu per satu saat di-scroll.
 */
export default function RevealOnScroll({
  children,
  delay = 0,
  className = "",
}) {
  const ref = useRef(null);
  const [phase, setPhase] = useState("init"); // init | hidden | visible

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      setPhase("visible");
      return;
    }

    const rect = el.getBoundingClientRect();
    const isAboveOrInViewport = rect.top < window.innerHeight * 0.92;

    if (isAboveOrInViewport) {
      setPhase("visible");
      return;
    }

    setPhase("hidden");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            setPhase("visible");
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.06,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    observer.observe(el);

    // Fallback aman bila viewport berubah ukuran atau observer terlewat
    const onScrollCheck = () => {
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.96) {
        setPhase("visible");
        observer.disconnect();
        window.removeEventListener("scroll", onScrollCheck);
      }
    };

    window.addEventListener("scroll", onScrollCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScrollCheck);
    };
  }, []);

  const stateClass =
    phase === "hidden"
      ? "opacity-0 translate-y-6 scale-[0.985]"
      : "opacity-100 translate-y-0 scale-100";

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: phase === "visible" && delay ? `${delay}ms` : "0ms",
      }}
      className={`transition-[opacity,transform] duration-700 ease-premium will-change-[opacity,transform] ${stateClass} ${className}`}
    >
      {children}
    </div>
  );
}
