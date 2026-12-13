"use client";

import { useEffect, useState } from "react";

export default function ArticleToc({ items }) {
  const [activeId, setActiveId] = useState(items?.[0]?.id || "");

  useEffect(() => {
    if (!items || items.length === 0) return;

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter(Boolean);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-110px 0px -60% 0px",
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  if (!items || items.length === 0) return null;

  function handleClick(id) {
    setActiveId(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="rounded-2xl border border-[#d6def2] bg-[#eef2fb] p-6 shadow-sm dark:border-brand-outlineVariant/50 dark:bg-brand-surfaceLowest">
      <h3 className="mb-5 font-headline text-base font-bold text-brand-ink">Daftar Isi</h3>
      <nav aria-label="Daftar isi artikel" className="toc-list">
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleClick(item.id)}
              className={`toc-item block w-full text-left text-sm transition-colors ${
                item.level === 3 ? "text-[13px]" : ""
              } ${
                isActive
                  ? "active"
                  : "text-brand-secondary hover:text-brand-primary"
              }`}
            >
              {item.text}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
