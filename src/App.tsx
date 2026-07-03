import { lazy, Suspense, useMemo, useState } from 'react';
import { useRecalls } from './lib/useRecalls';
import { useReviewed } from './lib/useReviewed';
import { useNotes } from './lib/useNotes';
import { useDistrictConfig } from './lib/useDistrictConfig';
import { useDistrictData } from './lib/useDistrictCities';
import { buildRelevanceChecker, districtLabel, priorityScore, STATE_SEATS } from './lib/district';
import { exportRecallsCsv } from './lib/exportCsv';
import { RecallTag } from './components/RecallTag';
import { RecallDetail } from './components/RecallDetail';
import { FilterBar, type SeverityFilter, type SortMode } from './components/FilterBar';
import { GovBanner } from './components/GovBanner';
import { DistrictSettings } from './components/DistrictSettings';
import { DistrictProfile } from './components/DistrictProfile';
// recharts is heavy (~110 KB gzip) — split it out so the initial load stays lean
const CategoryTrend = lazy(() =>
  import('./components/CategoryTrend').then((m) => ({ default: m.CategoryTrend }))
);
import { BriefSheet } from './components/BriefSheet';
import { ConstituentLookup } from './components/ConstituentLookup';
import { SeverityHeatmap } from './components/SeverityHeatmap';
import { buildDigestText } from './lib/digest';
import { matchOversightTopics } from './lib/committee';

