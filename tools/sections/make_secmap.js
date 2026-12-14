/* Builds the section map of every state in tools/sections/regions.json into secmap.js (CA and TX entries are kept as they are).
   regions.json (metro_regions.py): {ST: {fips, regions: [{id, name, counties: [...]}]}}; the same county lists are loaded into Supabase
   (mp.zip_region / mp.region_county, see region_sql.py) so the schools split exactly like the map. Shapes: us-atlas 3.0.1 counties-albers-10m (ISC), same frame as usmap.js.
   Run: npm i --no-save topojson-client d3-geo && node tools/sections/make_secmap.js            (add a state: python3 tools/sections/metro_regions.py --states ST, run this, then python3 tools/sections/region_sql.py for the Supabase side) */
const fs=require('fs'),P=require('path'),topo=require('topojson-client'),geo=require('d3-geo');
const root=P.join(__dirname,'..','..'),T=JSON.parse(fs.readFileSync(P.join(root,'tools/data/counties-albers-10m.json'))),R=JSON.parse(fs.readFileSync(P.join(__dirname,'regions.json')));
const path=geo.geoPath().digits(1),f=fs.readFileSync(P.join(root,'secmap.js'),'utf8'),i=f.indexOf('window.SEC_MAP='),head=f.slice(0,i);
const window={};eval(f.slice(i));const SM=window.SEC_MAP;
const inside=([x,y],rg)=>{let c=false;for(let i=0,j=rg.length-1;i<rg.length;j=i++){const [a,b]=rg[i],[e,g]=rg[j];if((b>y)!==(g>y)&&x<(e-a)*(y-b)/(g-b)+a)c=!c}return c};
for(const st in R){const ring={},{fips,regions}=R[st],gs=T.objects.counties.geometries.filter(g=>g.id.slice(0,2)===fips),o={};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  regions.forEach(r=>{const set=new Set(r.counties),mg=topo.merge(T,gs.filter(g=>set.has(g.properties.name)));if(!mg.coordinates.length)return;
    const big={type:'Polygon',coordinates:mg.coordinates.slice().sort((a,b)=>geo.geoPath().area({type:'Polygon',coordinates:b})-geo.geoPath().area({type:'Polygon',coordinates:a}))[0]};
    const c=path.centroid(big),b=path.bounds(mg);x0=Math.min(x0,b[0][0]);y0=Math.min(y0,b[0][1]);x1=Math.max(x1,b[1][0]);y1=Math.max(y1,b[1][1]);
    o[r.id]={d:path(mg),c:c.map(Math.round)};ring[r.id]=big.coordinates[0]});
  const w=x1-x0,h=y1-y0,pad=Math.max(w,h)*.06,f=+Math.min(6.4,Math.max(w,h)/22).toFixed(1);let v0=x0-pad,v1=x1+pad,u0=y0-pad,u1=y1+pad;
  /* a region too small for its name (city metros: Chicago, NYC, Detroit...) gets a tappable pill beside the state joined to it by a line (the app's 'co' callout, as CA's city sections) */
  const side={l:[],r:[]};regions.forEach(r=>{const q=o[r.id];if(!q)return;const [cx,cy]=q.c,fits=(z,x,y)=>{const lw=r.name.length*z*.7/2+z*.3;return [[x,y],[x-lw,y],[x+lw,y],[x-lw,y-z*.75],[x+lw,y-z*.75],[x,y-z*.75],[x-lw,y+z*.25],[x+lw,y+z*.25]].every(p=>inside(p,ring[r.id]))};
    /* label spot: the biggest font (down to 60%) that fits inside the region, at the point nearest its centre */
    const rb=ring[r.id].reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[1e9,1e9,-1e9,-1e9]),st=Math.max(rb[2]-rb[0],rb[3]-rb[1])/40;
    let best=null;for(const m of [1,.85,.7,.6]){const z=+(f*m).toFixed(1);for(let x=rb[0];x<=rb[2];x+=st)for(let y=rb[1];y<=rb[3];y+=st)if(fits(z,x,y)){const d=(x-cx)**2+(y-cy)**2;if(!best||d<best.d)best={z,x,y,d}}if(best)break}
    if(best){q.c=[Math.round(best.x),Math.round(best.y+best.z*.25)];if(best.z<f)q.f=best.z}else side[cx>(x0+x1)/2?'r':'l'].push(r)});
  for(const k of ['l','r']){let last=-1e9;side[k].sort((a,b)=>o[a.id].c[1]-o[b.id].c[1]).forEach(r=>{const q=o[r.id],pw=Math.round(r.name.length*4.8+14),y=Math.round(Math.max(q.c[1],last+18));last=y;
    q.co=k==='r'?[Math.round(x1+8+pw),y]:[Math.round(x0-8),y];v0=Math.min(v0,q.co[0]-pw-3);v1=Math.max(v1,q.co[0]+3);u0=Math.min(u0,y-11);u1=Math.max(u1,y+11)})}
  o._v=[v0,u0,v1-v0,u1-u0].map(v=>Math.round(v));o._f=f;SM[st]=o}
fs.writeFileSync(P.join(root,'secmap.js'),head+'window.SEC_MAP='+JSON.stringify(SM)+';\n');
console.log('secmap.js:',Object.keys(SM).join(' '));
