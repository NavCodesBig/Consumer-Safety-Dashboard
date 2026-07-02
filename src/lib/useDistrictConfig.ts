import { useCallback, useState } from 'react';
import {
  DEFAULT_DISTRICT,
  STARTER_CITIES,
  STATE_SEATS,
  districtLabel,
  parseDistrictLabel,
  type DistrictConfig,
} from './district';

const STORAGE_KEY = 'csd-district-config';

function sanitize(raw: unknown): DistrictConfig | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.state !== 'string' || !STATE_SEATS[o.state]) return null;
  const seats = STATE_SEATS[o.state].seats;
  const district = typeof o.district === 'number' ? o.district : NaN;
  if (!Number.isInteger(district) || district < 1 || district > seats) return null;
  const cities = Array.isArray(o.cities)
    ? o.cities.filter((c): c is string => typeof c === 'string').map((c) => c.toLowerCase().trim()).filter(Boolean)
    : [];
  return { state: o.state, district, cities };
}

function initialConfig(): DistrictConfig {
  // A ?district=XX-N URL param (shareable link) wins over saved config.
  const param = new URLSearchParams(window.location.search).get('district');
  if (param) {
    const parsed = parseDistrictLabel(param);
    if (parsed) {
      const label = districtLabel({ ...parsed, cities: [] });
      // Reuse saved cities if the saved config is for this same district.
      try {
        const saved = sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
        if (saved && saved.state === parsed.state && saved.district === parsed.district) {
          return saved;
        }
      } catch {
        // fall through to starter cities
      }
      return { ...parsed, cities: STARTER_CITIES[label] ?? [] };
    }
  }

  try {
    const saved = sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
    if (saved) return saved;
  } catch {
    // corrupted storage — fall back to default
  }
  return DEFAULT_DISTRICT;
}

export function useDistrictConfig() {
  const [config, setConfig] = useState<DistrictConfig>(initialConfig);

  const updateConfig = useCallback((next: DistrictConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage disabled — in-memory config still works this session
    }
    // Keep the URL shareable: staff can copy it and a colleague opens the
    // dashboard already pointed at the right district.
    const url = new URL(window.location.href);
    url.searchParams.set('district', districtLabel(next));
    window.history.replaceState(null, '', url);
  }, []);

  return { config, updateConfig };
}
