import fs from 'fs';

const FIPS = {
  '01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE',
  '11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA',
  '20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN',
  '28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM',
  '36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI',
  '45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA',
  '54':'WV','55':'WI','56':'WY','60':'AS','66':'GU','69':'MP','72':'PR','78':'VI',
};

// LSAD descriptors to strip from the end of NAMELSAD, longest first.
const SUFFIXES = [
  'consolidated government (balance)', 'metropolitan government (balance)',
  'metro government (balance)', 'unified government (balance)',
  'consolidated government', 'metropolitan government', 'metro government',
  'unified government', 'urban county', 'zona urbana', 'comunidad',
  'municipality', 'borough', 'village', 'city (balance)', 'city', 'town', 'CDP',
];

function cleanName(namelsad) {
  let n = namelsad.trim();
  for (const s of SUFFIXES) {
    if (n.toLowerCase().endsWith(' ' + s.toLowerCase())) {
      n = n.slice(0, n.length - s.length - 1).trim();
      break;
    }
  }
  // remaining parentheticals like "Butte-Silver Bow (balance)"
  n = n.replace(/\s*\(.*\)\s*$/, '').trim();
  return n.toLowerCase();
}

// Input: Census 119th-Congress CD to 2020 place relationship file, e.g.
// https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_place20_natl.txt
const input = process.argv[2] ?? 'tab20_cd11920_place20_natl.txt';
const output = process.argv[3] ?? 'src/data/districtCities.json';
const text = fs.readFileSync(input, 'utf8');
const lines = text.split('\n');
const out = {};
let skippedSliver = 0, skippedShort = 0, rows = 0;

for (let i = 1; i < lines.length; i++) {
  const f = lines[i].split('|');
  if (f.length < 17) continue;
  const geoidCd = f[1];
  const geoidPlace = f[8];
  if (!geoidPlace) continue; // district area not covered by any place
  const stateFips = geoidCd.slice(0, 2);
  const abbr = FIPS[stateFips];
  if (!abbr) continue;
  let dist = geoidCd.slice(2);
  if (dist === 'ZZ') continue; // undefined district
  let num = dist === '00' || dist === '98' ? 1 : parseInt(dist, 10);
  if (!Number.isInteger(num) || num < 1) continue;

  const placeLand = parseInt(f[10], 10) || 0;
  const partLand = parseInt(f[15], 10) || 0;
  // Drop boundary slivers, but keep small-percentage slices of big cities
  // (a 1% slice of Houston is still a real chunk of the district): pass if
  // >=2% of the place's land OR >=2 km^2 of it lies in the district.
  if (placeLand > 0 && partLand / placeLand < 0.02 && partLand < 2e6) { skippedSliver++; continue; }

  const name = cleanName(f[9]);
  if (name.length < 4) { skippedShort++; continue; }
  rows++;
  const key = `${abbr}-${num}`;
  (out[key] ??= new Set()).add(name);
}

const json = {};
for (const key of Object.keys(out).sort()) json[key] = [...out[key]].sort();

fs.writeFileSync(output, JSON.stringify(json));
const counts = Object.values(json).map((a) => a.length);
console.log('districts:', Object.keys(json).length);
console.log('total place entries:', rows, '| slivers skipped:', skippedSliver, '| short names skipped:', skippedShort);
console.log('min/median/max places per district:',
  Math.min(...counts),
  counts.sort((a, b) => a - b)[Math.floor(counts.length / 2)],
  Math.max(...counts));
console.log('bytes:', fs.statSync(output).size);
console.log('IL-8 sample:', json['IL-8']?.slice(0, 12).join(', '));
console.log('WY-1 sample:', json['WY-1']?.slice(0, 8).join(', '));
console.log('DC-1:', json['DC-1']?.join(', '));
console.log('missing keys check — TX-38:', json['TX-38']?.length, 'CA-52:', json['CA-52']?.length, 'PR-1:', json['PR-1']?.length);
