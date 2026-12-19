import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getAdminAdById } from "@/lib/admin/data";
import { updateAdAction } from "@/lib/admin/actions";
import BrandAdForm from "@/components/admin/BrandAdForm";

export const metadata = { title: "Edit Iklan & Mitra Brand — Admin" };

export default async function EditBrandAdPage({ params, searchParams }) {
  let ad;
  try {
    ad = await getAdminAdById(params.id);
  } catch {
    notFound();
  }
  if (!ad) notFound();

  const updateWithId = updateAdAction.bind(null, params.id);

  return (
    <div>
      <Link
        href="/admin/iklan"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-ink"
      >
        <ArrowLeft size={14} /> Kembali ke Iklan &amp; Brand
      </Link>
      <h1 className="mb-7 font-display text-2xl font-bold text-ink">
        Edit Mitra Brand: {ad.brand_name}
      </h1>

      <BrandAdForm action={updateWithId} initialData={ad} errorMessage={searchParams?.error} />
    </div>
  );
}
