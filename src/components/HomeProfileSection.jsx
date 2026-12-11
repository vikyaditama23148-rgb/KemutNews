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
  Heart,
  Zap,
  Compass,
  Award,
} from "lucide-react";
import { EDITOR_IN_CHIEF } from "@/lib/siteConfig";
import VerifiedName from "@/components/VerifiedBadge";

const COVERAGE_PILLARS = [
  { icon: Newspaper, label: "Kabar KEMUT", href: "/kategori/kabar-kemut" },
  { icon: Calendar, label: "Kegiatan Warga", href: "/kategori/kegiatan" },
  { icon: Users, label: "Tokoh KEMUT", href: "/tokoh" },
  { icon: Sparkles, label: "Cerita & Opini", href: "/kategori/cerita" },
  { icon: Camera, label: "Galeri & Video", href: "/galeri" },
];

const EDITORIAL_VALUES = [
  { icon: Compass, label: "Independen" },
  { icon: ShieldCheck, label: "Terverifikasi" },
  { icon: Users, label: "Silaturahmi" },
  { icon: Heart, label: "Berdampak" },
];

export default function HomeProfileSection({ featured }) {
  return (
    <div id="profil-kemut">
      {/* 1. HERO PROFIL KEMUTNEWS */}
      <section className="relative overflow-hidden bg-brand-night px-4 pb-20 pt-14 text-white sm:px-6 md:pb-24 md:pt-18 lg:px-8">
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
              "radial-gradient(circle at top right, rgba(185, 28, 28, 0.30), transparent 50%), radial-gradient(circle at bottom left, rgba(147, 0, 11, 0.22), transparent 50%)",
          }}
        />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-2">
          {/* Left Content */}
          <div>
            <div className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-onPrimaryContainer">
              <span className="h-2 w-2 rounded-full bg-brand-primaryContainer" />
              INDEPENDEN &bull; TERVERIFIKASI &bull; FAKTUAL &bull; KOMUNITAS
            </div>

            <h1 className="mb-5 font-headline text-3xl font-black leading-tight tracking-tight sm:text-4xl md:text-5xl">
              Merawat Cerita.
              <br />
              Mengabarkan{" "}
              <span className="text-brand-onPrimaryContainer">Fakta &amp; Kebersamaan.</span>
            </h1>

            <p className="mb-8 max-w-lg text-sm leading-relaxed text-white/75 md:text-base">
              KEMUTNEWS adalah media informasi dan dokumentasi digital keluarga besar KEMUT
              sekaligus ruang pemberitaan umum yang independen, akurat, dan terpercaya.
            </p>

            <div className="mb-10 flex flex-wrap gap-3.5">
              <a
                href="#pemberitaan"
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-primaryContainer"
              >
                Jelajahi Berita
                <ArrowRight size={15} />
              </a>
              <Link
                href="/tentang"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 text-sm font-semibold text-white transition hover:border-white hover:bg-white/5"
              >
                <BookOpen size={15} />
                Profil KEMUTNEWS
              </Link>
            </div>

            {/* Factual highlights */}
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/80">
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
          <div className="mockup-container hidden lg:block" aria-hidden="true">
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

      {/* 2. RUBRIK & FOKUS LIPUTAN STRIP */}
      <section className="border-b border-brand-outlineVariant/30 bg-brand-surfaceLowest py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-7 text-center text-xs font-bold uppercase tracking-widest text-brand-secondary">
            Fokus Liputan &amp; Dokumentasi KEMUTNEWS
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-6 md:justify-between md:gap-8">
            {COVERAGE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center gap-2.5 text-sm font-semibold text-brand-ink/75 transition hover:text-brand-primary"
                >
                  <Icon
                    size={18}
                    className="text-brand-secondary transition group-hover:text-brand-primary"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. TENTANG KEMUTNEWS (2-COLUMN PROFILE) */}
      <section className="bg-brand-surfaceLow/60 px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left Content */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
              TENTANG KEMUTNEWS
            </div>
            <h2 className="mb-5 font-headline text-2xl font-black leading-tight text-brand-ink sm:text-3xl">
              Satu Keluarga, Banyak Cerita.
              <br />
              Faktual &amp; Independen.
            </h2>
            <p className="mb-7 text-sm leading-relaxed text-brand-secondary sm:text-[15px]">
              KEMUTNEWS lahir untuk menjaga agar setiap kabar, kegiatan, dan perjalanan keluarga
              besar KEMUT terdokumentasi dengan rapi, sekaligus menyajikan pemberitaan umum yang
              faktual, berimbang, dan dapat dipertanggungjawabkan.
            </p>

            {/* Values */}
            <div className="mb-8 flex flex-wrap gap-5">
              {EDITORIAL_VALUES.map((val) => {
                const Icon = val.icon;
                return (
                  <div
                    key={val.label}
                    className="flex items-center gap-2.5 text-sm font-semibold text-brand-ink"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
                      <Icon size={14} />
                    </div>
                    <span>{val.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/tentang"
                className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-primaryContainer"
              >
                Kenali Kami Lebih Dekat
                <ArrowRight size={15} />
              </Link>
              <Link
                href="/redaksi"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
              >
                Susunan Redaksi
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* Right Brand Showcase Panel */}
          <div className="relative">
            <div className="relative flex h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-brand-night p-8 text-center shadow-xl sm:h-[380px] sm:p-10">
              <div className="pointer-events-none absolute right-0 top-0 h-56 w-56 rounded-full bg-brand-primary opacity-25 blur-[90px]" />
              <div className="pointer-events-none absolute bottom-0 left-0 h-40 w-40 rounded-full bg-brand-tertiary opacity-25 blur-[70px]" />

              <div className="relative z-10 mb-7">
                <div className="font-headline text-2xl font-black tracking-tight text-white sm:text-3xl">
                  KEMUT<span className="text-brand-onPrimaryContainer">NEWS</span>
                </div>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">
                  Lembaga Pers Independen
                </p>
              </div>

              <div className="relative z-10 grid w-full max-w-sm grid-cols-2 gap-5 text-left">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/25 text-brand-onPrimaryContainer">
                    <Zap size={14} />
                  </div>
                  <div className="text-xs font-bold text-white">Pemberitaan</div>
                  <div className="mt-0.5 text-[11px] text-white/60">
                    Faktual, cepat &amp; berimbang
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary/25 text-brand-onPrimaryContainer">
                    <BookOpen size={14} />
                  </div>
                  <div className="text-xs font-bold text-white">Dokumentasi</div>
                  <div className="mt-0.5 text-[11px] text-white/60">
                    Arsip cerita &amp; tokoh KEMUT
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Corner Card */}
            <div className="absolute -bottom-5 right-3 max-w-[210px] rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-5 shadow-xl sm:-right-4">
              <div className="text-[11px] font-bold leading-snug text-brand-ink">
                Setiap Cerita Berharga
              </div>
              <div className="text-[11px] font-bold leading-snug text-brand-ink">
                Silaturahmi Berkelanjutan
              </div>
              <div className="my-2.5 h-0.5 w-7 bg-brand-primary" />
              <div className="text-[10px] leading-relaxed text-brand-secondary">
                Dokumentasi hari ini adalah warisan untuk generasi KEMUT berikutnya.
              </div>
            </div>
          </div>
        </div>

        {/* 4. KEMUTNEWS DALAM SINGKAT */}
        <div className="mx-auto mt-16 max-w-7xl">
          <div className="relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl bg-brand-night p-8 text-white shadow-lg sm:p-10 lg:grid-cols-4">
            <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-brand-primary opacity-20 blur-[100px]" />
            <div className="relative z-10 lg:col-span-1">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-onPrimaryContainer">
                KEMUTNEWS DALAM SINGKAT
              </div>
              <h3 className="font-headline text-xl font-extrabold leading-tight">
                Informasi Redaksi
              </h3>
            </div>
            <div className="relative z-10 grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-3">
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-wider text-white/50">
                  Penerbit
                </div>
                <div className="text-sm font-bold">Pers Independen KEMUT</div>
              </div>
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-wider text-white/50">
                  Sekretariat
                </div>
                <div className="text-sm font-bold">Jl. Kapten Tesna No. 21</div>
              </div>
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-wider text-white/50">
                  {EDITOR_IN_CHIEF.role}
                </div>
                <Link
                  href={EDITOR_IN_CHIEF.path}
                  className="text-sm font-bold text-white underline-offset-2 hover:text-brand-onPrimaryContainer hover:underline"
                >
                  <VerifiedName name={EDITOR_IN_CHIEF.name} size={15} />
                </Link>
              </div>
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-wider text-white/50">
                  Kontak Redaksi
                </div>
                <a
                  href="mailto:kemutgroup@gmail.com"
                  className="break-all text-sm font-bold text-white underline-offset-2 hover:text-brand-onPrimaryContainer hover:underline"
                >
                  kemutgroup@gmail.com
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
