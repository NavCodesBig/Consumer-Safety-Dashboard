import type { Recall } from '../types/recall';
import { getBackendHealth } from './backend';

interface CpscHazard {
  Name: string;
}

interface CpscResult {
  RecallID: number | string;
  RecallNumber: string;
  RecallDate: string; // ISO datetime, e.g. "2026-01-08T00:00:00"
  Title: string;
  Description: string;
  URL?: string;
  Hazards?: CpscHazard[];
  ConsumerContact?: string;
  Remedies?: { Name: string }[];
  RemedyOptions?: { Option: string }[];
  SoldAtLabel?: string;
}

// Some records carry prose in Remedies[], others only the short
// RemedyOptions[] ("Refund", "Repair") — take whichever exists.
function extractRemedy(r: CpscResult): string | undefined {
  const remedies = r.Remedies?.map((x) => x.Name).filter(Boolean) ?? [];
  const options = r.RemedyOptions?.map((x) => x.Option).filter(Boolean) ?? [];
  const text = (remedies.length ? remedies : options).join(', ');
  return text ? stripHtml(text) : undefined;
}

// CPSC doesn't give a clean severity classification like FDA does.
// Hazards[].Name is free prose, so we scan it for keywords:
// death/entrapment-type hazards => high, fire/burn/choke => medium,
// everything else => low. A judgment call worth revisiting with real data.
const HIGH_RISK = ['death', 'fatal', 'asphyxiation', 'entrapment', 'strangulation', 'suffocation', 'electrocution', 'serious injury', 'laceration', 'amputation', 'poisoning'];
const MEDIUM_RISK = ['fire', 'burn', 'choking', 'shock', 'fall', 'injury', 'ingestion', 'tip-over', 'tip over'];

function estimateSeverity(hazards: CpscHazard[] = []): 'high' | 'medium' | 'low' {
  const text = hazards.map((h) => h.Name?.toLowerCase() ?? '').join(' ');
  if (HIGH_RISK.some((k) => text.includes(k))) return 'high';
  if (MEDIUM_RISK.some((k) => text.includes(k))) return 'medium';
  return 'low';
}

// CPSC descriptions sometimes contain HTML tags/entities. We never render
// them as HTML (React escapes everything), but showing literal "<br />" to
// staff is noise — decode via a detached <textarea> (never attached to the
// DOM, so nothing can execute) after stripping tags.
function stripHtml(input: string): string {
  const withoutTags = input.replace(/<[^>]*>/g, ' ');
  const el = document.createElement('textarea');
  el.innerHTML = withoutTags.replace(/</g, '&lt;');
  return el.value.replace(/\s+/g, ' ').trim();
}

// Only link out to URLs we can verify point at CPSC — the URL field comes
// from an external API, and dropping it into an <a href> unchecked would
// let a compromised/misbehaving response inject javascript: links.
function safeCpscUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return undefined;
    const host = parsed.hostname.toLowerCase();
    if (host === 'cpsc.gov' || host.endsWith('.cpsc.gov')) return url;
    return undefined;
  } catch {
    return undefined;
  }
}

// The API reports backend failures as a 200 with a single sentinel record
// ("Error retrieving Recalls: …") instead of an error status.
function isErrorSentinel(data: CpscResult[]): boolean {
  return data.some((r) => r.RecallID === 0 && r.Title?.startsWith('Error retrieving'));
}

async function fetchCpscWindow(months: number): Promise<CpscResult[]> {
  // The API requires a date criterion (no filters => empty array), and is
  // picky about it: RecallDateEnd must be present and must not be in the
  // future, and windows much beyond ~6 months make the backend fail with
  // the in-band error record. All verified empirically — the docs say none
  // of this.
  const start = new Date();
  start.setMonth(start.getMonth() - months);
  const startParam = start.toISOString().slice(0, 10);
  const endParam = new Date().toISOString().slice(0, 10);

  const res = await fetch(
    `https://www.saferproducts.gov/RestWebServices/Recall?RecallDateStart=${startParam}&RecallDateEnd=${endParam}&format=json`
  );
  if (!res.ok) throw new Error(`CPSC API returned ${res.status}`);
  const data: CpscResult[] = await res.json();
  if (!Array.isArray(data)) throw new Error('CPSC API returned unexpected data');
  return data;
}

export async function fetchCpscRecalls(limit = 200): Promise<Recall[]> {
  const backend = await getBackendHealth();
  let data: CpscResult[];
  if (backend.available) {
    // The proxy handles the window/retry/sentinel quirks server-side and
    // serves a cached copy.
    const res = await fetch('/api/cpsc');
    if (!res.ok) throw new Error(`CPSC proxy returned ${res.status}`);
    data = await res.json();
    if (!Array.isArray(data)) throw new Error('CPSC proxy returned unexpected data');
  } else {
    data = await fetchCpscWindow(6);
    if (isErrorSentinel(data)) {
      // Backend hiccup on the wide window — retry once with a narrower one
      // before declaring the source down.
      data = await fetchCpscWindow(3);
      if (isErrorSentinel(data)) throw new Error('CPSC API reported an internal error');
    }
  }

  return data
    .filter((r) => r.RecallID != null && r.RecallDate)
    .sort((a, b) => b.RecallDate.localeCompare(a.RecallDate))
    .slice(0, limit)
    .map((r) => {
      const title = stripHtml(r.Title ?? 'Untitled recall');
      const description = stripHtml(r.Description ?? 'No description provided');
      return {
        id: `cpsc-${r.RecallID}`,
        source: 'CPSC' as const,
        title,
        description,
        date: r.RecallDate.slice(0, 10), // drop the T00:00:00 time portion
        category: 'Consumer Products',
        severity: estimateSeverity(r.Hazards),
        states: [],
        searchText: `${title} ${description} ${r.SoldAtLabel ?? ''}`,
        url: safeCpscUrl(r.URL),
        contact: r.ConsumerContact ? stripHtml(r.ConsumerContact) : undefined,
        remedy: extractRemedy(r),
      };
    });
}
