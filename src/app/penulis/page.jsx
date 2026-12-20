import Image from "next/image";
import Link from "next/link";
import { Users } from "lucide-react";
import { getPublicAuthors } from "@/lib/data";
import VerifiedName from "@/components/VerifiedBadge";
import RevealOnScroll from "@/components/RevealOnScroll";

export const metadata = {
  title: "Penulis & Tim Redaksi",
  description:
    "Daftar lengkap penulis, jurnalis, redaktur, dan kontributor KEMUTNEWS beserta bidang keahlian dan arsip tulisannya.",
};

export default async function AuthorsDirectoryPage() {
  const authors = await getPublicAuthors();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">Penulis</span>
      </nav>

      <header className="mb-8 border-b-2 border-brand-primary pb-5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-brand-primary">
          <Users size={14} /> Author Authority System
        </span>
        <h1 className="mt-2 font-headline text-3xl font-black text-brand-ink md:text-4xl">
          Penulis &amp; Jurnalis KEMUTNEWS
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-brand-secondary">
          Profil resmi anggota Tim Redaksi dan kontributor yang memproduksi pemberitaan, liputan investigasi, dan dokumentasi pengetahuan.
        </p>
      </header>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {authors.map((author, idx) => (
          <RevealOnScroll key={author.slug} variant="stagger" delay={(idx % 3) * 95} className="h-full">
            <Link
              href={author.profileHref}
              className="group flex h-full flex-col justify-between rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm transition hover:border-brand-primary/40"
            >
            <div>
              <div className="flex items-center gap-3.5">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-surfaceContainer text-sm font-bold text-brand-secondary">
                  {author.avatar_url ? (
                    <Image src={author.avatar_url} alt={author.name} fill sizes="48px" className="object-cover" />
                  ) : (
                    author.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="font-headline text-base font-bold text-brand-ink group-hover:text-brand-primary">
                    <VerifiedName name={author.name} size={15} />
                  </h2>
                  <p className="text-xs font-semibold text-brand-primary">{author.role}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    author.isEditorialTeam
                      ? "bg-brand-primary/15 text-brand-primary"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {author.isEditorialTeam ? "Tim Redaksi" : "Penulis Eksternal"}
                </span>
                {author.expertise && (
                  <span className="rounded-full bg-brand-surfaceLow px-2.5 py-0.5 text-[10px] font-medium text-brand-secondary">
                    {author.expertise}
                  </span>
                )}
              </div>
              {author.bio && (
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-brand-secondary">
                  {author.bio}
                </p>
              )}
            </div>
            <p className="mt-4 border-t border-brand-outlineVariant/30 pt-3 text-xs font-semibold text-brand-ink">
              {author.articleCount} Artikel Diterbitkan →
            </p>
            </Link>
          </RevealOnScroll>
        ))}
      </div>
    </div>
  );
}
