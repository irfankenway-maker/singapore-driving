import {readShp,clip,osm} from './geo.mjs';import sharp from 'sharp';
// node tools/map.mjs x0 y0 x1 y1 width out
const [x0,y0,x1,y1,W,out]=process.argv.slice(2).map((v,i)=>i<5?+v:v),s=W/(x1-x0),H=Math.round((y1-y0)*s);
const X=p=>((p[0]-x0)*s).toFixed(1)+','+((y1-p[1])*s).toFixed(1),inb=g=>g.some(p=>p[0]>x0&&p[0]<x1&&p[1]>y0&&p[1]<y1);
let o='';const poly=(g,c,w,f='none')=>{if(inb(g))o+=`<polyline points="${g.map(X).join(' ')}" stroke="${c}" stroke-width="${w}" fill="${f}"/>`};
const {N,W:ways}=osm();
for(const w of ways.values())if(w.t.building){const g=w.n.map(i=>N.get(i)?.p).filter(Boolean);poly(g,'#a98',1,w.t.building=='roof'?'#eee':'#e3d3c0');if(inb(g)&&s>.7){const c=g[0];o+=`<text x="${X(c).split(',')[0]}" y="${X(c).split(',')[1]}" font-size="${8}" fill="#743">${w.t['addr:housenumber']||''}/${w.t['building:levels']||''}</text>`}}
const S=n=>readShp(`raw/lta/shp/${n}`);
for(const f of S('KerbLine/KerbLine_Sep2026/KerbLine'))for(const g of f.g)poly(g,'#333',1);
for(const f of S('CoveredLinkWay/CoveredLinkWay_Sep2026/CoveredLinkWay'))for(const g of f.g)poly(g,'#2a7',1,'#8dc');
for(const f of clip('lane'))poly(f.g,/Yellow/.test(f.p.TYP_NAM)?'#e0a800':'#59f',.7);
const seen={};for(const w of ways.values()){const t=w.t;if(!/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)/.test(t.highway||''))continue;const g=w.n.map(i=>N.get(i)?.p).filter(Boolean);poly(g,t.oneway=='yes'?'#d22':'#c0c',1);if(t.name&&inb(g)){const m=g[g.length>>1],k=t.name;if(!(seen[k]||[]).some(q=>Math.hypot(q[0]-m[0],q[1]-m[1])<260/s*1)){(seen[k]??=[]).push(m);const[a,b]=X(m).split(',');o+=`<text x="${a}" y="${b}" font-size="13" font-weight="bold" fill="#009">${k}</text>`}}}
for(const f of clip('signal'))if(inb([f.g])&&/Ground|Overhead/.test(f.p.TYP_NAM)){const[a,b]=X(f.g).split(',');o+=`<circle cx="${a}" cy="${b}" r="2.5" fill="#0a0"/>`}
for(let x=Math.ceil(x0/100)*100;x<x1;x+=100){const a=(x-x0)*s;o+=`<path d="M${a} 0V${H}" stroke="#0002"/><text x="${a}" y="10" font-size="10">${x}</text>`}
for(let y=Math.ceil(y0/100)*100;y<y1;y+=100){const a=(y1-y)*s;o+=`<path d="M0 ${a}H${W}" stroke="#0002"/><text x="0" y="${a}" font-size="10">${y}</text>`}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial"><rect width="100%" height="100%" fill="#fff"/>${o}</svg>`)).png().toFile(out);
