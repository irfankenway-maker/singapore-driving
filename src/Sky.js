// Sky is painted into a cube map one face at a time, so rich clouds cost almost nothing per frame.
import * as THREE from 'three';import {U} from './shared.js';
const D=Math.PI/180,LAT=1.4335,LON=103.777;
// Sun position from the date (NOAA short form). t = JS time in ms
export function sunPos(t){const d=t/864e5-10957.5,g=(357.529+.98560028*d)*D,q=280.459+.98564736*d,l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=(23.439-3.6e-7*d)*D,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dec=Math.asin(Math.sin(e)*Math.sin(l)),gm=(18.697374558+24.06570982441908*d)%24,H=(gm*15+LON)*D-ra,s=Math.asin(Math.sin(LAT*D)*Math.sin(dec)+Math.cos(LAT*D)*Math.cos(dec)*Math.cos(H)),az=Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(LAT*D)-Math.sin(LAT*D)*Math.cos(H));return new THREE.Vector3(Math.cos(s)*Math.sin(az),Math.sin(s),-Math.cos(s)*Math.cos(az))}
const FS=/* glsl */`precision highp float;varying vec3 vD;uniform vec3 uS;uniform float uC,uDk,uT,uN,uDusk;uniform vec3 uZ,uHz,uSc;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+.37);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float cl(vec2 p){float b=fb(p*.55+vec2(uT*.004,0.)),d=fb(p*1.7+7.);return b*.72+d*.34;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),sd=max(0.,dot(d,uS));
 vec3 c=mix(uHz,uZ,pow(1.-pow(1.-y,3.2),.9));
 vec2 az=normalize(d.xz+1e-5),as=normalize(uS.xz+1e-5);float tw=max(0.,dot(az,as));
 c+=uDusk*(vec3(1.25,.46,.12)*exp(-y*6.5)*pow(tw,2.)*.85+vec3(.6,.2,.3)*exp(-abs(y-.2)*5.)*(.35+.65*tw)*.42);
 c+=uSc*(pow(sd,9.)*.09+pow(sd,90.)*.28)*(1.-uC*.9);
 if(uN>.01){vec2 s=d.xz/(1.+d.y)*160.;vec2 i=floor(s);float r=h(i);float st=smoothstep(.988,1.,r)*smoothstep(.45,.0,length(fract(s)-.5));c+=st*uN*.5*(1.-uC)*smoothstep(.05,.4,y);c+=uN*vec3(.055,.036,.022)*exp(-y*5.);}
 if(d.y>.005){vec2 p=d.xz/(d.y+.16)*1.15;float e=cl(p),th=mix(.72,.28,uC),a=smoothstep(th,th+mix(.17,.32,uC),e);
  float l1=cl(p+as*.16),l2=cl(p+as*.42);float sh=clamp((e-l1)*3.2+(e-l2)*1.5+.55,0.,1.);float den=smoothstep(th,th+.5,e);
  vec3 lit=mix(uHz*.62+uZ*.18,vec3(1.)*(uSc*.62+uHz*.42),sh)*(1.-den*.36);vec3 grey=mix(uHz*.78,uHz*.34,den);lit=mix(lit,grey,smoothstep(.45,1.,uC));lit*=mix(1.,.42,uDk*(.4+.6*den));
  lit+=uDusk*vec3(.9,.34,.13)*(.18+.6*pow(tw,2.))*(1.-den*.6)*(1.-uC*.7);lit+=pow(sd,14.)*uSc*(1.-a)*.35;
  c=mix(c,lit,a*smoothstep(.005,.1,d.y));}
 if(d.y<0.)c=mix(c,uHz*.55,smoothstep(0.,-.25,d.y));
 gl_FragColor=vec4(max(c,0.),1.);}`;
const lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export class Sky{
  constructor(r,scene,size){this.r=r;this.scene=scene;this.a=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:false});this.b=this.a.clone();this.k=0;this.face=0;this.mix=1;this.pm=new THREE.PMREMGenerator(r);this.envRT=null;this.last=null;
    this.u={uS:{value:new THREE.Vector3()},uC:{value:0},uDk:{value:0},uT:{value:0},uN:{value:0},uDusk:{value:0},uZ:{value:new THREE.Color()},uHz:{value:new THREE.Color()},uSc:{value:new THREE.Color()}};
    this.ps=new THREE.Scene();this.pm_=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.ShaderMaterial({uniforms:this.u,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:FS,side:THREE.BackSide,depthTest:false,depthWrite:false}));this.pm_.frustumCulled=false;this.ps.add(this.pm_);this.cam=new THREE.CubeCamera(.1,10,this.a);
    this.mesh=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({uniforms:{a:{value:this.a.texture},b:{value:this.b.texture},m:{value:1},uS:this.u.uS,uSc:this.u.uSc,uC:this.u.uC,uFlash:U.uFlash},depthWrite:false,depthTest:true,side:THREE.BackSide,
      vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 vD;uniform samplerCube a,b;uniform float m,uC,uFlash;uniform vec3 uS,uSc;void main(){vec3 d=normalize(vD),q=vec3(-d.x,d.yz);vec3 c=mix(textureCube(a,q).rgb,textureCube(b,q).rgb,m);float s=dot(d,uS);c+=uSc*smoothstep(.99985,.99994,s)*9.*(1.-smoothstep(.35,.7,uC))*step(0.,d.y+.02);c*=1.+uFlash*3.;c+=uFlash*vec3(.16,.18,.24);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=-1;scene.add(this.mesh);
    this.sun=new THREE.DirectionalLight(0xffffff,3);scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight(0xffffff,0x444444,0);scene.add(this.hemi)}
  // cover 0..1, dark 0..1
  set(sun,cover,dark,time){const u=this.u,e=sun.y,day=sm(-.1,.22,e),night=1-sm(-.2,-.02,e),dusk=sm(-.2,.0,e)*(1-sm(.06,.36,e))*(1-cover*.72);this.day=day;this.night=night;
    u.uS.value.copy(sun);u.uC.value=cover;u.uDk.value=dark;u.uT.value=time;u.uN.value=night;u.uDusk.value=dusk;const dim=1-.42*cover-.36*dark;
    u.uZ.value.setRGB(lerp(.0035,.075,day)*dim,lerp(.0055,.2,day)*dim,lerp(.014,.52,day)*dim).lerp(new THREE.Color(.33,.37,.41).multiplyScalar(day*dim),cover*.85);u.uHz.value.setRGB(lerp(.016,.56,day),lerp(.015,.7,day),lerp(.019,.86,day)).multiplyScalar(dim).lerp(new THREE.Color(.56,.6,.63).multiplyScalar(Math.max(.02,day)*dim),cover*.8);
    const w=sm(0,.34,e);this.sunC=new THREE.Color(1,lerp(.5,.95,w),lerp(.2,.86,w));const pow=sm(-.03,.16,e)*(1-sm(.3,.85,cover)*.94);u.uSc.value.copy(this.sunC).multiplyScalar(sm(-.08,.1,e)*1.15);
    this.sun.color.copy(this.sunC);this.sun.intensity=5.4*pow;U.uSunD.value.copy(sun);U.uSky.value.setRGB(pow*1.4,0,0);
    this.hemi.color.setRGB(1,.93,.82);this.hemi.groundColor.setRGB(.52,.47,.4);this.hemi.intensity=.6*day*dim+.04;this.scene.environmentIntensity=1.15;const fc=U.uFogC.value.copy(u.uHz.value).multiplyScalar(.93);U.uFogS.value.copy(fc).add(new THREE.Color(this.sunC).multiplyScalar(.24*pow+.35*dusk*(sun.y>-.1?1:0)));U.uNight.value=1-sm(-.06,.1,e)*(1-dark*.35)}
  step(faces=1){const rt=this.k?this.b:this.a,c=this.cam,r=this.r;if(this.mix<1){this.mix=Math.min(1,this.mix+.012);this.mesh.material.uniforms.m.value=this.k?1-this.mix:this.mix;if(this.mix<1)return}
    if(c.coordinateSystem!==r.coordinateSystem){c.coordinateSystem=r.coordinateSystem;c.updateCoordinateSystem()}c.updateMatrixWorld();const o=r.getRenderTarget(),tm=r.toneMapping;r.toneMapping=THREE.NoToneMapping;
    for(let i=0;i<faces;i++){r.setRenderTarget(rt,this.face);r.render(this.ps,c.children[this.face]);this.face++;if(this.face===6){this.face=0;this.k^=1;this.mix=0;this.env(rt.texture);break}}r.setRenderTarget(o);r.toneMapping=tm}
  env(){ // reflections and soft light come from a small copy of the sky, remade only when the sky has really changed
    const u=this.u,k=[u.uS.value.x,u.uS.value.y,u.uS.value.z,u.uC.value,u.uDk.value],L=this.last;if(L&&k.every((v,i)=>Math.abs(v-L[i])<.02))return;this.last=k;this.e??=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:false});for(let i=0;i<6;i++){this.r.setRenderTarget(this.e,i);this.r.render(this.ps,this.cam.children[i])}const n=this.envRT=this.pm.fromCubemap(this.e.texture,this.envRT);this.scene.environment=n.texture}
  now(){const k=this.k;this.mix=1;this.face=0;this.step(6);this.mix=1;this.mesh.material.uniforms.m.value=k?1:0}
}
