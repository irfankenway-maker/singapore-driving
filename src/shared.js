// Uniforms and shader parts shared by everything lit in the world.
import * as THREE from 'three';
export const U={
  uTime:{value:0},uWet:{value:0},uRain:{value:0},uNight:{value:0},uLamp:{value:0},uLit:{value:0},uFlash:{value:0},
  uExt:{value:new THREE.Vector4(-700,-700,700,250)},tL:{value:null},tL2:{value:null},
  uHeadP:{value:new THREE.Vector3()},uHeadD:{value:new THREE.Vector3(0,0,-1)},uHead:{value:0},
  uFogC:{value:new THREE.Color()},uFogS:{value:new THREE.Color()},uFogD:{value:.00085},uSunD:{value:new THREE.Vector3(0,1,0)},
  tR:{value:null},uRefM:{value:new THREE.Matrix4()},uRef:{value:0},uSky:{value:new THREE.Color()}
};
// what the street lamps and buildings do to a spot: the town's own picture, or the moving one of the expressway (its fourth channel is the road's height)
export const LMAP=/* glsl */`uniform sampler2D tL2;float uGy0=0.;
vec3 lmap(vec3 p){vec2 u=vec2((p.x-uExt.x)/(uExt.z-uExt.x),(-p.z-uExt.y)/(uExt.w-uExt.y));vec3 t=texture2D(tL,u).rgb;vec2 e=step(vec2(0.),u)*step(u,vec2(1.));vec4 q=texture2D(tL2,p.xz/1200.);vec2 a=abs(p.xz-cameraPosition.xz);q=mix(q,vec4(0.,1.,0.,.2824),smoothstep(420.,490.,max(a.x,a.y)));float i=e.x*e.y;uGy0=mix(q.a*21.25-6.,0.,i);return mix(q.rgb,t,i);}`;
export const COMMON=/* glsl */`
uniform float uTime,uWet,uRain,uNight,uLamp,uLit,uFlash,uHead,uFogD,uRef;uniform vec4 uExt;uniform sampler2D tL,tR;uniform vec3 uHeadP,uHeadD,uFogC,uFogS,uSunD,uSky;uniform mat4 uRefM;
varying vec3 vW;varying vec3 vWN;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+.37);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
${LMAP}
// street lamps are baked into a top-down light map, so 390 lamps cost one texture read
vec3 lampLight(vec3 p,vec3 n,vec3 lm){float up=clamp(n.y,0.,1.),h=max(0.,p.y-uGy0);float v=mix((.42+.35*max(0.,-n.y))*exp(-max(0.,h-1.)*.16),1.,up)*smoothstep(10.5,7.,h);
  return uLamp*(vec3(1.,.86,.68)*lm.r*8.5*v+vec3(1.,.9,.72)*lm.b*.34*exp(-h*.3));}
vec3 headLight(vec3 p,vec3 n,out float on){vec3 v=p-uHeadP;float d=length(v);vec3 l=v/max(d,.01);vec3 r=normalize(cross(uHeadD,vec3(0.,1.,0.)));float f=dot(l,uHeadD),a=dot(l,r),e=l.y;
  float b=exp(-a*a*7.)*step(0.,f)*smoothstep(.02+max(0.,a)*-.05,-.035,e)+.05*exp(-a*a*4.)*step(0.,f)*exp(-abs(e)*6.);
  on=uHead*b*760./(60.+d*d)*exp(-d*.012);float c=on*clamp(dot(n,-l)*1.6+.12,0.,1.);
  // what stands upright close by is lit softly, the way eyes and cameras even it out: no white-hot car backs
  c=mix(c,c/(1.+c*1.7),1.-abs(n.y));return vec3(1.,.93,.82)*c;}
vec3 fogIt(vec3 c,vec3 p,vec3 cam){vec3 v=p-cam;float d=length(v);v/=d;float f=1.-exp(-pow(d*uFogD,1.25));float s=pow(max(0.,dot(v,uSunD)),6.);return mix(c,mix(uFogC,uFogS,s),f);}
`;
export const patch=(m,{vert='',vhead='',head='',map='',rough='',normal='',emissive='',ao=true,key='',local=false,spec='',uniforms={}}={})=>{
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec3 vWN;uniform float uTime;'+vhead)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert)
      .replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 w=vec4(transformed,1.);vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;wn=mat3(instanceMatrix)*wn;
      #endif
      vW=(modelMatrix*w).xyz;vWN=normalize(mat3(modelMatrix)*wn);}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+COMMON+head)
      .replace('#include <map_fragment>',map||'#include <map_fragment>')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+rough)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal)
      .replace('#include <aomap_fragment>',ao?`#include <aomap_fragment>
      {vec3 lm=lmap(vW);float a=mix(1.,lm.g,smoothstep(9.,2.,vW.y-uGy0));reflectedLight.indirectDiffuse*=a;reflectedLight.indirectSpecular*=mix(a,1.,.3);reflectedLight.directDiffuse*=mix(1.,a,.35);${spec}}`:'#include <aomap_fragment>')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 wn=normalize(vWN)*(gl_FrontFacing?1.:-1.);float ho;vec3 lit=${local?'vec3(0.)':'lampLight(vW,wn,lmap(vW))'}+headLight(vW,wn,ho)*${local?'0.':'1.'}+uFlash*vec3(.8,.88,1.)*(.35+.65*max(wn.y,0.));totalEmissiveRadiance+=diffuseColor.rgb*(1.-metalnessFactor*.9)*lit;${emissive}}`)
      .replace('#include <fog_fragment>','')
      .replace('#include <opaque_fragment>',`${local?'':'outgoingLight=fogIt(outgoingLight,vW,cameraPosition);'}\n#include <opaque_fragment>`);
  };m.customProgramCacheKey=()=>key;return m;};