function App() {
  const { recalls, isLoading, error, warning, lastUpdated, refresh } = useRecalls();
  const { reviewed, toggleReviewed } = useReviewed();
  const { notes, setNote } = useNotes();
  const { config, updateConfig } = useDistrictConfig();
  const [activeCategory, setActiveCategory] = useState('All');
  const [severity, setSeverity] = useState<SeverityFilter>('all');
  const [search, setSearch] = useState('');
  const [districtOnly, setDistrictOnly] = useState(false);
  const [hideReviewed, setHideReviewed] = useState(false);
  const [sort, setSort] = useState<SortMode>('priority');
  const [oversightOnly, setOversightOnly] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<'recalls' | 'profile' | 'lookup'>('recalls');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [digestCopied, setDigestCopied] = useState(false);

  const label = districtLabel(config);
  const stateName = STATE_SEATS[config.state].name;
  const districtData = useDistrictData(config);

  // Relevance is computed here (not at fetch time) so changing the district
  // re-flags the already-loaded recalls instantly, without refetching.
  const relevantIds = useMemo(() => {
    const isRelevant = buildRelevanceChecker(config, districtData.cities, districtData.zips);
    const ids = new Set<string>();
    for (const r of recalls) {
      if (isRelevant(r)) ids.add(r.id);
    }
    return ids;
  }, [recalls, config, districtData]);

  const topicsById = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const r of recalls) {
      const topics = matchOversightTopics(r);
      if (topics.length > 0) map.set(r.id, topics);
    }
    return map;
  }, [recalls]);

  // Derive the category list FROM the data rather than hardcoding it —
  // if FDA/CPSC add a new category tomorrow, this just works.
  const categories = useMemo(() => {
    const unique = new Set(recalls.map((r) => r.category));
    return ['All', ...Array.from(unique).sort()];
  }, [recalls]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = recalls.filter((r) => {
      if (activeCategory !== 'All' && r.category !== activeCategory) return false;
      if (severity !== 'all' && r.severity !== severity) return false;
      if (districtOnly && !relevantIds.has(r.id)) return false;
      if (oversightOnly && !topicsById.has(r.id)) return false;
      if (hideReviewed && reviewed.has(r.id)) return false;
      if (query && !`${r.title} ${r.description}`.toLowerCase().includes(query)) return false;
      return true;
    });
    if (sort === 'priority') {
      list.sort((a, b) => {
        const diff = priorityScore(b, relevantIds.has(b.id)) - priorityScore(a, relevantIds.has(a.id));
        return diff !== 0 ? diff : b.date.localeCompare(a.date);
      });
    }
    // 'newest' keeps the fetch order, which is already date-descending
    return list;
  }, [recalls, activeCategory, severity, districtOnly, oversightOnly, topicsById, hideReviewed, reviewed, search, relevantIds, sort]);

  const detailRecall = detailId ? recalls.find((r) => r.id === detailId) : undefined;

  const copyDigest = async () => {
    try {
      await navigator.clipboard.writeText(buildDigestText(filtered, relevantIds, label));
      setDigestCopied(true);
      setTimeout(() => setDigestCopied(false), 2000);
    } catch {
      // clipboard blocked — no-op, button just won't confirm
    }
  };

  return (
    <>
    <div className="min-h-screen flex flex-col bg-canvas print:hidden">
      <GovBanner />

      {/* Site header — USWDS dark-primary band */}
      <header className="bg-primary-darker text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <p className="font-data text-xs tracking-widest uppercase text-gold mb-2">
            {label} Constituent Services · Safety Monitor
          </p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                Consumer Safety Dashboard
              </h1>
              {/* tagline hidden on phones — get staffers to the cards fast */}
              <p className="hidden sm:block text-sm text-white/80 mt-2 max-w-2xl">
                Live FDA and CPSC recall data, filtered for relevance to {stateName}'s{' '}
                {label} congressional district. District relevance is a keyword heuristic —
                treat it as "likely relevant," not confirmed.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSettingsOpen((v) => !v)}
                aria-expanded={settingsOpen}
                className="text-sm font-semibold px-4 py-2 border-2 border-white/60 text-white hover:bg-white/10 transition-colors"
              >
                Change district
              </button>
              {view === 'recalls' && (
                <button
                  onClick={refresh}
                  disabled={isLoading}
                  className="text-sm font-semibold px-4 py-2 bg-primary text-white hover:bg-primary-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? 'Refreshing…' : 'Refresh'}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Section tabs */}
      <nav aria-label="Dashboard sections" className="bg-paper border-b border-line">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {(
            [
              ['recalls', 'Recall monitor'],
              ['profile', 'District profile'],
              ['lookup', 'Constituent lookup'],
            ] as const
          ).map(([id, name]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              aria-current={view === id ? 'page' : undefined}
              className={`text-sm font-semibold px-4 py-3 border-b-4 transition-colors ${
                view === id
                  ? 'border-primary text-ink'
                  : 'border-transparent text-ink-soft hover:text-ink hover:border-line'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </nav>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {settingsOpen && (
          <DistrictSettings
            config={config}
            cities={districtData.cities}
            onChange={updateConfig}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {view === 'profile' && <DistrictProfile config={config} />}

        {view === 'lookup' && <ConstituentLookup recalls={recalls} />}

        {view === 'recalls' && !isLoading && !error && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
            <div className="flex flex-wrap gap-x-6 gap-y-1 font-data text-xs text-ink-soft">
              <span>{recalls.length} total recalls tracked</span>
              <span>{relevantIds.size} flagged as {label} relevant</span>
              {lastUpdated && <span>updated {lastUpdated.toLocaleTimeString()}</span>}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={copyDigest}
                className="font-data text-xs px-3 py-1.5 border border-line text-ink-soft hover:border-primary hover:text-ink transition-colors"
              >
                {digestCopied ? '✓ Copied' : 'Copy digest'}
              </button>
              <button
                onClick={() => exportRecallsCsv(filtered, relevantIds, label)}
                disabled={filtered.length === 0}
                className="font-data text-xs px-3 py-1.5 border border-line text-ink-soft hover:border-primary hover:text-ink disabled:opacity-40 transition-colors"
              >
                Export CSV ({filtered.length})
              </button>
              <button
                onClick={() => window.print()}
                disabled={filtered.length === 0}
                className="font-data text-xs px-3 py-1.5 border border-primary bg-primary text-white hover:bg-primary-dark disabled:opacity-40 transition-colors"
              >
                Print brief (PDF)
              </button>
            </div>
          </div>
        )}

        {view === 'recalls' && warning && (
          <div
            role="status"
            className="bg-amber-soft border-l-4 border-amber px-4 py-3 mb-3 text-sm text-ink"
          >
            <strong className="font-bold">Partial data. </strong>
            {warning}
          </div>
        )}

        {view === 'recalls' && (
          <FilterBar
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            severity={severity}
            onSeverityChange={setSeverity}
            search={search}
            onSearchChange={setSearch}
            districtOnly={districtOnly}
            onDistrictOnlyChange={setDistrictOnly}
            hideReviewed={hideReviewed}
            onHideReviewedChange={setHideReviewed}
            districtName={label}
            sort={sort}
            onSortChange={setSort}
            oversightOnly={oversightOnly}
            onOversightOnlyChange={setOversightOnly}
          />
        )}

        {view === 'recalls' && isLoading && (
          <p role="status" className="font-data text-sm text-ink-soft py-12 text-center">
            Loading recall data…
          </p>
        )}

        {view === 'recalls' && error && !isLoading && (
          <div className="py-12 text-center">
            <div
              role="alert"
              className="inline-block text-left bg-alert-soft border-l-4 border-alert-border px-4 py-3 mb-4 text-sm text-ink"
            >
              <strong className="font-bold">Data unavailable. </strong>
              Couldn't load recall data: {error}
            </div>
            <div>
              <button
                onClick={refresh}
                className="text-sm font-semibold px-4 py-2 bg-primary text-white hover:bg-primary-dark transition-colors"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {view === 'recalls' && !isLoading && !error && (
          <>
            {/* charts hidden on phones — staffers checking between meetings
                get straight to the priority-sorted cards */}
            <div className="hidden sm:block">
              <Suspense fallback={<div className="h-56 mt-5 bg-paper border border-line" aria-hidden="true" />}>
                <CategoryTrend recalls={recalls} />
              </Suspense>
            </div>
            <SeverityHeatmap recalls={recalls} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
              {filtered.map((recall) => (
                <RecallTag
                  key={recall.id}
                  recall={recall}
                  isReviewed={reviewed.has(recall.id)}
                  onToggleReviewed={toggleReviewed}
                  isDistrictRelevant={relevantIds.has(recall.id)}
                  districtName={label}
                  hasNote={Boolean(notes[recall.id])}
                  onOpenDetail={setDetailId}
                  oversightTopics={topicsById.get(recall.id) ?? []}
                />
              ))}
              {filtered.length === 0 && (
                <p className="font-data text-sm text-ink-soft col-span-full py-8 text-center">
                  No recalls match the current filters.
                </p>
              )}
            </div>
          </>
        )}
      </main>

      {/* USWDS-style footer + identifier */}
      <footer className="mt-8">
        <div className="bg-primary-darker text-white">
          <div className="max-w-5xl mx-auto px-6 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
            <div>
              <h2 className="font-bold mb-2">Data sources</h2>
              <ul className="space-y-1 text-white/80">
                <li>
                  <a
                    href="https://open.fda.gov/apis/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-white"
                  >
                    openFDA enforcement reports
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.cpsc.gov/Recalls"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-white"
                  >
                    CPSC recalls
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.recalls.gov/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-white"
                  >
                    Recalls.gov
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="font-bold mb-2">Report an unsafe product</h2>
              <ul className="space-y-1 text-white/80">
                <li>
                  <a
                    href="https://www.saferproducts.gov/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-white"
                  >
                    SaferProducts.gov
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.fda.gov/safety/report-problem-fda"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-white"
                  >
                    Report a problem to FDA
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="font-bold mb-2">About this tool</h2>
              <p className="text-white/80">
                Constituent-services tool for congressional staff triage of federal recall
                notices. Currently monitoring {stateName} ({label}).
              </p>
            </div>
          </div>
        </div>
        <div className="bg-[#0f2340] text-white/70">
          <div className="max-w-5xl mx-auto px-6 py-3 text-xs">
            Data refreshed on demand from api.fda.gov and saferproducts.gov. Severity and
            district relevance are computed heuristics, not official designations.
          </div>
        </div>
      </footer>

      {detailRecall && (
        <RecallDetail
          recall={detailRecall}
          isRelevant={relevantIds.has(detailRecall.id)}
          districtName={label}
          oversightTopics={topicsById.get(detailRecall.id) ?? []}
          isReviewed={reviewed.has(detailRecall.id)}
          onToggleReviewed={toggleReviewed}
          note={notes[detailRecall.id] ?? ''}
          onSaveNote={setNote}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>

    <BriefSheet
      recalls={filtered}
      relevantIds={relevantIds}
      notes={notes}
      districtName={label}
      stateName={stateName}
      filterSummary={`Filters: ${activeCategory} category, ${severity} severity${districtOnly ? `, ${label}-relevant only` : ''}${search.trim() ? `, search "${search.trim()}"` : ''}`}
    />
    </>
  );
}

export default App;
