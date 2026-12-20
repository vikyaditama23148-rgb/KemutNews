import Link from "next/link";
import Image from "next/image";
import { Flame, ArrowRight, ShieldCheck, Instagram, PenSquare, BookOpen, Tag, Megaphone } from "lucide-react";
import { formatDate } from "@/lib/format";
import { EDITOR_IN_CHIEF, SOCIAL_LINKS } from "@/lib/siteConfig";
import VerifiedName from "@/components/VerifiedBadge";
import SidebarNewsletter from "./SidebarNewsletter";
import SponsoredBrandSlot from "./SponsoredBrandSlot";
import RevealOnScroll from "./RevealOnScroll";
import { pickAdForSlot } from "@/lib/adsConfig";

export default function EditorialSidebar({
  picks = [],
  mostRead = [],
  topics = [],
  ads = [],
}) {
  const instagramUrl = SOCIAL_LINKS?.[0];
  const sidebarAd = pickAdForSlot(ads, "homepage_sidebar");

  return (
    <aside className="flex min-w-0 flex-col gap-6 lg:col-span-4 lg:sticky lg:top-36 lg:self-start">
      {/* 1. Kabar Pilihan (Editor's Picks) */}
      {picks.length > 0 && (
        <RevealOnScroll variant="fade-up" delay={40}>
          <div className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b border-brand-outlineVariant/35 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="h-4 w-1.5 rounded-full bg-brand-primary" />
              <h3 className="font-headline text-sm font-black uppercase tracking-wider text-brand-ink">
                Kabar Pilihan
              </h3>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary">
              Kurasi Redaksi
            </span>
          </div>

          <div className="flex flex-col divide-y divide-brand-outlineVariant/30">
            {picks.slice(0, 4).map((item) => (
              <Link
                key={item.slug}
                href={`/artikel/${item.slug}`}
                className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-surfaceContainer">
                  <Image
                    src={item.cover_image_url}
                    alt={item.title}
                    fill
                    sizes="80px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  {item.category && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-primary">
                      {item.category.name}
                    </span>
                  )}
                  <h4 className="mt-0.5 line-clamp-2 font-headline text-[13px] font-bold leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
                    {item.title}
                  </h4>
                  <span className="mt-1 block text-[10px] text-brand-secondary">
                    {formatDate(item.published_at)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
          </div>
        </RevealOnScroll>
      )}

      {/* 2. Mitra Brand Non-Intrusif */}
      <RevealOnScroll variant="scale" delay={70}>
        <SponsoredBrandSlot ad={sidebarAd} variant="sidebar" />
      </RevealOnScroll>

      {/* 3. Pimpinan Redaksi & Tim Penulis Card */}
      <RevealOnScroll variant="slide-right" delay={90}>
        <div className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-brand-primary">
          <ShieldCheck size={14} />
          Identitas Redaksi Resmi
        </div>
        <div className="rounded-xl bg-brand-surfaceLow/80 p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-brand-secondary">
            {EDITOR_IN_CHIEF.role}
          </div>
          <Link
            href={EDITOR_IN_CHIEF.path}
            className="mt-1 inline-block font-headline text-base font-extrabold text-brand-ink hover:text-brand-primary"
          >
            <VerifiedName name={EDITOR_IN_CHIEF.name} size={15} />
          </Link>
          <p className="mt-1.5 text-xs leading-relaxed text-brand-secondary">
            Memastikan standar jurnalisme independen, verifikasi berimbang, dan ruang kolaborasi terbuka.
          </p>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <Link
            href="/redaksi"
            className="inline-flex items-center justify-center rounded-xl border border-brand-outlineVariant/50 px-3 py-2 text-[11px] font-bold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
          >
            Susunan Redaksi
          </Link>
          <Link
            href="/penulis"
            className="inline-flex items-center justify-center rounded-xl bg-brand-surfaceLow px-3 py-2 text-[11px] font-bold text-brand-primary transition hover:bg-brand-primary hover:text-white"
          >
            Tim Penulis
          </Link>
        </div>
        </div>
      </RevealOnScroll>

      {/* 3. Terpopuler Minggu Ini */}
      {mostRead.length > 0 && (
        <RevealOnScroll variant="fade-up" delay={100}>
          <div className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between border-b border-brand-outlineVariant/35 pb-2.5">
            <div className="flex items-center gap-2">
              <Flame size={15} className="text-brand-primary" />
              <h3 className="font-headline text-sm font-black uppercase tracking-wider text-brand-ink">
                Paling Dibaca
              </h3>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary">
              Trending
            </span>
          </div>

          <div className="flex flex-col divide-y divide-brand-outlineVariant/30">
            {mostRead.slice(0, 5).map((item, idx) => (
              <Link
                key={item.slug}
                href={`/artikel/${item.slug}`}
                className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span
                  className={`font-headline text-xl font-black leading-none tabular-nums ${
                    idx === 0 ? "text-brand-primary" : "text-brand-outlineVariant"
                  }`}
                >
                  0{idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-2 font-headline text-[13px] font-bold leading-snug text-brand-ink transition-colors group-hover:text-brand-primary">
                    {item.title}
                  </h4>
                  <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold text-brand-secondary">
                    <span className="text-brand-primary">{item.category?.name || "Berita"}</span>
                    {typeof item.view_count === "number" && item.view_count > 0 && (
                      <>
                        <span>•</span>
                        <span>{item.view_count.toLocaleString("id-ID")} dibaca</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          </div>
        </RevealOnScroll>
      )}

      {/* 5. Klaster Topik */}
      {topics.length > 0 && (
        <RevealOnScroll variant="fade-up" delay={110}>
          <div className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-3.5 flex items-center justify-between border-b border-brand-outlineVariant/35 pb-2.5">
            <div className="flex items-center gap-2">
              <Tag size={14} className="text-brand-primary" />
              <h3 className="font-headline text-sm font-black uppercase tracking-wider text-brand-ink">
                Klaster Topik
              </h3>
            </div>
            <Link
              href="/topik"
              className="text-[11px] font-bold text-brand-primary hover:underline"
            >
              Semua →
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {topics.slice(0, 8).map((t) => (
              <Link
                key={t.slug}
                href={`/topik/${t.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLow/80 px-3 py-1 text-xs font-semibold text-brand-ink transition hover:border-brand-primary hover:bg-brand-primary hover:text-white"
              >
                <span>#{t.name}</span>
                {t.articleCount > 0 && (
                  <span className="text-[10px] opacity-70">{t.articleCount}</span>
                )}
              </Link>
            ))}
          </div>
          </div>
        </RevealOnScroll>
      )}

      {/* 5. Buletin Sidebar */}
      <RevealOnScroll variant="scale" delay={120}>
        <SidebarNewsletter />
      </RevealOnScroll>

      {/* 6. Ruang Kontribusi & Kanal Resmi */}
      <RevealOnScroll variant="fade-up" delay={130}>
        <div className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
        <h3 className="mb-3 font-headline text-sm font-black uppercase tracking-wider text-brand-ink">
          Ruang Kolaborasi &amp; Arsip
        </h3>
        <div className="flex flex-col gap-2">
          <Link
            href="/kontak"
            className="flex items-center justify-between rounded-xl bg-brand-surfaceLow/80 px-3.5 py-2.5 text-xs font-bold text-brand-ink transition hover:bg-brand-primary hover:text-white"
          >
            <span className="flex items-center gap-2">
              <PenSquare size={14} /> Kirim Tulisan / Kabar Warga
            </span>
            <ArrowRight size={13} />
          </Link>
          <Link
            href="/pengetahuan"
            className="flex items-center justify-between rounded-xl bg-brand-surfaceLow/80 px-3.5 py-2.5 text-xs font-bold text-brand-ink transition hover:bg-brand-primary hover:text-white"
          >
            <span className="flex items-center gap-2">
              <BookOpen size={14} /> Knowledge Center KEMUT
            </span>
            <ArrowRight size={13} />
          </Link>
          <Link
            href="/kebijakan-iklan"
            className="flex items-center justify-between rounded-xl bg-brand-surfaceLow/80 px-3.5 py-2.5 text-xs font-bold text-brand-ink transition hover:bg-brand-primary hover:text-white"
          >
            <span className="flex items-center gap-2">
              <Megaphone size={14} /> Kerja Sama Iklan &amp; Brand
            </span>
            <ArrowRight size={13} />
          </Link>
          {instagramUrl && (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl bg-brand-surfaceLow/80 px-3.5 py-2.5 text-xs font-bold text-brand-ink transition hover:bg-brand-primary hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Instagram size={14} /> Instagram Resmi @kemut_official23
              </span>
              <ArrowRight size={13} />
            </a>
          )}
        </div>
        </div>
      </RevealOnScroll>
    </aside>
  );
}
