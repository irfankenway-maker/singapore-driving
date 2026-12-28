// The people on the pavements, made here from rings of points: no downloaded models and no real person's likeness.
// Every point says which limb it belongs to and how far it follows each joint, so that elbows, knees and shoulders bend as one skin with no gaps.
// Metres, feet at y 0, facing -z.
import * as THREE from 'three';
// what a part is made of; the shader gives each its colour
export const MAT={skin:0,hair:1,shirt:2,legs:3,shoe:4,dark:5,white:6,lip:7,fore:8,shin:9,bag:10,sole:11};
const {skin,hair,shirt,legs,shoe,dark,white,lip,fore,shin,bag,sole}=MAT,sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
export const JOINT={sh:1.395,el:1.13,hip:.915,kn:.50,an:.085,neck:1.49};
class B{
  constructor(hi){this.hi=hi;this.p=[];this.w=[];this.x=[];this.i=[]}
  // a grid of rings: f(i,j) gives a point, weight(p) gives [first joint, second joint, third], shade(p) how much daylight reaches it
  grid(n,k,f,mat,part,weight,shade,cap=3){const b=this.p.length/3,N=n+1;for(let i=0;i<N;i++)for(let j=0;j<k;j++){const q=f(i/n,j/k*Math.PI*2,i);this.p.push(...q);const w=weight?weight(q):[0,0,0];this.w.push(part,w[0],w[1],mat);this.x.push(shade?shade(q):1,w[2]||0)}
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=b+i*k+j,c=b+i*k+(j+1)%k,d=a+k,e=c+k;this.i.push(a,c,d,c,e,d)}
    for(const[i,on]of[[0,cap&1],[n,cap&2]])if(on){let x=0,y=0,z=0;const s=b+i*k;for(let j=0;j<k;j++){x+=this.p[(s+j)*3];y+=this.p[(s+j)*3+1];z+=this.p[(s+j)*3+2]}const c=this.p.length/3,q=[x/k,y/k,z/k];this.p.push(...q);const w=weight?weight(q):[0,0,0];this.w.push(part,w[0],w[1],mat);this.x.push(shade?shade(q):1,w[2]||0);for(let j=0;j<k;j++)i?this.i.push(s+j,s+(j+1)%k,c):this.i.push(s+(j+1)%k,s+j,c)}}
  // rings stacked upwards: [y, centre x, centre z, half width, half depth, squareness]
  tube(R,k,mat,part,weight,shade,fold=0){k=this.hi?k:Math.max(5,Math.round(k*.55));if(!this.hi&&R.length>5)R=R.filter((r,i)=>i===0||i===R.length-1||i%2===0);
    this.grid(R.length-1,k,(u,a,i)=>{const r=R[i],e=r[5]??1,c=Math.cos(a),s=Math.sin(a),f=this.hi&&fold?1+fold*Math.sin(a*3+r[0]*47)*Math.sin(r[0]*61+a):1;return[r[1]+Math.sign(c)*Math.abs(c)**e*r[3]*f,r[0],r[2]-Math.sign(s)*Math.abs(s)**e*r[4]*f]},mat,part,weight,shade)}
  egg(c,r,mat,part,weight,n=6,k=8){if(!this.hi){n=4;k=5}this.grid(n,k,(u,a)=>{const t=(u*.94+.03)*Math.PI;return[c[0]+Math.sin(t)*Math.cos(a)*r[0],c[1]-Math.cos(t)*r[1],c[2]-Math.sin(t)*Math.sin(a)*r[2]]},mat,part,weight)}
  box(c,r,mat,part,weight,e=.35){this.tube([[c[1]-r[1],c[0],c[2],r[0]*.9,r[2]*.9,e],[c[1]-r[1]*.9,c[0],c[2],r[0],r[2],e],[c[1]+r[1]*.9,c[0],c[2],r[0],r[2],e],[c[1]+r[1],c[0],c[2],r[0]*.9,r[2]*.9,e]],8,mat,part,weight)}
  done(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(this.w,4));g.setAttribute('aX',new THREE.Float32BufferAttribute(this.x,2));g.setIndex(this.i);g.computeVertexNormals();return g}
}
// kind 0 a man, 1 a woman in trousers, 2 a woman in a headscarf and a long skirt, 3 a woman in a knee-length skirt
export function body(kind,hi=true){
  const b=new B(hi),W=kind>0,sc=kind===2,sk=kind>=2,J=JOINT,sx=W?.163:.186,T=W?.94:1;
  // --- the top: one piece from the hem to the collar, hanging over the trousers
  const hem=sc?.70:sk?.93:.865,tor=y=>.62+.38*sm(.84,1.05,y);
  const top=sc?[[hem,0,.004,.196,.150],[.80,0,.004,.186,.142],[.92,0,.004,.176,.132],[1.04,0,0,.152,.114],[1.14,0,0,.150,.112],[1.25,0,-.006,.160,.122],[1.34,0,0,.166,.112,.9],[1.40,0,.004,.150,.094,.9],[1.445,0,.006,.100,.074],[1.475,0,.004,.062,.060]]
    :W?[[hem,0,.004,sk?.150:.172,sk?.112:.130],[hem+.015,0,.004,sk?.152:.176,sk?.114:.134],[.95,0,.004,sk?.150:.164,sk?.112:.124],[1.05,0,0,.140,.104],[1.13,0,0,.140,.104],[1.24,0,-.008,.152,.120],[1.33,0,0,.160,.110,.9],[1.395,0,.004,.148,.092,.9],[1.435,0,.006,.102,.074],[1.468,0,.004,.066,.062],[1.478,0,.004,.058,.055]]
    :[[hem,0,.002,.170,.122,.92],[hem+.015,0,.002,.174,.126,.92],[.96,0,.002,.166,.120,.92],[1.06,0,0,.162,.116,.92],[1.16,0,0,.170,.120,.9],[1.27,0,-.004,.182,.126,.86],[1.345,0,.002,.184,.114,.84],[1.405,0,.006,.166,.094,.84],[1.445,0,.008,.112,.076,.95],[1.475,0,.004,.070,.066],[1.486,0,.004,.061,.058]];
  b.tube(top,18,shirt,0,null,p=>tor(p[1])*(1-.35*sm(.12,.17,Math.abs(p[0]))*sm(1.02,1.2,p[1])*(1-sm(1.28,1.36,p[1]))),.012);
  b.tube([[1.42,0,.012,.056,.056],[1.47,0,.010,.051,.053],[1.52,0,.004,.049,.054],[1.56,0,0,.050,.058]],10,skin,4,p=>[sm(1.45,1.53,p[1]),0,0],p=>.72);
  // --- arms: a sleeve with the arm inside it, narrower than the cloth all the way
  for(const s of[1,-1]){
    const wa=p=>[sm(1.445,1.325,p[1])*sm(sx-.085,sx-.02,Math.abs(p[0])),sm(J.el+.055,J.el-.055,p[1]),0],in_=p=>1-.32*sm(sx+.035,sx-.045,p[0]*s)*sm(1.40,1.28,p[1]),c=T;
    const end=1.185;
    b.tube([[end+.012,s*(sx+.024),0,.044*c,.046*c],[end,s*(sx+.025),0,.0585*c,.0615*c],[end+.03,s*(sx+.023),0,.0585*c,.062*c],[1.27,s*(sx+.017),0,.058*c,.063*c],[1.33,s*(sx+.008),.001,.060*c,.066*c],[1.385,s*(sx-.006),.003,.060*c,.066*c],[1.425,s*(sx-.026),.005,.052*c,.056*c],[1.447,s*(sx-.050),.006,.034*c,.036*c]],12,shirt,s,wa,in_,.02);
    // from inside the sleeve to the wrist: bare, or a long sleeve
    const L=[[.868,s*(sx+.053),-.010,.019,.018],[.90,s*(sx+.050),-.008,.0275,.026],[.96,s*(sx+.046),-.004,.033,.034],[1.03,s*(sx+.040),0,.040,.041],[1.09,s*(sx+.034),.002,.041,.043],[1.13,s*(sx+.030),.003,.0405,.043],[1.17,s*(sx+.026),.002,.043,.046],[1.225,s*(sx+.021),0,.044,.047]].map(r=>[r[0],r[1],r[2],r[3]*c,r[4]*c]);
    b.tube(L,10,fore,s,wa,in_);
    // the hand: a palm, bent fingers and a thumb
    const hx=s*(sx+.054);
    b.tube([[.700,hx-s*.012,-.030,.010,.018],[.715,hx-s*.010,-.028,.0135,.030],[.752,hx-s*.003,-.020,.015,.038],[.79,hx,-.014,.0165,.041],[.83,hx,-.011,.0185,.036],[.872,hx-s*.001,-.010,.0235,.0262],[.900,hx-s*.003,-.008,.0245,.0245]],8,skin,s,wa,p=>.97);
    if(hi)b.tube([[.752,hx-s*.012,-.060,.007,.008],[.775,hx-s*.010,-.057,.0105,.011],[.81,hx-s*.005,-.044,.0115,.014],[.84,hx,-.026,.010,.014]],6,skin,s,wa,p=>.95);
  }
  // --- legs
  const lx=W?.080:.086,hips=W?1.05:1;
  if(!sk)b.tube([[.775,0,.004,.085,.070],[.80,0,.004,.140,.098],[.85,0,.006,.160*hips,.114],[.91,0,.006,.160*hips,.114],[.97,0,.004,.150,.106],[1.0,0,.004,.140,.098]],14,legs,0,null,p=>.62+.3*sm(.78,.92,p[1]));
  for(const s of[1,-1]){const S=s*2,wl=p=>[sm(.955,.80,p[1]),sm(J.kn+.07,J.kn-.07,p[1]),sm(.125,.075,p[1])],in_=p=>(1-.38*sm(.07,-.005,p[0]*s)*sm(.45,.85,p[1]))*(.8+.2*sm(.05,.3,p[1]));
    if(!sk){
      // trousers: thigh to just below the knee, then the lower leg that shorts leave bare
      b.tube([[.445,s*(lx+.004),.004,.050,.054],[.435,s*(lx+.004),.004,.066,.071],[.50,s*(lx+.004),-.002,.0665,.072],[.56,s*(lx+.003),-.002,.070,.076],[.66,s*(lx+.002),0,.077,.085],[.76,s*lx,.002,.083*hips,.093],[.85,s*(lx-.004),.006,.080*hips,.098],[.93,s*(lx-.012),.006,.066,.088]],12,legs,S,wl,in_,.014);
      b.tube([[.078,s*(lx+.004),.012,.044,.050],[.070,s*(lx+.004),.012,.057,.066],[.115,s*(lx+.004),.012,.055,.063],[.20,s*(lx+.004),.012,.054,.060],[.30,s*(lx+.004),.012,.059,.066],[.38,s*(lx+.004),.008,.062,.068],[.47,s*(lx+.004),.002,.061,.066]],12,shin,S,wl,in_,.016);
      b.tube([[.05,s*(lx+.004),.018,.034,.038],[.12,s*(lx+.004),.016,.034,.038]],8,skin,S,wl);
    }else b.tube([[.05,s*lx,.018,.034,.038],[.10,s*lx,.016,.032,.036],[.17,s*lx,.014,.036,.040],[.28,s*lx,.014,.050,.054],[.37,s*lx,.008,.050,.054],[.46,s*lx,0,.050,.053],[.52,s*lx,-.002,.053,.056],[.66,s*lx,0,.066,.070]],10,skin,S,wl,in_);
    // the shoe: heel to toe, on a pale sole
    const X=s*(lx+.008),wf=()=>[1,1,1],F=[[.075,.030,.040],[.060,.038,.066],[.02,.041,.082],[-.03,.043,.070],[-.09,.046,.056],[-.14,.043,.046],[-.172,.030,.036]],k=hi?10:6,G=hi?F:F.filter((_,i)=>i%2===0);
    b.grid(G.length-1,k,(u,a,i)=>{const[z,w,h]=G[i],c=Math.cos(a),d=Math.sin(a);return[X+c*w,.018+Math.max(0,d)*(h-.012)+(d<0?d*.004:0),z]},shoe,S,wf,p=>.75+p[1]*2);
    b.grid(1,k,(u,a)=>[X+Math.cos(a)*.046,u*.022,-.048-Math.sin(a)*.130],sole,S,wf,p=>.8);
  }
  // skirts follow whichever leg is ahead at the front, and whichever is behind at the back
  if(sk){const lo=sc?.115:.47,n=hi?9:5,k=hi?18:10,U=sc?1:.62;b.grid(n,k,(u,a)=>{const y=mix(lo,.985,u),t=1-u,r=mix(.142,sc?.205:.190,sm(0,1,t*1.15)**.8),d=mix(.104,sc?.170:.158,sm(0,1,t*1.15)**.8),f=1+Math.sin(a*7)*.030*t*t;return[Math.cos(a)*r*f,y,.004-Math.sin(a)*d*f]},legs,3,p=>[sm(.95,.62,p[1])*U,sm(.62,.12,p[1])*(sc?.75:0),-Math.max(-1,Math.min(1,(p[2]-.004)/.10))],p=>.68+.32*sm(.95,.6,p[1]),1)}
  // --- the head
  const H=[0,1.622,-.012],wh=()=>[1,0,0],hd=(y,a,o=0)=>{/* y -1 the chin, 1 the crown; a: 0 the face, pi the back */const r=Math.sqrt(Math.max(0,1-y*y)),f=Math.cos(a),s=Math.sin(a),jaw=1-.30*sm(-.1,-1,y)*(f>0?1:.55),dn=sm(.1,-.9,y);let X=s*r**.86*(.0765+o)*jaw,Z=-f*r**(f>0?.72:.9)*((f>0?.094:.100)+o)*(f>0?1-.10*dn:1-.32*dn),Y=y*(.121+o);if(f>.3){const g=sm(.3,1,f);Z+=g*(.007*Math.exp(-(((y-.10)/.13)**2))-.004*Math.exp(-(((y+.86)/.16)**2)))}return[H[0]+X,H[1]+Y,H[2]+Z]};
  const hn=hi?13:7,hk=hi?18:10,yy=u=>-Math.cos((u*.97+.015)*Math.PI);
  b.grid(hn,hk,(u,a)=>hd(yy(u),Math.PI/2-a),skin,4,wh,p=>.80+.20*sm(1.50,1.58,p[1]));
  if(hi){
    b.grid(4,6,(u,a)=>{const y=mix(1.588,1.638,u),w=mix(.0165,.0065,u**.7),d=mix(.017,.004,u**.8);return[Math.cos(a)*w,y,-.099-Math.sin(a)*d+.006]},skin,4,wh,p=>.96);
    for(const s of[1,-1]){b.egg([s*.031,1.633,-.0935],[.0132,.0056,.0070],white,4,wh,5,8);b.egg([s*.0305,1.633,-.0985],[.0066,.0058,.0042],dark,4,wh,4,7);
      b.egg([s*.0315,1.6405,-.0955],[.0165,.0030,.0080],lip,4,wh,4,8);b.egg([s*.032,1.6525,-.0945],[.0185,W?.0026:.0036,.0075],hair,4,wh,4,8);if(!sc)b.egg([s*.077,1.622,.002],[.009,.028,.016],skin,4,wh,5,7)}
    b.egg([0,1.566,-.0945],[.0225,.0052,.0085],lip,4,wh,5,10);
  }else for(const s of[1,-1])b.egg([s*.031,1.635,-.094],[.014,.007,.008],dark,4,wh);
  // hair is the head's own shape, let out where hair grows and drawn in where it does not
  if(!sc){const line=a=>{const q=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));return q<1.05?mix(.56,.46,q/1.05):q<1.5?mix(.46,kind?-.25:-.02,sm(1.05,1.5,q)):mix(kind?-.25:-.02,-.62,sm(1.5,2.3,q))};
    b.grid(hi?16:9,hk,(u,a)=>{const A=Math.PI/2-a,y=mix(-.72,.999,u**.9),m=sm(line(A)-.10,line(A)+.10,y);return hd(y,A,mix(-.012,(W?.017:.0125)+(hi?.0022*Math.sin(A*9+y*7):0),m))},hair,4,wh,p=>.82+.18*sm(1.55,1.70,p[1]));
    if(kind===1)b.tube([[1.40,0,.128,.008,.010],[1.44,0,.130,.021,.020],[1.52,0,.128,.028,.026],[1.60,0,.116,.027,.026],[1.655,0,.098,.020,.024],[1.675,0,.080,.014,.020]],9,hair,4,wh);
    if(kind===3)b.tube([[1.415,0,.062,.066,.022],[1.43,0,.060,.082,.034],[1.50,0,.050,.089,.050],[1.57,0,.038,.090,.062],[1.64,0,.026,.086,.066],[1.69,0,.016,.070,.060]],14,hair,4,wh,p=>.8+.2*sm(1.42,1.6,p[1]),.03);
  }else{
    b.grid(hi?16:9,hk,(u,a)=>{const A=Math.PI/2-a,y=mix(-.985,.998,u),q=Math.abs(Math.atan2(Math.sin(A),Math.cos(A))),e=Math.hypot(q/.98,(y+.12)/.70),m=sm(.86,1.08,e);return hd(y,A,mix(-.012,.0135,m))},hair,4,wh,p=>.84+.16*sm(1.5,1.66,p[1]));
    b.tube([[1.262,0,-.030,.128,.112],[1.27,0,-.028,.146,.122],[1.33,0,-.012,.196,.130],[1.385,0,0,.206,.118],[1.43,0,.004,.168,.100],[1.47,0,.002,.104,.086],[1.52,0,-.002,.074,.082],[1.56,0,-.002,.068,.086]],18,hair,0,null,p=>.80+.2*sm(1.30,1.42,p[1]),.022);
  }
  // a rucksack and a phone, which the shader folds away for those without one
  b.tube([[.98,0,.150,.105,.040,.6],[1.0,0,.165,.130,.062,.6],[1.12,0,.172,.136,.074,.6],[1.27,0,.165,.128,.064,.6],[1.36,0,.150,.100,.042,.6]],10,bag,5,null,p=>.7+.3*sm(1,1.3,p[1]));
  for(const s of[1,-1])b.tube([[1.10,s*.115,-.100,.017,.014],[1.24,s*.112,-.122,.017,.014],[1.36,s*.106,-.104,.017,.014],[1.442,s*.098,-.030,.017,.018],[1.44,s*.096,.030,.017,.018],[1.36,s*.096,.105,.017,.014]],6,bag,5);
  b.box([sx+.040,.760,-.040],[.006,.072,.036],dark,6,()=>[1,1,0]);
  return b.done()}
