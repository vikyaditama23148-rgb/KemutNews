import Link from "next/link";
import { Instagram, ShieldCheck } from "lucide-react";
import { SOCIAL_LINKS } from "@/lib/siteConfig";
import LanguageSwitcher from "./LanguageSwitcher";

function todayLabel() {
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  const d = new Date();
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export default function TopBar() {
  const instagramUrl = SOCIAL_LINKS?.[0];

  return (
    <div className="hidden w-full border-b border-brand-outlineVariant/40 bg-brand-surfaceContainer/80 text-[11px] text-brand-inkVariant md:block">
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
            Edisi Digital
          </span>
          <span className="font-semibold text-brand-ink">{todayLabel()}</span>
          <span className="hidden text-brand-outlineVariant lg:inline">|</span>
          <span className="hidden items-center gap-1 font-medium text-brand-secondary lg:inline-flex">
            <ShieldCheck size={13} className="text-brand-primary" />
            Independen · Lugas · Terverifikasi
          </span>
        </div>

        <div className="flex items-center gap-3">
          <nav aria-label="Tautan cepat redaksi" className="flex items-center gap-3 text-[11px] font-semibold">
            <Link href="/tentang" className="transition-colors hover:text-brand-primary">
              Tentang KEMUT
            </Link>
            <span className="text-brand-outlineVariant">/</span>
            <Link href="/redaksi" className="transition-colors hover:text-brand-primary">
              Susunan Redaksi
            </Link>
            <span className="text-brand-outlineVariant">/</span>
            <Link href="/kontak" className="transition-colors hover:text-brand-primary">
              Kontak Redaksi
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 border-l border-brand-outlineVariant/60 pl-3">
            <LanguageSwitcher variant="topbar" />

            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Resmi KEMUTNEWS"
                className="inline-flex items-center gap-1 rounded-full bg-brand-surfaceLowest px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-ink transition-colors hover:bg-brand-primary hover:text-white"
              >
                <Instagram size={12} strokeWidth={1.9} />
                <span>@kemut_official23</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
