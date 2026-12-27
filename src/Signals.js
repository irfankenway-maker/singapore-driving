// Traffic lights. Positions are LTA's; the timing is ours (a steady, believable cycle).
import * as THREE from 'three';import {U} from './shared.js';
const G=24,GM=34,AM=3,RD=2,ARW=8;
export class Signals{
  constructor(scene,data){this.J=data.J;this.H=data.heads;const n=this.H.reduce((s,h)=>s+h.l.length,0),g=new THREE.CircleGeometry(.125,14);this.m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({toneMapped:true}),n);this.m.frustumCulled=false;const M=new THREE.Matrix4,q=new THREE.Quaternion,Y=new THREE.Vector3(0,1,0),one=new THREE.Vector3(1,1,1);let i=0;const P=[],D=[];
    for(const h of this.H){h.i=i;h.s=-1;for(const l of h.l){q.setFromAxisAngle(Y,-h.d*Math.PI/180);const s=h.k==='p'?.85:h.k==='b'?1.6:1;M.compose(new THREE.Vector3(...l),q,one.clone().multiplyScalar(s));this.m.setMatrixAt(i,M);this.m.setColorAt(i,new THREE.Color(0,0,0));P.push(...l);D.push(-Math.sin(h.d*Math.PI/180),Math.cos(h.d*Math.PI/180));i++}}
    scene.add(this.m);this.glow=new Glow(scene,P,D,n);this.t=0}
  // 'g' | 'a' | 'r' for an approach, plus right-turn arrow and walk state
  state(j,a,t=this.t){const A=this.J[j].ap[a],N=this.J[j].n,hasR=this.J[j].ap.some(x=>x.ph===A.ph&&x.r),L=N===1?GM+AM+RD+14:0;if(N===1){const x=(t+j*11)%L;return{c:x<GM?'g':x<GM+AM?'a':'r',r:0,walk:x>GM+AM+RD&&x<L-2?(x>L-7?2:1):0,wl:L-x,we:x-GM-AM-RD,left:x<GM?GM-x:0}}
    const len=p=>G+AM+RD+(this.J[j].ap.some(x=>x.ph===p&&x.r)?ARW+RD:0);let T=0;for(let p=0;p<N;p++)T+=len(p);let x=(t+j*17)%T,q=0;while(x>=len(q))x-=len(q++);
    // people cross an arm only while its own traffic is held and the other road runs
    if(q!==A.ph)return{c:'r',r:0,walk:x<G-8?1:x<G-2?2:0,wl:len(q)-x,we:x,left:0};return{c:x<G?'g':x<G+AM?'a':'r',r:hasR&&x>G+AM+RD&&x<G+AM+RD+ARW?1:0,walk:0,left:x<G?G-x:0}}
  update(t,p){this.t=t;let ch=false;const bl=Math.floor(t*2)%2,C=new THREE.Color;for(const h of this.H){const l=h.l[0];if((l[0]-p.x)**2+(l[2]-p.z)**2>360000)continue;let s;if(h.k==='b')s=bl;else{const v=this.state(h.j,h.a,t);if(h.k==='v')s='rag'.indexOf(v.c);else if(h.k==='r')s=v.r;else s=v.walk===1?1:v.walk===2?1+bl:0}
      if(s===h.s)continue;h.s=s;ch=true;const set=(k,c,on)=>{this.m.setColorAt(h.i+k,C.setRGB(...c.map(x=>x*(on?3.2:.035))));this.glow.set(h.i+k,on?c:[0,0,0])};const R=[1,.05,.02],A=[1,.5,.02],Gr=[.05,1,.42];if(h.k==='v'){set(0,R,s===0);set(1,A,s===1);set(2,Gr,s===2)}else if(h.k==='r')set(0,Gr,s===1);else if(h.k==='b')set(0,A,s===1);else{set(0,R,s===0);set(1,Gr,s===1)}}
    if(ch){this.m.instanceColor.needsUpdate=true;this.glow.flush()}}
}
// soft halo points; also used for street lamps
export class Glow{constructor(scene,P,D,n,size=1.2,col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('dir',new THREE.Float32BufferAttribute(D||new Array(n*2).fill(0),2));this.c=new Float32Array(n*3);if(col)for(let i=0;i<n;i++)this.c.set(col,i*3);g.setAttribute('gc',new THREE.BufferAttribute(this.c,3));this.g=g;
    this.m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNight:U.uNight,uLamp:U.uLamp,uWet:U.uWet,uH:{value:700},uFogD:U.uFogD,k:{value:size},st:{value:col?1:0}},
      vertexShader:'attribute vec3 gc;attribute vec2 dir;varying vec3 c;uniform float uNight,uLamp,uWet,uH,k,uFogD,st;void main(){vec4 v=viewMatrix*vec4(position,1.);float d=-v.z;vec3 e=normalize(cameraPosition-position);float f=st>.5?uLamp:mix(.32,1.,uNight)*smoothstep(-.1,.5,dot(e.xz,dir));c=gc*f*exp(-pow(d*uFogD,1.25)*.8);gl_Position=projectionMatrix*v;gl_Position.z-=.002*gl_Position.w;gl_PointSize=f<.01?0.:clamp(k*(1.+uWet*.7)*uH/max(d,1.),st>.5?3.:4.,160.);}',
      fragmentShader:'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*7.)*.55+exp(-r*r*60.)*.9;a*=smoothstep(1.,.7,r);gl_FragColor=vec4(c*a,1.);\n#include <colorspace_fragment>\n}'}));this.m.frustumCulled=false;this.m.renderOrder=6;scene.add(this.m)}
  set(i,c){this.c.set(c,i*3)}flush(){this.g.attributes.gc.needsUpdate=true}}
