import type { Recall } from '../types/recall';
import { getBackendHealth } from './backend';

// openFDA splits recalls across three separate endpoints by product type.
// We hit all three in parallel and merge results. When the Pages Functions
// backend is present its cached proxy is used instead of api.fda.gov.
const FDA_ENDPOINTS = [
  { kind: 'drug', category: 'Drugs' },
  { kind: 'food', category: 'Food' },
  { kind: 'device', category: 'Medical Devices' },
];

// openFDA's "classification" field is Class I/II/III — Class I means
// "reasonable probability of serious harm," which maps cleanly to our
// severity scale.
function mapClassification(classification: string): 'high' | 'medium' | 'low' {
  if (classification === 'Class I') return 'high';
  if (classification === 'Class II') return 'medium';
  return 'low';
}

interface FdaResult {
  recall_number?: string;
  reason_for_recall?: string;
  product_description?: string;
  recall_initiation_date?: string; // format: YYYYMMDD
  classification?: string;
  state?: string;
  city?: string;
  postal_code?: string;
  recalling_firm?: string;
  distribution_pattern?: string;
}

// All openFDA fields are optional in practice — records with missing dates
// or recall numbers do occur, and calling .slice() on undefined took the
// whole dashboard down. Normalize defensively.
function toIsoDate(dateStr: string | undefined): string {
  if (!dateStr || !/^\d{8}$/.test(dateStr)) return 'Unknown';
  return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
}

export async function fetchFdaRecalls(limit = 100): Promise<Recall[]> {
  const backend = await getBackendHealth();
  const settled = await Promise.allSettled(
    FDA_ENDPOINTS.map(async (endpoint) => {
      const url = backend.available
        ? `/api/fda/${endpoint.kind}?limit=${limit}`
        : `https://api.fda.gov/${endpoint.kind}/enforcement.json?limit=${limit}&sort=recall_initiation_date:desc`;
      const res = await fetch(url);
      // openFDA returns 404 when a query has zero results — that's an empty
      // category, not a failure.
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`${endpoint.category} endpoint returned ${res.status}`);
      const data = await res.json();
      const results: FdaResult[] = Array.isArray(data.results) ? data.results : [];

      return results.map((r, i): Recall => {
        const states = r.state ? [r.state] : [];
        // distribution_pattern often names states/cities the product reached
        // ("Distributed in IL, WI and via mail order") — prime material for
        // district matching even when the firm is out of state.
        const searchText = `${r.product_description ?? ''} ${r.reason_for_recall ?? ''} ${r.recalling_firm ?? ''} ${r.city ?? ''} ${r.distribution_pattern ?? ''}`;
        return {
          id: `fda-${r.recall_number ?? `${endpoint.category}-${i}`}`,
          source: 'FDA',
          title: r.product_description?.slice(0, 120).trim() || 'Untitled recall',
          description: r.reason_for_recall || 'No reason provided',
          date: toIsoDate(r.recall_initiation_date),
          category: endpoint.category,
          severity: mapClassification(r.classification ?? ''),
          states,
          searchText,
          firm: r.recalling_firm,
          zip: r.postal_code?.slice(0, 5),
          distribution: r.distribution_pattern,
        };
      });
    })
  );

  const failures = settled.filter((s) => s.status === 'rejected');
  if (failures.length === FDA_ENDPOINTS.length) {
    throw new Error('All FDA endpoints failed');
  }

  // Enforcement reports can repeat a recall_number across product entries —
  // keep the first occurrence so React keys stay unique.
  const seen = new Set<string>();
  const merged: Recall[] = [];
  for (const s of settled) {
    if (s.status !== 'fulfilled') continue;
    for (const recall of s.value) {
      if (seen.has(recall.id)) continue;
      seen.add(recall.id);
      merged.push(recall);
    }
  }
  return merged;
}
