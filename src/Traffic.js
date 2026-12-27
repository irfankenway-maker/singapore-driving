// Other road users. They follow lanes made from the real road lines, keep left, obey the same lights as you, give way, and never stay in your way for good.
// Road space here is x east, y north; the 3D scene uses z = -y.
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {U,patch} from './shared.js';import {Glow} from './Signals.js';
const KIND={sedan:{L:4.6,W:1.8,b:1.35,w:26,hi:.66,wx:.68},hatch:{L:4.02,W:1.74,b:1.27,w:16,hi:.66,wx:.64},mpv:{L:4.66,W:1.8,b:1.4,w:15,hi:.74,wx:.68},suv:{L:4.5,W:1.84,b:1.33,w:17,hi:.82,wx:.7},van:{L:4.72,W:1.72,b:1.42,w:9,hi:.72,wx:.66},lorry:{L:6.2,W:2.05,b:1.92,w:7,hi:.74,wx:.72},bus:{L:11.9,W:2.5,b:3,w:7,hi:.8,wx:.9},moto:{L:1.9,W:.75,b:.66,w:9,hi:.86,wx:0}};
import{findZones}from'./Zones.js';
const COL=['#e9ebec','#e9ebec','#c3c7ca','#8d9296','#474c51','#2a2e33','#23272c','#7a1f22','#1f3f6d','#5c6a58','#b9a98c'],pick=a=>a[Math.random()*a.length|0],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const FRAG=`varying float vM;varying vec3 vP;varying vec4 vS;varying vec3 vCo;varying float vA,vSd;float gE;`;
export class Traffic{
  static async load(scene,net,sig,q){const g=await new GLTFLoader().loadAsync('data/traffic.glb');return new Traffic(scene,g.scene,net,sig,q)}
  constructor(scene,root,net,sig,q){this.sig=sig;this.cars=[];this.max=q.cars;this.on=true;this.X=net.X;this.glb=root;this.t=0;this.warm=3;this.stat={ran:0,stuck:0,forced:0};
    this.L=net.L.map((l,i)=>{const n=l.g.length/2,c=new Float32Array(n);let vc=99;for(let k=1;k<n;k++)c[k]=c[k-1]+Math.hypot(l.g[2*k]-l.g[2*k-2],l.g[2*k+1]-l.g[2*k-1]);const T=c[n-1];
      for(let k=0;k<n;k++){let a=k,b=k;while(a>0&&c[k]-c[a]<3.5)a--;while(b<n-1&&c[b]-c[k]<3.5)b++;if(b-a<2)continue;const h=(p,r)=>Math.atan2(l.g[2*r]-l.g[2*p],l.g[2*r+1]-l.g[2*p+1]),d=Math.abs(wrap(h(k===a?a:k-1,k===a?a+1:k)*0+h(b-1,b)-h(a,a+1))),R=(c[b]-c[a])/Math.max(d,.001);vc=Math.min(vc,Math.sqrt(2.3*R))}
      return{...l,i,c,T,m:n,vc:Math.max(3,vc),cr:[]}});for(const l of this.L){const g=l.g,n=l.m,h=(a,b)=>Math.atan2(g[2*b]-g[2*a],g[2*b+1]-g[2*a+1]);l.h0=h(0,1);l.h1=h(n-2,n-1);l.dh=0;for(let k=1;k<n-1;k++)l.dh+=wrap(h(k,k+1)-h(k-1,k))}this.nz=findZones(this.L);{const o={};for(const l of this.L)for(const z of l.z){this.at(l,z.s0,o);z.J=-1;let m=36;sig.J.forEach((J,j)=>{const d=Math.hypot(J.c[0]-o.x,J.c[1]-o.y);if(d<m){m=d;z.J=j}})}}
    // where lanes meet crossings
    this.X.forEach((x,xi)=>{x.busy=0;x.wait=0;const[a,b]=x.g;for(const l of this.L)for(let k=1;k<l.m;k++){const px=l.g[2*k-2],py=l.g[2*k-1],dx=l.g[2*k]-px,dy=l.g[2*k+1]-py,ex=b[0]-a[0],ey=b[1]-a[1],d=dx*ey-dy*ex;if(Math.abs(d)<1e-6)continue;const t=((a[0]-px)*ey-(a[1]-py)*ex)/d,u=((a[0]-px)*dy-(a[1]-py)*dx)/d;if(t>=0&&t<1&&u>0&&u<1)l.cr.push([l.c[k-1]+t*(l.c[k]-l.c[k-1]),xi])}});
    // one mesh per kind of vehicle
    this.mat=patch(new THREE.MeshStandardMaterial({roughness:.5,envMapIntensity:1.1}),{key:'traffic',vhead:`attribute vec4 aM;attribute vec3 iC;attribute vec4 iS;${FRAG.replace('float gE;','')}`,
      vert:`vM=floor(aM.g*16.+.5);vA=aM.r;vCo=iC;vS=iS;vP=position;vSd=uv.x;{float r=1.-uv.y;if(r>.2){vec2 q=vec2(transformed.z+uv.x,transformed.y-r);float c=cos(iS.z),s=sin(iS.z);q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);transformed.z=q.x-uv.x;transformed.y=q.y+r;}}`,head:FRAG,
      map:`{vec3 k=vCo;gE=0.;if(vM>.5&&vM<1.5)k=mix(vec3(.20,.235,.25),vec3(.09,.105,.11),smoothstep(.75,1.35,vP.y));else if(vM<.5)k=vCo;else if(vM<2.5)k=vec3(.014);else if(vM<3.5)k=vec3(.012);else if(vM<4.5)k=vec3(.33,.34,.35);else if(vM<5.5)k=vec3(.62,.66,.7);else if(vM<6.5)k=vec3(.26,.012,.012);else if(vM<7.5)k=vec3(.5,.18,.02);else if(vM<8.5)k=vec3(.012);else if(vM<9.5)k=vec3(.72,.74,.73)*(.9+.1*step(.5,fract(vP.z*3.)));else if(vM<10.5)k=vec3(.34,.17,.09);else if(vM<11.5)k=mix(vec3(.02),vCo,.8);else if(vM<12.5)k=mix(vec3(.05,.09,.14),vCo.brg,.35);else if(vM<13.5)k=vec3(.03,.035,.06);else k=vec3(.03);
        if(vM<.5||vM>8.5&&vM<9.5)k*=mix(.82,1.,smoothstep(.2,.9,vP.y));diffuseColor.rgb=k*mix(.35,1.,vA);}`,
      rough:'roughnessFactor=vM<.5?.24:vM<1.5?.06:vM<3.5&&vM>2.5?.9:vM<4.5&&vM>3.5?.3:vM<8.5&&vM>4.5?.2:.6;metalnessFactor=vM<.5?.25:vM<1.5?.82:vM<4.5&&vM>3.5?.8:0.;',
      emissive:`if(vM>4.5&&vM<5.5)totalEmissiveRadiance+=vec3(1.,.96,.88)*vS.w*7.;if(vM>5.5&&vM<6.5)totalEmissiveRadiance+=vec3(1.,.004,.003)*(vS.w*.32+vS.x*1.35);if(vM>6.5&&vM<7.5)totalEmissiveRadiance+=vec3(1.,.42,.03)*4.*step(.5,vS.y*vSd);`});
    this.K={};for(const k in KIND){const o=root.getObjectByName(k),g=new THREE.InstancedBufferGeometry(),s=o.geometry,N=Math.ceil(this.max*(k==='sedan'?.7:k==='hatch'||k==='mpv'||k==='suv'?.5:.35))+2;for(const a of['position','normal','uv'])g.setAttribute(a,s.attributes[a]);g.setAttribute('aM',s.attributes.color);g.setIndex(s.index);
      const c=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3),st=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);st.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iC',c);g.setAttribute('iS',st);const m=new THREE.InstancedMesh(g,this.mat,N);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.receiveShadow=true;m.count=0;scene.add(m);this.K[k]={m,c,st,N,n:0}}
    // soft contact shadow and the pool of light in front of each car
    const n=this.max+2,quad=(fs,blend)=>{const g=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),a=new THREE.InstancedBufferAttribute(new Float32Array(n),1);g.setAttribute('iA',a);const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:blend,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,vertexShader:'attribute float iA;varying vec2 u;varying float a;void main(){u=uv*2.-1.;a=iA;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:fs}),n);m.frustumCulled=false;m.count=0;m.renderOrder=2;scene.add(m);return{m,a}};
    this.sh=quad('varying vec2 u;varying float a;void main(){vec2 q=max(abs(u)-vec2(.62,.80),0.)/vec2(.38,.20);gl_FragColor=vec4(0.,0.,0.,a*smoothstep(1.,0.,length(q)));}',THREE.NormalBlending);
    this.pool=quad('varying vec2 u;varying float a;void main(){float f=(u.y+1.)*.5;float w=.28+.72*f;float k=smoothstep(1.,.0,abs(u.x)/w)*smoothstep(0.,.10,f)*pow(1.-f,1.5);gl_FragColor=vec4(vec3(1.,.93,.80)*k*a,1.);}',THREE.AdditiveBlending);
    const P=new Array(n*12).fill(0),Dd=new Array(n*8).fill(0);this.glow=new Glow(scene,P,Dd,n*4,.62);this.gp=this.glow.g.attributes.position;this.gd=this.glow.g.attributes.dir;this.o={M:new THREE.Matrix4,q:new THREE.Quaternion,p:new THREE.Vector3,s:new THREE.Vector3(1,1,1),Y:new THREE.Vector3(0,1,0)};this.dyn=[]}
  at(l,s,o={}){const c=l.c,g=l.g;let a=0,b=l.m-1;if(s<=0)b=1;else if(s>=l.T)a=l.m-2;else while(b-a>1){const m=a+b>>1;c[m]<=s?a=m:b=m}b=a+1;const t=(s-c[a])/(c[b]-c[a]||1),dx=g[2*b]-g[2*a],dy=g[2*b+1]-g[2*a+1];o.x=g[2*a]+dx*t;o.y=g[2*a+1]+dy*t;o.dx=dx;o.dy=dy;return o}
  // a point d metres along this car's own way, ahead or behind
  way(c,d,o){let s=c.s+d,l=c.l;if(s<0){for(const p of c.past){l=p;s+=p.T;if(s>=0)break}}else{let i=0;while(s>l.T&&i<c.plan.length){s-=l.T;l=c.plan[i++]}}this.at(l,s,o);if(c.off){const k=Math.hypot(o.dx,o.dy)||1;o.x+=o.dy/k*c.off;o.y-=o.dx/k*c.off}return o}
  // how far a way through these last 70 m has turned, in radians: nobody drives round in circles inside a junction
