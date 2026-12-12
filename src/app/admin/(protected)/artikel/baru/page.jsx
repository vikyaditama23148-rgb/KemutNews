import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategoriesForAdmin, getAdminCustomTemplates } from "@/lib/admin/data";
import { createArticleAction } from "@/lib/admin/actions";
import ArticleBuilder from "@/components/admin/builder/ArticleBuilder";

export const metadata = { title: "Dynamic Article Builder — Artikel Baru" };

export default async function NewArticlePage({ searchParams }) {
  const [categories, customTemplates] = await Promise.all([
    getCategoriesForAdmin(),
    getAdminCustomTemplates(),
  ]);

  return (
    <div>
      <Link href="/admin/artikel" className="mb-4 flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-ink">
        <ArrowLeft size={14} /> Kembali ke Daftar Artikel
      </Link>
      <div className="mb-5">
        <h1 className="font-display text-2xl font-bold text-ink">
          Dynamic Article Builder — Artikel Baru
        </h1>
        <p className="mt-1 text-xs text-stone">
          Susun berita atau cerita santai dengan template editorial, blok dinamis, validasi kualitas, dan live preview responsif.
        </p>
      </div>

      <ArticleBuilder
        action={createArticleAction}
        categories={categories}
        customTemplates={customTemplates}
        errorMessage={searchParams?.error}
      />
    </div>
  );
}
