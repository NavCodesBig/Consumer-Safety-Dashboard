import type { Recall } from '../types/recall';
import { isDistrictRelevant } from './district';

// openFDA splits recalls across three separate endpoints by product type.
// We hit all three and merge results — this is why the function returns
// a Promise<Recall[]> rather than something simpler: we're combining
// three async calls into one.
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
  recall_number: string;
  reason_for_recall: string;
  product_description: string;
  recall_initiation_date: string; // format: YYYYMMDD
  classification: string;
  state: string;
  recalling_firm?: string;
}

export async function fetchFdaRecalls(limit = 20): Promise<Recall[]> {
  const allResults: Recall[] = [];

  for (const endpoint of FDA_ENDPOINTS) {
    try {
      const res = await fetch(`${endpoint.url}?limit=${limit}&sort=recall_initiation_date:desc`);
      if (!res.ok) continue; // openFDA returns 404 if zero results — not a fatal error
      const data = await res.json();
      const results: FdaResult[] = data.results ?? [];

      for (const r of results) {
        const dateStr = r.recall_initiation_date;
        const isoDate = `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`;
        const states = r.state ? [r.state] : [];
        const searchText = `${r.product_description} ${r.reason_for_recall} ${r.recalling_firm ?? ''}`;

        allResults.push({
          id: `fda-${r.recall_number}`,
          source: 'FDA',
          title: r.product_description?.slice(0, 120) ?? 'Untitled recall',
          description: r.reason_for_recall ?? 'No reason provided',
          date: isoDate,
          category: endpoint.category,
          severity: mapClassification(r.classification),
          states,
          isDistrictRelevant: isDistrictRelevant(searchText, states),
        });
      }
    } catch (err) {
      // We don't want one failed endpoint (e.g. network hiccup) to break
      // the whole dashboard — log and continue with what we have.
      console.error(`Failed to fetch ${endpoint.category} recalls:`, err);
    }
  }

  return allResults;
}
