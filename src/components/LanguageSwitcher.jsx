"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe, ChevronDown, Check, Search, RotateCcw } from "lucide-react";

const CURATED_LANGUAGES = [
  { code: "id", short: "ID", nativeName: "Bahasa Indonesia", labelId: "Bahasa Asli" },
  { code: "en", short: "EN", nativeName: "English", labelId: "Inggris" },
  { code: "jv", short: "JV", nativeName: "Basa Jawa", labelId: "Jawa" },
  { code: "su", short: "SU", nativeName: "Basa Sunda", labelId: "Sunda" },
  { code: "ms", short: "MS", nativeName: "Bahasa Melayu", labelId: "Melayu" },
  { code: "ar", short: "AR", nativeName: "العربية", labelId: "Arab" },
  { code: "ja", short: "JA", nativeName: "日本語", labelId: "Jepang" },
  { code: "ko", short: "KO", nativeName: "한국어", labelId: "Korea" },
  { code: "zh-CN", short: "ZH", nativeName: "中文 (简体)", labelId: "Mandarin" },
  { code: "zh-TW", short: "TW", nativeName: "中文 (繁體)", labelId: "Mandarin Trad." },
  { code: "es", short: "ES", nativeName: "Español", labelId: "Spanyol" },
  { code: "fr", short: "FR", nativeName: "Français", labelId: "Prancis" },
  { code: "de", short: "DE", nativeName: "Deutsch", labelId: "Jerman" },
  { code: "nl", short: "NL", nativeName: "Nederlands", labelId: "Belanda" },
  { code: "pt", short: "PT", nativeName: "Português", labelId: "Portugis" },
  { code: "it", short: "IT", nativeName: "Italiano", labelId: "Italia" },
  { code: "ru", short: "RU", nativeName: "Русский", labelId: "Rusia" },
  { code: "hi", short: "HI", nativeName: "हिन्दी", labelId: "Hindi" },
  { code: "th", short: "TH", nativeName: "ไทย", labelId: "Thai" },
  { code: "vi", short: "VI", nativeName: "Tiếng Việt", labelId: "Vietnam" },
  { code: "tr", short: "TR", nativeName: "Türkçe", labelId: "Turki" },
];

const CURATED_MAP = new Map(CURATED_LANGUAGES.map((l) => [l.code, l]));
const STORAGE_KEY = "kemutnews-lang";
const LANG_EVENT = "kemutnews-lang-change";

function readGoogTransCookie() {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  if (!match) return "";
  const decoded = decodeURIComponent(match[1]);
  const parts = decoded.split("/").filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 1] : "";
}

function setGoogTransCookie(langCode) {
  if (typeof document === "undefined") return;
  const host = window.location.hostname;
  const parts = host.split(".");
  const rootDomain = parts.length >= 2 ? `.${parts.slice(-2).join(".")}` : "";

  if (!langCode || langCode === "id") {
    const expired = "expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    document.cookie = `googtrans=; ${expired}`;
    document.cookie = `googtrans=; ${expired}; domain=${host}`;
    if (rootDomain) {
      document.cookie = `googtrans=; ${expired}; domain=${rootDomain}`;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    return;
  }

  const val = `/id/${langCode}`;
  document.cookie = `googtrans=${val}; path=/`;
  document.cookie = `googtrans=${val}; path=/; domain=${host}`;
  if (rootDomain) {
    document.cookie = `googtrans=${val}; path=/; domain=${rootDomain}`;
  }
  try {
    localStorage.setItem(STORAGE_KEY, langCode);
  } catch {}
}

function triggerGoogleCombo(langCode) {
  if (typeof document === "undefined") return false;
  const combo = document.querySelector("select.goog-te-combo");
  if (!combo) return false;
  combo.value = langCode === "id" ? "" : langCode;
  combo.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function getExtraGoogleLanguages() {
  if (typeof document === "undefined") return [];
  const combo = document.querySelector("select.goog-te-combo");
  if (!combo) return [];
  const extras = [];
  for (const opt of Array.from(combo.options || [])) {
    const code = String(opt.value || "").trim();
    const label = String(opt.textContent || "").trim();
    if (!code || code === "id" || CURATED_MAP.has(code) || !label) continue;
    extras.push({
      code,
      short: code.slice(0, 2).toUpperCase(),
      nativeName: label,
      labelId: label,
    });
  }
  return extras;
}

export function applySiteLanguage(langCode) {
  const normalized = langCode || "id";
  const wasTranslated =
    typeof document !== "undefined" &&
    (document.documentElement.classList.contains("translated-ltr") ||
      document.documentElement.classList.contains("translated-rtl"));

  setGoogTransCookie(normalized);

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: normalized }));
  }

  if (normalized === "id") {
    if (wasTranslated) {
      // Bersihkan node teks hasil mutasi Google Translate dan kembalikan teks asli Indonesia
      window.location.reload();
      return;
    }
    triggerGoogleCombo("id");
    return;
  }

  const triggered = triggerGoogleCombo(normalized);
  if (!triggered) {
    // Jika script Google Translate belum selesai dimuat, antrekan sebentar hingga combo siap
    let attempts = 0;
    const retry = window.setInterval(() => {
      attempts += 1;
      if (triggerGoogleCombo(normalized) || attempts >= 25) {
        window.clearInterval(retry);
      }
    }, 220);
  }
}

