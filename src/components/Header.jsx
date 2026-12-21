"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Menu, CalendarDays } from "lucide-react";
import Logo from "./Logo";
import Navigation from "./Navigation";
import MobileNav from "./MobileNav";
import SearchOverlay from "./SearchOverlay";
import ThemeToggle from "./ThemeToggle";
import LanguageSwitcher, { GoogleTranslateEngine } from "./LanguageSwitcher";

export default function Header({ categories }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b border-brand-outlineVariant/40 bg-brand-surfaceLowest/95 backdrop-blur-md transition-shadow duration-300 ${
          scrolled ? "shadow-[0_6px_24px_rgba(20,27,43,0.08)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)]" : ""
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-20 sm:gap-4 sm:px-6 md:h-24 lg:gap-6 lg:px-8">
          <div className="min-w-0 shrink">
            <Logo />
          </div>

          <div className="hidden min-w-0 flex-1 items-center gap-2.5 rounded-full border border-brand-outlineVariant/45 bg-brand-surfaceLow/80 px-4 py-2 transition focus-within:border-brand-primary/50 focus-within:bg-brand-surfaceLowest lg:flex">
            <Search size={17} className="shrink-0 text-brand-inkVariant" strokeWidth={1.85} />
            <input
              type="text"
              placeholder="Cari berita terbaru, opini, pengetahuan, tokoh KEMUT..."
              onFocus={(e) => {
                e.target.blur();
                setSearchOpen(true);
              }}
              className="w-full bg-transparent text-sm text-brand-ink placeholder:text-brand-inkVariant focus:outline-none"
            />
            <kbd className="hidden rounded-md border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand-secondary xl:inline-block">
              Cari
            </kbd>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:ml-0">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Buka pencarian"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-outlineVariant/60 text-brand-ink transition hover:border-brand-primary hover:text-brand-primary sm:h-9 sm:w-9 lg:hidden"
            >
              <Search size={16} strokeWidth={1.85} />
            </button>

            <LanguageSwitcher variant="header" />

            <ThemeToggle />

            <Link
              href="/agenda"
              className="hidden shrink-0 items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-brand-onPrimary shadow-sm transition hover:bg-brand-primaryContainer sm:flex"
            >
              <CalendarDays size={14} /> Ikuti KEMUT
            </Link>

            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-outlineVariant/60 text-brand-ink transition hover:border-brand-primary hover:text-brand-primary sm:h-9 sm:w-9 lg:hidden"
            >
              <Menu size={17} strokeWidth={1.85} />
            </button>
          </div>
        </div>

        <Navigation categories={categories} />
      </header>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} categories={categories} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <GoogleTranslateEngine />
    </>
  );
}
