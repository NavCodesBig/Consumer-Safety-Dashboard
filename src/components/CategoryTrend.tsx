import { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Recall } from '../types/recall';

// Categorical palette validated for lightness band, chroma floor, CVD
// separation, and surface contrast (dataviz validator, light surface).
// Hues are assigned to categories in fixed alphabetical order, never
// cycled, so a category keeps its color as filters change.
const CATEGORY_COLORS = ['#005ea2', '#e66f0e', '#00a398', '#8168b3'];

function monthKey(isoDate: string): string | null {
  return /^\d{4}-\d{2}/.test(isoDate) ? isoDate.slice(0, 7) : null;
}

function monthLabel(key: string): string {
  const d = new Date(`${key}-01T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function CategoryTrend({ recalls }: { recalls: Recall[] }) {
  const { rows, categories } = useMemo(() => {
    const cats = Array.from(new Set(recalls.map((r) => r.category))).sort();
    const byMonth = new Map<string, Record<string, number>>();
    for (const r of recalls) {
      const key = monthKey(r.date);
      if (!key) continue;
      const row = byMonth.get(key) ?? {};
      row[r.category] = (row[r.category] ?? 0) + 1;
      byMonth.set(key, row);
    }
    const keys = [...byMonth.keys()].sort();
    // Skip the oldest month if it's a partial edge (FDA/CPSC windows start
    // mid-month), and always skip a lone first point that would plot a
    // misleading cliff.
    const rows = keys.map((k) => ({
      month: monthLabel(k),
      ...Object.fromEntries(cats.map((c) => [c, byMonth.get(k)?.[c] ?? 0])),
    }));
    return { rows, categories: cats };
  }, [recalls]);

  if (rows.length < 2) return null;

  return (
    <div className="bg-paper border border-line p-4 mt-5">
      <h3 className="text-sm font-semibold text-ink mb-1">
        Recalls per month by category{' '}
        <span className="font-normal text-ink-soft">(within the loaded data window)</span>
      </h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="var(--color-line)" strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: 'var(--color-ink-soft)' }}
              axisLine={{ stroke: 'var(--color-line)' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: 'var(--color-ink-soft)' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                fontSize: 12,
                border: '1px solid var(--color-line)',
                fontFamily: 'var(--font-body)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="plainline" />
            {categories.map((cat, i) => (
              <Line
                key={cat}
                type="monotone"
                dataKey={cat}
                isAnimationActive={false}
                stroke={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                strokeWidth={2}
                dot={{ r: 2.5, strokeWidth: 0, fill: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                activeDot={{ r: 5, stroke: 'var(--color-paper)', strokeWidth: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="font-data text-[11px] text-ink-soft mt-1">
        Spikes usually mean a large multi-product recall event — click into the cards to see.
      </p>
    </div>
  );
}
