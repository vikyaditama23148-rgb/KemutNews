import { getCmsArticlesForPressPicker, getPressSettings, getPressTemplates } from "@/lib/press/pressData";
import PressNav, { PressMigrationNotice } from "@/components/admin/press/PressNav";
import PressCreateStudio from "@/components/admin/press/PressCreateStudio";

export const metadata = { title: "Create Newspaper — KEMUT PRESS" };

export default async function KemutPressCreatePage({ searchParams }) {
  const [articles, templatesRes, settings] = await Promise.all([
    getCmsArticlesForPressPicker(80),
    getPressTemplates(),
    getPressSettings(),
  ]);

  return (
    <div>
      <PressNav
        title="Create Newspaper — Buat Publikasi Baru"
        subtitle="Pilih Mode A untuk menyulap satu artikel menjadi surat kabar mandiri, atau Mode B untuk menyusun satu edisi koran berisi banyak artikel."
      />

      {templatesRes.migrationRequired && <PressMigrationNotice />}

      <PressCreateStudio
        articles={articles}
        templates={templatesRes.allTemplates}
        settings={settings}
        initialMode={searchParams?.mode === "edition" ? "edition" : "single"}
        initialArticleId={searchParams?.articleId || ""}
        errorMessage={searchParams?.error || ""}
      />
    </div>
  );
}
