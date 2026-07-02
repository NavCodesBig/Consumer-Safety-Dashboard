// IL-8 covers Chicago's NW/W suburbs plus the 41st ward of the city.
// Neither FDA nor CPSC recall data is tagged by congressional district,
// so we approximate relevance by checking if recall text/location mentions
// known IL-8 cities. This is a heuristic, not a guarantee — worth flagging
// in the UI so staff know it's "likely relevant" not "confirmed."

export const IL8_CITIES = [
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
];

export function isDistrictRelevant(text: string, states: string[]): boolean {
  const lower = text.toLowerCase();
  const mentionsCity = IL8_CITIES.some((city) => lower.includes(city));
  const mentionsIllinois = states.some((s) => s.toUpperCase() === 'IL');
  return mentionsCity || mentionsIllinois;
}
