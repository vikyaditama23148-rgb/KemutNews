"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

// Slug-slug ini punya halaman khusus sendiri (bukan listing kategori artikel
// biasa), jadi sengaja tidak ikut ditampilkan otomatis dari tabel kategori
// supaya tidak dobel dengan menu tetap di bawah.
const RESERVED_SLUGS = ["tokoh", "galeri", "video", "agenda"];

const FIXED_TAIL = [
  { label: "Knowledge Center", href: "/pengetahuan" },
  { label: "Opini", href: "/opini" },
  { label: "Topik", href: "/topik" },
  { label: "Tokoh", href: "/tokoh" },
  { label: "Galeri", href: "/galeri" },
  { label: "Video", href: "/video" },
  { label: "Agenda", href: "/agenda" },
];

export function buildNavItems(categories) {
  const dynamicCategories = (categories || [])
    .filter((c) => !RESERVED_SLUGS.includes(c.slug))
    .map((c) => ({ label: c.name, href: `/kategori/${c.slug}` }));

  return [{ label: "Beranda", href: "/" }, ...dynamicCategories, ...FIXED_TAIL];
}

export default function Navigation({ categories }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const dropdownRef = useRef(null);
  const allItems = buildNavItems(categories);

  // Tampilkan 8 item utama di bilah agar tetap satu baris rapi, sisanya masuk dropdown "Lainnya"
  const MAX_PRIMARY = 8;
  const primaryItems = allItems.slice(0, MAX_PRIMARY);
  const overflowItems = allItems.slice(MAX_PRIMARY);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const isMoreActive = overflowItems.some((item) => pathname.startsWith(item.href));

  return (
    <nav className="hidden border-t border-brand-primary/35 bg-[#141b2b] text-white/85 dark:bg-[#070b14] lg:block">
      <div className="mx-auto flex h-11 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex h-full items-center gap-0.5">
          {primaryItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex h-full items-center whitespace-nowrap px-3.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? "bg-brand-primary text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {overflowItems.length > 0 && (
            <div ref={dropdownRef} className="relative h-full">
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                className={`flex h-full items-center gap-1 whitespace-nowrap px-3.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  isMoreActive || moreOpen
                    ? "bg-brand-primary text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                Lainnya
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`}
                />
              </button>

              {moreOpen && (
                <div className="absolute left-0 top-full z-50 mt-0.5 w-52 rounded-b-xl border border-white/15 bg-[#141b2b] p-1.5 shadow-2xl dark:bg-[#0a0f1d]">
                  {overflowItems.map((item) => {
                    const active = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`block rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wide transition ${
                          active
                            ? "bg-brand-primary text-white"
                            : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <Link
          href="/penulis"
          className={`hidden items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition xl:inline-flex ${
            pathname.startsWith("/penulis")
              ? "border-brand-primaryContainer bg-brand-primary text-white"
              : "text-white/75 hover:border-white/35 hover:text-white"
          }`}
        >
          Tim Penulis & Kolaborasi
        </Link>
      </div>
    </nav>
  );
}
