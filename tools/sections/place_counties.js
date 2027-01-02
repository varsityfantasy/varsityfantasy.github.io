/* Adds the county of every school city that tools/data/city_county.json does not know, from the US Census Gazetteer (owner Jan 2:
   schools must land in the group of their real city; no guessing). Runs on GitHub (census.gov), before split_metros.py.
     node tools/sections/place_counties.js <places.txt> <cousubs.txt> ST [ST ...]
   places.txt  = 2023_Gaz_place_national.txt  (cities, towns, villages, CDPs: name and centre point)  -> the county the point is in
   cousubs.txt = 2023_Gaz_cousubs_national.txt (townships, boroughs: the GEOID starts with the county's FIPS)
   A city matches a place or township of the same name in the same state (suffixes like 'city', 'township', 'CDP' dropped, 'Saint' =
   'St.'). A name that matches places in two different counties is not used. Before anything is added the same lookup is run on the
   cities the file already knows: if it agrees with fewer than 90 of 100 of them, nothing is written. Cities still unknown are listed.
   Needs: npm i --no-save topojson-client (the atlas is us-atlas 3 counties-albers-10m, drawn with geoAlbersUsa scale 1300).
*/
const fs = require('fs'), P = require('path'), topo = require('topojson-client'), geo = require('d3-geo');
const root = P.join(__dirname, '..', '..');
const [placesF, cousubF, ...states] = process.argv.slice(2);
const T = JSON.parse(fs.readFileSync(P.join(root, 'tools/data/counties-albers-10m.json')));
const CJ = P.join(root, 'tools/data/city_county.json'), CC = JSON.parse(fs.readFileSync(CJ));
const FIPS = {AL:'01',AZ:'04',FL:'12',GA:'13',IL:'17',LA:'22',MI:'26',NC:'37',NV:'32',NY:'36',OH:'39',OK:'40',PA:'42',TN:'47',TX:'48',UT:'49'};
const proj = geo.geoAlbersUsa().scale(1300).translate([487.5, 305]);
// the same city key regions_lib.norm makes, plus a looser form for matching Census names
const norm = c => (c || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\bste?\b/g, 'saint').replace(/\bmt\b/g, 'mount').replace(/\bft\b/g, 'fort').replace(/\s+/g, ' ').trim();
const key = c => norm(c).replace(/\b(city|town|township|twp|village|borough|cdp|charter|municipality|plantation)\b/g, '').replace(/\s+/g, '').trim();   // no spaces: 'LaGrange' = 'La Grange', 'DeWitt' = 'De Witt'
const normPy = c => {   // regions_lib.norm exactly: the key city_county.json is read with
  c = (c || '').toLowerCase().trim();
  c = c.replace(/^(st|ste)\.? /, (m, g) => g === 'st' ? 'saint ' : 'sainte ').replace(/ (st|ste)\.? /g, ' saint ');
  c = c.replace(/'/g, '').replace(/\./g, '').replace(/-/g, ' ').replace(/ft /g, 'fort ').replace(/mt /g, 'mount ');
  return c.replace(/\s+/g, ' ');
};
const counties = {};   // fips -> {name, rings}
for (const g of T.objects.counties.geometries) {
  const f = topo.feature(T, g), polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const xs = polys.flatMap(pl => pl[0].map(q => q[0])), ys = polys.flatMap(pl => pl[0].map(q => q[1]));
  counties[g.id] = {name: g.properties.name, polys, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]};
}
const inRing = ([x, y], rg) => { let c = false; for (let i = 0, j = rg.length - 1; i < rg.length; j = i++) { const [a, b] = rg[i], [e, f] = rg[j]; if ((b > y) !== (f > y) && x < (e - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const countyAt = (st, lat, lon) => {
  const p = proj([lon, lat]); if (!p) return null;
  for (const [id, c] of Object.entries(counties)) if (id.slice(0, 2) === FIPS[st] && p[0] >= c.box[0] && p[0] <= c.box[2] && p[1] >= c.box[1] && p[1] <= c.box[3] && c.polys.some(pl => inRing(p, pl[0]) && !pl.slice(1).some(h => inRing(p, h)))) return c.name;
  return null;
};
const rows = f => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('\t').map(s => s.trim()));
const found = {}, town = {};   // st -> key -> Set(county): places (cities, villages, CDPs), townships and boroughs
const add = (m, st, k, c) => { if (!k || !c) return; ((m[st] = m[st] || {})[k] = m[st][k] || new Set()).add(c); };
const [ph, ...pr] = rows(placesF), pi = n => ph.indexOf(n);
for (const r of pr) { const st = r[pi('USPS')]; if (!FIPS[st]) continue; add(found, st, key(r[pi('NAME')]), countyAt(st, +r[pi('INTPTLAT')], +r[pi('INTPTLONG')])); }
const [ch, ...cr] = rows(cousubF), ci = n => ch.indexOf(n);
for (const r of cr) { const st = r[ci('USPS')]; if (!FIPS[st]) continue; const c = counties[r[ci('GEOID')].slice(0, 5)]; if (c) add(town, st, key(r[ci('NAME')]), c.name); }
// a place wins over a township of the same name (Ohio has a McArthur village in Vinton County and a McArthur township in Logan)
const look = (st, city) => { const s = (found[st] || {})[key(city)] || (town[st] || {})[key(city)]; return s && s.size === 1 ? [...s][0] : null; };
// school cities the Census can't match: misspellings, neighbourhoods and unincorporated places, each checked by hand (Jan 2)
const FIX = {FL: {'for walton beach': 'Okaloosa', 'fort walton': 'Okaloosa', zephryhills: 'Pasco', bratt: 'Escambia', harmony: 'Osceola',
                  viera: 'Brevard', 'weeki wachee': 'Hernando'},
             GA: {luella: 'Henry', mcrae: 'Telfair'}, IL: {summit: 'Cook'}, MI: {'sault saint marie': 'Chippewa'},
             NC: {'outer banks': 'Dare', guilford: 'Guilford'}, NV: {'n las vegas': 'Clark'},
             NY: {clintonville: 'Clinton', riverdale: 'Bronx'},
             OH: {'kings mill': 'Warren', 'liberty township': 'Butler', reading: 'Hamilton', warrensville: 'Cuyahoga', 'north eaton': 'Lorain',
                  'hunting valley': 'Cuyahoga', sciotoville: 'Scioto'},
             PA: {wingate: 'Centre', erdenheim: 'Montgomery', strafford: 'Chester', sellerville: 'Bucks', 'cranberry township': 'Butler',
                  'covington township': 'Lackawanna'},
             TX: {'lago vista': 'Travis', brock: 'Parker', sugarland: 'Fort Bend', 'el maton': 'Matagorda', 'mount belvieu': 'Chambers',
                  southland: 'Garza', 'leveretts chapel': 'Rusk'},
             UT: {'west herriman': 'Salt Lake', taylor: 'Weber', eskdale: 'Millard'}};
// check against what the file already knows
let agree = 0, tried = 0;
for (const st of states) for (const [city, county] of Object.entries(CC[st] || {})) { const c = look(st, city); if (c) { tried++; agree += c === county; } }
console.log(`check on known cities: ${agree} of ${tried} agree (${tried ? Math.round(100 * agree / tried) : 0}%)`);
if (!tried || agree < 0.9 * tried) { console.log('too few agree: nothing written'); process.exit(1); }
// school cities the file does not know
const idx = JSON.parse(fs.readFileSync(P.join(root, 'data/sections/index.json'))).sections;
let added = 0; const left = [];
for (const st of states) {
  const cities = new Set();
  for (const [k, v] of Object.entries(idx)) if (v && v.state === st) { const p = P.join(root, 'data/sections', k + '.json'); if (fs.existsSync(p)) for (const s of JSON.parse(fs.readFileSync(p)).schools || []) if (s.city) cities.add(s.city); }
  for (const city of cities) {
    const k = normPy(city); if ((CC[st] || {})[k]) continue;
    const c = look(st, city) || (FIX[st] || {})[k];
    if (c) { (CC[st] = CC[st] || {})[k] = c; added++; console.log(`  ${st} ${city} -> ${c}`); } else left.push(`${st} ${city}`);
  }
}
fs.writeFileSync(CJ, JSON.stringify(CC));
console.log(`added ${added} cities; still unknown (${left.length}): ${left.join('; ')}`);
