import Link from "next/link";
import { Instagram, ShieldCheck } from "lucide-react";
import { EDITOR_IN_CHIEF, SOCIAL_LINKS } from "@/lib/siteConfig";
import VerifiedName from "@/components/VerifiedBadge";
import NotificationOptIn from "./NotificationOptIn";
import LanguageSwitcher from "./LanguageSwitcher";

const QUICK_BAR_LINKS = [
  { label: "Tentang", href: "/tentang" },
  { label: "Redaksi", href: "/redaksi" },
  { label: "Tim Penulis", href: "/penulis" },
  { label: "Knowledge Center", href: "/pengetahuan" },
  { label: "Opini", href: "/opini" },
  { label: "Pedoman Pemberitaan", href: "/pedoman-pemberitaan" },
  { label: "Cek Fakta", href: "/cek-fakta" },
  { label: "Koreksi & Hak Jawab", href: "/koreksi-dan-hak-jawab" },
  { label: "Kontak", href: "/kontak" },
];

const COLUMNS = [
  {
    title: "Ekosistem KEMUTNEWS",
    links: [
      { label: "Tentang Kami", href: "/tentang" },
      { label: "Susunan Redaksi", href: "/redaksi" },
      { label: "Tim Penulis & Kolaborasi", href: "/penulis" },
      { label: "Knowledge Center", href: "/pengetahuan" },
      { label: "Opini & Editorial", href: "/opini" },
      { label: "Kontak Redaksi", href: "/kontak" },
    ],
  },
  {
    title: "Kanal Berita & Pengetahuan",
    links: [
      { label: "Kabar KEMUT", href: "/kategori/kabar-kemut" },
      { label: "Kegiatan Warga", href: "/kategori/kegiatan" },
      { label: "Klaster Topik", href: "/topik" },
      { label: "Indeks Entitas", href: "/entitas" },
      { label: "Tokoh KEMUT", href: "/tokoh" },
      { label: "Galeri & Agenda", href: "/agenda" },
    ],
  },
  {
    title: "Standar Jurnalistik & Etika",
    links: [
      { label: "Pedoman Pemberitaan", href: "/pedoman-pemberitaan" },
      { label: "Kebijakan Cek Fakta", href: "/cek-fakta" },
      { label: "Koreksi & Hak Jawab", href: "/koreksi-dan-hak-jawab" },
      { label: "Kebijakan AI Editorial", href: "/kebijakan-ai" },
      { label: "Kebijakan Iklan", href: "/kebijakan-iklan" },
      { label: "Privasi & Ketentuan", href: "/privasi" },
    ],
  },
];

export default function Footer() {
  const instagramUrl = SOCIAL_LINKS?.[0];

  return (
    <footer className="w-full border-t border-brand-outlineVariant/30 bg-brand-night text-white">
      {/* Top Quick Policy & Editorial Navigation Bar */}
      <div className="border-b border-white/10 bg-black/25">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
          {QUICK_BAR_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[11px] font-bold uppercase tracking-wider text-white/70 transition hover:text-brand-onPrimaryContainer"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-[1.35fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-block font-headline text-2xl font-black uppercase tracking-tight">
              KEMUT<span className="text-brand-primaryContainer">NEWS</span>
            </Link>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-white/60">
              Media informasi dan dokumentasi digital independen untuk keluarga besar KEMUT dan
              masyarakat umum.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/80">
              <ShieldCheck size={14} className="shrink-0 text-brand-onPrimaryContainer" />
              <span>
                {EDITOR_IN_CHIEF.role}:{" "}
                <Link href={EDITOR_IN_CHIEF.path} className="font-bold text-white hover:underline">
                  <VerifiedName name={EDITOR_IN_CHIEF.name} size={13} className="text-white" />
                </Link>
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <NotificationOptIn />
              <LanguageSwitcher variant="footer" />
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram Resmi KEMUTNEWS"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:border-brand-primaryContainer hover:bg-brand-primary hover:text-white"
                >
                  <Instagram size={14} strokeWidth={1.85} />
                  <span>@kemut_official23</span>
                </a>
              )}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="text-[11px] font-bold uppercase tracking-widest text-brand-primaryContainer">
                {col.title}
              </h4>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-white/65 transition hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 pt-6 text-[11px] uppercase tracking-wide text-white/45 sm:flex-row">
          <p>© {new Date().getFullYear()} KEMUTNEWS. Seluruh Hak Cipta Dilindungi.</p>
          <p>Lembaga Pers Independen KEMUT · Jl. Kapten Tesna No. 21</p>
        </div>
      </div>
    </footer>
  );
}
