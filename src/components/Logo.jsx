import Link from "next/link";

export default function Logo({ compact = false }) {
  return (
    <Link href="/" className="flex min-w-0 flex-col leading-none">
      <span
        translate="no"
        className={`notranslate font-headline font-black uppercase tracking-tight text-brand-ink ${
          compact ? "text-xl sm:text-2xl" : "text-[21px] sm:text-[28px] md:text-[34px]"
        }`}
      >
        KEMUT<span className="text-brand-primary">NEWS</span>
      </span>
      {!compact && (
        <span className="mt-0.5 truncate text-[8.5px] font-bold uppercase tracking-wider text-brand-inkVariant sm:mt-1 sm:text-[10px] sm:tracking-widest">
          Harian Digital • Lugas • Terverifikasi
        </span>
      )}
    </Link>
  );
}