import { useMemo, useState } from 'react';
import { useRecalls } from './lib/useRecalls';
import { useReviewed } from './lib/useReviewed';
import { exportRecallsCsv } from './lib/exportCsv';
import { RecallTag } from './components/RecallTag';
import { FilterBar, type SeverityFilter } from './components/FilterBar';

function App() {
  const { recalls, isLoading, error, warning, lastUpdated, refresh } = useRecalls();
  const { reviewed, toggleReviewed } = useReviewed();
  const [activeCategory, setActiveCategory] = useState('All');
  const [severity, setSeverity] = useState<SeverityFilter>('all');
  const [search, setSearch] = useState('');
  const [districtOnly, setDistrictOnly] = useState(false);
  const [hideReviewed, setHideReviewed] = useState(false);

  // Derive the category list FROM the data rather than hardcoding it —
  // if FDA/CPSC add a new category tomorrow, this just works.
  const categories = useMemo(() => {
    const unique = new Set(recalls.map((r) => r.category));
    return ['All', ...Array.from(unique).sort()];
  }, [recalls]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return recalls.filter((r) => {
      if (activeCategory !== 'All' && r.category !== activeCategory) return false;
      if (severity !== 'all' && r.severity !== severity) return false;
      if (districtOnly && !r.isDistrictRelevant) return false;
      if (hideReviewed && reviewed.has(r.id)) return false;
      if (query && !`${r.title} ${r.description}`.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [recalls, activeCategory, severity, districtOnly, hideReviewed, reviewed, search]);

  const districtCount = useMemo(
    () => recalls.filter((r) => r.isDistrictRelevant).length,
    [recalls]
  );

  return (
    <div className="min-h-screen bg-paper px-6 py-8 max-w-5xl mx-auto">
      <header className="mb-6 border-b-2 border-ink pb-4">
        <p className="font-data text-xs text-ink-soft tracking-widest uppercase mb-1">
          IL-8 Constituent Services · Safety Monitor
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-4xl font-bold text-ink leading-none">
            Consumer Safety Dashboard
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportRecallsCsv(filtered)}
              disabled={filtered.length === 0}
              className="font-data text-xs px-3 py-1.5 rounded-sm border border-line text-ink-soft hover:border-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Export CSV ({filtered.length})
            </button>
            <button
              onClick={refresh}
              disabled={isLoading}
              className="font-data text-xs px-3 py-1.5 rounded-sm border border-ink bg-ink text-paper hover:bg-ink-soft disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
        <p className="text-sm text-ink-soft mt-2">
          Live FDA and CPSC recall data, filtered for relevance to Illinois's 8th District.
          District relevance is a keyword heuristic — treat it as "likely relevant," not confirmed.
        </p>
      </header>

      {!isLoading && !error && (
        <div className="flex flex-wrap gap-x-6 gap-y-1 mb-2 font-data text-xs text-ink-soft">
          <span>{recalls.length} total recalls tracked</span>
          <span>{districtCount} flagged as IL-8 relevant</span>
          {lastUpdated && <span>updated {lastUpdated.toLocaleTimeString()}</span>}
        </div>
      )}

      {warning && (
        <p role="status" className="font-data text-xs text-amber border border-amber bg-amber-soft rounded-sm px-3 py-2 mb-2">
          {warning}
        </p>
      )}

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
      />

      {isLoading && (
        <p role="status" className="font-data text-sm text-ink-soft py-12 text-center">
          Loading recall data…
        </p>
      )}

      {error && !isLoading && (
        <div className="py-12 text-center">
          <p role="alert" className="font-data text-sm text-alert mb-4">
            Couldn't load recall data: {error}
          </p>
          <button
            onClick={refresh}
            className="font-data text-xs px-4 py-2 rounded-sm border border-ink bg-ink text-paper hover:bg-ink-soft transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
          {filtered.map((recall) => (
            <RecallTag
              key={recall.id}
              recall={recall}
              isReviewed={reviewed.has(recall.id)}
              onToggleReviewed={toggleReviewed}
            />
          ))}
          {filtered.length === 0 && (
            <p className="font-data text-sm text-ink-soft col-span-full py-8 text-center">
              No recalls match the current filters.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
