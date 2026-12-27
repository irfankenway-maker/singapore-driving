import fs from 'node:fs';import sharp from 'sharp';
const d=JSON.parse(fs.readFileSync('raw/layers.json'));const [x0,y0,x1,y1,W,out]=process.argv.slice(2).map((v,i)=>i<5?+v:v),s=W/(x1-x0),H=Math.round((y1-y0)*s);
const q=p=>[(p[0]-x0)*s,(y1-p[1])*s],X=p=>q(p).map(v=>v.toFixed(1)).join(',');let o='';
const dr=(k,c,w,f='none')=>{for(const e of d[k])o+=`<polyline points="${e.g.map(X).join(' ')}" stroke="${c}" stroke-width="${w}" fill="${f}"/>`};
dr('foot','#b60',1.5);dr('link','#084',1.5,'#8dc6');dr('paint','#f0f',1,'#f0f3');dr('kerb','#000',2);dr('lane','#48f',1.2);dr('cross','#f00',2);dr('hump','#a0a',2);dr('strip','#0aa',2);dr('rail','#777',1);dr('guard','#c80',2);dr('pob','#850',2);
for(const e of d.boll)o+=`<circle cx="${q(e.g[0])[0]}" cy="${q(e.g[0])[1]}" r="2" fill="#555"/>`;
for(const e of d.lamp){const a=q(e.g);o+=`<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#fb0"/>`}
const ar=(e,b,c,t)=>{const a=q(e.g),r=b*Math.PI/180,n=16;o+=`<path d="M${a}l${Math.sin(r)*n} ${-Math.cos(r)*n}" stroke="${c}" stroke-width="2"/><circle cx="${a[0]}" cy="${a[1]}" r="2.5" fill="${c}"/><text x="${a[0]+3}" y="${a[1]-3}" font-size="9" fill="${c}">${t}</text>`};
for(const e of d.arrow)ar(e,+e.p.BEARG_NUM,'#00f',e.p.TYP_CD);for(const e of d.word)ar(e,+e.p.BEARG_NUM,'#909',e.p.DESC_TXT);
for(const e of d.signal)ar(e,+e.p.BEARG_NUM,'#0a0',e.p.TYP_NAM.replace(/[a-z ]+/g,''));for(const e of d.sign)ar(e,+e.p.BEARG_NUM,'#d00',e.p.TYP_CD);
for(const e of d.busstop){const a=q(e.g);o+=`<rect x="${a[0]-4}" y="${a[1]-4}" width="8" height="8" fill="#0cc"/>`}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial"><rect width="100%" height="100%" fill="#fff"/>${o}</svg>`)).png().toFile(out);
