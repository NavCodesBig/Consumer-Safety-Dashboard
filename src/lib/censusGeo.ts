import { STATE_SEATS, type DistrictConfig } from './district';

const STATE_FIPS: Record<string, string> = {
  AL: '01', AK: '02', AZ: '04', AR: '05', CA: '06', CO: '08', CT: '09', DE: '10',
  DC: '11', FL: '12', GA: '13', HI: '15', ID: '16', IL: '17', IN: '18', IA: '19',
  KS: '20', KY: '21', LA: '22', ME: '23', MD: '24', MA: '25', MI: '26', MN: '27',
  MS: '28', MO: '29', MT: '30', NE: '31', NV: '32', NH: '33', NJ: '34', NM: '35',
  NY: '36', NC: '37', ND: '38', OH: '39', OK: '40', OR: '41', PA: '42', RI: '44',
  SC: '45', SD: '46', TN: '47', TX: '48', UT: '49', VT: '50', VA: '51', WA: '53',
  WV: '54', WI: '55', WY: '56', AS: '60', GU: '66', MP: '69', PR: '72', VI: '78',
};

// DC and the territories send non-voting delegates; the Census codes their
// seats as district 98 rather than 00 (states' at-large code).
const DELEGATE_AREAS = new Set(['DC', 'PR', 'GU', 'VI', 'AS', 'MP']);

/** Census Reporter geo ID for a congressional district, e.g. "50000US1708". */
export function districtGeoId(config: DistrictConfig): string {
  const fips = STATE_FIPS[config.state];
  const seats = STATE_SEATS[config.state]?.seats ?? 1;
  let dd: string;
  if (DELEGATE_AREAS.has(config.state)) dd = '98';
  else if (seats === 1) dd = '00';
  else dd = String(config.district).padStart(2, '0');
  return `50000US${fips}${dd}`;
}
