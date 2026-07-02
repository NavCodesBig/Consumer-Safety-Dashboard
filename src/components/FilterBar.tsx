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
  districtName: string;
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
  districtName,
}: FilterBarProps) {
  return (
    <div className="bg-paper border border-line p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="recall-search" className="sr-only">
          Search recalls
        </label>
        <input
          id="recall-search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search product, firm, or reason…"
          className="text-sm px-3 py-2 border border-ink-soft bg-paper text-ink placeholder:text-ink-soft/70 w-72 max-w-full"
        />

        <label htmlFor="severity-filter" className="sr-only">
          Filter by severity
        </label>
        <select
          id="severity-filter"
          value={severity}
          onChange={(e) => onSeverityChange(e.target.value as SeverityFilter)}
          className="text-sm px-2 py-2 border border-ink-soft bg-paper text-ink"
        >
          {SEVERITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer text-sm text-ink">
            <input
              type="checkbox"
              checked={districtOnly}
              onChange={(e) => onDistrictOnlyChange(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            {districtName} relevant only
          </label>
          <label className="flex items-center gap-2 cursor-pointer text-sm text-ink">
            <input
              type="checkbox"
              checked={hideReviewed}
              onChange={(e) => onHideReviewedChange(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            Hide reviewed
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            aria-pressed={activeCategory === cat}
            className={`text-sm px-3 py-1.5 border transition-colors ${
              activeCategory === cat
                ? 'bg-primary text-white border-primary font-semibold'
                : 'bg-paper text-primary border-line hover:border-primary'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
}
