// Constituent-facing zip lookup: which districts contain a zip, built by
// inverting the bundled district→ZCTA dataset on first use.

let zipIndexPromise: Promise<Map<string, string[]>> | null = null;

function loadZipIndex(): Promise<Map<string, string[]>> {
  zipIndexPromise ??= import('../data/districtZips.json').then((m) => {
    const data = m.default as Record<string, string[]>;
    const index = new Map<string, string[]>();
    for (const [district, zips] of Object.entries(data)) {
      for (const zip of zips) {
        const list = index.get(zip);
        if (list) list.push(district);
        else index.set(zip, [district]);
      }
    }
    return index;
  });
  return zipIndexPromise;
}

export interface ZipLookupResult {
  zip: string;
  /** District keys containing this zip, e.g. ["IL-8", "IL-9"] (ZCTAs can straddle boundaries). */
  districts: string[];
  /** USPS state abbreviations covered by those districts. */
  states: string[];
}

/** null when the zip isn't a known ZCTA. */
export async function lookupZip(zip: string): Promise<ZipLookupResult | null> {
  if (!/^\d{5}$/.test(zip)) return null;
  const index = await loadZipIndex();
  const districts = index.get(zip);
  if (!districts) return null;
  const states = [...new Set(districts.map((d) => d.split('-')[0]))];
  return { zip, districts, states };
}
