import { getAdminCustomTemplates } from "@/lib/admin/data";
import TemplateManager from "@/components/admin/TemplateManager";

export const metadata = { title: "Template Editorial" };

export default async function AdminTemplatesPage() {
  const customTemplates = await getAdminCustomTemplates();

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-ink">Template Editorial Artikel</h1>
        <p className="mt-1 text-sm text-stone">
          Kelola template jurnalisme &amp; cerita santai standar KEMUTNEWS serta duplikasi menjadi template kustom redaksi.
        </p>
      </div>
      <TemplateManager initialCustomTemplates={customTemplates} />
    </div>
  );
}
