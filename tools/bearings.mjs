import fs from 'node:fs';const d=JSON.parse(fs.readFileSync('raw/layers.json'));
const segs=[];for(const w of d.ways)if(w.t.oneway==='yes'&&/^(primary|secondary|tertiary|residential)$/.test(w.t.highway))for(let i=1;i<w.g.length;i++){const a=w.g[i-1],b=w.g[i];segs.push([a,b,(Math.atan2(b[0]-a[0],b[1]-a[1])*180/Math.PI+360)%360,w])}
const near=p=>{let m=1e9,r;for(const s of segs){const[a,b]=s,dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1))),q=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(q<m){m=q;r=s}}return[m,r]};
const hist=(L,b,name)=>{const h=Array(8).fill(0);for(const e of L){const[m,s]=near(e.g);if(m>9)continue;h[Math.round((((+b(e)-s[2])%360)+360)%360/45)%8]++}console.log(name.padEnd(28),h.join(' '),' (0,45,..315 deg relative to traffic direction)')};
for(const c of 'ABCDE')hist(d.arrow.filter(a=>a.p.TYP_CD===c),e=>e.p.BEARG_NUM,'arrow '+c);
for(const c of ['SLOW','AHEAD','BUS','40'])hist(d.word.filter(a=>a.p.DESC_TXT===c),e=>e.p.BEARG_NUM,'word '+c);
for(const c of [...new Set(d.signal.map(s=>s.p.TYP_NAM))])hist(d.signal.filter(a=>a.p.TYP_NAM===c),e=>e.p.BEARG_NUM,'sig '+c.slice(0,24));
for(const c of ['5007','1004','1029','1003','2036','2025','5002','5001','4006','1014','6002','3035','3005','5011','2043','3008','4028','2024','1017'])hist(d.sign.filter(a=>a.p.TYP_CD===c),e=>e.p.BEARG_NUM,'sign '+c);
const core=p=>p[0]>-700&&p[0]<640&&p[1]>-660&&p[1]<120,cn={};for(const s of d.sign)if(core(s.g))cn[s.p.TYP_CD_DES]=(cn[s.p.TYP_CD_DES]||0)+1;
console.log(Object.entries(cn).sort((a,b)=>b[1]-a[1]).map(x=>x.join(':')).join(' | '));
console.log(JSON.stringify(d.cross.slice(0,2)),JSON.stringify(d.hump.slice(0,2)),JSON.stringify(d.strip[0]),JSON.stringify(d.paint[0]).slice(0,300),d.foot[0].g.length);
const mt={};for(const s of d.sign)mt[s.p.MOUNT_MTD1]=(mt[s.p.MOUNT_MTD1]||0)+1;console.log(mt);
for(const w of d.ways)if(/Woodlands (Avenue [13]|Street (12|32|31|11|41))/.test(w.t.name)&&w.g.some(core))0;
const sp={};for(const w of d.ways)if(w.t.maxspeed&&w.t.name&&w.g.some(core)){const k=w.t.name+' '+w.t.maxspeed;sp[k]=(sp[k]||0)+1}console.log(sp);
const lv={};for(const w of d.ways)if(w.t.building&&w.g.some(core)){const k=w.t.building+(w.t['building:levels']?'+L':'')+(w.t['addr:housenumber']?'+N':'');lv[k]=(lv[k]||0)+1}console.log(lv);