bend(P,m){let a=0,d=0,n=null;for(let i=P.length;i>=0&&d<70;i--){const p=i===P.length?m:P[i];if(p.T<.6)continue;a+=(n?wrap(n.h0-p.h1):0)+p.dh;d+=p.T;n=p}return Math.abs(a)}
  // does this way lead anywhere without turning right back?
  open(P,m,n=6){if(this.bend(P,m)>2.3)return false;if(!n||m.T>30||!m.n.length)return true;const Q=[...P,m];return m.n.some(i=>this.open(Q,this.L[i],n-1))}
  next(l,k,P=[l]){const n=l.n;if(n.length===1)return this.L[n[0]];let t=0;const w=n.map(i=>{const m=this.L[i],e=m.n.length&&m.t<3&&!m.b?this.L[m.n[0]]:m;let v=m.t===0?3:1;if((m.b||e.b)&&k!=='bus')v*=.12;if(k==='bus'||k==='lorry')v*=e.r>=4?2:.15;if(!this.open(P,m))v*=1e-6;t+=v;return v});let r=Math.random()*t;for(let i=0;i<n.length;i++)if((r-=w[i])<=0)return this.L[n[i]];return this.L[n[0]]}
  fill(c){let d=c.l.T-c.s;for(const p of c.plan)d+=p.T;let l=c.plan.at(-1)||c.l;while(d<100){l=this.next(l,c.k,[...c.past.slice().reverse(),c.l,...c.plan]);c.plan.push(l);d+=l.T}}
  spawn(me,lo,hi,fx,fy,any){if(!this.nl||Math.hypot(me.x-this.nx,me.y-this.ny)>45){this.nx=me.x;this.ny=me.y;this.nl=[];this.nw=0;this.nT=0;for(const l of this.L){if(l.t||l.T<14||l.r<2)continue;const g=l.g,n=l.m-1,d=(i)=>Math.hypot(g[2*i]-me.x,g[2*i+1]-me.y);if(Math.min(d(0),d(n>>1),d(n))<hi+l.T*.25){this.nl.push(l);this.nT+=Math.min(l.T,300);this.nw+=l.T*(l.r>3?1.5:l.r>2?1:.5)}}}if(!this.nl.length)return null;
    for(let tr=0;tr<10;tr++){let r=Math.random()*this.nw,a=0;while(a<this.nl.length-1&&(r-=this.nl[a].T*(this.nl[a].r>3?1.5:this.nl[a].r>2?1:.5))>0)a++;const l=this.nl[a];if(l.t||l.r<2)continue;const s=3+Math.random()*Math.max(1,l.T-6);if(l.s&&l.s[0]-s>-4&&l.s[0]-s<32)continue;if(l.z.some(z=>s>z.s0-9&&s<z.s1+9))continue;const o=this.at(l,s),dx=o.x-me.x,dy=o.y-me.y,d=Math.hypot(dx,dy);if(d<lo||d>hi)continue;const fr=(dx*fx+dy*fy)/d;if(!any&&d<140&&fr>.3)continue;const k0=Math.sin(Math.atan2(o.dx,o.dy))*fx+Math.cos(Math.atan2(o.dx,o.dy))*fy;/* mostly cars you will meet: ahead and coming towards you, or behind and going your way */if(tr<5&&(fr>0?k0>.4&&Math.random()<.4:k0<-.3))continue;
      let W=0;for(const k in KIND)W+=KIND[k].w;let q=Math.random()*W,k='sedan';for(const n in KIND)if((q-=KIND[n].w)<=0){k=n;break}if(k==='bus'&&l.r<3||(k==='lorry'&&l.r<2))k='hatch';if(l.b&&k!=='bus')continue;const K=this.K[k];if(this.cars.filter(c=>c.k===k).length>=K.N)continue;const T=KIND[k];
      if(this.cars.some(c=>Math.hypot(c.x-o.x,c.y-o.y)<(c.T.L+T.L)/2+7))continue;
      const c={k,T,l,s,v:l.v/3.6*.6,a:0,plan:[],past:[],off:0,ot:0,f:.84+Math.random()*.14,x:o.x,y:o.y,h:Math.atan2(o.dx,o.dy),sp:Math.random()*6,stuck:0,ghost:0,yt:0,nx:0,back:0,br:'',hq:null,res:new Map,lj:-1,ld:99,tick:Math.random()*.1,col:new THREE.Color(k==='bus'?pick(['#5e9f3a','#b7282c']):k==='lorry'?pick(['#dfe3e4','#2f5c9b','#c79b2c']):k==='van'?pick(['#eef0f0','#eef0f0','#b9bec1']):pick(COL)),id:this.nid=(this.nid||0)+1};
      // a car that starts on top of a stop line at red would look wrong
      this.fill(c);{let d=-c.s,near=false;for(const m of[c.l,...c.plan]){if(m.z.some(z=>d+z.s1>-T.L/2-1&&d+z.s0<T.L/2+26))near=true;d+=m.T;if(d>34)break}if(near)continue}this.cars.push(c);return c}return null}
  idm(v,vd,gap,vl){const s=2.4+Math.max(0,v*1.25+v*(v-vl)/3.6);return 1.5*(1-Math.pow(v/vd,4)-(s/Math.max(gap,.25))**2)}
  // only a true knot counts: cars waiting for each other in a ring, or half a minute behind nothing that is waiting for a light
  jam(c){let q=c.blk;for(let i=0;i<14&&q&&q.T;i++){if(q===c)return true;if(q.why!==3||q.v>.3||!q.id)return false;q=q.blk}return c.stuck>60}
  prime(me,o){this.nl=null;for(let i=0;i<this.max*o.dens*1.3&&this.cars.length<Math.min(this.max,(this.nT||4000)/72)*o.dens*.85;i++)this.spawn(me,16,200,o.fx,o.fy,true)}
  // someone from the other road is still inside the junction
  // your own car is still inside the junction, coming from another road
  busyJ(c,j){const J=this.sig.J[j].c,q=this.all[0],x=q.x-J[0],y=q.y-J[1];if(x*x+y*y>784||q.v<1||Math.abs(Math.sin(q.h-c.h))<.6)return false;const rx=q.x-c.x,ry=q.y-c.y,f=rx*Math.sin(c.h)+ry*Math.cos(c.h);return f>3&&f<42}
  drop(c){for(const z of c.res.keys())z.p.h[z.e].delete(c);c.res.clear()}
  // cars waiting for each other in a ring: whoever has booked a place without being in it yet hands it back
  // someone on this crossing who is in this lane, or still walking towards it
  crossed(x,l,cs){if(!x.on?.length)return false;const p=this.at(l,cs,this.cp||={});for(const w of x.on){const dx=p.x-w.x,dy=p.y-w.y,r=Math.hypot(dx,dy);if(r<2.6||r<7&&dx*Math.sin(w.h)+dy*Math.cos(w.h)>0)return true}return false}
  yieldRing(c){let q=c;for(let i=0;i<14;i++){q=q.blk?.id?q.blk:q.why===2?q.hq:null;if(!q||q.v>.3)return;if(q===c){for(const[z,b]of c.res)if(b.a>c.T.L/2+.2){z.p.h[z.e].delete(c);c.res.delete(z)}c.back=this.t+2.5;return}}}
  // book the whole way through the next junction, or say how far off to wait
  book(c,yl,S){const F=c.T.L/2,Z=[];let d=-c.s,l=c.l;const lim=Math.max(20,c.v*c.v/4+14)+F;
    for(let i=-1;i<c.plan.length;i++){l=i<0?c.l:c.plan[i];if(d>lim+45)break;for(const z of l.z){const a=d+z.s0,b=d+z.s1;if(b<-F-.3)continue;Z.push({a,b,z})}d+=l.T}
    Z.sort((p,q)=>p.a-q.a);let k=0;while(k<Z.length&&(c.res.has(Z[k].z)||Z[k].a<F-.2)){const{a,b,z}=Z[k++];if(!c.res.has(z)){z.p.h[z.e].add(c);c.res.set(z,{a,b});this.stat.forced++;if(this.dbg)this.dbg(c,Z[k-1],Z,S,yl)}}
    c.nx=k<Z.length?Z[k].a:99;if(c.nx>lim)return null;
    let line=null;for(const q of S)if(q.d>F-1&&q.d<Z[k].a+1)line=q;const w=line&&Z[k].a-line.d<45?line.d-F-.4:Z[k].a-F-.5,go=c.v*c.v/4.4+5+c.v*.6;
    if(w>go)return null;c.br=line&&line.stop?'red':yl?'yield':'';if(c.br)return w;
    if(this.t<c.back||c.blk?.id&&c.blk.v<.4&&c.blk.why===2){c.br='rbehind';if(c.blk?.id)c.hq=c.blk;return w}
    // in turn: not before the car in front has booked its own way
    d=-c.s;for(let i=-1;i<c.plan.length&&d<Z[k].a;i++){l=i<0?c.l:c.plan[i];for(const q of this.occ.get(l)||[]){const f=d+q.s;if(q!==c&&f>0&&f<Z[k].a&&q.nx<Z[k].a-f+8){c.br='rbehind';c.hq=q;return w}}d+=l.T}
    let E=Z[k].b,m=k+1,x=Z[k].z.p.x;for(;m<Z.length;m++){if(Z[m].a-E>c.T.L+3&&!(Z[m].z.J>=0&&Z[m].z.J===Z[k].z.J&&Z[m].a-E<30)||S.some(q=>q.d>E-1&&q.d<Z[m].a+1))break;E=Math.max(E,Z[m].b);x=x||Z[m].z.p.x}
    const slow=c.yt>(line?12:9);let ok=true;
    for(let i=k;i<m;i++){const{p,e}=Z[i].z;for(const q of p.h[1-e])if(q!==c){ok=false;c.hq=q;break}if(!c.res.size&&c.ld>40&&p.who&&p.who!==c&&p.we!==e&&this.t-p.at<.4&&p.who.yt>c.yt){ok=false;c.hq=p.who}if(slow&&(!p.who||p.who===c||this.t-p.at>.4||c.yt>p.who.yt)){p.who=c;p.we=e;p.at=this.t}}
    if(!ok){c.br='taken';return w}
    // room to leave on the far side, for this car and for those already on their way there
    if(x){let need=c.T.L+1.5,room=60;d=-c.s;for(let i=-1;i<c.plan.length&&d<E+45;i++){l=i<0?c.l:c.plan[i];for(const q of this.occ.get(l)||[]){if(q===c)continue;const f=d+q.s;if(f<=0)continue;if(f<E+q.T.L/2)need+=q.T.L+3;else if(q.v<3.5&&f-q.T.L/2-E<room){room=f-q.T.L/2-E;c.hq=q}}
        for(const[cs,xi]of l.cr){const f=d+cs;if(f>Z[k].a&&f<E+c.T.L+3&&this.crossed(this.X[xi],l,cs)){c.br='people';return w}}d+=l.T}
      const me=this.all[0];if(me.T.L>1&&me.v<3){const o=this.tb||={};for(let f=E;f<E+c.T.L+3;f+=2){this.way(c,f,o);if(Math.hypot(o.x-me.x,o.y-me.y)<2.6){c.br='you';return w}}}
      if(room<need){c.br='room '+room.toFixed(0)+'<'+need.toFixed(0);return w}}
    for(let i=k;i<m;i++){const{a,b,z}=Z[i];z.p.h[z.e].add(c);c.res.set(z,{a,b})}c.nx=m<Z.length?Z[m].a:99;return null}
  think(c,me,ppl){const v=c.v,T=c.T,vd=Math.max(3,c.l.v/3.6*c.f),D=Math.min(52,9+v*2.8),o=this.tmp||={};let a=1.5*(1-Math.pow(v/Math.min(vd,c.l.vc+.01),4)),why=0;const hold=(gap,vl,w)=>{const q=this.idm(v,vd,gap,vl);if(q<a){a=q;why=w}};a=Math.max(a,-2);let yl=0,pj=c.lj,pd=-c.ld;const SL=[];
    let d=-c.s,l=c.l;for(let i=-1;i<c.plan.length&&d<D;i++){l=i<0?c.l:c.plan[i];const dn=i<0?0:d;
      if(i>=0&&l.vc<v){const n=(v*v-l.vc*l.vc)/(2*Math.max(dn,.6));if(n>.9)a=Math.min(a,-n)}
      if(l.s&&!(d+l.s[0]>T.L/2-1&&l.s[1]===pj&&d+l.s[0]-pd<48)){const ds=d+l.s[0]-T.L/2-.4;if(d+l.s[0]>T.L/2-1){pj=l.s[1];pd=d+l.s[0]}const sl={d:d+l.s[0],stop:ds>D};if(ds>-1.2)SL.push(sl);if(ds>-1.2&&ds<D){const S=this.sig.state(l.s[1],l.s[2]);let rt=0;for(let k=i+1;k<i+4&&k<c.plan.length;k++)if(c.plan[k].t===2)rt=1;c.arrow=S.r&&rt;if(S.c==='a'&&ds<=v*v/5.6)c.go=l.i;else if(S.c==='g')c.go=-1;if(S.c==='r'&&!(S.r&&rt)&&!(c.go===l.i&&ds<v*v/9)||S.c==='a'&&c.go!==l.i){hold(Math.max(ds,.2),0,1);sl.stop=true;for(const[z,q]of c.res)if(q.a>sl.d-.5){z.p.h[z.e].delete(c);c.res.delete(z)}}
          // keep the junction clear: wait at the line until there is room on the far side
          else if(v<5&&ds<9&&c.yt<7&&this.busyJ(c,l.s[1]))hold(Math.max(ds,.2),0,2)}}
      for(const[cs,xi]of l.cr){const ds=d+cs-T.L/2-2.3;if(ds>-.6&&ds<D){const x=this.X[xi];if(this.crossed(x,l,cs)||x.wait>0&&x.j<0&&ds>v*v/6)hold(Math.max(ds,.2),0,1)}}
      // turning right on a plain green: wait for oncoming traffic
      const e=d+l.T-T.L/2;const nx=c.plan[i+1];if(nx&&nx.t===2&&nx.j&&!c.arrow&&e>-1&&e<16&&c.yt<11){const p=this.at(l,l.T,o),px=p.x,py=p.y,k=Math.hypot(p.dx,p.dy)||1,ux=p.dx/k,uy=p.dy/k;let y=0;for(const q of this.all){if(q===c||q.v<1.2)continue;const rx=q.x-px,ry=q.y-py,f=rx*ux+ry*uy,s=rx*uy-ry*ux;if(f>1&&f<12+q.v*3.2&&Math.abs(s)<17&&Math.sin(q.h)*ux+Math.cos(q.h)*uy<-.75){y=1;break}}if(y){yl=1;if(!l.z.length&&!nx.z.length)hold(Math.max(e,.2),0,2)}}
      // joining a bigger road: let the traffic there go first
      if(l.y&&e>-1&&e<15&&c.yt<9){const p=this.at(l,l.T,o),px=p.x,py=p.y;let y=0;for(const q of this.all){if(q===c||q.v<1)continue;const rx=px-q.x,ry=py-q.y,r=Math.hypot(rx,ry);if(r<9+q.v*2.4&&r>2&&Math.abs(wrap(q.h-c.h))>.35&&(rx*Math.sin(q.h)+ry*Math.cos(q.h))/r>.45){y=1;break}}if(y){yl=1;if(!l.z.length&&!nx?.z.length)hold(Math.max(e,.2),0,2)}}
      d+=l.T}
    const bw=this.book(c,yl,SL);if(bw!==null)hold(Math.max(bw,.2),0,2);
    // whatever is really in the way
    const hw=T.W/2+.28;let blk=null;for(let s=T.L/2+.4;s<D&&!blk;s+=s<14?1.1:1.9){this.way(c,s,o);const k=Math.hypot(o.dx,o.dy)||1,ux=o.dx/k,uy=o.dy/k;for(const q of this.all){if(q===c||c.ghost>0&&q===c.gq)continue;const rx=q.x-o.x,ry=q.y-o.y;if(Math.abs(rx)+Math.abs(ry)>14)continue;const al=Math.sin(q.h)*ux+Math.cos(q.h)*uy;const f=-(rx*Math.sin(q.h)+ry*Math.cos(q.h)),r=-(rx*Math.cos(q.h)-ry*Math.sin(q.h));if(Math.abs(f)<q.T.L/2+.35&&Math.abs(r)<q.T.W/2+hw){if(al<-.7&&!c.l.t&&q!==me)continue;blk=q;hold(Math.max(s-T.L/2-.4,.2),Math.max(0,q.v*al),3);break}}
      if(!blk&&s<26)for(const w of ppl){const rx=w.x-o.x,ry=w.y-o.y;if(w.road&&rx*rx+ry*ry<(hw+.75)**2){blk=w;hold(Math.max(s-T.L/2-1.2,.2),0,1);break}}}
    c.blk=blk;c.why=why;if(why!==2||c.br!=='taken'&&c.br[0]!=='r')c.hq=null;c.a=Math.max(-7.5,a)}
  update(dt,me,ppl,o){ // me: {x,y,h,v,T}, o: {night, dens, fx, fy}
    if(!this.on){for(const k in this.K)this.K[k].m.count=0;this.sh.m.count=this.pool.m.count=0;this.glow.m.visible=false;this.dyn.length=0;return}this.glow.m.visible=true;this.t+=dt;this.all=[me,...this.cars];if(!this.cars.length)for(const l of this.L)for(const z of l.z){z.p.h[0].clear();z.p.h[1].clear()}
    this.occ=new Map;for(const c of this.cars){const q=this.occ.get(c.l);q?q.push(c):this.occ.set(c.l,[c])}
    if(dt>0){for(let i=this.cars.length;i--;){const c=this.cars[i],dx=c.x-me.x,dy=c.y-me.y,d=Math.hypot(dx,dy),vis=d<130&&(dx*o.fx+dy*o.fy)/d>.2;if(d>245||(c.stuck>60&&!vis)||c.stuck>90&&d>30){this.drop(c);this.cars.splice(i,1)}}
      const want=Math.round(Math.min(this.max,(this.nT||4000)/72)*o.dens);if((this.sT=(this.sT||0)-dt)<0){this.sT=.22;if(this.cars.length<want)this.spawn(me,60,215,o.fx,o.fy)}
      for(const c of this.cars){c.tick-=dt;if(c.tick<=0){c.tick=.09;this.fill(c);this.think(c,me,ppl);
          if(c.v<.2&&c.why===2)c.yt+=.09;else if(c.v>2.5)c.yt=0;
          if(c.v<.2&&(c.why===2&&!(c.hq&&c.hq.v<.2&&(c.hq.why===1||!c.hq.stuck))||c.why===3&&(!c.blk?.id||c.blk.stuck>0||c.blk.v>.2)))c.stuck+=.09;else if(c.v>1.5||c.why===1||c.why===2||c.why===3&&c.blk?.id&&!c.blk.stuck)c.stuck=0;
          // blocked by you standing still: go round, if the next lane is free
          if(c.blk===me&&me.v<.4&&c.v<.3&&c.stuck>5&&c.l.r>=3&&!c.ot&&c.k!=='bus'){let ok=1;const p={};for(const f of[-10,-4,2,8,14]){c.off=3.1;this.way(c,f,p);c.off=0;for(const q of this.cars)if(q!==c&&Math.hypot(q.x-p.x,q.y-p.y)<3.4)ok=0;if(this.surf&&this.surf(p.x+.9*Math.cos(c.h),-(p.y-.9*Math.sin(c.h)))!==3)ok=0}if(ok)c.ot=3.1}
          else if(c.stuck>3&&c.blk&&c.blk!==me&&c.blk.T&&c.ghost<=0&&this.jam(c)){c.ghost=4;c.gq=c.blk;c.stuck=0;this.stat.stuck++}
          if(c.ot){const rx=me.x-c.x,ry=me.y-c.y,f=rx*Math.sin(c.h)+ry*Math.cos(c.h);if(f<-6.5||Math.hypot(rx,ry)>28)c.ot=0}}
        if(c.v<.2&&c.res.size&&(c.rt=(c.rt||0)-dt)<0){c.rt=1;this.yieldRing(c)}
        if(c.ghost>0)c.ghost-=dt;const dO=c.ot-c.off,mv=Math.min(Math.abs(dO),(.25+c.v*.28)*dt);if(mv>0)c.off+=Math.sign(dO)*mv;
        const s0=c.s;c.v=Math.max(0,c.v+c.a*dt);if(c.v<.05&&c.a<=0)c.v=0;c.s+=c.v*dt;c.ld+=c.v*dt;for(const[z,q]of c.res){q.a-=c.v*dt;q.b-=c.v*dt;if(q.b<-c.T.L/2-.3){z.p.h[z.e].delete(c);c.res.delete(z)}}
        if(c.l.s&&s0+c.T.L/2<c.l.s[0]&&c.s+c.T.L/2>=c.l.s[0]&&!(c.lj===c.l.s[1]&&c.ld<48)){c.lj=c.l.s[1];c.ld=0;const S=this.sig.state(c.l.s[1],c.l.s[2]);if(S.c==='r'&&!c.arrow)this.stat.ran++}
        while(c.s>c.l.T){c.s-=c.l.T;c.past.unshift(c.l);c.past.length>14&&c.past.pop();c.l=c.plan.shift()||this.next(c.l,c.k);this.fill(c)}
        const b=c.T.b,f=this.way(c,b,this.p1||={}),fx=f.x,fy=f.y,r=this.way(c,-b,this.p2||={});const h=Math.atan2(fx-r.x,fy-r.y);c.x=(fx+r.x)/2;c.y=(fy+r.y)/2;c.turn=wrap(h-c.h)/Math.max(dt,.001);c.h=h;c.sp+=c.v*dt/.32}}
    // draw
    for(const k in this.K)this.K[k].n=0;const O=this.o,bl=this.t%.74<.37,N=this.cars.length;this.dyn.length=0;let i=0;for(const c of this.cars){const K=this.K[c.k],n=K.n++;let ind=0,d=c.l.T-c.s;if(c.l.t===1||c.l.t===2)ind=c.l.t===1?-1:1;else for(const p of c.plan){if(d>34)break;if(p.t){ind=p.t===1?-1:1;break}d+=p.T}if(c.ot)ind=1;const lit=o.lit?1:0,br=c.a<-.5||c.v<.15?1:0;
      O.q.setFromAxisAngle(O.Y,-c.h);O.p.set(c.x,.012,-c.y);O.s.setScalar(1);O.M.compose(O.p,O.q,O.s);K.m.setMatrixAt(n,O.M);K.c.setXYZ(n,c.col.r,c.col.g,c.col.b);K.st.setXYZW(n,br,bl?ind:0,c.sp%6.2832,lit);
      O.s.set(c.T.W*1.45,1,c.T.L*1.18);O.p.y=.03;O.M.compose(O.p,O.q,O.s);this.sh.m.setMatrixAt(i,O.M);this.sh.a.setX(i,.62);
      const s=Math.sin(c.h),k=Math.cos(c.h),H=c.T.L/2;O.s.set(6.4,1,17);O.p.set(c.x+s*(H+8),.034,-(c.y+k*(H+8)));O.M.compose(O.p,O.q,O.s);this.pool.m.setMatrixAt(i,O.M);this.pool.a.setX(i,lit*.34);
      for(let j=0;j<4;j++){const e=j<2?1:-1,w=(j%2?1:-1)*c.T.wx,g=i*4+j;this.gp.setXYZ(g,c.x+s*H*e+k*w,c.T.hi+(e<0?.1:0),-(c.y+k*H*e-s*w));this.gd.setXY(g,s*e,-k*e);if(e>0)this.glow.set(g,lit?[1.5,1.35,1.1]:[0,0,0]);else this.glow.set(g,lit||br?[.3*lit+.75*br,.008,.004]:[0,0,0])}
      if(Math.abs(c.x-me.x)+Math.abs(c.y-me.y)<22)for(const f of c.T.L>8?[-.4,-.2,0,.2,.4]:c.T.L>3?[-.3,0,.3]:[-.25,.25])this.dyn.push([c.x+s*c.T.L*f,-(c.y+k*c.T.L*f),c.T.W*.5]);i++}
    for(let j=N*4;j<(this.lastN||0)*4;j++)this.glow.set(j,[0,0,0]);this.lastN=N;
    for(const k in this.K){const K=this.K[k];K.m.count=K.n;K.m.visible=K.n>0||this.warm>0;K.m.instanceMatrix.needsUpdate=K.c.needsUpdate=K.st.needsUpdate=true}
    for(const q of[this.sh,this.pool]){q.m.count=N;q.m.instanceMatrix.needsUpdate=q.a.needsUpdate=true}this.pool.m.visible=!!o.lit||this.warm>0;this.warm--;this.gp.needsUpdate=this.gd.needsUpdate=true;this.glow.flush()}
}