/**
 * Engine tunggal pemuat skrip Google Translate Website Translator.
 * Dipasang sekali di Header agar tidak terjadi duplikasi elemen.
 */
export function GoogleTranslateEngine() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    window.googleTranslateElementInit = () => {
      const container = document.getElementById("google_translate_element");
      if (!container || container.childElementCount > 0) return;
      if (!window.google?.translate?.TranslateElement) return;

      new window.google.translate.TranslateElement(
        {
          pageLanguage: "id",
          autoDisplay: false,
        },
        "google_translate_element"
      );

      // Sinkronkan bahasa tersimpan setelah combo terbentuk
      const saved = readGoogTransCookie();
      if (saved && saved !== "id") {
        window.setTimeout(() => {
          triggerGoogleCombo(saved);
          window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: saved }));
        }, 350);
      }
    };

    if (document.getElementById("google-translate-script")) {
      if (window.google?.translate?.TranslateElement) {
        window.googleTranslateElementInit();
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "google-translate-script";
    script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  return (
    <div
      id="google_translate_element"
      aria-hidden="true"
      className="notranslate pointer-events-none fixed left-0 top-0 -z-50 h-px w-px overflow-hidden opacity-0"
    />
  );
}

export default function LanguageSwitcher({ variant = "header" }) {
  const [open, setOpen] = useState(false);
  const [activeLang, setActiveLang] = useState("id");
  const [query, setQuery] = useState("");
  const [extraLangs, setExtraLangs] = useState([]);
  const boxRef = useRef(null);

  useEffect(() => {
    const cookieLang = readGoogTransCookie();
    let stored = "";
    try {
      stored = localStorage.getItem(STORAGE_KEY) || "";
    } catch {}
    const initial = cookieLang || stored || "id";
    setActiveLang(initial);

    function onLangSync(e) {
      if (e?.detail) setActiveLang(e.detail);
    }
    window.addEventListener(LANG_EVENT, onLangSync);
    return () => window.removeEventListener(LANG_EVENT, onLangSync);
  }, []);

  useEffect(() => {
    if (!open) return;
    setExtraLangs(getExtraGoogleLanguages());

    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const allLanguages = useMemo(() => {
    return [...CURATED_LANGUAGES, ...extraLangs];
  }, [extraLangs]);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allLanguages;
    return allLanguages.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.labelId.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [allLanguages, query]);

  const currentInfo =
    allLanguages.find((l) => l.code === activeLang) || {
      code: activeLang,
      short: String(activeLang || "ID").slice(0, 2).toUpperCase(),
      nativeName: activeLang.toUpperCase(),
      labelId: activeLang,
    };

  function handleSelect(code) {
    setOpen(false);
    setQuery("");
    setActiveLang(code);
    applySiteLanguage(code);
  }

  // Variant 1: Quick compact buttons inside TopBar
  if (variant === "topbar") {
    const quick = ["id", "en", "ar", "ja"];
    return (
      <div className="notranslate flex items-center gap-1" translate="no">
        <span className="mr-0.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-brand-secondary">
          <Globe size={11} className="text-brand-primary" />
          Bahasa:
        </span>
        {quick.map((code) => {
          const item = CURATED_MAP.get(code);
          const isActive = activeLang === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => handleSelect(code)}
              title={`Terjemahkan ke ${item?.nativeName}`}
              className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider transition ${
                isActive
                  ? "bg-brand-primary text-white"
                  : "text-brand-inkVariant hover:bg-brand-surfaceLowest hover:text-brand-primary"
              }`}
            >
              {item?.short}
            </button>
          );
        })}
      </div>
    );
  }

  // Variant 2: Mobile Navigation Drawer section
  if (variant === "mobile") {
    return (
      <div className="notranslate border-t border-white/10 px-6 py-4" translate="no">
        <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-white/60">
          <span className="flex items-center gap-1.5">
            <Globe size={13} className="text-brand-primaryContainer" />
            Pilih Bahasa (Google Translate)
          </span>
          {activeLang !== "id" && (
            <button
              type="button"
              onClick={() => handleSelect("id")}
              className="text-[10px] font-bold text-brand-primaryContainer underline"
            >
              Reset ID
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {CURATED_LANGUAGES.slice(0, 9).map((lang) => {
            const isActive = activeLang === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang.code)}
                className={`truncate rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition ${
                  isActive
                    ? "border-brand-primaryContainer bg-brand-primary text-white"
                    : "border-white/15 bg-white/5 text-white/80 hover:border-white/35 hover:text-white"
                }`}
              >
                {lang.short} · {lang.labelId}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Variant 3: Header (utama, selalu terlihat & mudah diakses) & Footer
  const isFooter = variant === "footer";

  return (
    <div ref={boxRef} className="notranslate relative shrink-0" translate="no">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Pilih bahasa situs (saat ini: ${currentInfo.nativeName})`}
        title="Terjemahkan halaman (Google Translate)"
        className={
          isFooter
            ? "inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/85 transition hover:border-brand-primaryContainer hover:bg-brand-primary hover:text-white"
            : `flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-bold transition sm:px-3 ${
                activeLang !== "id"
                  ? "border-brand-primary bg-brand-primary/10 text-brand-primary"
                  : "border-brand-outlineVariant/60 bg-brand-surfaceLowest text-brand-ink hover:border-brand-primary hover:text-brand-primary"
              }`
        }
      >
        <Globe size={15} strokeWidth={1.9} className={activeLang !== "id" && !isFooter ? "text-brand-primary" : ""} />
        <span className="uppercase tracking-wider">{currentInfo.short}</span>
        {!isFooter && (
          <span className="hidden text-[11px] font-semibold normal-case text-brand-secondary xl:inline">
            · {currentInfo.labelId}
          </span>
        )}
        {isFooter && <span className="text-[11px] font-medium">Bahasa: {currentInfo.nativeName}</span>}
        <ChevronDown
          size={13}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute z-[80] w-72 overflow-hidden rounded-2xl border border-brand-outlineVariant/50 bg-brand-surfaceLowest text-brand-ink shadow-2xl ${
            isFooter ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2"
          }`}
        >
          <div className="border-b border-brand-outlineVariant/35 bg-brand-surfaceLow/80 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-brand-primary">
                <Globe size={12} />
                Pilih Bahasa Baca
              </span>
              {activeLang !== "id" && (
                <button
                  type="button"
                  onClick={() => handleSelect("id")}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-surfaceLowest px-2 py-0.5 text-[10px] font-bold text-brand-ink shadow-sm transition hover:text-brand-primary"
                >
                  <RotateCcw size={10} />
                  Asli (ID)
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-brand-outlineVariant/45 bg-brand-surfaceLowest px-2.5 py-1.5">
              <Search size={13} className="shrink-0 text-brand-secondary" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari bahasa (English, Arab, Jawa...)"
                className="w-full bg-transparent text-xs text-brand-ink placeholder:text-brand-secondary/70 focus:outline-none"
              />
            </div>
          </div>

          <div className="scroll-thin max-h-72 overflow-y-auto p-1.5">
            {filteredLanguages.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-brand-secondary">
                Bahasa tidak ditemukan.
              </p>
            ) : (
              filteredLanguages.map((lang) => {
                const isActive = activeLang === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelect(lang.code)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                      isActive
                        ? "bg-brand-primary/12 font-bold text-brand-primary"
                        : "text-brand-ink hover:bg-brand-surfaceLow"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex w-7 shrink-0 items-center justify-center rounded-md py-0.5 text-[10px] font-black uppercase ${
                          isActive
                            ? "bg-brand-primary text-white"
                            : "bg-brand-surfaceLow text-brand-secondary"
                        }`}
                      >
                        {lang.short}
                      </span>
                      <span className="truncate">
                        <span className="block font-semibold">{lang.nativeName}</span>
                        {lang.labelId !== lang.nativeName && (
                          <span className="block text-[10px] text-brand-secondary">
                            {lang.labelId}
                          </span>
                        )}
                      </span>
                    </span>
                    {isActive && <Check size={14} className="shrink-0 text-brand-primary" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-brand-outlineVariant/35 bg-brand-surfaceLow/60 px-3 py-2 text-[10px] text-brand-secondary">
            Didukung oleh <strong>Google Translate</strong>
          </div>
        </div>
      )}
    </div>
  );
}
