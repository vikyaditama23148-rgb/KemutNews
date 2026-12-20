import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, Building2, Calendar } from "lucide-react";
import { getPublicAuthorBySlug } from "@/lib/data";
import { SITE_URL, SITE_NAME } from "@/lib/siteConfig";
import VerifiedName from "@/components/VerifiedBadge";
import NewsCard from "@/components/NewsCard";
import JsonLd from "@/components/JsonLd";
import RevealOnScroll from "@/components/RevealOnScroll";

export async function generateMetadata({ params }) {
  const result = await getPublicAuthorBySlug(params.slug);
  if (!result) return {};
  const { author, articles } = result;
  return {
    title: `${author.name} — ${author.role}`,
    description:
      author.bio ||
      `Profil ${author.name} (${author.role}) di KEMUTNEWS beserta kumpulan tulisan yang telah diterbitkan.`,
    alternates: { canonical: `${SITE_URL}${author.profileHref}` },
    ...(articles.length === 0 && !author.bio ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function AuthorProfilePage({ params }) {
  const result = await getPublicAuthorBySlug(params.slug);
  if (!result) notFound();

  const { author, articles } = result;
  const profileUrl = `${SITE_URL}${author.profileHref}`;

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    jobTitle: author.role,
    ...(author.bio ? { description: author.bio } : {}),
    ...(author.affiliation
      ? { worksFor: { "@type": "Organization", name: author.affiliation } }
      : { worksFor: { "@type": "Organization", name: SITE_NAME, url: SITE_URL } }),
    url: profileUrl,
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 md:px-8">
      <JsonLd data={personJsonLd} />

      <nav className="mb-4 text-xs text-brand-secondary">
        <Link href="/" className="hover:text-brand-primary">Beranda</Link>
        <span className="mx-1.5">/</span>
        <Link href="/penulis" className="hover:text-brand-primary">Penulis</Link>
        <span className="mx-1.5">/</span>
        <span className="text-brand-ink">{author.name}</span>
      </nav>

      <header className="mb-8 flex flex-col gap-6 rounded-2xl border border-brand-outlineVariant/30 bg-brand-surfaceLowest p-6 shadow-sm sm:flex-row sm:items-center md:p-8">
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-surfaceContainer text-2xl font-bold text-brand-secondary">
          {author.avatar_url ? (
            <Image src={author.avatar_url} alt={author.name} fill sizes="96px" className="object-cover" />
          ) : (
            author.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                author.isEditorialTeam
                  ? "bg-brand-primary/15 text-brand-primary"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
              }`}
            >
              {author.isEditorialTeam ? "Tim Redaksi KEMUTNEWS" : "Penulis Eksternal"}
            </span>
            <span className="text-xs font-bold uppercase tracking-wide text-brand-primary">
              {author.role}
            </span>
          </div>
          <h1 className="mt-2 font-headline text-2xl font-black text-brand-ink md:text-3xl">
            <VerifiedName name={author.name} size={20} />
          </h1>
          {author.bio && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-brand-secondary">{author.bio}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-brand-secondary">
            {author.expertise && (
              <span className="inline-flex items-center gap-1.5">
                <Award size={13} className="text-brand-primary" /> Bidang: {author.expertise}
              </span>
            )}
            {author.affiliation && (
              <span className="inline-flex items-center gap-1.5">
                <Building2 size={13} className="text-brand-primary" /> Afiliasi: {author.affiliation}
              </span>
            )}
            {author.joined_at && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={13} className="text-brand-primary" /> Bergabung:{" "}
                {new Date(author.joined_at).toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
              </span>
            )}
          </div>
        </div>
      </header>

      <section>
        <div className="mb-4 flex items-center justify-between border-b border-brand-outlineVariant/40 pb-2">
          <h2 className="font-headline text-lg font-bold text-brand-ink">
            Artikel &amp; Kolaborasi oleh {author.name} ({articles.length})
          </h2>
        </div>
        {articles.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-brand-outlineVariant/40 bg-brand-surfaceLowest p-8 text-center text-sm text-brand-secondary">
            Belum ada artikel yang diterbitkan atas nama penulis ini.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, idx) => (
              <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 3) * 95}>
                <NewsCard article={article} />
              </RevealOnScroll>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
