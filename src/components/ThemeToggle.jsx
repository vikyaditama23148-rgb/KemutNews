"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

const STORAGE_KEY = "kemutnews-theme";

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    setIsDark(nextDark);
    try {
      localStorage.setItem(STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
      title={isDark ? "Mode Terang" : "Mode Gelap"}
      className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-brand-outlineVariant/60 bg-brand-surfaceLowest text-brand-ink transition-colors hover:border-brand-primary hover:text-brand-primary sm:h-9 sm:w-9"
    >
      <span className="absolute inset-0 flex items-center justify-center transition-all duration-500 ease-in-out rotate-0 scale-100 opacity-100 dark:-rotate-90 dark:scale-50 dark:opacity-0">
        <Sun size={16} strokeWidth={1.9} />
      </span>
      <span className="absolute inset-0 flex items-center justify-center transition-all duration-500 ease-in-out rotate-90 scale-50 opacity-0 dark:rotate-0 dark:scale-100 dark:opacity-100">
        <Moon size={16} strokeWidth={1.9} />
      </span>
    </button>
  );
}
