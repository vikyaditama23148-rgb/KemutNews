import Link from "next/link";
import {
  Quote,
  CheckCircle2,
  AlertTriangle,
  Info,
  FileText,
  ExternalLink,
  MapPin,
  Clock,
  ShieldCheck,
  BookOpen,
  UserCheck,
  History,
  ArrowRight,
  Share2,
} from "lucide-react";
import { normalizeBlock, sanitizeUrl } from "@/lib/editorial/blockSchema";
import RevealOnScroll from "@/components/RevealOnScroll";
import {
  BarChartBlock,
  LineChartBlock,
  PieChartBlock,
  InfographicBlock,
  ProcessFlowBlock,
  ArchitectureDiagramBlock,
} from "./ChartBlocks";
import {
  ImageComparisonBlock,
  ExpandableDetailsBlock,
  FaqBlock,
  InteractiveMapBlock,
} from "./InteractiveBlockParts";

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function SafeLink({ href, children, className }) {
  const safe = sanitizeUrl(href);
  if (!safe) return <span className={className}>{children}</span>;
  const isExternal = /^https?:\/\//i.test(safe);
  if (isExternal) {
    return (
      <a href={safe} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={safe} className={className}>
      {children}
    </Link>
  );
}

export function SingleBlockView({ block }) {
  const normalized = normalizeBlock(block);
  if (!normalized || normalized.settings?.visible === false) return null;

  const d = normalized.data || {};
  const sectionId = `sec-${normalized.id}`;

  switch (normalized.type) {
    case "paragraph":
      return (
        <p
          className={`mb-5 leading-[1.82] text-brand-ink/90 ${
            d.lead
              ? "text-[16px] font-medium text-brand-ink sm:text-[17px]"
              : "text-[15px] sm:text-[16px]"
          }`}
        >
          {d.text}
        </p>
      );

    case "heading":
      return (
        <h2
          id={sectionId}
          className="mb-4 mt-10 scroll-mt-28 font-headline text-xl font-extrabold leading-snug text-brand-ink sm:text-2xl"
        >
          {d.text}
        </h2>
      );

    case "subheading":
      return (
        <h3
          id={sectionId}
          className="mb-3 mt-7 scroll-mt-28 font-headline text-lg font-bold leading-snug text-brand-ink"
        >
          {d.text}
        </h3>
      );

    case "bullet_list":
      return (
        <div className="my-5">
          {d.title && <h4 className="mb-2 text-sm font-bold text-brand-ink">{d.title}</h4>}
          <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-brand-ink/85 sm:text-[16px]">
            {(d.items || []).filter((i) => String(i).trim()).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      );

    case "numbered_list":
      return (
        <div className="my-5">
          {d.title && <h4 className="mb-2 text-sm font-bold text-brand-ink">{d.title}</h4>}
          <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-brand-ink/85 sm:text-[16px]">
            {(d.items || []).filter((i) => String(i).trim()).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ol>
        </div>
      );

    case "divider":
      return (
        <div className="my-8 flex items-center gap-3">
          <hr className="flex-1 border-brand-outlineVariant/50" />
          {d.label && (
            <span className="text-[10px] font-bold uppercase tracking-widest text-brand-secondary">
              {d.label}
            </span>
          )}
          {d.label && <hr className="flex-1 border-brand-outlineVariant/50" />}
        </div>
      );

    case "callout": {
      const toneStyles = {
        warning: "border-amber-500 bg-amber-500/10",
        important: "border-brand-primary bg-brand-primary/10",
        info: "border-brand-primary bg-brand-surfaceLow",
      };
      return (
        <div className={`my-6 rounded-r-xl border-l-4 p-5 ${toneStyles[d.tone] || toneStyles.info}`}>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-ink">
            {d.tone === "warning" ? (
              <AlertTriangle size={14} className="text-amber-600" />
            ) : (
              <Info size={14} className="text-brand-primary" />
            )}
            <span>{d.title || "Info Penting"}</span>
          </div>
          <p className="text-sm leading-relaxed text-brand-ink/85 whitespace-pre-line">{d.text}</p>
        </div>
      );
    }

    case "read_more":
      return (
        <div className="my-6 flex items-center justify-between gap-3 rounded-xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/80 px-4 py-3">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-primary">
              {d.label || "Baca Juga"}
            </span>
            <SafeLink
              href={d.url}
              className="mt-0.5 block truncate text-sm font-bold text-brand-ink hover:text-brand-primary hover:underline"
            >
              {d.title}
            </SafeLink>
          </div>
          <ArrowRight size={15} className="shrink-0 text-brand-primary" />
        </div>
      );

    case "single_image": {
      const src = sanitizeUrl(d.url);
      if (!src) return null;
      const ratioMap = {
        "16:9": "aspect-[16/9] object-cover",
        "4:3": "aspect-[4/3] object-cover",
        "1:1": "aspect-square object-cover",
        auto: "h-auto max-h-[540px] object-contain",
      };
      const sizeMap = {
        compact: "max-w-md",
        medium: "max-w-xl",
        full: "w-full",
      };
      const alignMap = {
        left: "mr-auto",
        right: "ml-auto",
        center: "mx-auto",
      };
      return (
        <figure className={`my-8 ${sizeMap[d.size] || "w-full"} ${alignMap[d.align] || "mx-auto"}`}>
          <div className="overflow-hidden rounded-2xl bg-brand-surfaceContainer shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={d.alt || d.caption || "Foto berita"}
              loading="lazy"
              className={`w-full ${ratioMap[d.ratio] || ratioMap.auto}`}
            />
          </div>
          {(d.caption || d.credit) && (
            <figcaption className="mt-2.5 text-center text-xs text-brand-secondary">
              {d.caption && <span className="italic">{d.caption}</span>}
              {d.caption && d.credit && <span> · </span>}
              {d.credit && <span className="font-semibold">Foto: {d.credit}</span>}
            </figcaption>
          )}
        </figure>
      );
    }

    case "image_gallery": {
      const imgs = (d.images || []).filter((i) => sanitizeUrl(i?.url));
      if (imgs.length === 0) return null;
      const gridCols = Number(d.columns) === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";
      return (
        <div className="my-8">
          {d.title && (
            <h3 className="mb-3 font-headline text-base font-bold text-brand-ink">{d.title}</h3>
          )}
          <div className={`grid grid-cols-1 gap-4 ${gridCols}`}>
            {imgs.map((img, idx) => (
              <figure key={idx}>
                <div className="overflow-hidden rounded-2xl bg-brand-surfaceContainer shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sanitizeUrl(img.url)}
                    alt={img.alt || img.caption || `Dokumentasi ${idx + 1}`}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                {(img.caption || img.credit) && (
                  <figcaption className="mt-1.5 text-center text-[11px] text-brand-secondary">
                    {img.caption && <span className="italic">{img.caption}</span>}
                    {img.credit && <span className="ml-1 font-semibold">({img.credit})</span>}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
      );
    }

    case "image_comparison":
      return <ImageComparisonBlock data={d} />;

    case "video_embed": {
      const safeUrl = sanitizeUrl(d.url);
      if (!safeUrl) return null;
      const ytUrl = getYouTubeEmbedUrl(safeUrl);
      return (
        <figure className="my-8">
          {d.title && (
            <h4 className="mb-2 font-headline text-sm font-bold text-brand-ink">{d.title}</h4>
          )}
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-md">
            {ytUrl ? (
              <iframe
                src={ytUrl}
                title={d.title || "Video"}
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <video controls src={safeUrl} className="h-full w-full" />
            )}
          </div>
          {d.caption && (
            <figcaption className="mt-2 text-center text-xs italic text-brand-secondary">
              {d.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    case "audio_embed": {
      const safeUrl = sanitizeUrl(d.url);
      if (!safeUrl) return null;
      return (
        <div className="my-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow p-5">
          {d.title && <p className="mb-2 text-xs font-bold text-brand-ink">{d.title}</p>}
          <audio controls src={safeUrl} className="w-full" />
          {d.caption && <p className="mt-2 text-xs text-brand-secondary">{d.caption}</p>}
        </div>
      );
    }

    case "document_embed": {
      const safeUrl = sanitizeUrl(d.url);
      if (!safeUrl) return null;
      return (
        <div className="my-6 flex items-start justify-between gap-4 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
              <FileText size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-brand-ink">{d.title}</h4>
              {d.source && <p className="text-[11px] font-semibold text-brand-secondary">{d.source}</p>}
              {d.summary && <p className="mt-1 text-xs text-brand-secondary">{d.summary}</p>}
            </div>
          </div>
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-primaryContainer"
          >
            Buka <ExternalLink size={12} />
          </a>
        </div>
      );
    }

    case "key_takeaways":
      return (
        <div className="my-8 rounded-2xl border border-brand-primary/25 bg-brand-surfaceLow/80 p-6">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-primary" />
            <h3 className="font-headline text-base font-bold text-brand-ink">
              {d.title || "Sorotan Utama"}
            </h3>
          </div>
          <ul className="space-y-2.5">
            {(d.items || []).filter((i) => String(i).trim()).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed text-brand-ink/90">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    case "fact_box":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
          <h3 className="mb-4 font-headline text-base font-bold text-brand-ink">
            {d.title || "Fakta Singkat"}
          </h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            {(d.facts || []).filter((f) => f?.label || f?.value).map((f, idx) => (
              <div key={idx} className="rounded-xl bg-brand-surfaceLow/70 p-3">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-brand-secondary">
                  {f.label}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-brand-ink">{f.value || "-"}</dd>
              </div>
            ))}
          </dl>
        </div>
      );

    case "data_table":
      return (
        <div className="my-8">
          {d.title && (
            <h3 className="mb-3 font-headline text-base font-bold text-brand-ink sm:text-lg">
              {d.title}
            </h3>
          )}
          <div className="overflow-x-auto rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest shadow-sm">
            <table className="w-full min-w-[420px] border-collapse text-left text-xs sm:text-sm">
              {d.hasHeader !== false && Array.isArray(d.headers) && (
                <thead className="bg-brand-surfaceLow text-brand-ink">
                  <tr>
                    {d.headers.map((h, idx) => (
                      <th key={idx} className="border-b border-brand-outlineVariant/40 px-4 py-3 font-bold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-brand-outlineVariant/30 text-brand-ink/85">
                {(d.rows || []).map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-brand-surfaceLow/40">
                    {(row || []).map((cell, cIdx) => (
                      <td key={cIdx} className={`px-4 py-3 ${cIdx === 0 ? "font-semibold text-brand-ink" : ""}`}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {d.caption && (
            <p className="mt-2 text-xs italic text-brand-secondary">{d.caption}</p>
          )}
        </div>
      );

    case "feature_list": {
      const cols = Number(d.columns) === 3 ? "lg:grid-cols-3 sm:grid-cols-2" : "sm:grid-cols-2";
      return (
        <div className="my-8">
          {d.title && (
            <h3 className="mb-4 font-headline text-base font-bold text-brand-ink sm:text-lg">
              {d.title}
            </h3>
          )}
          <div className={`grid grid-cols-1 gap-4 ${cols}`}>
            {(d.items || []).map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm"
              >
                <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary/10 text-xs font-bold text-brand-primary">
                  {idx + 1}
                </div>
                <h4 className="text-sm font-bold text-brand-ink">{item.title}</h4>
                {item.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-brand-secondary">
                    {item.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "technical_spec":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
          <h3 className="mb-4 font-headline text-base font-bold text-brand-ink">
            {d.title || "Spesifikasi Teknis"}
          </h3>
          <dl className="divide-y divide-brand-outlineVariant/30 text-sm">
            {(d.specs || []).filter((s) => s?.key || s?.value).map((s, idx) => (
              <div key={idx} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr]">
                <dt className="font-semibold text-brand-secondary">{s.key}</dt>
                <dd className="font-medium text-brand-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      );

    case "pros_cons":
      return (
        <div className="my-8">
          {d.title && (
            <h3 className="mb-4 font-headline text-base font-bold text-brand-ink sm:text-lg">
              {d.title}
            </h3>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {d.prosTitle || "Keunggulan"}
              </h4>
              <ul className="space-y-2 text-xs leading-relaxed text-brand-ink/85 sm:text-sm">
                {(d.pros || []).filter((p) => String(p).trim()).map((p, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-bold text-emerald-600">+</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
              <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                {d.consTitle || "Tantangan"}
              </h4>
              <ul className="space-y-2 text-xs leading-relaxed text-brand-ink/85 sm:text-sm">
                {(d.cons || []).filter((c) => String(c).trim()).map((c, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-bold text-amber-600">−</span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      );

    case "timeline":
    case "event_chronology": {
      const list = normalized.type === "timeline" ? d.events : d.items;
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <Clock size={16} className="text-brand-primary" />
            <h3 className="font-headline text-base font-bold text-brand-ink sm:text-lg">
              {d.title || "Kronologi & Lini Masa"}
            </h3>
          </div>
          <ol className="relative space-y-5 border-l-2 border-brand-outlineVariant/50 pl-5">
            {(list || []).map((item, idx) => (
              <li key={idx} className="relative">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-brand-primary bg-brand-surfaceLowest" />
                {(item.date || item.time) && (
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                    {item.date || item.time}
                  </span>
                )}
                <h4 className="text-sm font-bold text-brand-ink">{item.title}</h4>
                {(item.description || item.detail) && (
                  <p className="mt-1 text-xs leading-relaxed text-brand-secondary sm:text-sm">
                    {item.description || item.detail}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      );
    }

    case "statistics":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/60 p-5 sm:p-6">
          {d.title && (
            <h3 className="mb-4 font-headline text-base font-bold text-brand-ink">{d.title}</h3>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(d.items || []).map((item, idx) => (
              <div key={idx} className="rounded-xl bg-brand-surfaceLowest p-4 shadow-sm">
                <div className="font-headline text-2xl font-black text-brand-primary">
                  {item.value}
                </div>
                <div className="mt-1 text-xs font-bold text-brand-ink">{item.label}</div>
                {item.note && <p className="mt-1 text-[11px] text-brand-secondary">{item.note}</p>}
              </div>
            ))}
          </div>
          {d.source && <p className="mt-3 text-[11px] text-brand-secondary">Sumber: {d.source}</p>}
        </div>
      );

    case "bar_chart":
      return <BarChartBlock data={d} />;
    case "line_chart":
      return <LineChartBlock data={d} />;
    case "pie_chart":
      return <PieChartBlock data={d} />;
    case "infographic":
      return <InfographicBlock data={d} />;
    case "process_flow":
      return <ProcessFlowBlock data={d} />;
    case "architecture_diagram":
      return <ArchitectureDiagramBlock data={d} />;

    case "pull_quote":
      return (
        <blockquote className="relative my-8 rounded-r-xl border-l-4 border-brand-primary bg-brand-surfaceLow p-5 sm:p-6">
          <Quote
            size={28}
            className="pointer-events-none absolute left-4 top-4 text-brand-primary/15"
            aria-hidden="true"
          />
          <p className="relative z-10 pl-6 font-headline text-base italic leading-relaxed text-brand-ink sm:text-lg">
            &ldquo;{d.quote}&rdquo;
          </p>
          {(d.speaker || d.role) && (
            <footer className="relative z-10 mt-3 pl-6 text-xs font-bold text-brand-primary">
              — {d.speaker}
              {d.role ? <span className="font-normal text-brand-secondary">, {d.role}</span> : null}
            </footer>
          )}
        </blockquote>
      );

    case "interview":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
          <div className="mb-4 border-b border-brand-outlineVariant/30 pb-3">
            <h3 className="font-headline text-base font-bold text-brand-ink">
              {d.title || "Petikan Wawancara"}
            </h3>
            {(d.interviewee || d.role) && (
              <p className="mt-0.5 text-xs text-brand-secondary">
                Narasumber: <strong className="text-brand-ink">{d.interviewee}</strong>
                {d.role ? ` (${d.role})` : ""}
              </p>
            )}
          </div>
          <div className="space-y-4">
            {(d.qa || []).map((item, idx) => (
              <div key={idx} className="space-y-1.5">
                <p className="text-xs font-bold text-brand-primary sm:text-sm">
                  Tanya: {item.question}
                </p>
                <p className="text-sm leading-relaxed text-brand-ink/85">
                  Jawab: {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      );

    case "source_reference":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/60 p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-ink">
            <BookOpen size={14} className="text-brand-primary" />
            <span>{d.title || "Sumber & Referensi"}</span>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm">
            {(d.sources || []).filter((s) => s?.label?.trim()).map((s, idx) => (
              <li key={idx} className="flex items-start gap-2 text-brand-ink/85">
                <span className="font-bold text-brand-primary">[{idx + 1}]</span>
                <div>
                  {sanitizeUrl(s.url) ? (
                    <a
                      href={sanitizeUrl(s.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand-primary hover:underline"
                    >
                      {s.label}
                    </a>
                  ) : (
                    <span className="font-semibold text-brand-ink">{s.label}</span>
                  )}
                  {s.note && <span className="text-brand-secondary"> — {s.note}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      );

    case "fact_check":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-secondary">
              <ShieldCheck size={14} className="text-brand-primary" /> Cek Fakta
            </span>
            <span className="rounded-full bg-brand-primary/10 px-3 py-0.5 text-[11px] font-bold text-brand-primary">
              {d.verdict || "Terverifikasi"}
            </span>
          </div>
          <p className="text-sm font-bold text-brand-ink">&ldquo;{d.claim}&rdquo;</p>
          <p className="mt-2 text-xs leading-relaxed text-brand-secondary sm:text-sm">
            {d.explanation}
          </p>
          {d.source && (
            <p className="mt-2 text-[11px] font-medium text-brand-secondary">Sumber: {d.source}</p>
          )}
        </div>
      );

    case "location_info":
      return (
        <div className="my-6 flex items-start gap-3 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-4 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
            <MapPin size={16} />
          </div>
          <div className="text-xs sm:text-sm">
            <p className="font-bold text-brand-ink">{d.place}</p>
            {(d.address || d.region) && (
              <p className="mt-0.5 text-brand-secondary">
                {[d.address, d.region].filter(Boolean).join(" · ")}
              </p>
            )}
            {d.coordinates && (
              <p className="mt-0.5 font-mono text-[11px] text-brand-secondary">
                Koordinat: {d.coordinates}
              </p>
            )}
            {d.notes && <p className="mt-1 text-xs text-brand-secondary">{d.notes}</p>}
          </div>
        </div>
      );

    case "correction_notice":
      return (
        <div className="my-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-brand-ink">
          <p className="font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Catatan Koreksi / Ralat {d.date ? `(${d.date})` : ""}
          </p>
          <p className="mt-1 leading-relaxed">{d.text}</p>
        </div>
      );

    case "interactive_map":
      return <InteractiveMapBlock data={d} />;

    case "expandable_details":
      return <ExpandableDetailsBlock data={d} />;

    case "faq":
      return <FaqBlock data={d} />;

    case "related_articles":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/60 p-5">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-brand-ink">
            {d.title || "Bacaan Terkait"}
          </h4>
          <ul className="space-y-2">
            {(d.links || []).filter((l) => l?.title?.trim()).map((link, idx) => (
              <li key={idx}>
                <SafeLink
                  href={link.url}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
                >
                  <ArrowRight size={13} />
                  {link.title}
                </SafeLink>
              </li>
            ))}
          </ul>
        </div>
      );

    case "social_embed":
      return (
        <div className="my-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold text-brand-primary">
              <Share2 size={13} /> {d.platform || "Media Sosial"}
            </span>
            {d.account && <span className="font-mono text-brand-secondary">{d.account}</span>}
          </div>
          {d.excerpt && (
            <p className="text-sm italic leading-relaxed text-brand-ink/85">&ldquo;{d.excerpt}&rdquo;</p>
          )}
          {sanitizeUrl(d.url) && (
            <a
              href={sanitizeUrl(d.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
            >
              Lihat Unggahan Asli <ExternalLink size={11} />
            </a>
          )}
        </div>
      );

    case "author_profile":
      return (
        <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-ink">
            <UserCheck size={14} className="text-brand-primary" />
            <span>{d.title || "Tim Peliput"}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {(d.members || []).filter((m) => m?.name?.trim()).map((m, idx) => (
              <div key={idx} className="rounded-xl bg-brand-surfaceLow px-4 py-2.5">
                <p className="text-xs font-bold text-brand-ink">{m.name}</p>
                {m.role && <p className="text-[11px] text-brand-secondary">{m.role}</p>}
              </div>
            ))}
          </div>
        </div>
      );

    case "editor_note":
    case "editorial_disclosure":
      return (
        <div className="my-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/70 p-5 text-xs leading-relaxed text-brand-secondary sm:text-sm">
          <p className="mb-1 font-bold text-brand-ink">{d.title || "Catatan Redaksi"}</p>
          <p>{d.text}</p>
        </div>
      );

    case "article_summary":
      return (
        <div className="my-6 rounded-2xl border border-brand-primary/25 bg-brand-primary/5 p-5">
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand-primary">
            {d.title || "Ringkasan Artikel"}
          </p>
          <p className="text-sm leading-relaxed text-brand-ink/90">{d.text}</p>
        </div>
      );

    case "update_history":
      return (
        <div className="my-6 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-4 text-xs">
          <div className="mb-2 flex items-center gap-1.5 font-bold text-brand-ink">
            <History size={13} className="text-brand-primary" />
            <span>{d.title || "Riwayat Pembaruan"}</span>
          </div>
          <ul className="space-y-1 text-brand-secondary">
            {(d.entries || []).filter((e) => e?.note?.trim()).map((e, idx) => (
              <li key={idx}>
                <strong className="text-brand-ink">{e.date}:</strong> {e.note}
              </li>
            ))}
          </ul>
        </div>
      );

    default:
      return null;
  }
}

const IMAGE_BLOCK_TYPES = new Set(["single_image", "image_gallery"]);
const SLIDE_BLOCK_TYPES = new Set([
  "quote",
  "callout",
  "editor_note",
  "editorial_disclosure",
  "read_more",
]);
const SCALE_BLOCK_TYPES = new Set([
  "factbox",
  "key_points",
  "faq",
  "timeline",
  "article_summary",
  "video_embed",
  "comparison_table",
  "stats_card",
  "chart",
  "infographic",
  "diagram",
  "expandable",
  "map",
  "image_comparison",
]);

function getBlockRevealVariant(type) {
  if (IMAGE_BLOCK_TYPES.has(type)) return "image";
  if (SLIDE_BLOCK_TYPES.has(type)) return "slide-left";
  if (SCALE_BLOCK_TYPES.has(type)) return "scale";
  return "fade-up";
}

export default function BlockRenderer({ blocks, animate = true }) {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;

  return (
    <div className="kemut-blocks">
      {blocks.map((block, idx) => {
        const key = block.id || idx;
        if (!animate || idx === 0) {
          return <SingleBlockView key={key} block={block} />;
        }
        return (
          <RevealOnScroll
            key={key}
            variant={getBlockRevealVariant(block?.type)}
            delay={Math.min(idx, 2) * 35}
          >
            <SingleBlockView block={block} />
          </RevealOnScroll>
        );
      })}
    </div>
  );
}
