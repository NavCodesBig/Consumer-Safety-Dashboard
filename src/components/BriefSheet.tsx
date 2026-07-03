import type { Recall } from '../types/recall';

const severityLabels = { high: 'HIGH RISK', medium: 'MODERATE', low: 'LOW RISK' };

interface BriefSheetProps {
  recalls: Recall[]; // already filtered + priority-sorted
  relevantIds: ReadonlySet<string>;
  notes: Record<string, string>;
  districtName: string;
  stateName: string;
  filterSummary: string;
}

/**
 * Print-only "brief the boss" sheet. Hidden on screen; window.print() (the
 * Print brief button) renders just this via Tailwind print variants, and
 * the browser's Save-as-PDF makes it a shareable document.
 */
export function BriefSheet({
  recalls,
  relevantIds,
  notes,
  districtName,
  stateName,
  filterSummary,
}: BriefSheetProps) {
  const top = recalls.slice(0, 25);
  const highRelevant = recalls.filter(
    (r) => r.severity === 'high' && relevantIds.has(r.id)
  ).length;

  return (
    <div className="hidden print:block text-ink">
      <header className="border-b-2 border-ink pb-3 mb-4">
        <p className="text-xs uppercase tracking-widest">
          {districtName} Constituent Services · Consumer Safety Brief
        </p>
        <h1 className="font-display text-2xl font-bold mt-1">
          Recall Summary — {stateName} ({districtName})
        </h1>
        <p className="text-sm mt-1">
          Prepared {new Date().toLocaleDateString('en-US', { dateStyle: 'long' })} · Sources:
          FDA enforcement reports, CPSC recalls · {filterSummary}
        </p>
      </header>

      <p className="text-sm mb-4">
        <strong>{recalls.length}</strong> recalls in view · <strong>{highRelevant}</strong>{' '}
        high-severity and {districtName}-relevant ·{' '}
        <strong>{recalls.filter((r) => relevantIds.has(r.id)).length}</strong> district-relevant
        total. Top {top.length} by priority (district relevance, then severity) below.
      </p>

      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="border-b-2 border-ink text-left">
            <th className="py-1 pr-2">Date</th>
            <th className="py-1 pr-2">Severity</th>
            <th className="py-1 pr-2">District</th>
            <th className="py-1 pr-2">Source</th>
            <th className="py-1">Recall</th>
          </tr>
        </thead>
        <tbody>
          {top.map((r) => (
            <tr key={r.id} className="border-b border-line align-top">
              <td className="py-1.5 pr-2 whitespace-nowrap">{r.date}</td>
              <td className="py-1.5 pr-2 whitespace-nowrap font-semibold">
                {severityLabels[r.severity]}
              </td>
              <td className="py-1.5 pr-2 whitespace-nowrap">
                {relevantIds.has(r.id) ? `${districtName} ✓` : '—'}
              </td>
              <td className="py-1.5 pr-2 whitespace-nowrap">{r.source}</td>
              <td className="py-1.5">
                <strong>{r.title}</strong>
                <br />
                {r.description.slice(0, 260)}
                {r.description.length > 260 ? '…' : ''}
                {r.remedy && (
                  <>
                    <br />
                    <em>Remedy: {r.remedy}</em>
                  </>
                )}
                {notes[r.id] && (
                  <>
                    <br />
                    <em>Staff note: {notes[r.id]}</em>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="mt-4 pt-2 border-t border-line text-[10px]">
        Severity and district relevance are computed heuristics, not official designations.
        Full data at the office Consumer Safety Dashboard.
      </footer>
    </div>
  );
}
