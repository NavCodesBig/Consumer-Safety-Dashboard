import type { Recall } from '../types/recall';
import { isDistrictRelevant } from './district';

// openFDA splits recalls across three separate endpoints by product type.
// We hit all three in parallel and merge results.
const FDA_ENDPOINTS = [
  { url: 'https://api.fda.gov/drug/enforcement.json', category: 'Drugs' },
  { url: 'https://api.fda.gov/food/enforcement.json', category: 'Food' },
  { url: 'https://api.fda.gov/device/enforcement.json', category: 'Medical Devices' },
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
  recalling_firm?: string;
}

// All openFDA fields are optional in practice — records with missing dates
// or recall numbers do occur, and calling .slice() on undefined took the
// whole dashboard down. Normalize defensively.
function toIsoDate(dateStr: string | undefined): string {
  if (!dateStr || !/^\d{8}$/.test(dateStr)) return 'Unknown';
  return `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
}

export async function fetchFdaRecalls(limit = 20): Promise<Recall[]> {
  const settled = await Promise.allSettled(
    FDA_ENDPOINTS.map(async (endpoint) => {
      const res = await fetch(`${endpoint.url}?limit=${limit}&sort=recall_initiation_date:desc`);
      // openFDA returns 404 when a query has zero results — that's an empty
      // category, not a failure.
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`${endpoint.category} endpoint returned ${res.status}`);
      const data = await res.json();
      const results: FdaResult[] = Array.isArray(data.results) ? data.results : [];

      return results.map((r, i): Recall => {
        const states = r.state ? [r.state] : [];
        const searchText = `${r.product_description ?? ''} ${r.reason_for_recall ?? ''} ${r.recalling_firm ?? ''}`;
        return {
          id: `fda-${r.recall_number ?? `${endpoint.category}-${i}`}`,
          source: 'FDA',
          title: r.product_description?.slice(0, 120).trim() || 'Untitled recall',
          description: r.reason_for_recall || 'No reason provided',
          date: toIsoDate(r.recall_initiation_date),
          category: endpoint.category,
          severity: mapClassification(r.classification ?? ''),
          states,
          isDistrictRelevant: isDistrictRelevant(searchText, states),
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
