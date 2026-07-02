import type { Severity } from '../types/recall';

export type SeverityFilter = Severity | 'all';

interface FilterBarProps {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (c: string) => void;
  severity: SeverityFilter;
  onSeverityChange: (s: SeverityFilter) => void;
  search: string;
  onSearchChange: (q: string) => void;
  districtOnly: boolean;
  onDistrictOnlyChange: (v: boolean) => void;
  hideReviewed: boolean;
  onHideReviewedChange: (v: boolean) => void;
}

const SEVERITY_OPTIONS: { value: SeverityFilter; label: string }[] = [
  { value: 'all', label: 'All severities' },
  { value: 'high', label: 'High risk' },
  { value: 'medium', label: 'Moderate' },
  { value: 'low', label: 'Low risk' },
];

export function FilterBar({
  categories,
  activeCategory,
  onCategoryChange,
  severity,
  onSeverityChange,
  search,
  onSearchChange,
  districtOnly,
  onDistrictOnlyChange,
  hideReviewed,
  onHideReviewedChange,
}: FilterBarProps) {
  return (
    <div className="py-4 border-b border-line space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="recall-search" className="sr-only">
          Search recalls
        </label>
        <input
          id="recall-search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search product, firm, or reason…"
          className="font-data text-xs px-3 py-1.5 rounded-sm border border-line bg-white/60 text-ink placeholder:text-ink-soft/60 focus:outline-none focus:border-ink-soft w-64 max-w-full"
        />

        <label htmlFor="severity-filter" className="sr-only">
          Filter by severity
        </label>
        <select
          id="severity-filter"
          value={severity}
          onChange={(e) => onSeverityChange(e.target.value as SeverityFilter)}
          className="font-data text-xs px-2 py-1.5 rounded-sm border border-line bg-white/60 text-ink focus:outline-none focus:border-ink-soft"
        >
          {SEVERITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={districtOnly}
              onChange={(e) => onDistrictOnlyChange(e.target.checked)}
              className="accent-alert"
            />
            <span className="font-data text-xs text-ink-soft">IL-8 relevant only</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hideReviewed}
              onChange={(e) => onHideReviewedChange(e.target.checked)}
              className="accent-alert"
            />
            <span className="font-data text-xs text-ink-soft">Hide reviewed</span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            aria-pressed={activeCategory === cat}
            className={`font-data text-xs px-3 py-1.5 rounded-full border transition-colors ${
              activeCategory === cat
                ? 'bg-ink text-paper border-ink'
                : 'bg-transparent text-ink-soft border-line hover:border-ink-soft'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
}
