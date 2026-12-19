import Link from "next/link";
import { getHomepageFeed } from "@/lib/data";

export default async function BreakingNews() {
  const { breaking } = await getHomepageFeed();
  const items = Array.isArray(breaking) ? breaking.slice(0, 5) : [];

  if (items.length === 0) return null;

  const loop = [...items, ...items];

  return (
    <section
      aria-label="Breaking News Terbaru"
      className="w-full border-b border-brand-outlineVariant/35 bg-brand-surfaceLow/80 py-2.5 dark:bg-brand-surfaceContainer/50"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center overflow-hidden rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest p-1 pr-4 shadow-sm">
          <div className="flex shrink-0 items-center gap-2 rounded-full bg-brand-primary px-3.5 py-1.5 text-white shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="text-[10px] font-black uppercase tracking-widest sm:text-[11px]">
              Breaking News
            </span>
          </div>

          <div className="relative ml-3 w-full flex-1 overflow-hidden whitespace-nowrap">
            <div className="inline-flex w-max animate-marquee items-center gap-8 text-[13px] font-semibold text-brand-ink">
              {loop.map((item, i) => (
                <Link
                  key={`${item.slug}-${i}`}
                  href={`/artikel/${item.slug}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-brand-primary"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-primary" />
                  {item.category?.name && (
                    <span className="rounded bg-brand-surfaceLow px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-brand-primary">
                      {item.category.name}
                    </span>
                  )}
                  <span>{item.title}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
