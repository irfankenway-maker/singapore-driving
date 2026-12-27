import * as THREE from 'three';import {U} from './shared.js';
export const LAY={BASE:0,DETAIL:1,CAR:2,FX:3};
export const unz=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
export class World{
  constructor(scene,data,mats,q){Object.assign(this,{scene,data,mats,q});this.wait=[];const T=data.ts;this.all=[...data.tiles.map(([x,y])=>({k:`${x}_${y}`,cx:(x+.5)*T,cz:-(y+.5)*T,r:T*.71})),...data.far.map(([x,y],i)=>({k:'f'+i,cx:x,cz:-y,r:190}))];this.loading=0;
    const g=new THREE.PlaneGeometry(9000,9000);g.rotateX(-Math.PI/2);const p=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x4a5a33,roughness:1}));p.position.y=-.35;p.material.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uFogC;').replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,uFogC,smoothstep(150.,900.,vViewPosition.z));\n#include <opaque_fragment>')};scene.add(p)}
  async load(t){t.s=1;this.loading++;try{const b=await unz(`data/t_${t.k}.tz`),hl=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))),o=4+hl;t.m={};
    for(const k in H){const h=H[k],n=h.n,a=o+h.v,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Int16Array(b,a,n*4),4));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,a+n*8,n*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(new Int16Array(b,a+n*12,n*2),2));g.setAttribute('aCol',new THREE.BufferAttribute(new Uint8Array(b,a+n*16,n*4),4,true));g.setIndex(new THREE.BufferAttribute(h.w===4?new Uint32Array(b,o+h.i,h.c):new Uint16Array(b,o+h.i,h.c),1));g.computeBoundingSphere();
      const m=new THREE.Mesh(g,k==='marks'?this.mats.decal:k==='signs'?this.mats.sign:this.mats.world);m.scale.setScalar(1/this.data.q);m.position.set(t.cx,0,t.cz);m.updateMatrixWorld();m.matrixAutoUpdate=false;m.castShadow=k==='base'||k==='detail';m.receiveShadow=true;if(k!=='base')m.layers.set(k==='marks'?0:LAY.DETAIL);if(k==='signs')m.layers.enable(0);if(k==='marks')m.renderOrder=1;t.m[k]=m}t.s=3;this.wait.push(t)}
    catch(e){t.s=0;t.fail=(t.fail||0)+1;console.warn('tile',t.k,e.message)}this.loading--}
  drop(t){for(const k in t.m){this.scene.remove(t.m[k]);t.m[k].geometry.dispose()}t.m=null;t.s=0}
  // nearest first, a few at a time; far tiles are released
  update(p,max=4,all){ // finished tiles join the scene one at a time so no single picture is slow
    for(let i=all?99:1;i&&this.wait.length;i--){const t=this.wait.shift();if(t.s!==3)continue;for(const k in t.m)this.scene.add(t.m[k]);t.s=2;this.dirty=true}const F=this.q.far;for(const t of this.all)t.d=Math.max(0,Math.hypot(t.cx-p.x,t.cz-p.z)-t.r);for(const t of [...this.all].sort((a,b)=>a.d-b.d)){if(!t.s&&t.d<F&&this.loading<max&&(t.fail||0)<4)this.load(t);else if(t.s===2){if(t.d>F*1.25)this.drop(t);else{if(t.m.detail)t.m.detail.visible=t.d<this.q.detail;if(t.m.marks)t.m.marks.visible=t.d<260;if(t.m.signs)t.m.signs.visible=t.d<260}}}}
  ready(p,R=260){return this.all.every(t=>Math.max(0,Math.hypot(t.cx-p.x,t.cz-p.z)-t.r)>R||t.s===2)}
}
// ground classes at 0.5 m: 0 grass 1 path 2 car park 3 road 4 building
export async function loadSurface(data){const o=new Uint8Array(await unz('data/surf.tz')),[X0,Y0,X1,Y1]=data.ext,W=(X1-X0)*2,H=(Y1-Y0)*2,f=(x,z)=>{const i=(x-X0)*2|0,j=(Y1+z)*2|0;if(i<0||j<0||i>=W||j>=H)return 0;const k=j*W+i;return o[k>>1]>>(k&1?4:0)&15};
  // one metre copy for the grass blades: 255 where something other than grass lies
  f.pave=(x,z)=>{const i=(x-X0)*2|0,j=(Y1+z)*2|0;if(i<0||j<0||i>=W||j>=H)return;const k=j*W+i;if((o[k>>1]>>(k&1?4:0)&15)===0)o[k>>1]|=2<<(k&1?4:0)};
  f.tex=()=>{const w=W>>1,h=H>>1,d=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let v=0;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const k=(2*j+b)*W+2*i+a;v|=o[k>>1]>>(k&1?4:0)&15}d[j*w+i]=v?255:0}const t=new THREE.DataTexture(d,w,h,THREE.RedFormat);t.needsUpdate=true;t.minFilter=t.magFilter=THREE.NearestFilter;return t};return f}
