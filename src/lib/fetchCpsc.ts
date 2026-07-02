import type { Recall } from '../types/recall';
import { isDistrictRelevant } from './district';

interface CpscHazard {
  Name: string;
}

interface CpscResult {
  RecallID: string;
  RecallNumber: string;
  RecallDate: string; // ISO already
  Title: string;
  Description: string;
  URL?: string;
  Hazards?: CpscHazard[];
}

// CPSC doesn't give a clean severity classification like FDA does.
// We approximate: injury/death-related hazard keywords => high,
// fire/burn/choke => medium, everything else => low.
// This is a judgment call worth revisiting once you see real data —
// flagging it here so future-you remembers why this exists.
function estimateSeverity(hazards: CpscHazard[] = []): 'high' | 'medium' | 'low' {
  const text = hazards.map((h) => h.Name.toLowerCase()).join(' ');
  if (text.includes('death') || text.includes('laceration') || text.includes('injury')) return 'high';
  if (text.includes('fire') || text.includes('burn') || text.includes('choking')) return 'medium';
  return 'low';
}

export async function fetchCpscRecalls(limit = 20): Promise<Recall[]> {
  try {
    const res = await fetch(`https://www.saferproducts.gov/RestWebServices/Recall?RecallNumber=&format=json`);
    if (!res.ok) return [];
    const data: CpscResult[] = await res.json();

    return data.slice(0, limit).map((r) => {
      const searchText = `${r.Title} ${r.Description}`;
      return {
        id: `cpsc-${r.RecallID}`,
        source: 'CPSC' as const,
        title: r.Title,
        description: r.Description,
        date: r.RecallDate,
        category: 'Consumer Products',
        severity: estimateSeverity(r.Hazards),
        states: [],
        isDistrictRelevant: isDistrictRelevant(searchText, []),
        url: r.URL,
      };
    });
  } catch (err) {
    console.error('Failed to fetch CPSC recalls:', err);
    return [];
  }
}
