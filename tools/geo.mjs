import fs from 'node:fs';
// SVY21 (EPSG:3414) forward projection, WGS84 ellipsoid
const a=6378137,f=1/298.257223563,oLat=1.366666*Math.PI/180,oLon=103.833333*Math.PI/180,oN=38744.572,oE=28001.642;
const e2=2*f-f*f,A0=1-e2/4-3*e2*e2/64-5*e2**3/256,A2=3/8*(e2+e2*e2/4+15*e2**3/128),A4=15/256*(e2*e2+3*e2**3/4),A6=35*e2**3/3072;
const M=l=>a*(A0*l-A2*Math.sin(2*l)+A4*Math.sin(4*l)-A6*Math.sin(6*l)),Mo=M(oLat);
export function svy(lon,lat){const l=lat*Math.PI/180,s=Math.sin(l),c=Math.cos(l),t=Math.tan(l),nu=a/Math.sqrt(1-e2*s*s),rho=a*(1-e2)/(1-e2*s*s)**1.5,psi=nu/rho,w=lon*Math.PI/180-oLon;
 return[oE+nu*w*c*(1+w*w/6*c*c*(psi-t*t)),oN+M(l)-Mo+nu*s*c*w*w/2*(1+w*w/12*c*c*(4*psi*psi+psi-t*t))];}
export const ORIGIN=svy(103.7770,1.4335); // game origin (0,0)
export const L=(lon,lat)=>{const[p,q]=svy(lon,lat);return[+(p-ORIGIN[0]).toFixed(2),+(q-ORIGIN[1]).toFixed(2)]}; // x east, y north, metres
export const P=(x,y)=>[+(x-ORIGIN[0]).toFixed(2),+(y-ORIGIN[1]).toFixed(2)];
export function readShp(path,R=[-1500,-1100,3300,1500]){const b=fs.readFileSync(path+'.shp'),d=fs.readFileSync(path+'.dbf');
 const n=d.readUInt32LE(4),hl=d.readUInt16LE(8),rl=d.readUInt16LE(10),F=[];let o=32,p=1;
 while(d[o]!==13){F.push({n:d.toString('latin1',o,o+11).replace(/\0.*$/s,''),o:p,l:d[o+16]});p+=d[o+16];o+=32;}
 const out=[];let i=0;o=100;while(o<b.length){const len=b.readInt32BE(o+4)*2,t=b.readInt32LE(o+8),q=o+8;let parts=null;
  if(t%10===1)parts=[[P(b.readDoubleLE(q+4),b.readDoubleLE(q+12))]];
  else if(t%10===3||t%10===5){const np=b.readInt32LE(q+36),nt=b.readInt32LE(q+40),ps=[];for(let k=0;k<np;k++)ps.push(b.readInt32LE(q+44+4*k));ps.push(nt);const s=q+44+4*np;
   parts=[];for(let k=0;k<np;k++){const r=[];for(let m=ps[k];m<ps[k+1];m++)r.push(P(b.readDoubleLE(s+16*m),b.readDoubleLE(s+16*m+8)));parts.push(r);}}
  if(parts&&parts.some(r=>r.some(v=>v[0]>R[0]&&v[0]<R[2]&&v[1]>R[1]&&v[1]<R[3]))){const pr={};for(const g of F)pr[g.n]=d.toString('latin1',hl+i*rl+g.o,hl+i*rl+g.o+g.l).trim();out.push({p:pr,g:parts,t:t%10});}
  o+=8+len;i++;}
 return out;}
export const clip=n=>JSON.parse(fs.readFileSync(new URL(`../raw/clip2/${n}.json`,import.meta.url))).features.map(f=>{const m=c=>typeof c[0]==='number'?L(c[0],c[1]):c.map(m);return{p:f.properties,t:f.geometry.type,g:m(f.geometry.coordinates)}});
export const osm=()=>{const E=JSON.parse(fs.readFileSync(new URL('../raw/osm2/woodlands.json',import.meta.url))).elements,N=new Map,W=new Map,R=[];for(const e of E){if(e.type==='node'){const o=N.get(e.id);N.set(e.id,{id:e.id,p:L(e.lon,e.lat),t:e.tags||o?.t||{}})}else if(e.type==='way'){if(!W.has(e.id)||e.tags)W.set(e.id,{id:e.id,n:e.nodes,t:e.tags||{}})}else R.push(e)}return{N,W,R}};
