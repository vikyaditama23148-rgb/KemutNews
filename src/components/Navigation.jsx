"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
  const navItems = buildNavItems(categories);

  return (
    <nav className="hidden h-11 items-center gap-0.5 border-t border-brand-primary/30 bg-[#1b2438] px-8 text-white/85 dark:bg-[#070b14] lg:flex">
      {navItems.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex h-full items-center px-3.5 text-[11px] font-bold uppercase tracking-wide transition-colors ${
              active
                ? "bg-brand-primary text-white"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}