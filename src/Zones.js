// Places where two lanes cross or join. A car books every such place on its way through a junction before it goes in,
// so two cars are never let into the same spot and nobody stops where others have to pass.
const NEAR=12;
// height along a lane: samples at even steps, or none where it is flat
export const hAt=(l,s)=>{const u=l.u;if(!u)return 0;const f=Math.max(0,Math.min(.9999,s/l.T))*(u.length-1),i=f|0;return u[i]+(u[i+1]-u[i])*(f-i)};
export function findZones(L){
  // which lanes lead into which within a few metres: those follow each other, they do not cross
  const up=L.map(()=>new Map);
  L.forEach((p,pi)=>{const q=p.n.map(i=>[i,0]);while(q.length){const[i,off]=q.pop();if(up[i].has(pi)&&up[i].get(pi)<=off)continue;up[i].set(pi,off);if(off+L[i].T<NEAR)for(const j of L[i].n)q.push([j,off+L[i].T])}});
  const grid=new Map,key=(x,y)=>x*100003+y,P=[];
  L.forEach((l,i)=>{const n=Math.max(1,Math.ceil(l.T));for(let k=0;k<=n;k++){const s=l.T*k/n;let a=1;while(a<l.m-1&&l.c[a]<s)a++;const g=l.g,d=l.c[a]-l.c[a-1]||1,t=(s-l.c[a-1])/d,dx=g[2*a]-g[2*a-2],dy=g[2*a+1]-g[2*a-1],h=Math.hypot(dx,dy)||1,x=g[2*a-2]+dx*t,y=g[2*a-1]+dy*t;
    const p={i,s,x,y,ux:dx/h,uy:dy/h,z:l.u?hAt(l,s):0};P.push(p);const K=key(Math.floor(x/3),Math.floor(y/3));grid.has(K)?grid.get(K).push(p):grid.set(K,[p])}});
  const Q=new Map;
  for(const p of P){const gx=Math.floor(p.x/3),gy=Math.floor(p.y/3);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of grid.get(key(gx+a,gy+b))||[]){if(q.i<=p.i)continue;const c=p.ux*q.ux+p.uy*q.uy,A=L[p.i],B=L[q.i];
    if(Math.abs(p.z-q.z)>3||c<-.9)continue; // opposite ways, side by side
    if(Math.hypot(p.x-q.x,p.y-q.y)>(c>.97?1.7:c>.9?2.1:2.75))continue;
    if(up[q.i].has(p.i)&&A.T-p.s+up[q.i].get(p.i)+q.s<NEAR||up[p.i].has(q.i)&&B.T-q.s+up[p.i].get(q.i)+p.s<NEAR)continue;
    let split=false;for(const[o,off]of up[p.i])if(up[q.i].has(o)&&Math.abs(off+p.s-up[q.i].get(o)-q.s)<2.5){split=true;break}if(split)continue;
    const k=p.i*65536+q.i;let z=Q.get(k);if(!z)Q.set(k,z={a:p.i,b:q.i,a0:1e9,a1:-1,b0:1e9,b1:-1,x:false});z.a0=Math.min(z.a0,p.s);z.a1=Math.max(z.a1,p.s);z.b0=Math.min(z.b0,q.s);z.b1=Math.max(z.b1,q.s);if(c<.9)z.x=true}}
  for(const l of L)l.z=[];
  for(const z of Q.values()){const p={h:[new Set,new Set],x:z.x,who:null,at:-9};L[z.a].z.push({s0:z.a0-.4,s1:z.a1+.4,p,e:0});L[z.b].z.push({s0:z.b0-.4,s1:z.b1+.4,p,e:1})}
  return[...Q.values()].length}
