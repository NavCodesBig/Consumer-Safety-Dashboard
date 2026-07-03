// Both openFDA and CPSC return recalls in totally different shapes.
// Rather than making every component understand two data formats,
// we normalize both into this one shape at the fetch boundary.
// This is a common pattern: keep messy external data shapes OUT of your UI layer.

export type RecallSource = 'FDA' | 'CPSC';

export type Severity = 'high' | 'medium' | 'low';

export interface Recall {
  id: string;
  source: RecallSource;
  title: string;
  description: string;
  date: string; // ISO date string
  category: string; // e.g. "Drugs", "Food", "Consumer Products"
  severity: Severity;
  states: string[]; // states affected, if known
  searchText: string; // combined text used for district-relevance matching
  url?: string;
  firm?: string; // recalling firm (FDA)
  zip?: string; // recalling firm zip (FDA)
  distribution?: string; // distribution pattern (FDA)
  contact?: string; // consumer contact info (CPSC)
  remedy?: string; // remedy description (CPSC)
}
