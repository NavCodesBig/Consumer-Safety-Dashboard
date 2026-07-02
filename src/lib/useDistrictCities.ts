import { useEffect, useState } from 'react';
import { districtKey, type DistrictConfig } from './district';

type CitiesDataset = Record<string, string[]>;

// The full dataset is ~400 KB of Census place names for all 441 districts —
// dynamic import keeps it out of the main bundle and loads it once.
let datasetPromise: Promise<CitiesDataset> | null = null;
function loadDataset(): Promise<CitiesDataset> {
  datasetPromise ??= import('../data/districtCities.json').then(
    (m) => m.default as CitiesDataset
  );
  return datasetPromise;
}

/**
 * Cities/towns/CDPs lying in the configured district, from the bundled
 * Census 119th-Congress relationship data. Empty while loading.
 */
export function useDistrictCities(config: DistrictConfig): string[] {
  const [cities, setCities] = useState<string[]>([]);
  const key = districtKey(config);

  useEffect(() => {
    let cancelled = false;
    loadDataset().then((data) => {
      if (!cancelled) setCities(data[key] ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return cities;
}
