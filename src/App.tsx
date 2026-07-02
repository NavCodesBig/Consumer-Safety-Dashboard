import { useMemo, useState } from 'react';
import { useRecalls } from './lib/useRecalls';
import { RecallTag } from './components/RecallTag';
import { FilterBar } from './components/FilterBar';

function App() {
  const { recalls, isLoading, error } = useRecalls();
  const [activeCategory, setActiveCategory] = useState('All');
  const [districtOnly, setDistrictOnly] = useState(false);

  // Derive the category list FROM the data rather than hardcoding it —
  // if FDA/CPSC add a new category tomorrow, this just works.
  const categories = useMemo(() => {
    const unique = new Set(recalls.map((r) => r.category));
    return ['All', ...Array.from(unique).sort()];
  }, [recalls]);

  // useMemo caches this computation so it only re-runs when its
  // dependencies (recalls, activeCategory, districtOnly) actually change —
  // not on every render. For a list this size it's not strictly necessary,
  // but it's the right habit for anything that filters/sorts real data.
  const filtered = useMemo(() => {
    return recalls.filter((r) => {
      if (activeCategory !== 'All' && r.category !== activeCategory) return false;
      if (districtOnly && !r.isDistrictRelevant) return false;
      return true;
    });
  }, [recalls, activeCategory, districtOnly]);

  const districtCount = recalls.filter((r) => r.isDistrictRelevant).length;

  return (
    <div className="min-h-screen bg-paper px-6 py-8 max-w-5xl mx-auto">
      <header className="mb-6 border-b-2 border-ink pb-4">
        <p className="font-data text-xs text-ink-soft tracking-widest uppercase mb-1">
          IL-8 Constituent Services · Safety Monitor
        </p>
        <h1 className="font-display text-4xl font-bold text-ink leading-none">
          Consumer Safety Dashboard
        </h1>
        <p className="text-sm text-ink-soft mt-2">
          Live FDA and CPSC recall data, filtered for relevance to Illinois's 8th District.
        </p>
      </header>

      {!isLoading && !error && (
        <div className="flex gap-6 mb-2 font-data text-xs text-ink-soft">
          <span>{recalls.length} total recalls tracked</span>
          <span>{districtCount} flagged as IL-8 relevant</span>
        </div>
      )}

      <FilterBar
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        districtOnly={districtOnly}
        onDistrictOnlyChange={setDistrictOnly}
      />

      {isLoading && (
        <p className="font-data text-sm text-ink-soft py-12 text-center">Loading recall data…</p>
      )}

      {error && (
        <p className="font-data text-sm text-alert py-12 text-center">
          Couldn't load recall data: {error}
        </p>
      )}

      {!isLoading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
          {filtered.map((recall) => (
            <RecallTag key={recall.id} recall={recall} />
          ))}
          {filtered.length === 0 && (
            <p className="font-data text-sm text-ink-soft col-span-2 py-8 text-center">
              No recalls match the current filters.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
