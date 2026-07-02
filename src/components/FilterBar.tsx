interface FilterBarProps {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (c: string) => void;
  districtOnly: boolean;
  onDistrictOnlyChange: (v: boolean) => void;
}

export function FilterBar({
  categories,
  activeCategory,
  onCategoryChange,
  districtOnly,
  onDistrictOnlyChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-4 border-b border-line">
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => onCategoryChange(cat)}
          className={`font-data text-xs px-3 py-1.5 rounded-full border transition-colors ${
            activeCategory === cat
              ? 'bg-ink text-paper border-ink'
              : 'bg-transparent text-ink-soft border-line hover:border-ink-soft'
          }`}
        >
          {cat}
        </button>
      ))}

      <div className="ml-auto flex items-center gap-2">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={districtOnly}
            onChange={(e) => onDistrictOnlyChange(e.target.checked)}
            className="accent-alert"
          />
          <span className="font-data text-xs text-ink-soft">IL-8 relevant only</span>
        </label>
      </div>
    </div>
  );
}
