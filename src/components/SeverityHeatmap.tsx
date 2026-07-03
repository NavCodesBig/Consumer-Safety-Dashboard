import { useMemo } from 'react';
import type { Recall } from '../types/recall';

// Sequential single-hue ramp (primary blue, light→dark, monotonic
// lightness) — magnitude only, per sequential-color rules.
const RAMP = ['#eef4f9', '#c9dcee', '#8db8d9', '#4189bd', '#005ea2'];
const SEVERITY_WEIGHT = { high: 3, medium: 2, low: 1 } as const;
const DAY_MS = 86400000;

interface DayCell {
  date: string;
  count: number;
  high: number;
  weight: number;
}

/**
 * Calendar-style density map of the loaded recall window: one cell per day,
 * shaded by severity-weighted recall volume. Spots seasonal clusters
 * (holiday toy recalls, summer food recalls) at a glance.
 */
export function SeverityHeatmap({ recalls }: { recalls: Recall[] }) {
  const { weeks, maxWeight, monthLabels } = useMemo(() => {
    const byDay = new Map<string, DayCell>();
    let minTime = Infinity;
    for (const r of recalls) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date)) continue;
      const cell = byDay.get(r.date) ?? { date: r.date, count: 0, high: 0, weight: 0 };
      cell.count++;
      cell.weight += SEVERITY_WEIGHT[r.severity];
      if (r.severity === 'high') cell.high++;
      byDay.set(r.date, cell);
      const t = new Date(`${r.date}T00:00:00`).getTime();
      if (t < minTime) minTime = t;
    }
    if (!Number.isFinite(minTime)) return { weeks: [], maxWeight: 0, monthLabels: [] };

    // Grid runs from the Sunday on/before the earliest recall through today.
    const start = new Date(minTime);
    start.setDate(start.getDate() - start.getDay());
    const end = new Date();
    const weeks: (DayCell | null)[][] = [];
    const monthLabels: { week: number; label: string }[] = [];
    let lastMonth = -1;
    for (let w = 0, t = start.getTime(); t <= end.getTime(); w++) {
      const week: (DayCell | null)[] = [];
      for (let d = 0; d < 7; d++, t += DAY_MS) {
        const day = new Date(t);
        if (t > end.getTime()) {
          week.push(null);
          continue;
        }
        const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
        week.push(byDay.get(iso) ?? { date: iso, count: 0, high: 0, weight: 0 });
        if (d === 0 && day.getMonth() !== lastMonth) {
          lastMonth = day.getMonth();
          monthLabels.push({ week: w, label: day.toLocaleDateString('en-US', { month: 'short' }) });
        }
      }
      weeks.push(week);
    }
    const maxWeight = Math.max(1, ...[...byDay.values()].map((c) => c.weight));
    return { weeks, maxWeight, monthLabels };
  }, [recalls]);

  if (weeks.length < 4) return null;

  const CELL = 13;
  const GAP = 2;
  const LEFT = 30;
  const TOP = 18;
  const width = LEFT + weeks.length * (CELL + GAP);
  const height = TOP + 7 * (CELL + GAP);

  const shade = (weight: number) => {
    if (weight === 0) return RAMP[0];
    const idx = Math.min(RAMP.length - 1, 1 + Math.floor(((RAMP.length - 2) * (weight - 1)) / maxWeight));
    return RAMP[idx];
  };

  return (
    <div className="bg-paper border border-line p-4 mt-5 hidden sm:block">
      <h3 className="text-sm font-semibold text-ink mb-2">
        Recall density calendar{' '}
        <span className="font-normal text-ink-soft">(darker = more / higher-severity recalls that day)</span>
      </h3>
      <div className="overflow-x-auto">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Daily recall density over the loaded window; darkest days have severity-weighted volume of ${maxWeight}`}
        >
          {monthLabels.map((m) => (
            <text key={`${m.label}-${m.week}`} x={LEFT + m.week * (CELL + GAP)} y={11} fontSize="10" fill="var(--color-ink-soft)">
              {m.label}
            </text>
          ))}
          {['Mon', 'Wed', 'Fri'].map((d, i) => (
            <text key={d} x={0} y={TOP + (1 + i * 2) * (CELL + GAP) + CELL - 3} fontSize="9" fill="var(--color-ink-soft)">
              {d}
            </text>
          ))}
          {weeks.map((week, w) =>
            week.map((cell, d) =>
              cell === null ? null : (
                <rect
                  key={cell.date}
                  x={LEFT + w * (CELL + GAP)}
                  y={TOP + d * (CELL + GAP)}
                  width={CELL}
                  height={CELL}
                  rx={2}
                  fill={shade(cell.weight)}
                  stroke="var(--color-line)"
                  strokeWidth="0.5"
                >
                  <title>
                    {`${cell.date}: ${cell.count} recall${cell.count === 1 ? '' : 's'}${cell.high ? ` (${cell.high} high risk)` : ''}`}
                  </title>
                </rect>
              )
            )
          )}
        </svg>
      </div>
      <div className="flex items-center gap-1 mt-2 font-data text-[10px] text-ink-soft">
        <span>fewer</span>
        {RAMP.map((c) => (
          <span key={c} className="inline-block w-3 h-3 rounded-sm border border-line/60" style={{ backgroundColor: c }} />
        ))}
        <span>more</span>
      </div>
    </div>
  );
}
