import { notFound } from "next/navigation";
import {
  getPressPublicationById,
  getCmsArticlesForPressPicker,
  getPressTemplates,
} from "@/lib/press/pressData";
import NewspaperEditorClient from "@/components/admin/press/NewspaperEditorClient";

export const metadata = { title: "Studio Editor — KEMUT PRESS" };

export default async function KemutPressEditorPage({ params }) {
  const [data, allCmsArticles, templatesRes] = await Promise.all([
    getPressPublicationById(params.id),
    getCmsArticlesForPressPicker(80),
    getPressTemplates(),
  ]);

  if (!data?.publication) notFound();

  return (
    <NewspaperEditorClient
      publication={data.publication}
      initialEntries={data.entries}
      allCmsArticles={allCmsArticles}
      customTemplates={data.customTemplates}
      allTemplates={templatesRes.allTemplates}
      settings={data.settings}
      hasSourceUpdates={data.hasSourceUpdates}
    />
  );
}
