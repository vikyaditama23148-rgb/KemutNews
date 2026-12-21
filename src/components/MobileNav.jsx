"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { buildNavItems } from "./Navigation";
import LanguageSwitcher from "./LanguageSwitcher";

export default function MobileNav({ open, onClose, categories }) {
  const pathname = usePathname();
  const navItems = buildNavItems(categories);

  return (
    <div
      className={`fixed inset-0 z-[60] lg:hidden ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`absolute right-0 top-0 flex h-full w-[82%] max-w-xs flex-col justify-between overflow-y-auto bg-brand-night text-white shadow-2xl transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div>
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
            <span className="notranslate font-headline text-xl font-black uppercase" translate="no">
              KEMUT<span className="text-brand-primaryContainer">NEWS</span>
            </span>
            <button onClick={onClose} aria-label="Tutup menu" className="text-white/70 hover:text-brand-primaryContainer">
              <X size={22} strokeWidth={1.75} />
            </button>
          </div>
          <ul className="flex flex-col px-6 py-4">
            {navItems.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href} className="border-b border-white/5">
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className={`block py-3.5 text-sm font-bold uppercase tracking-wide ${
                      active ? "text-brand-primaryContainer" : "text-white/85"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <LanguageSwitcher variant="mobile" />
      </div>
    </div>
  );
}