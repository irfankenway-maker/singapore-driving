// Overhead direction signs on the expressways. LTA's data has few gantries and no wording, so where they stand is our inference:
// one well before each exit and one at the exit. Exit numbers and names are from OpenStreetMap.
export const short=s=>s.replace('Avenue','Ave').replace('Street','St').replace('Drive','Dr').replace(/\bRoad\b/,'Rd').replace('Upper','Upp').replace('Expressway','Expwy');
const X=n=>({'Seletar Expressway':'SLE','Central Expressway':'CTE','Tampines Expressway':'TPE'})[n]||'';
// what an expressway leads to, by the way it runs here
const to=(e,dx,dy)=>e==='SLE'?dx>0?'CTE, TPE':'BKE':e==='CTE'?dy<0?'City':'SLE, TPE':dx>0?'KPE, PIE':'SLE, CTE';
export function gantries(g){const out=[],W=g.ways,k=p=>p[0]+','+p[1],ends={};for(const w of W)if(w.h==='motorway')(ends[k(w.g[w.g.length-1])]??=[]).push(w);
 const back=(w,m)=>{for(let n=0;w&&n<40;n++){for(let i=w.g.length-1;i>0;i--){const a=w.g[i-1],b=w.g[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(m<=l){const t=1-m/l;return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,b:Math.atan2(b[0]-a[0],b[1]-a[1]),z:w.z[i-1]+(w.z[i]-w.z[i-1])*t,w}}m-=l}const e=(ends[k(w.g[0])]||[]);w=e.find(q=>q.n===w.n)||e[0]}return null};
 const angle=(w)=>{let s=0,i=1;for(;i<w.g.length-1&&s<70;i++)s+=Math.hypot(w.g[i][0]-w.g[i-1][0],w.g[i][1]-w.g[i-1][1]);return Math.atan2(w.g[i][0]-w.g[0][0],w.g[i][1]-w.g[0][1])};
 for(const e of g.exits){if(!e.r)continue;const q=k(e.p),inn=W.find(w=>w.h==='motorway'&&k(w.g[w.g.length-1])===q),on=W.filter(w=>/^motorway/.test(w.h)&&k(w.g[0])===q);if(!inn||on.length<2)continue;
  const base=angle({g:[...inn.g.slice(-2),...[]]}),rel=w=>{let d=angle(w)-base;return Math.atan2(Math.sin(d),Math.cos(d))};on.sort((a,b)=>rel(a)-rel(b));const L=on[0],T=on[on.length-1],dx=Math.sin(base),dy=Math.cos(base);
  const big=L.h==='motorway',lines=big?[X(L.n),to(X(L.n),dx,dy)]:(L.d||e.n||(e.r==='1'?'TPE;KPE':'')).split(';').slice(0,2).map(short);const n=X(T.n)||X(inn.n);let thru=[n,to(n,dx,dy)];if(e.r==='1B'&&n==='SLE')thru=['CTE','City'];
  for(const[m,at]of[[420,'400 m'],[45,'']]){const p=back(inn,m);if(!p)continue;if(g.exits.some(o=>o!==e&&o.r&&Math.hypot(o.p[0]-p.x,o.p[1]-p.y)<150&&m>100))continue;out.push({...p,l:p.w.l,exit:['gx',e.r,at,...lines.filter(Boolean)].join('|'),thru:['gt',...thru].join('|')})}}
 return out}
const esc=s=>s.replace(/&/g,'&amp;'),GRN='#00704a';
export const board=key=>{const[t,...a]=key.split('|'),W=560,H=300;let b=`<rect width="${W}" height="${H}" rx="14" fill="${GRN}"/><rect x="7" y="7" width="${W-14}" height="${H-14}" rx="10" fill="none" stroke="#fff" stroke-width="5"/>`;
 const T=(x,y,s,q,an='start',w=9e9)=>`<text x="${x}" y="${y}" font-size="${Math.min(s,w/(q.length*.6))}" font-weight="bold" text-anchor="${an}" fill="#fff">${esc(q)}</text>`,ar=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -46L34 -8H13V46H-13V-8H-34z" fill="#fff"/></g>`;
 if(t==='gx'){const[r,at,...n]=a;b+=`<rect x="24" y="22" width="${150+r.length*30}" height="66" rx="8" fill="none" stroke="#fff" stroke-width="4"/>`+T(38,70,44,'EXIT '+r)+(at?T(W-28,70,46,at,'end'):'')+n.map((q,i)=>T(28,n.length>1?152+i*78:190,60,q,'start',W-165)).join('')+ar(W-66,190,-45)}
 else b+=T(40,130,104,a[0])+T(40,222,58,a[1]||'','start',W-170)+ar(W-76,150,0);
 return[key,W,H,b,4.7,2.52]};
