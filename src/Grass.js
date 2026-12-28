// Real blades around the camera: one draw call, placed in the vertex shader by reading the ground map.
import * as THREE from 'three';import {U,patch} from './shared.js';import {LAY} from './World.js';
export class Grass{
  constructor(scene,q,surf){const n=q.grass;if(!n)return;const S=q.grassR*2,g=new THREE.InstancedBufferGeometry(),P=[],N=[],I=[];let sd=9;const R=()=>(sd=sd*16807%2147483647)/2147483647;
    for(let b=0;b<7;b++){const a=R()*6.28,r=R()*.16,x=Math.cos(b*2.4)*r,z=Math.sin(b*2.4)*r,w=.011+R()*.007,h=.55+R()*.45,l=(R()-.5)*.13,c=Math.cos(a),s=Math.sin(a),k=P.length/3;P.push(x-c*w,0,z-s*w,x+c*w,0,z+s*w,x+l*s,h,z+l*c);for(let i=0;i<3;i++)N.push(0,1,0);I.push(k,k+1,k+2)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);const O=new Float32Array(n*4);for(let i=0;i<n*4;i++)O[i]=R();g.setAttribute('off',new THREE.InstancedBufferAttribute(O,4));g.instanceCount=n;
    const t=surf.tex();
    const m=patch(new THREE.MeshStandardMaterial({roughness:.75,side:THREE.DoubleSide}),{key:'grass',uniforms:{tG:{value:t},uC:(this.c={value:new THREE.Vector2()}),uS:{value:S},uE:U.uExt},vhead:'attribute vec4 off;uniform sampler2D tG;uniform vec2 uC;uniform float uS;uniform vec4 uE;varying vec2 vG;',
      vert:`vec2 gp=(fract(off.xy-uC/uS+.5)-.5)*uS+uC;float gd=length(gp-uC)/(uS*.5);vec2 gu=vec2((gp.x-uE.x)/(uE.z-uE.x),1.-(-gp.y-uE.y)/(uE.w-uE.y));float ok=step(uE.y,-gp.y)*step(gp.x,uE.z)>.5?0.:9.;for(int i=0;i<4;i++){vec2 e=vec2(i<2?-.14:.14,(i==0||i==2)?-.14:.14);ok+=step(.1,texture2D(tG,gu+e*vec2(1.,1.)/vec2(uE.z-uE.x,uE.w-uE.y)).r);}
       float gh=(.05+.1*off.z*off.z)*(1.-smoothstep(.65,1.,gd))*step(ok,.5);float ca=cos(off.w*6.28),sa=sin(off.w*6.28);transformed.xz=mat2(ca,sa,-sa,ca)*transformed.xz*(.6+off.z);vG=vec2(transformed.y,off.w);transformed.xz+=vec2(sin(uTime*1.7+gp.x*.6),cos(uTime*1.3+gp.y*.7))*.02*transformed.y*transformed.y;transformed=vec3(gp.x+transformed.x,gh>.004?.13+transformed.y*gh:-1.,gp.y+transformed.z);`,
      head:'varying vec2 vG;',map:'diffuseColor.rgb=mix(vec3(.030,.055,.012),mix(vec3(.075,.125,.024),vec3(.135,.145,.045),vG.y*vG.y),vG.x);',spec:'reflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular*=.15;',normal:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'});
    const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;o.layers.set(LAY.DETAIL);scene.add(o);this.o=o}
  update(p,d){if(this.o)this.c.value.set(p.x+d.x*this.c0,p.z+d.z*this.c0)}
}
Grass.prototype.c0=9;
