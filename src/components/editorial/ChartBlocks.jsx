import { ArrowRight, Layers } from "lucide-react";

const CHART_COLORS = [
  "#93000b",
  "#1d4ed8",
  "#0f766e",
  "#b45309",
  "#6d28d9",
  "#be123c",
];

export function BarChartBlock({ data }) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));

  return (
    <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {data?.title && (
        <h3 className="mb-4 font-headline text-base font-bold text-brand-ink sm:text-lg">
          {data.title}
        </h3>
      )}
      <div className="space-y-3.5">
        {items.map((item, idx) => {
          const val = Number(item.value) || 0;
          const pct = Math.max(2, Math.round((val / maxVal) * 100));
          const color = CHART_COLORS[idx % CHART_COLORS.length];
          return (
            <div key={idx}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-brand-ink">
                <span className="truncate">{item.label || `Item ${idx + 1}`}</span>
                <span className="shrink-0 font-mono text-brand-primary">
                  {val.toLocaleString("id-ID")}
                  {data?.unit ? ` ${data.unit}` : ""}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-brand-surfaceLow">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {data?.source && (
        <p className="mt-4 text-[11px] text-brand-secondary">Sumber: {data.source}</p>
      )}
    </div>
  );
}

export function LineChartBlock({ data }) {
  const items = Array.isArray(data?.items) ? data.items : [];
  if (items.length === 0) return null;

  const width = 560;
  const height = 220;
  const padX = 36;
  const padY = 24;
  const values = items.map((i) => Number(i.value) || 0);
  const maxVal = Math.max(1, ...values);
  const minVal = Math.min(0, ...values);
  const span = Math.max(1, maxVal - minVal);

  const points = items.map((item, idx) => {
    const x =
      items.length === 1
        ? width / 2
        : padX + (idx / (items.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((Number(item.value || 0) - minVal) / span) * (height - padY * 2);
    return { x, y, label: item.label, value: Number(item.value || 0) };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {data?.title && (
        <h3 className="mb-4 font-headline text-base font-bold text-brand-ink sm:text-lg">
          {data.title}
        </h3>
      )}
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height + 24}`}
          className="h-auto w-full min-w-[360px]"
          role="img"
          aria-label={data?.title || "Grafik Garis"}
        >
          {[0.25, 0.5, 0.75, 1].map((t) => {
            const y = padY + (1 - t) * (height - padY * 2);
            return (
              <line
                key={t}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeDasharray="4 4"
              />
            );
          })}
          <polyline
            fill="none"
            stroke="#93000b"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#93000b" strokeWidth="2.5" />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="currentColor"
              >
                {p.value}
                {data?.unit ? data.unit : ""}
              </text>
              <text
                x={p.x}
                y={height + 14}
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
                opacity="0.7"
              >
                {p.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {data?.source && (
        <p className="mt-3 text-[11px] text-brand-secondary">Sumber: {data.source}</p>
      )}
    </div>
  );
}

export function PieChartBlock({ data }) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const total = items.reduce((sum, i) => sum + Math.max(0, Number(i.value) || 0), 0);
  if (total <= 0) return null;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {data?.title && (
        <h3 className="mb-4 font-headline text-base font-bold text-brand-ink sm:text-lg">
          {data.title}
        </h3>
      )}
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <svg width="150" height="150" viewBox="0 0 150 150" className="shrink-0 -rotate-90">
          {items.map((item, idx) => {
            const val = Math.max(0, Number(item.value) || 0);
            const dash = (val / total) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={idx}
                cx="75"
                cy="75"
                r={radius}
                fill="transparent"
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth="26"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-currentOffset}
              />
            );
          })}
        </svg>
        <ul className="w-full flex-1 space-y-2.5 text-xs">
          {items.map((item, idx) => {
            const val = Math.max(0, Number(item.value) || 0);
            const pct = ((val / total) * 100).toFixed(1);
            return (
              <li key={idx} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-medium text-brand-ink">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {item.label}
                </span>
                <span className="font-mono font-bold text-brand-secondary">
                  {val.toLocaleString("id-ID")} ({pct}%)
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      {data?.source && (
        <p className="mt-4 text-[11px] text-brand-secondary">Sumber: {data.source}</p>
      )}
    </div>
  );
}

export function InfographicBlock({ data }) {
  const highlights = Array.isArray(data?.highlights) ? data.highlights : [];
  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-brand-outlineVariant/40 bg-brand-night p-6 text-white shadow-md">
      <div className="mb-5">
        {data?.subtitle && (
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand-onPrimaryContainer">
            {data.subtitle}
          </p>
        )}
        {data?.title && (
          <h3 className="mt-1 font-headline text-xl font-bold text-white">{data.title}</h3>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {highlights.map((h, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="font-headline text-2xl font-black text-brand-onPrimaryContainer">
              {h.metric}
            </div>
            <div className="mt-1 text-xs font-bold text-white">{h.label}</div>
            {h.detail && <p className="mt-1 text-[11px] text-white/70">{h.detail}</p>}
          </div>
        ))}
      </div>
      {data?.source && (
        <p className="mt-4 text-[11px] text-white/60">Sumber: {data.source}</p>
      )}
    </div>
  );
}

export function ProcessFlowBlock({ data }) {
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  return (
    <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {data?.title && (
        <h3 className="mb-5 font-headline text-base font-bold text-brand-ink sm:text-lg">
          {data.title}
        </h3>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s, idx) => (
          <div key={idx} className="relative flex flex-col rounded-xl bg-brand-surfaceLow p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">
                {s.step || idx + 1}
              </span>
              {idx < steps.length - 1 && (
                <ArrowRight size={14} className="text-brand-secondary/60" />
              )}
            </div>
            <h4 className="text-sm font-bold text-brand-ink">{s.title}</h4>
            {s.description && (
              <p className="mt-1 text-xs leading-relaxed text-brand-secondary">{s.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArchitectureDiagramBlock({ data }) {
  const layers = Array.isArray(data?.layers) ? data.layers : [];
  return (
    <div className="my-8 rounded-2xl border border-brand-outlineVariant/40 bg-brand-surfaceLowest p-5 shadow-sm sm:p-6">
      {data?.title && (
        <div className="mb-4 flex items-center gap-2">
          <Layers size={18} className="text-brand-primary" />
          <h3 className="font-headline text-base font-bold text-brand-ink sm:text-lg">
            {data.title}
          </h3>
        </div>
      )}
      <div className="space-y-3">
        {layers.map((layer, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-brand-outlineVariant/40 bg-brand-surfaceLow/70 p-4"
          >
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-primary">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary text-[10px] text-white">
                {idx + 1}
              </span>
              {layer.name}
            </div>
            <div className="flex flex-wrap gap-2">
              {(layer.nodes || []).map((node, nIdx) => (
                <span
                  key={nIdx}
                  className="rounded-lg border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-3 py-1.5 text-xs font-semibold text-brand-ink shadow-sm"
                >
                  {node}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
