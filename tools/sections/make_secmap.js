/* Builds the section map of every state in tools/sections/regions.json into secmap.js (CA, TX, FL entries are kept as they are).
   regions.json: {ST: {fips, regions: [{id, name, counties: [...]}]}}; the same county lists are loaded into Supabase
   (mp.zip_region / mp.region_county, see region_sql.py) so the schools split exactly like the map. Shapes: us-atlas 3.0.1 counties-albers-10m (ISC), same frame as usmap.js.
   Run: npm i --no-save topojson-client d3-geo && node tools/sections/make_secmap.js            (add a state: add it to regions.json, run, then python3 tools/sections/region_sql.py for the Supabase side) */
const fs=require('fs'),P=require('path'),topo=require('topojson-client'),geo=require('d3-geo');
const root=P.join(__dirname,'..','..'),T=JSON.parse(fs.readFileSync(P.join(root,'tools/data/counties-albers-10m.json'))),R=JSON.parse(fs.readFileSync(P.join(__dirname,'regions.json')));
const path=geo.geoPath().digits(1),f=fs.readFileSync(P.join(root,'secmap.js'),'utf8'),i=f.indexOf('window.SEC_MAP='),head=f.slice(0,i);
const window={};eval(f.slice(i));const SM=window.SEC_MAP;
for(const st in R){const {fips,regions}=R[st],gs=T.objects.counties.geometries.filter(g=>g.id.slice(0,2)===fips),o={};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  regions.forEach(r=>{const set=new Set(r.counties),mg=topo.merge(T,gs.filter(g=>set.has(g.properties.name)));if(!mg.coordinates.length)return;
    const big={type:'Polygon',coordinates:mg.coordinates.slice().sort((a,b)=>geo.geoPath().area({type:'Polygon',coordinates:b})-geo.geoPath().area({type:'Polygon',coordinates:a}))[0]};
    const c=path.centroid(big),b=path.bounds(mg);x0=Math.min(x0,b[0][0]);y0=Math.min(y0,b[0][1]);x1=Math.max(x1,b[1][0]);y1=Math.max(y1,b[1][1]);
    o[r.id]={d:path(mg),c:c.map(Math.round)}});
  const w=x1-x0,h=y1-y0,pad=Math.max(w,h)*.06;o._v=[x0-pad,y0-pad,w+2*pad,h+2*pad].map(v=>Math.round(v));o._f=+Math.min(6.4,Math.max(w,h)/22).toFixed(1);SM[st]=o}
fs.writeFileSync(P.join(root,'secmap.js'),head+'window.SEC_MAP='+JSON.stringify(SM)+';\n');
console.log('secmap.js:',Object.keys(SM).join(' '));
