import { useState } from 'react';
import {
  STARTER_CITIES,
  STATE_SEATS,
  districtLabel,
  type DistrictConfig,
} from '../lib/district';

interface DistrictSettingsProps {
  config: DistrictConfig;
  onChange: (next: DistrictConfig) => void;
  onClose: () => void;
}

export function DistrictSettings({ config, onChange, onClose }: DistrictSettingsProps) {
  // Edit as text so staff can paste a comma/newline-separated list freely;
  // parsed back into the config on save.
  const [citiesText, setCitiesText] = useState(config.cities.join('\n'));

  const seats = STATE_SEATS[config.state].seats;

  const setState = (state: string) => {
    const next = { state, district: 1, cities: [] as string[] };
    onChange({ ...next, cities: STARTER_CITIES[districtLabel(next)] ?? [] });
    setCitiesText((STARTER_CITIES[districtLabel(next)] ?? []).join('\n'));
  };

  const setDistrict = (district: number) => {
    const next = { state: config.state, district, cities: [] as string[] };
    onChange({ ...next, cities: STARTER_CITIES[districtLabel(next)] ?? [] });
    setCitiesText((STARTER_CITIES[districtLabel(next)] ?? []).join('\n'));
  };

  const saveCities = () => {
    const cities = citiesText
      .split(/[\n,]/)
      .map((c) => c.toLowerCase().trim())
      .filter(Boolean);
    onChange({ ...config, cities });
  };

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
              onChange={(e) => setState(e.target.value)}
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
              onChange={(e) => setDistrict(parseInt(e.target.value, 10))}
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
            mentions one of the cities listed here. Share this view with the{' '}
            <span className="font-data">?district={districtLabel(config)}</span> link.
          </p>
        </div>

        <div>
          <label htmlFor="cities-input" className="block text-sm font-semibold text-ink mb-1">
            District cities and towns ({config.cities.length})
          </label>
          <textarea
            id="cities-input"
            value={citiesText}
            onChange={(e) => setCitiesText(e.target.value)}
            onBlur={saveCities}
            rows={7}
            placeholder={'One place name per line, e.g.\nspringfield\ncherry hill'}
            className="text-sm px-3 py-2 border border-ink-soft bg-paper text-ink placeholder:text-ink-soft/70 w-full font-data"
          />
          <p className="text-xs text-ink-soft mt-1">
            One per line (or comma-separated). Saved automatically when you click away.
          </p>
        </div>
      </div>
    </section>
  );
}
