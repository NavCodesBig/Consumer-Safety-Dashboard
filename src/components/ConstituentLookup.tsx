import { useState } from 'react';
import type { Recall } from '../types/recall';
import { buildRelevanceChecker, parseDistrictLabel, priorityScore } from '../lib/district';
import { lookupZip } from '../lib/zipLookup';

const severityStyles = {
  high: { tag: 'bg-alert text-white', label: 'HIGH RISK' },
  medium: { tag: 'bg-amber text-ink', label: 'MODERATE' },
  low: { tag: 'bg-sage text-white', label: 'LOW RISK' },
};

interface LookupState {
  status: 'idle' | 'loading' | 'notfound' | 'done';
  zip?: string;
  districts?: string[];
  matches?: Recall[];
}

export function ConstituentLookup({ recalls }: { recalls: Recall[] }) {
  const [zipInput, setZipInput] = useState('');
  const [result, setResult] = useState<LookupState>({ status: 'idle' });

  const runLookup = async () => {
    const zip = zipInput.trim();
    setResult({ status: 'loading' });
    const info = await lookupZip(zip);
    if (!info) {
      setResult({ status: 'notfound', zip });
      return;
    }
    // "Near you" = relevant to any congressional district containing the
    // zip — same state/place/zip heuristics staff see, unioned.
    const [cities, zips] = await Promise.all([
      import('../data/districtCities.json').then((m) => m.default as Record<string, string[]>),
      import('../data/districtZips.json').then((m) => m.default as Record<string, string[]>),
    ]);
    const checkers = info.districts
      .map((key) => {
        const config = parseDistrictLabel(key);
        return config ? buildRelevanceChecker(config, cities[key] ?? [], zips[key] ?? []) : null;
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    const matches = recalls
      .filter((r) => checkers.some((isRelevant) => isRelevant(r)))
      .sort((a, b) => {
        const diff = priorityScore(b, true) - priorityScore(a, true);
        return diff !== 0 ? diff : b.date.localeCompare(a.date);
      });
    setResult({ status: 'done', zip, districts: info.districts, matches });
  };

  return (
    <div className="max-w-2xl">
      <section className="bg-paper border border-line border-t-4 border-t-primary p-4 sm:p-5">
        <h2 className="font-display text-xl font-bold text-ink mb-1">
          Recalls near you
        </h2>
        <p className="text-sm text-ink-soft mb-3">
          Enter your zip code to see active federal recalls likely affecting products and
          food available in your area.
        </p>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            runLookup();
          }}
        >
          <label htmlFor="constituent-zip" className="sr-only">
            Zip code
          </label>
          <input
            id="constituent-zip"
            type="text"
            inputMode="numeric"
            pattern="\d{5}"
            maxLength={5}
            value={zipInput}
            onChange={(e) => setZipInput(e.target.value.replace(/\D/g, ''))}
            placeholder="e.g. 60067"
            className="text-base font-data px-3 py-2 border border-ink-soft bg-paper text-ink placeholder:text-ink-soft/60 w-36"
          />
          <button
            type="submit"
            disabled={zipInput.length !== 5 || result.status === 'loading'}
            className="text-sm font-semibold px-4 py-2 bg-primary text-white hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {result.status === 'loading' ? 'Searching…' : 'Find recalls'}
          </button>
        </form>
      </section>

      {result.status === 'notfound' && (
        <p role="alert" className="mt-3 bg-alert-soft border-l-4 border-alert-border px-4 py-3 text-sm text-ink">
          <strong className="font-bold">Zip not found. </strong>
          {result.zip} doesn't match a Census zip code area — double-check the number.
        </p>
      )}

      {result.status === 'done' && (
        <div className="mt-4">
          <p className="font-data text-xs text-ink-soft mb-3">
            Zip {result.zip} · congressional district{result.districts!.length > 1 ? 's' : ''}{' '}
            {result.districts!.join(', ')} · {result.matches!.length} matching recall
            {result.matches!.length === 1 ? '' : 's'} of {recalls.length} tracked
          </p>

          {result.matches!.length === 0 && (
            <p className="text-sm text-ink-soft bg-paper border border-line p-4">
              No currently tracked recalls are flagged for your area. Recalls without
              location details may still apply to products sold near you — browse the full
              list in the Recall monitor.
            </p>
          )}

          <ul className="space-y-3">
            {result.matches!.map((r) => (
              <li key={r.id} className="bg-paper border border-line p-4">
                <div className="flex items-start justify-between gap-3 mb-1.5">
                  <span className={`font-data text-[11px] font-medium tracking-wide px-2 py-0.5 ${severityStyles[r.severity].tag}`}>
                    {severityStyles[r.severity].label}
                    {r.source === 'CPSC' ? ' · EST.' : ''}
                  </span>
                  <time dateTime={r.date} className="font-data text-xs text-ink-soft whitespace-nowrap">
                    {r.date}
                  </time>
                </div>
                <h3 className="font-display text-lg font-bold text-ink leading-snug mb-1">
                  {r.title}
                </h3>
                <p className="text-sm text-ink-soft leading-snug line-clamp-3 mb-1.5">{r.description}</p>
                {r.remedy && (
                  <p className="text-sm text-ink mb-1.5">
                    <strong className="font-semibold">What to do:</strong> {r.remedy}
                  </p>
                )}
                <div className="flex items-center gap-2 text-xs font-data text-ink-soft">
                  <span>{r.source} · {r.category}</span>
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline underline-offset-2 hover:text-primary-dark"
                    >
                      Official notice ↗
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <p className="font-data text-[11px] text-ink-soft mt-3">
            Location matching is a heuristic based on recall text, firm location, and
            distribution area — not a guarantee a product was or wasn't sold near you.
          </p>
        </div>
      )}
    </div>
  );
}
