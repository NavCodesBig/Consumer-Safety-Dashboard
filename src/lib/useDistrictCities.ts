import { useEffect, useState } from 'react';
import { districtKey, type DistrictConfig } from './district';

type Dataset = Record<string, string[]>;

export interface DistrictData {
  cities: string[];
  zips: string[];
}

// The full datasets (~700 KB of Census place names + ZCTAs for all 441
// districts) are dynamically imported so they stay out of the main bundle
// and load once, on demand.
let datasetPromise: Promise<{ cities: Dataset; zips: Dataset }> | null = null;
function loadDatasets() {
  datasetPromise ??= Promise.all([
    import('../data/districtCities.json'),
    import('../data/districtZips.json'),
  ]).then(([c, z]) => ({ cities: c.default as Dataset, zips: z.default as Dataset }));
  return datasetPromise;
}

const EMPTY: DistrictData = { cities: [], zips: [] };

/**
 * Cities/towns/CDPs and zip codes lying in the configured district, from
 * bundled Census 119th-Congress relationship data. Empty while loading.
 */
export function useDistrictData(config: DistrictConfig): DistrictData {
  const [data, setData] = useState<DistrictData>(EMPTY);
  const key = districtKey(config);

  useEffect(() => {
    let cancelled = false;
    setData(EMPTY);
    loadDatasets().then((d) => {
      if (!cancelled) setData({ cities: d.cities[key] ?? [], zips: d.zips[key] ?? [] });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return data;
}
