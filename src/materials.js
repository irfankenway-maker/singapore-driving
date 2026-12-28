import * as THREE from 'three';import {U,patch} from './shared.js';
const bmp=async u=>createImageBitmap(await(await fetch(u)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
async function arrayTex(u,srgb,aniso,size){const b=await bmp(u),S=b.width,n=b.height/S,c=new OffscreenCanvas(size,size*n),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';
  // scale layer by layer so neighbours do not bleed
  for(let i=0;i<n;i++)x.drawImage(b,0,i*S,S,S,0,i*size,size,size);const d=x.getImageData(0,0,size,size*n).data;b.close();
  const t=new THREE.DataArrayTexture(new Uint8Array(d.buffer),size,size,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
async function tex(u,{srgb=true,aniso=4,alpha=true,mip=true}={}){const b=await bmp(u);const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=aniso;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.needsUpdate=true;return t}
export async function makeMaterials(q,maxAniso){
  const an=Math.min(q.aniso,maxAniso),D='data/';
  const [c,n,marks,signs,leaves,light]=await Promise.all([arrayTex(D+'layers_c.webp',true,an,q.tex),arrayTex(D+'layers_n.webp',false,Math.min(4,an),q.tex),tex(D+'marks.webp',{srgb:false,aniso:an}),tex(D+'signs.webp',{aniso:an}),tex(D+'leaves.webp',{aniso:2}),tex(D+'light.png',{srgb:false,mip:false,aniso:1})]);
  U.tL.value=light;const X={tC:{value:c},tN:{value:n}};
  const world=patch(new THREE.MeshStandardMaterial({roughness:1,metalness:0}),{key:'world',uniforms:X,
    vhead:'attribute vec4 aCol;varying vec4 vC;varying vec2 vU;',vert:'vC=aCol;vU=uv/256.;',
    head:`uniform highp sampler2DArray tC,tN;varying vec4 vC;varying vec2 vU;float gM,gP,gL,gWet;vec3 gN;float ripple(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=h12(i),t=fract(uTime*(.9+h*.5)+h*7.);vec2 o=(vec2(h12(i+7.),h12(i+3.))-.5)*.5;float d=length(f-o)-t*.4;return sin(d*60.)*smoothstep(.06,0.,abs(d))*(1.-t);}`,
    map:`float L=floor(vC.a*255.+.5);gL=L;vec3 N0=normalize(vWN);bool flat_=abs(N0.y)>.6;vec2 tu=vec2(-N0.z,N0.x);vec2 pu=flat_?vW.xz:vec2(dot(vW.xz,normalize(tu+1e-5)),-vW.y);
      float sc=L<.5?.36:L<1.5?.45:L<2.5?.3333:L<3.5?.42:L<4.5?.3:L<5.5?.22:1.;vec2 uvv=L<7.5?pu*sc:vU;float lay=min(L,15.);
      vec3 tx=texture(tC,vec3(uvv,lay)).rgb;vec3 nr=texture(tN,vec3(uvv,lay)).rgb;gM=nr.b;gN=vec3(nr.xy*2.-1.,0.);vec3 col=vC.rgb*vC.rgb*(vC.rgb*.3+.7);
      if(L<3.5){vec2 q=mat2(.8,.6,-.6,.8)*vW.xz;vec3 t2=texture(tC,vec3(q*sc*.23,lay)).rgb;tx=mix(tx,t2,.42);float m=vn(vW.xz*.11)*.6+vn(vW.xz*.6)*.4;
        if(L<.5){tx*=.78+.42*m;float w=vn(vec2(vW.x*.9,vW.z*.9)*.35);tx=mix(tx,tx*vec3(.72,.71,.7),smoothstep(.62,.8,w)*.5);}
        else if(L>2.5){tx=mix(tx*vec3(.42,.54,.33),tx*vec3(.86,.80,.50),m);tx*=.72+.56*vn(vW.xz*2.3+4.);tx=mix(tx,tx*vec3(1.3,1.2,.62),smoothstep(.55,.8,vn(vW.xz*.045+20.))*.7);tx=mix(tx,vec3(.2,.155,.095)*(.6+.8*m),smoothstep(.74,.9,vn(vW.xz*.33+9.))*.55);}
        else tx*=.82+.34*m;}
      else if(L>4.5&&L<5.5||L>8.5&&L<9.5)tx*=.93+.1*vn(vW.xz*.4+vW.y*.3);
      if(L>7.5&&L<10.5&&!flat_){tx*=.88+.2*h12(floor(vU*vec2(2.,1.))+floor(dot(N0.xz,vW.xz)));tx*=1.-.34*smoothstep(.45,.85,vn(vec2(pu.x*1.4,vW.y*.07)))-.16*smoothstep(.55,.9,vn(vec2(pu.x*5.,vW.y*.3)));tx*=.86+.2*vn(vec2(pu.x*.09,vW.y*.06));float fy=fract(vU.y);if(L<8.5)tx*=1.-.36*smoothstep(.80,1.,fy)-.18*smoothstep(.16,.0,fy);tx=mix(tx,tx*vec3(.66,.62,.54),smoothstep(5.2,3.,vW.y)*.45*vn(pu*vec2(1.1,2.)));}
      gP=0.;gWet=0.;
      if(L>7.5&&L<14.5){float w=smoothstep(.46,.66,min(tx.r,min(tx.g,tx.b)));tx=mix(tx,tx*col,w*(1.-gM));}else tx*=col;
      if(L<4.5&&N0.y>.5&&uWet>0.){float pd=smoothstep(.5,.74,vn(vW.xz*.22+3.)*.65+vn(vW.xz*.9)*.35);gWet=uWet*(L<.5?1.:L>2.5&&L<3.5?.25:.75);gP=gWet*mix(.35,1.,pd)*(L>2.5&&L<3.5?.2:1.);tx*=mix(1.,.4,gWet*.9);}
      else if(uWet>0.&&L<14.5)tx*=mix(1.,.86,uWet);
      diffuseColor.rgb=L>15.5?vec3(.75):tx;`,
    spec:'float gs=gL>2.5&&gL<3.5?.2:1.;reflectedLight.directSpecular*=gs;reflectedLight.indirectSpecular*=gs*mix(1.,.3,gWet);',
    rough:`roughnessFactor=gL<4.5?mix(.62+gM*.4,.98,.35):gL<5.5?.86:gL<6.5?.42:gL<7.5?.95:mix(.86,.09,gM*step(gL,14.5));if(gL>5.5&&gL<6.5)metalnessFactor=.25;roughnessFactor=mix(roughnessFactor,mix(.34,.05,gP),gWet);`,
    normal:`{vec3 T=flat_?vec3(1.,0.,0.):normalize(vec3(tu.x,0.,tu.y)),B=flat_?vec3(0.,0.,-1.):vec3(0.,1.,0.);float ns=gL<7.5?.9:1.;ns*=1.-gP*.93;vec3 wn=normalize(normalize(vWN)+(T*gN.x+B*gN.y)*ns*(1.-smoothstep(40.,140.,vViewPosition.z)));
      if(gP>.2&&uRain>.05&&vViewPosition.z<26.){float r=ripple(vW.xz*3.1)+ripple(vW.xz*4.3+11.);wn.x+=r*.09*uRain;wn.z+=r*.07*uRain;wn=normalize(wn);}
      gN=wn;normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
    emissive:`if(gL>15.5)totalEmissiveRadiance=vec3(1.,.88,.7)*uLamp*14.;
      if(gL>7.5&&gL<14.5&&gM>.3){float d=dot(vWN.xz,vW.xz);vec2 cell=floor(vU+vec2(.0));float half_=floor(fract(vU.x)*2.);float r=h12(cell*vec2(1.7,3.1)+floor(d*.5)*.37+half_*5.);float o=step(r,uLit*(gL>13.5?.15:1.));vec3 wc=mix(vec3(1.,.72,.4),vec3(.86,.95,1.),step(.55,fract(r*17.)));totalEmissiveRadiance+=o*wc*(diffuseColor.rgb*1.6+.12)*gM*(.5+fract(r*41.))*uNight*1.15;}
      if(gL>9.5&&gL<10.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.78)*uNight*(.42+.4*smoothstep(.5,.0,fract(vU.y)));
      if((gL>8.5&&gL<9.5||gL>10.5&&gL<11.5||(gL>4.5&&gL<5.5&&vWN.y<-.5))&&vW.y<3.7&&vW.y>.13)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.94,.8)*uNight*.26;
      if(gL>4.5&&gL<5.5&&vWN.y<-.5&&vW.y>3.7)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.78)*uNight*.42;
      if(gWet>.02&&uRef>0.){vec4 rp=uRefM*vec4(vW,1.);vec2 ru=rp.xy/rp.w+gN.xz*.05;float dv=.004+.0022*(1.-gP);vec3 rc=texture2D(tR,ru).rgb*.36+texture2D(tR,ru+vec2(0.,dv*3.)).rgb*.22+texture2D(tR,ru-vec2(0.,dv*3.)).rgb*.22+texture2D(tR,ru+vec2(0.,dv*8.)).rgb*.1+texture2D(tR,ru-vec2(0.,dv*8.)).rgb*.1;
        vec3 vv=normalize(cameraPosition-vW);float fr=.03+.97*pow(1.-max(0.,vv.y),5.);totalEmissiveRadiance+=rc*fr*uRef*mix(.35,1.,gP)*gWet;}`});
  const decal=patch(new THREE.MeshStandardMaterial({roughness:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{key:'decal',uniforms:{tM:{value:marks}},
    vhead:'attribute vec4 aCol;varying vec4 vC;varying vec2 vU;',vert:'vC=aCol;vU=uv/32767.;',head:'uniform sampler2D tM;varying vec4 vC;varying vec2 vU;',
    map:`float a=texture2D(tM,vU).r;float w=vn(vW.xz*7.)*.5+vn(vW.xz*23.)*.5;a*=mix(1.,smoothstep(.12,.42,w),.75);diffuseColor=vec4(vC.rgb*vC.rgb*(.62+.2*vn(vW.xz*.8))*mix(1.,.95,uWet),a*.93);if(a<.02)discard;`,rough:'roughnessFactor=mix(.72,.42,uWet);'});
  const mkSign=tS=>patch(new THREE.MeshStandardMaterial({roughness:.45,alphaTest:.5}),{key:'sign',uniforms:{tS},
    vhead:'attribute vec4 aCol;varying vec4 vC;varying vec2 vU;',vert:'vC=aCol;vU=uv/32767.;',head:'uniform sampler2D tS;varying vec4 vC;varying vec2 vU;',
    map:`vec4 t=texture2D(tS,vU);if(t.a<.5)discard;diffuseColor.rgb=vC.a>.002?vC.rgb*vC.rgb*.5:t.rgb*vC.rgb*vC.rgb*.92;`,emissive:`float hh;headLight(vW,wn,hh);totalEmissiveRadiance+=step(vC.a,.002)*diffuseColor.rgb*(min(hh*5.,1.6)+uNight*.07);`});
  const sign=mkSign({value:signs}),tH={value:signs},hs=mkSign(tH);hs.visible=false;let hw=0;// the expressway has its own sheet of signs, fetched when the first of its map pieces arrives
  const signHw=()=>{if(!hw){hw=1;tex(D+'hw/signs.webp',{aniso:an}).then(t=>{tH.value=t;hs.visible=true},()=>{hw=0})}return hs};
  const foliage=(o={})=>patch(new THREE.MeshStandardMaterial({roughness:.8,side:THREE.DoubleSide,alphaTest:.45,...o}),{key:'leaf',uniforms:{tF:{value:leaves}},
    vhead:'attribute vec2 aAo;varying vec2 vU;varying vec2 vA;varying float vT;',
    vert:`vU=uv;vA=aAo;
     #ifdef USE_INSTANCING
     vec3 ip=vec3(instanceMatrix[3]);vT=fract(ip.x*.37+ip.z*.71);float sw=sin(uTime*1.1+ip.x+position.y*.4)*.5+sin(uTime*2.7+position.x*1.3+ip.z)*.25;transformed.xz+=sw*aAo.y*.09;
     #endif`,head:'uniform sampler2D tF;varying vec2 vU;varying vec2 vA;varying float vT;',
    map:`vec4 t=texture2D(tF,vU);float dd=length(vW-cameraPosition);t.a*=1.+clamp(dd/90.,0.,1.2);if(t.a<.45)discard;diffuseColor.rgb=t.rgb*t.rgb*1.0+t.rgb*.42;diffuseColor.rgb*=mix(vec3(.88,.95,.8),vec3(1.12,1.06,.86),vT)*mix(1.,.8,uWet);diffuseColor.rgb*=.35+.65*vA.x;`,
    normal:`normal=normalize((viewMatrix*vec4(normalize(vWN),0.)).xyz);`,rough:'roughnessFactor=mix(.86,.5,uWet);',spec:'material.specularColor*=.22;material.specularF90=.12;',
    emissive:`{vec3 vd=normalize(vW-cameraPosition);float tr=pow(max(0.,dot(vd,uSunD)),3.)*.9+.18;totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.1,.45)*tr*vA.x*uSky.r;}`});
  return {world,decal,sign,signHw,foliage,leaves,marks,signs}}
