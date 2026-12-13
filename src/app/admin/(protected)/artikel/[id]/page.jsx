import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import {
  getAdminArticleById,
  getCategoriesForAdmin,
  getAdminCustomTemplates,
  getArticleRevisionsAndReviews,
} from "@/lib/admin/data";
import { updateArticleAction } from "@/lib/admin/actions";
import ArticleBuilder from "@/components/admin/builder/ArticleBuilder";

export const metadata = { title: "Edit Artikel — Dynamic Article Builder" };

export default async function EditArticlePage({ params, searchParams }) {
  let article;
  try {
    article = await getAdminArticleById(params.id);
  } catch {
    notFound();
  }
  if (!article) notFound();

  const [categories, customTemplates, { revisions, reviews }] = await Promise.all([
    getCategoriesForAdmin(),
    getAdminCustomTemplates(),
    getArticleRevisionsAndReviews(params.id),
  ]);

  const updateWithId = updateArticleAction.bind(null, params.id);

  return (
    <div>
      <Link href="/admin/artikel" className="mb-4 flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-ink">
        <ArrowLeft size={14} /> Kembali ke Daftar Artikel
      </Link>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Edit Artikel — Dynamic Article Builder
          </h1>
          <p className="mt-1 text-xs text-stone">
            Perbarui konten terstruktur, metadata SEO, sumber referensi, atau status publikasi artikel.
          </p>
        </div>
        <Link
          href={`/artikel/${article.slug}`}
          target="_blank"
          className="rounded-full border border-cream-line bg-brand-surfaceLowest px-4 py-1.5 text-xs font-semibold text-ink hover:border-gold"
        >
          Lihat Halaman Publik ↗
        </Link>
      </div>

      <ArticleBuilder
        action={updateWithId}
        categories={categories}
        customTemplates={customTemplates}
        initialData={article}
        revisions={revisions}
        reviews={reviews}
        errorMessage={searchParams?.error}
      />
    </div>
  );
}
