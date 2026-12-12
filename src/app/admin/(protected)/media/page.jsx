import { getAdminMediaBucketItems } from "@/lib/admin/data";
import MediaLibraryClient from "@/components/admin/MediaLibraryClient";

export const metadata = { title: "Media Library" };

export default async function AdminMediaPage() {
  const items = await getAdminMediaBucketItems();

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-ink">Media Library (kemutnews-media)</h1>
        <p className="mt-1 text-sm text-stone">
          Kelola aset gambar sampul, foto artikel, infografik, avatar, dan dokumen pendukung di Supabase Storage.
        </p>
      </div>
      <MediaLibraryClient initialItems={items} />
    </div>
  );
}
