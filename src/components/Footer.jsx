import Link from "next/link";
import { Facebook, Instagram, Youtube } from "lucide-react";
import NotificationOptIn from "./NotificationOptIn";

const COLUMNS = [
  {
    title: "Ekosistem KEMUTNEWS",
    links: [
      { label: "Tentang Kami", href: "/tentang" },
      { label: "Redaksi", href: "/redaksi" },
      { label: "Tim Penulis", href: "/penulis" },
      { label: "Knowledge Center", href: "/pengetahuan" },
      { label: "Opini & Editorial", href: "/opini" },
      { label: "Kontak", href: "/kontak" },
    ],
  },
  {
    title: "Kanal Berita & Pengetahuan",
    links: [
      { label: "Kabar KEMUT", href: "/kategori/kabar-kemut" },
      { label: "Kegiatan", href: "/kategori/kegiatan" },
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
  return (
    <footer className="w-full border-t border-brand-outlineVariant/30 bg-brand-night text-white">
      <div className="mx-auto max-w-[1440px] px-4 py-12 md:px-8">
        <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <span className="font-headline text-2xl font-black uppercase">
              KEMUT<span className="text-brand-primaryContainer">NEWS</span>
            </span>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-white/50">
              Jurnalisme komprehensif dan independen untuk keluarga besar KEMUT.
            </p>
            <div className="mt-5">
              <NotificationOptIn />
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
                    <Link href={link.href} className="text-[13px] text-white/60 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-widest text-brand-primaryContainer">
              Ikuti Kami
            </h4>
            <div className="mt-4 flex gap-4">
              <a href="#" aria-label="Facebook" className="text-white/60 transition hover:text-white">
                <Facebook size={17} strokeWidth={1.75} />
              </a>
              <a href="#" aria-label="Instagram" className="text-white/60 transition hover:text-white">
                <Instagram size={17} strokeWidth={1.75} />
              </a>
              <a href="#" aria-label="Youtube" className="text-white/60 transition hover:text-white">
                <Youtube size={17} strokeWidth={1.75} />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 pt-6 text-[11px] uppercase tracking-wide text-white/40 sm:flex-row">
          <p>© {new Date().getFullYear()} KEMUTNEWS. Seluruh Hak Cipta Dilindungi.</p>
          <p>Media Informasi Keluarga Besar KEMUT</p>
        </div>
      </div>
    </footer>
  );
}