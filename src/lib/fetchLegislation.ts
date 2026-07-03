// congress.gov's official API (api.congress.gov) requires a free API key —
// sign up at https://api.congress.gov/sign-up/. The key is supplied by the
// user, kept in localStorage, and sent only to api.congress.gov.

export interface SponsoredBill {
  congress: number;
  type: string; // "HR", "HRES", …
  number: string;
  title: string;
  introducedDate: string; // ISO
  latestAction?: string;
  latestActionDate?: string;
  policyArea?: string;
  webUrl?: string;
}

export interface LegislationSummary {
  totalSponsored: number;
  totalCosponsored: number;
  recent: SponsoredBill[];
  byYear: { year: number; count: number }[];
}

const BILL_SLUGS: Record<string, string> = {
  HR: 'house-bill',
  S: 'senate-bill',
  HRES: 'house-resolution',
  SRES: 'senate-resolution',
  HJRES: 'house-joint-resolution',
  SJRES: 'senate-joint-resolution',
  HCONRES: 'house-concurrent-resolution',
  SCONRES: 'senate-concurrent-resolution',
};

// Build the public congress.gov link ourselves from validated numeric/enum
// parts rather than trusting a URL string out of the API response.
function billWebUrl(congress: number, type: string, number: string): string | undefined {
  const slug = BILL_SLUGS[type.toUpperCase()];
  if (!slug || !Number.isInteger(congress) || !/^\d+$/.test(number)) return undefined;
  return `https://www.congress.gov/bill/${congress}th-congress/${slug}/${number}`;
}

/**
 * How to reach congress.gov: 'proxy' goes through the app's own backend
 * (server-held key, cached); 'direct' uses a user-supplied key from the
 * browser (pure-static deployments).
 */
export type CongressAccess = { mode: 'proxy' } | { mode: 'direct'; apiKey: string };

function congressGet(access: CongressAccess, path: string, limit: number): Promise<Response> {
  if (access.mode === 'proxy') {
    return fetch(`/api/congress/${path}?limit=${limit}`);
  }
  return fetch(
    `https://api.congress.gov/v3/${path}?format=json&limit=${limit}&api_key=${encodeURIComponent(access.apiKey)}`
  );
}

export async function fetchLegislation(
  bioguideId: string,
  access: CongressAccess
): Promise<LegislationSummary> {
  if (!/^[A-Z][0-9]{6}$/.test(bioguideId)) throw new Error('Invalid member ID');

  const [sponsoredRes, cosponsoredRes] = await Promise.all([
    congressGet(access, `member/${bioguideId}/sponsored-legislation`, 250),
    congressGet(access, `member/${bioguideId}/cosponsored-legislation`, 1),
  ]);

  if (sponsoredRes.status === 403) {
    throw new Error(
      access.mode === 'proxy'
        ? "congress.gov rejected the server's API key"
        : 'API key was rejected — check it and try again'
    );
  }
  if (!sponsoredRes.ok) throw new Error(`congress.gov returned ${sponsoredRes.status}`);
  const sponsored = await sponsoredRes.json();
  const cosponsored = cosponsoredRes.ok ? await cosponsoredRes.json() : null;

  interface RawItem {
    congress?: number;
    type?: string;
    number?: number | string;
    title?: string;
    introducedDate?: string;
    latestAction?: { actionDate?: string; text?: string };
    policyArea?: { name?: string };
  }
  const items: RawItem[] = Array.isArray(sponsored.sponsoredLegislation)
    ? sponsored.sponsoredLegislation
    : [];

  // The list mixes bills and amendments; amendments have no title/type slug.
  const bills: SponsoredBill[] = items
    .filter((i) => i.title && i.type && i.introducedDate)
    .map((i) => ({
      congress: i.congress ?? 0,
      type: String(i.type),
      number: String(i.number ?? ''),
      title: i.title!,
      introducedDate: i.introducedDate!,
      latestAction: i.latestAction?.text,
      latestActionDate: i.latestAction?.actionDate,
      policyArea: i.policyArea?.name,
      webUrl: billWebUrl(i.congress ?? 0, String(i.type), String(i.number ?? '')),
    }))
    .sort((a, b) => b.introducedDate.localeCompare(a.introducedDate));

  const byYearMap = new Map<number, number>();
  for (const b of bills) {
    const year = parseInt(b.introducedDate.slice(0, 4), 10);
    byYearMap.set(year, (byYearMap.get(year) ?? 0) + 1);
  }
  const byYear = [...byYearMap.entries()]
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year - b.year);

  return {
    totalSponsored: sponsored.pagination?.count ?? bills.length,
    totalCosponsored: cosponsored?.pagination?.count ?? 0,
    recent: bills.slice(0, 8),
    byYear,
  };
}
