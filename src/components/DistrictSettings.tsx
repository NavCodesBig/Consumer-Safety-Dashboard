import { STATE_SEATS, districtLabel, type DistrictConfig } from '../lib/district';

interface DistrictSettingsProps {
  config: DistrictConfig;
  cities: string[];
  onChange: (next: DistrictConfig) => void;
  onClose: () => void;
}

export function DistrictSettings({ config, cities, onChange, onClose }: DistrictSettingsProps) {
  const seats = STATE_SEATS[config.state].seats;

  return (
    <section
      aria-label="District settings"
      className="bg-paper border border-line border-t-4 border-t-primary p-4 mb-4"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h2 className="font-bold text-ink">District settings</h2>
        <button
          onClick={onClose}
          className="text-sm text-primary underline underline-offset-2 hover:text-primary-dark"
        >
          Close
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label htmlFor="state-select" className="block text-sm font-semibold text-ink mb-1">
              State or territory
            </label>
            <select
              id="state-select"
              value={config.state}
              onChange={(e) => onChange({ state: e.target.value, district: 1 })}
              className="text-sm px-2 py-2 border border-ink-soft bg-paper text-ink w-full"
            >
              {Object.entries(STATE_SEATS).map(([abbr, info]) => (
                <option key={abbr} value={abbr}>
                  {info.name} ({abbr})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="district-select" className="block text-sm font-semibold text-ink mb-1">
              Congressional district
            </label>
            <select
              id="district-select"
              value={config.district}
              onChange={(e) => onChange({ state: config.state, district: parseInt(e.target.value, 10) })}
              disabled={seats === 1}
              className="text-sm px-2 py-2 border border-ink-soft bg-paper text-ink w-full disabled:bg-canvas disabled:text-ink-soft"
            >
              {Array.from({ length: seats }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {seats === 1 ? 'At-Large' : `District ${n}`}
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs text-ink-soft leading-snug">
            Recalls are flagged when their affected state matches, or when their text
            mentions a place in the district. Share this view with the{' '}
            <span className="font-data">?district={districtLabel(config)}</span> link.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-ink mb-1">
            District places ({cities.length})
          </h3>
          <p className="text-xs text-ink-soft mb-2">
            Cities, towns, and communities in {districtLabel(config)}, loaded automatically
            from U.S. Census Bureau congressional-district data.
          </p>
          <div className="text-xs text-ink-soft font-data border border-line bg-canvas p-2 max-h-36 overflow-y-auto leading-relaxed">
            {cities.length > 0 ? cities.join(' · ') : 'Loading place data…'}
          </div>
        </div>
      </div>
    </section>
  );
}
