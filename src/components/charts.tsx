// Small chart primitives for the district profile. Single-hue marks (color
// carries magnitude only — identity lives in the text labels), thin bars
// with rounded data-ends, recessive baseline, values as direct labels.

export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="bg-paper border border-line p-3">
      <p className="text-xs text-ink-soft leading-tight">{label}</p>
      <p className="font-display text-2xl font-bold text-ink leading-tight mt-1">{value}</p>
      {note && <p className="font-data text-[11px] text-ink-soft mt-0.5">{note}</p>}
    </div>
  );
}

interface BarDatum {
  label: string;
  value: number;
}

/** Vertical bar chart with direct value labels — for small series (≤ ~10). */
export function VBarChart({
  data,
  formatValue,
  title,
}: {
  data: BarDatum[];
  formatValue: (v: number) => string;
  title: string;
}) {
  if (data.length === 0) return null;
  const W = 560;
  const H = 190;
  const pad = { top: 24, bottom: 34, left: 8, right: 8 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(...data.map((d) => d.value), 1);
  const step = innerW / data.length;
  const barW = Math.min(44, step - 8);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-auto"
      role="img"
      aria-label={`${title}: ${data.map((d) => `${d.label} ${formatValue(d.value)}`).join(', ')}`}
    >
      {data.map((d, i) => {
        const h = Math.max((d.value / max) * innerH, 1.5);
        const x = pad.left + i * step + (step - barW) / 2;
        const y = pad.top + innerH - h;
        return (
          <g key={d.label}>
            <title>{`${d.label}: ${formatValue(d.value)}`}</title>
            {/* rounded top data-end, square baseline end */}
            <path
              d={`M${x},${y + h} L${x},${y + 2} Q${x},${y} ${x + 2},${y} L${x + barW - 2},${y} Q${x + barW},${y} ${x + barW},${y + 2} L${x + barW},${y + h} Z`}
              fill="var(--color-primary)"
            />
            <text
              x={x + barW / 2}
              y={y - 6}
              textAnchor="middle"
              className="fill-[var(--color-ink-soft)]"
              fontSize="11"
              fontFamily="var(--font-data)"
            >
              {formatValue(d.value)}
            </text>
            <text
              x={pad.left + i * step + step / 2}
              y={H - 12}
              textAnchor="middle"
              className="fill-[var(--color-ink-soft)]"
              fontSize="11"
            >
              {d.label}
            </text>
          </g>
        );
      })}
      <line
        x1={pad.left}
        x2={W - pad.right}
        y1={pad.top + innerH}
        y2={pad.top + innerH}
        stroke="var(--color-line)"
        strokeWidth="1"
      />
    </svg>
  );
}

/** Horizontal share bars — identity in the row label, value at row end. */
export function ShareBars({ data }: { data: BarDatum[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="space-y-2">
      {data.map((d) => (
        <div key={d.label} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-2 text-xs">
          <span className="text-ink-soft truncate" title={d.label}>
            {d.label}
          </span>
          <div className="h-3 bg-canvas border border-line/60 overflow-hidden rounded-sm">
            <div
              className="h-full bg-primary rounded-r-sm"
              style={{ width: `${Math.max((d.value / max) * 100, 1)}%` }}
            />
          </div>
          <span className="font-data text-ink text-right">{d.value.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
}
