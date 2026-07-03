// Generates src/data/districtZips.json: ZCTA (zip) codes per congressional
// district, from the Census Bureau's 119th-Congress CD-to-ZCTA relationship
// file. Same sliver rule as gen-cities.mjs.
//
// Input: https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_zcta520_natl.txt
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

const input = process.argv[2] ?? 'tab20_cd11920_zcta520_natl.txt';
const output = process.argv[3] ?? 'src/data/districtZips.json';
const lines = fs.readFileSync(input, 'utf8').split('\n');
const out = {};
let rows = 0, slivers = 0;

for (let i = 1; i < lines.length; i++) {
  const f = lines[i].split('|');
  if (f.length < 17) continue;
  const geoidCd = f[1];
  const zcta = f[8];
  if (!zcta || !/^\d{5}$/.test(zcta)) continue;
  const abbr = FIPS[geoidCd.slice(0, 2)];
  if (!abbr) continue;
  const dist = geoidCd.slice(2);
  if (dist === 'ZZ') continue;
  const num = dist === '00' || dist === '98' ? 1 : parseInt(dist, 10);
  if (!Number.isInteger(num) || num < 1) continue;

  const zctaLand = parseInt(f[10], 10) || 0;
  const partLand = parseInt(f[15], 10) || 0;
  if (zctaLand > 0 && partLand / zctaLand < 0.02 && partLand < 2e6) { slivers++; continue; }

  rows++;
  (out[`${abbr}-${num}`] ??= new Set()).add(zcta);
}

const json = {};
for (const key of Object.keys(out).sort()) json[key] = [...out[key]].sort();
fs.writeFileSync(output, JSON.stringify(json));

const counts = Object.values(json).map((a) => a.length);
console.log('districts:', Object.keys(json).length, '| zip entries:', rows, '| slivers skipped:', slivers);
console.log('min/median/max zips per district:',
  Math.min(...counts),
  counts.sort((a, b) => a - b)[Math.floor(counts.length / 2)],
  Math.max(...counts));
console.log('bytes:', fs.statSync(output).size);
console.log('IL-8 sample:', json['IL-8']?.slice(0, 10).join(', '), `(${json['IL-8']?.length} total)`);
