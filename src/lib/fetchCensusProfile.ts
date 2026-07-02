import type { DistrictConfig } from './district';
import { districtGeoId } from './censusGeo';

// Census Reporter (censusreporter.org) republishes ACS data with an open,
// keyless, CORS-enabled API — the Census Bureau's own API now requires a
// registered key for every request. Only the latest release is hosted.
const TABLES = 'B01003,B01002,B19013,B25077,B23025,B15003,B17001,B19001,B03002';

export interface DistributionRow {
  label: string;
  pct: number; // 0..100
}

export interface CensusProfile {
  geoName: string;
  releaseName: string;
  population: number;
  medianAge: number;
  medianIncome: number;
  medianHomeValue: number | null;
  unemploymentRate: number; // %
  bachelorsRate: number; // %
  povertyRate: number; // %
  incomeDist: DistributionRow[];
  raceComp: DistributionRow[];
}

type Estimates = Record<string, number | null>;

function pct(part: number, whole: number): number {
  return whole > 0 ? (part / whole) * 100 : 0;
}

function sum(est: Estimates, ids: string[]): number {
  return ids.reduce((acc, id) => acc + (est[id] ?? 0), 0);
}

export async function fetchCensusProfile(config: DistrictConfig): Promise<CensusProfile> {
  const geoId = districtGeoId(config);
  const res = await fetch(
    `https://api.censusreporter.org/1.0/data/show/latest?table_ids=${TABLES}&geo_ids=${geoId}`
  );
  if (!res.ok) throw new Error(`Census API returned ${res.status}`);
  const data = await res.json();
  const geo = data?.data?.[geoId];
  if (!geo) throw new Error('No census data available for this district');

  const est = (table: string): Estimates => geo[table]?.estimate ?? {};

  const b19001 = est('B19001'); // household income brackets
  const households = b19001['B19001001'] ?? 0;
  const incomeDist: DistributionRow[] = [
    { label: '<$25k', pct: pct(sum(b19001, ['B19001002', 'B19001003', 'B19001004', 'B19001005']), households) },
    { label: '$25–50k', pct: pct(sum(b19001, ['B19001006', 'B19001007', 'B19001008', 'B19001009', 'B19001010']), households) },
    { label: '$50–75k', pct: pct(sum(b19001, ['B19001011', 'B19001012']), households) },
    { label: '$75–100k', pct: pct(b19001['B19001013'] ?? 0, households) },
    { label: '$100–150k', pct: pct(sum(b19001, ['B19001014', 'B19001015']), households) },
    { label: '$150–200k', pct: pct(b19001['B19001016'] ?? 0, households) },
    { label: '$200k+', pct: pct(b19001['B19001017'] ?? 0, households) },
  ];

  const b03002 = est('B03002'); // race/ethnicity
  const totalPop = b03002['B03002001'] ?? 0;
  const white = b03002['B03002003'] ?? 0;
  const black = b03002['B03002004'] ?? 0;
  const asian = b03002['B03002006'] ?? 0;
  const hispanic = b03002['B03002012'] ?? 0;
  const other = Math.max(0, totalPop - white - black - asian - hispanic);
  const raceComp: DistributionRow[] = [
    { label: 'White (non-Hispanic)', pct: pct(white, totalPop) },
    { label: 'Hispanic or Latino', pct: pct(hispanic, totalPop) },
    { label: 'Black (non-Hispanic)', pct: pct(black, totalPop) },
    { label: 'Asian (non-Hispanic)', pct: pct(asian, totalPop) },
    { label: 'Other / two or more', pct: pct(other, totalPop) },
  ].sort((a, b) => b.pct - a.pct);

  const b23025 = est('B23025');
  const b15003 = est('B15003');
  const b17001 = est('B17001');

  return {
    geoName: data?.geography?.[geoId]?.name ?? geoId,
    releaseName: data?.release?.name ?? 'ACS',
    population: est('B01003')['B01003001'] ?? 0,
    medianAge: est('B01002')['B01002001'] ?? 0,
    medianIncome: est('B19013')['B19013001'] ?? 0,
    medianHomeValue: est('B25077')['B25077001'] ?? null,
    unemploymentRate: pct(b23025['B23025005'] ?? 0, b23025['B23025003'] ?? 0),
    bachelorsRate: pct(
      sum(b15003, ['B15003022', 'B15003023', 'B15003024', 'B15003025']),
      b15003['B15003001'] ?? 0
    ),
    povertyRate: pct(b17001['B17001002'] ?? 0, b17001['B17001001'] ?? 0),
    incomeDist,
    raceComp,
  };
}
