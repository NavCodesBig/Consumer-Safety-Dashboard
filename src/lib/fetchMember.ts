import { STATE_SEATS, type DistrictConfig } from './district';

// The @unitedstates project maintains machine-readable rosters of Congress —
// public domain, keyless, CORS-enabled via GitHub Pages.
const LEGISLATORS_URL = 'https://unitedstates.github.io/congress-legislators/legislators-current.json';

interface LegislatorTerm {
  type: string;
  state: string;
  district?: number;
  party?: string;
  start: string;
  end: string;
  url?: string;
  phone?: string;
  office?: string;
}

interface Legislator {
  id: { bioguide: string };
  name: { official_full?: string; first: string; last: string };
  terms: LegislatorTerm[];
}

export interface Member {
  bioguideId: string;
  name: string;
  party: string;
  servingSince: string; // year of first House term
  termEnd: string;
  website?: string;
  phone?: string;
  photoUrl?: string;
}

let legislatorsPromise: Promise<Legislator[]> | null = null;
function loadLegislators(): Promise<Legislator[]> {
  legislatorsPromise ??= fetch(LEGISLATORS_URL).then((res) => {
    if (!res.ok) throw new Error(`Legislators dataset returned ${res.status}`);
    return res.json();
  });
  return legislatorsPromise;
}

export async function fetchMember(config: DistrictConfig): Promise<Member | null> {
  const roster = await loadLegislators();
  // At-large and delegate seats are district 0 in this dataset.
  const seats = STATE_SEATS[config.state]?.seats ?? 1;
  const wantDistrict = seats === 1 ? 0 : config.district;

  const match = roster.find((m) => {
    const t = m.terms[m.terms.length - 1];
    return t.type === 'rep' && t.state === config.state && (t.district ?? 0) === wantDistrict;
  });
  if (!match) return null;

  const current = match.terms[match.terms.length - 1];
  const firstHouseTerm = match.terms.find((t) => t.type === 'rep') ?? current;
  const bioguideId = match.id.bioguide;

  return {
    bioguideId,
    name: match.name.official_full ?? `${match.name.first} ${match.name.last}`,
    party: current.party ?? 'Unknown',
    servingSince: firstHouseTerm.start.slice(0, 4),
    termEnd: current.end.slice(0, 4),
    website: safeMemberUrl(current.url),
    phone: current.phone,
    // Bioguide IDs are one letter + six digits; validate before building a
    // URL from externally sourced data.
    photoUrl: /^[A-Z][0-9]{6}$/.test(bioguideId)
      ? `https://unitedstates.github.io/images/congress/225x275/${bioguideId}.jpg`
      : undefined,
  };
}

// Official sites are *.house.gov; don't render anything else as a link.
function safeMemberUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return undefined;
    const host = parsed.hostname.toLowerCase();
    if (host === 'house.gov' || host.endsWith('.house.gov')) return url;
    return undefined;
  } catch {
    return undefined;
  }
}
