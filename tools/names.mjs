// Decides the text on street-name plates and green direction signs from the real road network.
// LTA gives the sign type and position, not the wording, so direction-sign wording is our inference.
import fs from 'node:fs';
const g=JSON.parse(fs.readFileSync('raw/geom.json')),D=Math.PI/180,short=s=>s.replace('Woodlands','Woodlands').replace('Avenue','Ave').replace('Street','St').replace('Drive','Dr');
const segs=[];for(const w of g.ways)if(w.n&&!/Expressway|Flyover/.test(w.n))for(let i=1;i<w.g.length;i++){const a=w.g[i-1],b=w.g[i];segs.push({a,b,n:w.n,o:w.o,br:(Math.atan2(b[0]-a[0],b[1]-a[1])/D+360)%360})}
const dist=(p,s)=>{const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((p[0]-s.a[0])*dx+(p[1]-s.a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-s.a[0]-t*dx,p[1]-s.a[1]-t*dy)};
const near=p=>{const m={};for(const s of segs){const q=dist(p,s);if(q<34&&(!m[s.n]||q<m[s.n].q))m[s.n]={q,s}}return Object.entries(m).sort((a,b)=>a[1].q-b[1].q)};
const ax=(a,b)=>{const d=Math.abs((a-b)%180);return Math.min(d,180-d)};
const streets=new Set,dirs=new Set;let done=0;
for(const s of g.signs){
  if(/^600/.test(s.c)){// a street plate runs along the road it names, so readers travel across it
    const c=near(s.p).filter(([n,v])=>ax(v.s.br,s.b)>50);const n=(c[0]||near(s.p)[0]);if(n){s.t='st:'+short(n[0]);streets.add(short(n[0]));done++}}
  if(['3035','3224','3036'].includes(s.c)){// what lies left, ahead and right at the next junction
    const fx=Math.sin(s.b*D),fy=Math.cos(s.b*D),here=near(s.p)[0]?.[0];let best={};
    for(const q of segs){const m=[(q.a[0]+q.b[0])/2-s.p[0],(q.a[1]+q.b[1])/2-s.p[1]],al=m[0]*fx+m[1]*fy,la=m[0]*fy-m[1]*fx;if(al<8||al>190||Math.abs(la)>75||Math.abs(la)<16||q.n===here)continue;
      const flow=q.o?((q.br-s.b+540)%360)-180:(la>0?90:-90),side=la>0?'>':'<';if(q.o&&Math.sign(flow)!==Math.sign(la))continue;if(Math.abs(Math.abs(flow)-90)>50)continue;if(!best[side]||al<best[side][0])best[side]=[al,q.n]}
    const L=[];if(here&&s.c==='3035')L.push('^'+short(here));if(best['<'])L.push('<'+short(best['<'][1]));if(best['>']&&s.c==='3035')L.push('>'+short(best['>'][1]));
    if(L.length>(s.c==='3035'?1:0)){s.t='ad:'+L.join('|');dirs.add(L.join('|'));done++}}
  if(s.c==='3178'||s.c==='3110'||s.c==='3179'||s.c==='3109'){const c=near(s.p)[0];if(c){s.t='st:'+short(c[0]);streets.add(short(c[0]))}}
}
fs.writeFileSync('raw/signs.json',JSON.stringify(g.signs));fs.writeFileSync('raw/names.json',JSON.stringify({streets:[...streets],dirs:[...dirs]}));console.log(done,[...streets],[...dirs]);
