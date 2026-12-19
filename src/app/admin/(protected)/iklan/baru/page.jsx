import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createAdAction } from "@/lib/admin/actions";
import BrandAdForm from "@/components/admin/BrandAdForm";

export const metadata = { title: "Tambah Iklan & Mitra Brand — Admin" };

export default function NewBrandAdPage({ searchParams }) {
  return (
    <div>
      <Link
        href="/admin/iklan"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-ink"
      >
        <ArrowLeft size={14} /> Kembali ke Iklan &amp; Brand
      </Link>
      <h1 className="mb-7 font-display text-2xl font-bold text-ink">
        Tambah Mitra Brand / Iklan Baru
      </h1>

      <BrandAdForm action={createAdAction} errorMessage={searchParams?.error} />
    </div>
  );
}
