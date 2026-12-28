// The expressway drive to Toa Payoh joins the town here: one set of data, and ground that has two levels.
import * as THREE from 'three';import {unz} from './World.js';import {U} from './shared.js';import {levels} from './Level.js';
const T=200,B='data/hw/';
export async function loadHwy(data){
  const[w,K,sz,hz]=await Promise.all([fetch(B+'world.json').then(r=>r.json()),fetch(B+'tiles.json').then(r=>r.json()),unz(B+'surf.tz'),unz(B+'high.tz')]);
  const l=levels(K,new Uint8Array(sz),new Int16Array(hz)),high=(x,z,y)=>l.high(x,-z,y),code=(x,z,y)=>l.code(x,-z,y);
  // one list of everything: junction numbers move up behind the town's
  const j0=data.J.length,o={w,high,code,y:0,has:(x,y)=>l.tile(x,y)>=0};data.J.push(...w.J);for(const h of w.heads)data.heads.push({...h,j:h.j<0?h.j:h.j+j0});o.j0=j0;
  const key=w=>w.g[0]+'|'+w.g.at(-1),own=new Set(w.ways.map(key));data.ways=data.ways.filter(a=>!own.has(key(a)));
  for(const k of['hedge','trees','lamps','posts','humps','zebra','stops','box','ways','bus','B'])data[k].push(...w[k]);o.tiles=w.tiles;o.far=w.far;return o}
// Lamp light, shade and road height around the camera: a 1.2 km square that wraps round as you drive
export class LightWindow{
  constructor(r){this.r=r;const n=1200,d=new Uint8Array(n*n*4);for(let i=0;i<d.length;i+=4){d[i+1]=255;d[i+3]=72}const t=this.t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.tL2.value=t;this.s=new Array(36).fill(null);this.v=new THREE.Vector2;r.initTexture(t)}
  update(p,all){let n=1;for(const t of all){if(!t.L||!n)continue;const dx=Math.abs(t.cx-p.x),dz=Math.abs(t.cz-p.z);if(dx>599||dz>599)continue;const i=((t.ix%6)+6)%6,j=((-(t.iy+1)%6)+6)%6;if(this.s[j*6+i]===t.k)continue;this.s[j*6+i]=t.k;n--;const s=new THREE.DataTexture(t.L,T,T);s.minFilter=s.magFilter=THREE.LinearFilter;s.needsUpdate=true;this.r.copyTextureToTexture(s,this.t,null,this.v.set(i*T,j*T));s.dispose()}}
}
