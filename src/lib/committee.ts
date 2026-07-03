import type { Recall } from '../types/recall';

// Topics the member's Oversight work has publicly focused on — recalls
// matching these are candidates for a press statement or letter. Edit this
// list per office; keywords are matched on word boundaries against the
// recall's combined text. The defaults track Rep. Krishnamoorthi's Economic
// and Consumer Policy subcommittee record (baby-food heavy metals reports,
// e-cigarette/vaping investigations, children's product safety).
export interface OversightTopic {
  name: string;
  keywords: string[];
}

export const OVERSIGHT_TOPICS: OversightTopic[] = [
  {
    name: 'Baby & infant products',
    keywords: ['baby food', 'baby formula', 'infant formula', 'infant', 'toddler', 'crib', 'bassinet', 'stroller', 'pacifier', 'teether', 'nursery'],
  },
  {
    name: 'Vaping & e-cigarettes',
    keywords: ['vape', 'vaping', 'e-cigarette', 'e-cig', 'e-liquid', 'nicotine'],
  },
  {
    name: 'Heavy metals',
    keywords: ['lead', 'cadmium', 'arsenic', 'mercury', 'heavy metal', 'heavy metals'],
  },
  {
    name: "Children's products",
    keywords: ['children', "children's", 'child', 'kids', 'toy', 'toys', 'youth'],
  },
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const TOPIC_MATCHERS = OVERSIGHT_TOPICS.map((t) => ({
  name: t.name,
  regex: new RegExp(`\\b(?:${t.keywords.map(escapeRegExp).join('|')})\\b`, 'i'),
}));

/** Names of oversight topics this recall touches (empty if none). */
export function matchOversightTopics(recall: Pick<Recall, 'searchText'>): string[] {
  return TOPIC_MATCHERS.filter((t) => t.regex.test(recall.searchText)).map((t) => t.name);
}
