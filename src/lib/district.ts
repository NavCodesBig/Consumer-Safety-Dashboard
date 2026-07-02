// Neither FDA nor CPSC tags recalls by congressional district, so relevance
// is approximated two ways:
//   1. the recall's affected state matches the configured district's state
//      (FDA provides a recalling-firm state; CPSC doesn't), or
//   2. the recall text mentions one of the district's configured cities/towns.
// City lists are staff-maintained per district — no national city-to-district
// dataset ships with the app. It's a heuristic, flagged as such in the UI.

export interface DistrictConfig {
  state: string; // USPS abbreviation, e.g. "IL"
  district: number; // 1-based seat number; 1 for at-large/delegate seats
  cities: string[]; // lowercase place names/keywords staff maintain
}

// House seats per state (2020-census apportionment), plus DC and the
// territories with non-voting delegates — their staff triage recalls too.
export const STATE_SEATS: Record<string, { name: string; seats: number }> = {
  AL: { name: 'Alabama', seats: 7 },
  AK: { name: 'Alaska', seats: 1 },
  AZ: { name: 'Arizona', seats: 9 },
  AR: { name: 'Arkansas', seats: 4 },
  CA: { name: 'California', seats: 52 },
  CO: { name: 'Colorado', seats: 8 },
  CT: { name: 'Connecticut', seats: 5 },
  DE: { name: 'Delaware', seats: 1 },
  FL: { name: 'Florida', seats: 28 },
  GA: { name: 'Georgia', seats: 14 },
  HI: { name: 'Hawaii', seats: 2 },
  ID: { name: 'Idaho', seats: 2 },
  IL: { name: 'Illinois', seats: 17 },
  IN: { name: 'Indiana', seats: 9 },
  IA: { name: 'Iowa', seats: 4 },
  KS: { name: 'Kansas', seats: 4 },
  KY: { name: 'Kentucky', seats: 6 },
  LA: { name: 'Louisiana', seats: 6 },
  ME: { name: 'Maine', seats: 2 },
  MD: { name: 'Maryland', seats: 8 },
  MA: { name: 'Massachusetts', seats: 9 },
  MI: { name: 'Michigan', seats: 13 },
  MN: { name: 'Minnesota', seats: 8 },
  MS: { name: 'Mississippi', seats: 4 },
  MO: { name: 'Missouri', seats: 8 },
  MT: { name: 'Montana', seats: 2 },
  NE: { name: 'Nebraska', seats: 3 },
  NV: { name: 'Nevada', seats: 4 },
  NH: { name: 'New Hampshire', seats: 2 },
  NJ: { name: 'New Jersey', seats: 12 },
  NM: { name: 'New Mexico', seats: 3 },
  NY: { name: 'New York', seats: 26 },
  NC: { name: 'North Carolina', seats: 14 },
  ND: { name: 'North Dakota', seats: 1 },
  OH: { name: 'Ohio', seats: 15 },
  OK: { name: 'Oklahoma', seats: 5 },
  OR: { name: 'Oregon', seats: 6 },
  PA: { name: 'Pennsylvania', seats: 17 },
  RI: { name: 'Rhode Island', seats: 2 },
  SC: { name: 'South Carolina', seats: 7 },
  SD: { name: 'South Dakota', seats: 1 },
  TN: { name: 'Tennessee', seats: 9 },
  TX: { name: 'Texas', seats: 38 },
  UT: { name: 'Utah', seats: 4 },
  VT: { name: 'Vermont', seats: 1 },
  VA: { name: 'Virginia', seats: 11 },
  WA: { name: 'Washington', seats: 10 },
  WI: { name: 'Wisconsin', seats: 8 },
  WV: { name: 'West Virginia', seats: 2 },
  WY: { name: 'Wyoming', seats: 1 },
  DC: { name: 'District of Columbia', seats: 1 },
  PR: { name: 'Puerto Rico', seats: 1 },
  GU: { name: 'Guam', seats: 1 },
  VI: { name: 'U.S. Virgin Islands', seats: 1 },
  AS: { name: 'American Samoa', seats: 1 },
  MP: { name: 'Northern Mariana Islands', seats: 1 },
};

// Starter city list for IL-8 (the district this tool was built for) so the
// default install matches its original behavior. Other districts start with
// an empty list that staff fill in via the settings panel.
export const STARTER_CITIES: Record<string, string[]> = {
  'IL-8': [
    'schaumburg',
    'hoffman estates',
    'elgin',
    'streamwood',
    'hanover park',
    'bartlett',
    'roselle',
    'bloomingdale',
    'palatine',
    'carol stream',
    'norwood park',
    'edison park',
    'itasca',
    'wood dale',
    'addison',
  ],
};

export const DEFAULT_DISTRICT: DistrictConfig = {
  state: 'IL',
  district: 8,
  cities: STARTER_CITIES['IL-8'],
};

/** "IL-8", or "AK-At-Large" for single-seat states/territories. */
export function districtLabel(config: DistrictConfig): string {
  const seats = STATE_SEATS[config.state]?.seats ?? 1;
  return seats === 1 ? `${config.state}-At-Large` : `${config.state}-${config.district}`;
}

export function isDistrictRelevant(
  text: string,
  states: string[],
  config: DistrictConfig
): boolean {
  const lower = text.toLowerCase();
  const mentionsCity = config.cities.some((city) => city && lower.includes(city));
  const mentionsState = states.some((s) => s.toUpperCase() === config.state);
  return mentionsCity || mentionsState;
}

/** Parse "TX-38" / "ak-at-large" style labels; null if invalid. */
export function parseDistrictLabel(label: string): { state: string; district: number } | null {
  const m = label.trim().toUpperCase().match(/^([A-Z]{2})-(AT-LARGE|\d{1,2})$/);
  if (!m) return null;
  const info = STATE_SEATS[m[1]];
  if (!info) return null;
  const district = m[2] === 'AT-LARGE' ? 1 : parseInt(m[2], 10);
  if (district < 1 || district > info.seats) return null;
  return { state: m[1], district };
}