// the vertex shader: unpack the colours, work out the walk, bend the limbs, and turn the light's direction with them
export const VHEAD=`attribute vec4 aW;attribute vec2 aX;attribute vec4 iC,iP,iQ;attribute vec2 iR;varying vec3 vCo;varying vec4 vCl;
vec3 upk(float f){vec3 c=vec3(floor(f/65536.),floor(mod(f/256.,256.)),mod(f,256.))/255.;return c*c;}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void bend(inout vec2 p,inout vec2 n,vec2 o,float a){p=o+rot(p-o,a);n=rot(n,a);}
vec3 leg(float f,float am){float h=(.41*sin(f)+.05)*am,k=(.10+.98*pow(max(0.,cos(f+.62)),1.7))*am+.02;return vec3(h,-k,-(h-k)*.62);}
float reach(vec3 l){return ${(J=>(J.hip-J.kn).toFixed(3)+'*cos(l.x)+'+(J.kn-J.an).toFixed(3))(JOINT)}*cos(l.x+l.y);}`;
export const VERT=`float fl=iQ.w,mt=aW.w;vec3 cS=upk(iC.x),cL=upk(iC.y),cK=upk(iC.z),cH=upk(iC.w),cB=upk(iR.x);
bool bLong=mod(fl,2.)>.5,bShort=mod(floor(fl/2.),2.)>.5,bBag=mod(floor(fl/4.),2.)>.5,bPh=mod(floor(fl/8.),2.)>.5;
vCo=mt<.5?cK:mt<1.5?cH:mt<2.5?cS:mt<3.5?cL:mt<4.5?upk(iR.y):mt<5.5?vec3(.012,.010,.010):mt<6.5?vec3(.50,.47,.44):mt<7.5?cK*vec3(.62,.42,.40):mt<8.5?(bLong?cS:cK):mt<9.5?(bShort?cK:cL):mt<10.5?cB:vec3(.42,.41,.39);
vCl=vec4(position,mt>1.5&&mt<2.5||mt>7.5&&mt<8.5&&bLong?1.+floor(fl/16.):mt>2.5&&mt<3.5||mt>8.5&&mt<9.5&&!bShort?.5:0.);vCo*=aX.x;
float pt=abs(aW.x),sd=sign(aW.x),am=iP.y;vec2 q=vec2(-transformed.z,transformed.y),nn=vec2(-objectNormal.z,objectNormal.y);
// long trousers and long sleeves run on without a step where the short ones would end
if(mt>8.5&&mt<9.5&&!bShort){float u=1.+.16*smoothstep(.16,.44,q.y);transformed.x=sd*.088+(transformed.x-sd*.088)*u;q.x*=u;}
if(mt>7.5&&mt<8.5&&bLong){float u=1.+.34*smoothstep(1.00,1.17,q.y),x0=sd*.205;transformed.x=x0+(transformed.x-x0)*u;q.x*=u;}
vec3 lA=leg(iP.x,am),lB=leg(iP.x+3.14159,am);
if(pt<.5||pt>4.5&&pt<5.5){float g=iP.w*exp(-pow((q.y-1.04)/.17,2.));q.x+=g*max(0.,.3+q.x*8.)*.055;transformed.x*=1.+g*.10;}
if(pt>.5&&pt<1.5||pt>5.5){if(pt>5.5)sd=1.;float s=sd>0.?1.:-1.,f=iP.x+(s>0.?3.14159:0.),ho=s>0.?iQ.x:0.;transformed.x+=s*iP.w*.028;
 float a1=mix(sin(f)*.36*am+.03+iP.z*.35,.40,ho),a2=mix(.16+(.20+.20*sin(f-.3))*am,1.62,ho);
 if(pt>5.5&&!bPh){q=vec2(0.,1.2);transformed.x=0.;}
 bend(q,nn,vec2(0.,${JOINT.el}),a2*aW.z);bend(q,nn,vec2(0.,${JOINT.sh}),a1*aW.y);transformed.x-=s*ho*aW.z*.085;}
if(pt>1.5&&pt<2.5){vec3 l=sd>0.?lA:lB;bend(q,nn,vec2(-.012,${JOINT.an}),l.z*aX.y);bend(q,nn,vec2(0.,${JOINT.kn}),l.y*aW.z);bend(q,nn,vec2(0.,${JOINT.hip}),l.x*aW.y);}
if(pt>2.5&&pt<3.5){float fr=max(lA.x,lB.x),bk=min(lA.x+lA.y*.45,lB.x+lB.y*.45),a=mix(bk,fr,aX.y*.5+.5);a*=.86;bend(q,nn,vec2(0.,${JOINT.hip}),a*aW.y);}
if(pt>4.5&&pt<5.5&&!bBag){q=vec2(0.,1.2);transformed.x=0.;}
if(pt>3.5&&pt<4.5){float h=1.+(iQ.z-1.)*aW.y;q=vec2(0.,1.46)+(q-vec2(0.,1.46))*h;transformed.x*=h;float y=iQ.y*aW.y,c=cos(y),s=sin(y);vec2 o=vec2(transformed.x,q.x);transformed.x=o.x*c+o.y*s;q.x=o.y*c-o.x*s;o=vec2(objectNormal.x,nn.x);objectNormal.x=o.x*c+o.y*s;nn.x=o.y*c-o.x*s;bend(q,nn,vec2(0.,1.50),(-.42*iQ.x+iP.z*.75)*aW.y);}
// shoulders turn against the hips, the back leans, and the lower foot always stands on the ground
if(pt<1.5||pt>3.5){float u=smoothstep(.95,1.4,q.y),t=-.10*sin(iP.x)*am*u;transformed.x+=q.x*t;q.x-=transformed.x*t;bend(q,nn,vec2(0.,.95),-(iP.z+.035*am)*smoothstep(.92,1.25,q.y));q.y+=.004*sin(uTime*1.5+iC.x*.01)*u*(1.-am);}
q.y-=${(JOINT.hip-JOINT.an).toFixed(3)}-max(reach(lA),reach(lB));transformed.x+=.018*cos(iP.x)*am*smoothstep(.0,.9,q.y);
transformed.z=-q.x;transformed.y=q.y;objectNormal.z=-nn.x;objectNormal.y=nn.y;
#ifndef FLAT_SHADED
vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*objectNormal));
#endif
`;
// cloth: a fine weave, soft creases, and stripes on some shirts
export const FHEAD='varying vec3 vCo;varying vec4 vCl;';
export const FMAP='{vec3 c=vCo;if(vCl.w>.2){float n=sin(vCl.y*46.+sin(vCl.x*31.+vCl.z*17.)*1.7)*sin(vCl.x*38.-vCl.y*13.);c*=1.+.035*n;if(vCl.w>1.5&&vCl.w<2.5)c=mix(c,c*.35+.32,step(.5,fract(vCl.y*17.)));}diffuseColor.rgb=c;}';
export const pack=c=>{const q=v=>Math.round(Math.sqrt(Math.max(0,Math.min(1,v)))*255);return q(c.r)*65536+q(c.g)*256+q(c.b)};
