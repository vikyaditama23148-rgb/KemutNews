import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  MapPin,
  Newspaper,
  Users,
  Sparkles,
  Camera,
  Calendar,
  ShieldCheck,
  Award,
} from "lucide-react";
import { EDITOR_IN_CHIEF } from "@/lib/siteConfig";
import VerifiedName from "@/components/VerifiedBadge";

const COVERAGE_PILLARS = [
  { icon: Newspaper, label: "Kabar KEMUT", href: "/kategori/kabar-kemut" },
  { icon: Calendar, label: "Kegiatan Warga", href: "/kategori/kegiatan" },
  { icon: Users, label: "Tokoh KEMUT", href: "/tokoh" },
  { icon: Sparkles, label: "Cerita & Opini", href: "/opini" },
  { icon: Camera, label: "Galeri & Video", href: "/galeri" },
];

export default function HomeProfileSection({ featured }) {
  return (
    <div id="profil-kemut">
      {/* 1. HERO PROFIL KEMUTNEWS */}
      <section className="relative overflow-hidden bg-brand-night px-4 pb-12 pt-10 text-white sm:px-6 md:pb-16 md:pt-14 lg:px-8">
        {/* Subtle background photo + editorial overlay */}
        {featured?.cover_image_url && (
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
            style={{ backgroundImage: `url('${featured.cover_image_url}')` }}
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at top right, rgba(185, 28, 28, 0.34), transparent 50%), radial-gradient(circle at bottom left, rgba(147, 0, 11, 0.24), transparent 52%)",
          }}
        />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Content */}
          <div className="lg:col-span-7">
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-onPrimaryContainer backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-brand-primaryContainer" />
              INDEPENDEN &bull; TERVERIFIKASI &bull; FAKTUAL &bull; KOMUNITAS
            </div>

            <h1 className="mb-4 font-headline text-3xl font-black leading-[1.15] tracking-tight sm:text-4xl lg:text-[46px]">
              Merawat Cerita.
              <br />
              Mengabarkan{" "}
              <span className="text-brand-onPrimaryContainer">Fakta &amp; Kebersamaan.</span>
            </h1>

            <p className="mb-7 max-w-xl text-sm leading-relaxed text-white/75 md:text-[15px]">
              KEMUTNEWS adalah media informasi dan dokumentasi digital keluarga besar KEMUT
              sekaligus ruang pemberitaan umum yang independen, akurat, dan terpercaya.
            </p>

            <div className="mb-7 flex flex-wrap gap-3">
              <a
                href="#pemberitaan"
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-brand-primary/25 transition hover:bg-brand-primaryContainer"
              >
                Jelajahi Pemberitaan
                <ArrowRight size={15} />
              </a>
              <Link
                href="/tentang"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:border-white hover:bg-white/10"
              >
                <BookOpen size={14} />
                Profil KEMUTNEWS
              </Link>
            </div>

            {/* Factual highlights */}
            <div className="flex flex-wrap gap-x-6 gap-y-2.5 border-t border-white/10 pt-5 text-xs text-white/80">
              <div className="flex items-center gap-2">
                <Building2 size={14} className="text-brand-onPrimaryContainer" />
                <span>Lembaga Pers Independen KEMUT</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-brand-onPrimaryContainer" />
                <span>Jl. Kapten Tesna No. 21, Pajagalan</span>
              </div>
              <div className="flex items-center gap-2">
                <Award size={14} className="text-brand-onPrimaryContainer" />
                <span>Pemberitaan &amp; Arsip Komunitas</span>
              </div>
            </div>
          </div>

          {/* Right Mockups (Desktop) */}
          <div className="mockup-container hidden lg:col-span-5 lg:block" aria-hidden="true">
            {/* Laptop Mockup */}
            <div className="laptop-mockup">
              <div className="laptop-screen">
                <div className="mb-4 flex items-center justify-between">
                  <div className="text-[10px] font-bold tracking-widest text-white/70">
                    KEMUTNEWS PORTAL
                  </div>
                  <div className="flex gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    <span className="h-2 w-2 rounded-full bg-yellow-500" />
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                  </div>
                </div>
                <div className="flex flex-1 gap-3.5">
                  <div className="flex w-1/3 flex-col gap-2 rounded-lg bg-white/5 p-3">
                    <div className="h-2 w-3/4 rounded bg-brand-primaryContainer/70" />
                    <div className="h-2 w-1/2 rounded bg-white/20" />
                    <div className="mt-3 h-2 w-full rounded bg-white/15" />
                    <div className="h-2 w-5/6 rounded bg-white/15" />
                    <div className="h-2 w-2/3 rounded bg-white/15" />
                  </div>
                  <div className="flex w-2/3 flex-col justify-between rounded-lg bg-white/5 p-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-brand-primary px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white">
                        {featured?.category?.name || "Kabar Utama"}
                      </span>
                      <span className="text-[8px] text-white/50">EDISI TERKINI</span>
                    </div>
                    <div className="rounded-lg border border-brand-primaryContainer/40 bg-brand-primary/20 p-3">
                      <p className="line-clamp-2 font-headline text-[11px] font-bold leading-snug text-white">
                        {featured?.title || "Kabar Terbaru & Liputan Keluarga Besar KEMUT"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <div className="h-8 flex-1 rounded bg-white/5" />
                      <div className="h-8 flex-1 rounded bg-white/5" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Phone Mockup */}
            <div className="phone-mockup">
              <div className="text-center">
                <div className="mb-1.5 text-[8px] font-bold tracking-widest text-white/50">
                  KEMUTNEWS
                </div>
                <div className="font-headline text-xs font-bold leading-tight text-white">
                  Satu
                  <br />
                  Keluarga
                  <br />
                  Banyak
                  <br />
                  <span className="text-brand-onPrimaryContainer">Cerita</span>
                </div>
                <div className="mx-auto mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/25">
                  <ArrowRight size={13} className="text-brand-onPrimaryContainer" />
                </div>
              </div>
            </div>

            {/* Floating Badge */}
            <div className="floating-badge">
              <div className="mb-0.5 text-[10px] font-semibold text-brand-secondary">
                Jurnalisme Komprehensif,
              </div>
              <div className="text-xs font-bold text-brand-ink">
                Portal Resmi KEMUTNEWS
              </div>
              <div className="mt-2 h-0.5 w-8 bg-brand-primary" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. RUBRIK & IDENTITAS REDAKSI RINGKAS */}
      <section className="border-b border-brand-outlineVariant/40 bg-brand-surfaceLowest py-5 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="mr-1 text-[10px] font-black uppercase tracking-widest text-brand-primary">
              Fokus Liputan:
            </span>
            {COVERAGE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-brand-outlineVariant/45 bg-brand-surfaceLow/80 px-3 py-1.5 text-xs font-semibold text-brand-ink transition hover:border-brand-primary/50 hover:bg-brand-primary hover:text-white"
                >
                  <Icon
                    size={13}
                    className="text-brand-primary transition group-hover:text-white"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-brand-outlineVariant/30 pt-3 text-xs lg:border-t-0 lg:pt-0">
            <div className="inline-flex items-center gap-1.5 text-brand-secondary">
              <ShieldCheck size={14} className="text-brand-primary" />
              <span>{EDITOR_IN_CHIEF.role}:</span>
              <Link
                href={EDITOR_IN_CHIEF.path}
                className="font-bold text-brand-ink hover:text-brand-primary"
              >
                <VerifiedName name={EDITOR_IN_CHIEF.name} size={13} />
              </Link>
            </div>
            <span className="hidden text-brand-outlineVariant sm:inline">·</span>
            <Link
              href="/redaksi"
              className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-brand-primary hover:underline"
            >
              Susunan Redaksi
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
