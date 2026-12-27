// Builds every texture the world uses. CC0 photo materials + facades, markings, signs and leaves drawn here.
import sharp from 'sharp';import fs from 'node:fs';
const T='raw/textures/',O='public/data/',S=512;fs.mkdirSync(O,{recursive:true});
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+R()*(b-a);
const raw=(b,ch,s=S)=>sharp(b).resize(s,s,{fit:'fill'}).toColourspace('srgb').ensureAlpha().raw().toBuffer();
const svg=(w,h,b)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Helvetica Neue,Arial" >${b}</svg>`);
const rect=(x,y,w,h,f,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
// ---------- texture-array layers: colour (rgb + a) and normal (xy) + occlusion
const col=[],nor=[];
async function photo(id,{tint=[1,1,1],gamma=1,sat=1,rough=1,bright=1}={}){
  const f=k=>`${T}${id}/${id}_1K-JPG_${k}.jpg`;
  const c=await raw(await sharp(f('Color')).modulate({saturation:sat,brightness:bright}).toBuffer()),n=await raw(f('NormalGL')),r=await raw(f('Roughness')),a=fs.existsSync(f('AmbientOcclusion'))?await raw(f('AmbientOcclusion')):null;
  const C=Buffer.alloc(S*S*4),N=Buffer.alloc(S*S*4);
  for(let i=0;i<S*S;i++){for(let k=0;k<3;k++)C[i*4+k]=Math.min(255,255*Math.pow(c[i*4+k]/255,gamma)*tint[k]);C[i*4+3]=Math.min(255,r[i*4]*rough);N[i*4]=n[i*4];N[i*4+1]=n[i*4+1];N[i*4+2]=a?a[i*4]:255;N[i*4+3]=255}
  col.push(C);nor.push(N);}
// drawn layer: colour svg, height svg (white = out), mask svg (white = glass)
async function drawn(color,height,mask,k=5){
  const c=await raw(svg(S,S,color)),h=await raw(svg(S,S,rect(0,0,S,S,'#808080')+height)),m=await raw(svg(S,S,rect(0,0,S,S,'#000')+mask));
  const C=Buffer.alloc(S*S*4),N=Buffer.alloc(S*S*4),H=(x,y)=>h[(((y+S)%S)*S+((x+S)%S))*4]/255;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4;C[i]=c[i];C[i+1]=c[i+1];C[i+2]=c[i+2];C[i+3]=m[i];
    const dx=(H(x-1,y)-H(x+1,y))*k,dy=(H(x,y+1)-H(x,y-1))*k,l=Math.hypot(dx,dy,1);N[i]=127+127*dx/l;N[i+1]=127+127*dy/l;
    let oc=0;for(const[a,b]of[[-7,0],[7,0],[0,-9],[0,6],[-4,-14]])oc+=Math.max(0,H(x+a,y+b)-H(x,y));N[i+2]=255*Math.max(.35,1-oc*.55);N[i+3]=255}
  col.push(C);nor.push(N);}
const grime=(n=26,o=.05)=>Array.from({length:n},()=>{const x=rr(0,512),h=rr(30,200);return rect(x,rr(0,400),rr(2,9),h,'#4a4436',`opacity="${o*rr(.3,1)}"`)}).join('');
const glass=(x,y,w,h,panes,curt)=>{let o=rect(x,y,w,h,'#2c3a42');for(let i=0;i<panes;i++){const a=x+w*i/panes,b=w/panes,q=R();if(curt&&q<.62)o+=rect(a,y,b,h*(q<.25?1:rr(.3,.8)),['#d9cdb4','#b9c3c4','#8d9fa8','#c9a88f','#e4e0d4'][R()*5|0],'opacity=".8"');o+=`<path d="M${a} ${y+h}L${a+b*.7} ${y}h${b*.25}L${a+b*.3} ${y+h}z" fill="#9fb8c4" opacity=".13"/>`}return o};
const frame=(x,y,w,h,panes,c='#c9ccca',t=4)=>{let o=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="${t}"/>`;for(let i=1;i<panes;i++)o+=rect(x+w*i/panes-t/2,y,t,h,c);return o};
const grille=(x,y,w,h,s=11)=>{let o='';for(let a=x+s;a<x+w;a+=s)o+=rect(a,y,1.3,h,'#dfe2e0','opacity=".75"');for(let b=y+h/4;b<y+h-2;b+=h/4)o+=rect(x,b,w,1.3,'#dfe2e0','opacity=".75"');return o};
const W='#f2f1ed';
await photo('Asphalt031',{gamma:1.25,bright:.82,sat:.5});            // 0 road
await photo('Asphalt023S',{gamma:.95,sat:.4,bright:.95});             // 1 car-park road
{// 2 footpath: brushed concrete slabs with joints every 1.5 m
 const f=await sharp(`${T}Concrete034/Concrete034_1K-JPG_Color.jpg`).resize(S,S).modulate({brightness:.78,saturation:.5}).toBuffer();
 const b=await sharp(f).composite([{input:svg(S,S,rect(0,0,S,S,'#b8ab93','opacity=".16"')+rect(0,0,4,S,'#5d5a52')+rect(0,0,S,4,'#5d5a52')+rect(254,0,3,S,'#6b675e')+rect(0,254,S,3,'#6b675e')+grime(30,.1))}]).png().toBuffer();
 const c=await raw(b),n=await raw(`${T}Concrete034/Concrete034_1K-JPG_NormalGL.jpg`);const C=Buffer.from(c),N=Buffer.from(n);for(let i=0;i<S*S;i++){C[i*4+3]=205;const x=i%S%255,y=(i/S|0)%255,j=x<4||y<4;N[i*4+2]=j?150:255;N[i*4+3]=255}col.push(C);nor.push(N);}
await photo('Grass001',{gamma:.8,sat:.82,bright:1.1});               // 3 grass
await photo('Concrete034',{bright:.86,sat:.4});                       // 4 concrete
await photo('PaintedPlaster017',{bright:1.12,sat:.2,rough:1.1});      // 5 painted wall
{const C=Buffer.alloc(S*S*4,255),N=Buffer.alloc(S*S*4,255);for(let i=0;i<S*S;i++){C[i*4+3]=110;N[i*4]=N[i*4+1]=127}col.push(C);nor.push(N)} // 6 painted metal
await photo('Bark012',{sat:.45,bright:.62});                          // 7 bark
{// 8 HDB window side: 2 bays (6.4 m) x 1 floor (2.8 m)
 const w1=[44,130,196,196],w2=[318,176,70,110],w3=[418,130,64,150];
 await drawn(rect(0,0,S,S,W)+grime()+rect(0,0,S,10,'#d9d7d0')+glass(...w1,3,1)+grille(...w1)+frame(...w1,3)+glass(...w2,1,0)+[0,1,2,3,4].map(i=>rect(318,180+i*22,70,10,'#aebbc0')).join('')+frame(...w2,1,'#c9ccca',3)+glass(...w3,1,1)+grille(...w3,10)+frame(...w3,1)+rect(280,0,9,S,'#e3e2dc')+rect(289,0,3,S,'#a9a79f')+rect(262,0,5,S,'#e6e5df')+
  rect(120,372,86,64,'#dcdcd6')+`<circle cx="152" cy="404" r="25" fill="#8b8e8c"/><circle cx="152" cy="404" r="20" fill="#5f6361"/>`+rect(186,380,14,48,'#b7b8b2')+rect(114,436,98,6,'#8b8b85')+rect(36,328,212,8,'#d4d2ca')+rect(36,336,212,14,'#55524a','opacity=".18"'),
  rect(36,326,212,12,'#fff')+rect(...w1,'#1c1c1c')+rect(...w2,'#282828')+rect(...w3,'#1c1c1c')+rect(280,0,9,S,'#d8d8d8')+rect(262,0,5,S,'#c8c8c8')+rect(120,372,86,64,'#f4f4f4')+rect(0,0,S,8,'#d0d0d0'),
  rect(...w1,'#fff')+rect(...w2,'#777')+rect(...w3,'#fff'));}
await drawn(rect(0,0,S,S,W)+grime(14,.04),'','');                     // 9 blank painted wall with streaks
{// 10 corridor back wall: front doors, gates, louvre windows (2 bays x 1 floor)
 const door=(x,c)=>rect(x,150,84,330,'#6e665c')+rect(x+5,156,74,324,c)+Array.from({length:8},(_,i)=>rect(x+6+i*9.4,156,2.4,324,'#d6d3c8')).join('')+[210,300,390].map(y=>rect(x+5,y,74,3,'#d6d3c8')).join('')+rect(x+8,250,66,18,'#d6d3c8','opacity=".5"');
 const lv=(x,w)=>glass(x,170,w,150,2,1)+Array.from({length:11},(_,i)=>rect(x,174+i*13.4,w,5,'#c6cfce','opacity=".72"')).join('')+frame(x,170,w,150,2,'#e4e4de');
 await drawn(rect(0,0,S,S,'#efece3')+rect(0,0,S,60,'#cfccc2')+rect(0,420,S,92,'#b9b3a6')+grime(20,.05)+door(30,'#7a4a34')+lv(132,108)+door(286,'#3f5d6b')+lv(388,108)+rect(150,428,44,62,'#8a6a4c')+rect(156,434,32,10,'#c33d32')+`<circle cx="424" cy="456" r="24" fill="#4c7a35"/><circle cx="446" cy="446" r="18" fill="#5e9142"/>`+rect(414,470,34,28,'#a55c37')+rect(210,440,20,50,'#d9b53a')+rect(236,110,32,20,'#fff7dc'),
  rect(30,150,84,330,'#404040')+rect(132,170,108,150,'#303030')+rect(286,150,84,330,'#404040')+rect(388,170,108,150,'#303030')+rect(150,428,44,62,'#d0d0d0'),
  rect(132,170,108,150,'#fff')+rect(388,170,108,150,'#fff'));}
{// 11 ground-floor shutters and glass shops (2 bays)
 await drawn(rect(0,0,S,S,'#e8e5dc')+rect(0,0,S,104,'#f3f3ee')+rect(14,18,226,70,'#c4362c')+rect(270,18,228,70,'#1f6f8f')+rect(28,44,130,16,'#fff')+rect(286,44,150,16,'#fff')+glass(14,112,226,390,3,0)+rect(20,300,210,180,'#a77f52','opacity=".7"')+rect(30,180,60,100,'#e2c15a','opacity=".6"')+frame(14,112,226,390,3)+rect(270,112,228,390,'#aeb2b1')+Array.from({length:26},(_,i)=>rect(270,112+i*15,228,3,'#8c908f')).join(''),
  rect(14,112,226,390,'#383838')+Array.from({length:26},(_,i)=>rect(270,112+i*15,228,6,'#5c5c5c')).join(''),rect(14,112,226,390,'#fff')+rect(14,18,226,70,'#888')+rect(270,18,228,70,'#888'));}
await drawn(rect(0,0,S,S,'#23262a')+rect(0,0,S,70,'#c9c8c2')+rect(0,300,S,212,W)+rect(0,300,S,10,'#d2d0c8')+grime(20,.07)+rect(236,70,40,230,'#8d8c86'),rect(0,70,S,230,'#101010')+rect(236,70,40,230,'#707070'),''); // 12 multi-storey car park
{const g=[60,120,180,220],g2=[310,120,140,220];await drawn(rect(0,0,S,S,W)+grime(12,.04)+glass(...g,2,1)+frame(...g,2,'#5b4a3d',7)+glass(...g2,2,1)+frame(...g2,2,'#5b4a3d',7)+rect(48,342,204,10,'#cbc7bb')+rect(298,342,164,10,'#cbc7bb')+rect(0,470,S,14,'#d6d1c4'),rect(...g,'#202020')+rect(...g2,'#202020')+rect(48,342,204,10,'#eee')+rect(298,342,164,10,'#eee')+rect(0,466,S,20,'#ddd'),rect(...g,'#fff')+rect(...g2,'#fff'));} // 13 landed house
{await drawn(rect(0,0,S,S,W)+rect(0,372,S,140,W)+glass(0,140,S,190,8,0)+frame(0,140,S,190,8,'#dfe3e2',5)+rect(0,330,S,14,'#bfbdb4')+rect(0,96,S,12,'#c9c7be')+grime(12,.05),rect(0,140,S,190,'#202020')+rect(0,92,S,18,'#f0f0f0'),rect(0,140,S,190,'#fff'));} // 14 school / public building
{let l='';for(let i=0;i<2600;i++){const x=rr(-10,522),y=rr(-10,522),g=rr(40,120);l+=`<ellipse cx="${x}" cy="${y}" rx="${rr(5,12)}" ry="${rr(3,6)}" transform="rotate(${rr(0,180)} ${x} ${y})" fill="rgb(${g*.55|0},${g|0},${g*.28|0})"/>`}
 await drawn(rect(0,0,S,S,'#1c2c10')+l,'','');for(let i=3;i<S*S*4;i+=4)col.at(-1)[i]=0;} // 15 hedge
const n=col.length;// occlusion goes into colour; the glass/roughness mask goes into the normal map's blue channel
for(let l=0;l<n;l++)for(let i=0;i<S*S*4;i+=4){const o=.35+.65*nor[l][i+2]/255;for(let k=0;k<3;k++)col[l][i+k]*=o;nor[l][i+2]=col[l][i+3];col[l][i+3]=255}
await sharp(Buffer.concat(col),{raw:{width:S,height:S*n,channels:4}}).removeAlpha().webp({quality:88}).toFile(O+'layers_c.webp');
await sharp(Buffer.concat(nor),{raw:{width:S,height:S*n,channels:4}}).removeAlpha().webp({quality:86}).toFile(O+'layers_n.webp');
await sharp(Buffer.concat(col),{raw:{width:S,height:S*n,channels:4}}).removeAlpha().resize(256).png().toFile('shots/layers.png');

// ---------- road marking atlas (white glyphs, alpha). Rows: arrows, then words
const AW=2048,AH=1536,mk={};let A='',px=0;
const st=(d,w=26)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}"/>`,hd=(x,y,r,s=1)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 -84L42 34H-42z" fill="#fff"/>`;
// glyphs are drawn 200 x 500 px for a 1.2 x 4.5 m arrow
const G={D:st('M100 500V110')+hd(100,84,0,.98),A:st('M78 500V190Q78 160 108 160H120')+hd(142,160,90,.8),E:st('M122 500V190Q122 160 92 160H80')+hd(58,160,-90,.8),
 B:st('M118 500V110')+hd(118,84,0,.95)+st('M118 330Q118 280 84 280H78',22)+hd(52,280,-90,.62),C:st('M82 500V110')+hd(82,84,0,.95)+st('M82 330Q82 280 116 280H122',22)+hd(148,280,90,.62),
 F:st('M100 500V200Q100 170 72 170H66')+st('M100 200Q100 170 128 170H134')+hd(46,170,-90,.64)+hd(154,170,90,.64),I:st('M100 500V110')+hd(100,84,0,.85)+st('M100 340Q100 300 72 300H66',20)+st('M100 340Q100 300 128 300H134',20)+hd(44,300,-90,.55)+hd(156,300,90,.55),
 G:st('M150 500L70 180')+hd(56,120,-14,.95),H:st('M50 500L130 180')+hd(144,120,14,.95),P:st('M118 500V110')+hd(118,84,0,.95)};
delete G.P;for(const k in G){A+=`<g transform="translate(${px} 0)">${G[k]}</g>`;mk['a'+k]=[px,0,200,500];px+=214}
const word=(k,x,y,w,h)=>{A+=`<text x="${x+w/2}" y="${y+h*.985}" font-size="100" font-weight="bold" text-anchor="middle" fill="#fff" transform="translate(${x+w/2} ${y+h}) scale(${k.length>1?Math.min(1.3,w/(k.length*80)):2.6} ${h/74}) translate(${-(x+w/2)} ${-(y+h*.985)})">${k}</text>`;mk['w'+k]=[x,y,w,h]};
let wx=0,wy=512;for(const k of ['SLOW','AHEAD','HUMP','BUS','X-ING','40','CAR','SCHOOL','STRIPS','DOWN','ONLY','LORRY','MOTOR','CYCLE','TAXI','STOP','NO','PARKING','LOOK','LEFT','RIGHT']){const w=k.length>5?300:k.length<4?180:250;if(wx+w>1780){wx=0;wy+=252}word(k,wx,wy,w,236);wx+=w+8}
A+=rect(1960,0,88,500,'#fff');mk.solid=[1980,20,48,440];
A+=`<g transform="translate(1830 520)"><path d="M0 0H200L100 440z" fill="none" stroke="#fff" stroke-width="26"/></g>`;mk.tri=[1826,516,210,450];
await sharp(svg(AW,AH,A)).png().toFile('shots/marks_atlas.png');await sharp('shots/marks_atlas.png').flatten({background:'#345'}).resize(1024).toFile('shots/marks_v.png');await sharp('shots/marks_atlas.png').extractChannel(3).toColourspace('b-w').webp({quality:92}).toFile(O+'marks.webp');

// ---------- signs
const SW=2560,SH=2560;const sg={};let Q='',sx=0,sy=0,rowh=0;
const items=[];const put=(k,w,h,body,mw,mh,shape='r')=>items.push([k,w,h,body,mw,mh,shape]);
const pack=()=>{for(const [k,w,h,body,mw,mh,shape] of items.sort((a,b)=>b[2]-a[2]||b[1]-a[1])){if(sx+w+4>SW){sx=0;sy+=rowh+4;rowh=0}Q+=`<g transform="translate(${sx} ${sy})"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg></g>`;sg[k]={r:[sx,sy,w,h],m:[mw,mh],s:shape};sx+=w+4;rowh=Math.max(rowh,h)}};
const RED='#d2232a',BLU='#0b57a4',CYN='#0a7cc4',YEL='#ffcf14',GRN='#00704a',BK='#161616';
const circ=(b,o='')=>`<circle cx="100" cy="100" r="98" fill="#fff"/><circle cx="100" cy="100" r="84" fill="#fff" stroke="${RED}" stroke-width="24"/>${b}${o}`;
const spd=n=>circ(`<text x="100" y="138" font-size="104" font-weight="bold" text-anchor="middle" fill="${BK}" letter-spacing="-5">${n}</text>`);
const warn=b=>`<path d="M100 6L196 176H4z" fill="${RED}" stroke="${RED}" stroke-width="10" stroke-linejoin="round"/><path d="M100 42L164 158H36z" fill="#fff"/>${b}`;
const plate=(w,h,f,b,br='#fff')=>`<rect width="${w}" height="${h}" rx="12" fill="${f}"/><rect x="6" y="6" width="${w-12}" height="${h-12}" rx="8" fill="none" stroke="${br}" stroke-width="5"/>${b}`;
const tx=(x,y,s,t,f='#fff',e='')=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="bold" text-anchor="middle" fill="${f}" ${e}>${t}</text>`;
const man=(x,y,s,f=BK)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="${f}" stroke-linecap="round" fill="none"><circle cx="0" cy="-40" r="8" fill="${f}" stroke="none"/><path d="M0 -28V-2" stroke-width="13"/><path d="M0 -2L-13 28M0 -2L12 12L16 30" stroke-width="8"/><path d="M0 -24L-15 -8M0 -24L15 -10" stroke-width="6"/></g>`;
const arr=(x,y,r,s,f)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 -50L34 -8H13V50H-13V-8H-34z" fill="${f}"/></g>`;
const no=b=>circ(b,`<path d="M42 42L158 158" stroke="${RED}" stroke-width="20"/>`);
const blueC=b=>`<circle cx="100" cy="100" r="98" fill="#fff"/><circle cx="100" cy="100" r="90" fill="${BLU}"/>${b}`;
put('1029',200,200,spd(40),.6,.6,'c');put('1004',200,200,spd(50),.6,.6,'c');put('1017',200,200,spd(60),.6,.6,'c');
put('1001',200,200,no(`<path d="M80 150V92Q80 78 94 78H112" stroke="${BK}" stroke-width="18" fill="none"/>`+arr(124,78,90,.55,BK)),.6,.6,'c');put('1002',200,200,no(`<path d="M120 150V92Q120 78 106 78H88" stroke="${BK}" stroke-width="18" fill="none"/>`+arr(76,78,-90,.55,BK)),.6,.6,'c');
put('1003',200,200,`<circle cx="100" cy="100" r="98" fill="#fff"/><circle cx="100" cy="100" r="92" fill="${RED}"/>`+rect(34,80,132,40,'#fff'),.6,.6,'c');
put('1007',200,200,circ(tx(100,122,56,'4.5m',BK)+`<path d="M100 32l14 20h-28zM100 168l14 -20h-28z" fill="${BK}"/>`),.75,.75,'c');
put('1008',200,200,`<circle cx="100" cy="100" r="96" fill="${RED}"/><circle cx="100" cy="100" r="72" fill="${BLU}"/><path d="M50 50L150 150" stroke="${RED}" stroke-width="20"/>`,.5,.5,'c');
put('5001',200,200,`<path d="M59 4H141L196 59V141L141 196H59L4 141V59z" fill="${RED}" stroke="#fff" stroke-width="7"/>`+tx(100,120,62,'STOP'),.7,.7,'c');
put('5002',200,180,`<path d="M100 174L4 8H196z" fill="${RED}" stroke="${RED}" stroke-width="8" stroke-linejoin="round"/><path d="M100 134L40 32H160z" fill="#fff"/>`+tx(100,58,22,'GIVE',BK)+tx(100,82,22,'WAY',BK),.75,.68,'v');
put('5007',200,200,blueC(arr(98,102,-135,1.25,'#fff')),.6,.6,'c');put('5005',200,200,blueC(arr(100,100,-90,1.25,'#fff')),.6,.6,'c');put('5006',200,200,blueC(arr(100,100,90,1.25,'#fff')),.6,.6,'c');put('5011',200,200,blueC(arr(64,108,-145,.95,'#fff')+arr(136,108,145,.95,'#fff')),.6,.6,'c');
put('2036',200,184,warn(`<path d="M50 146H150Q132 146 122 128Q100 104 78 128Q68 146 50 146z" fill="${BK}"/>`),.75,.69,'t');put('2025',200,184,warn(man(100,118,.98)+rect(54,148,92,5,BK)),.75,.69,'t');
put('2026',200,184,warn(man(84,122,.82)+man(120,126,.72)),.75,.69,'t');put('2024',200,184,warn(rect(84,70,32,80,BK)+`<circle cx="100" cy="84" r="10" fill="${RED}"/><circle cx="100" cy="110" r="10" fill="${YEL}"/><circle cx="100" cy="136" r="10" fill="#1fa04b"/>`),.75,.69,'t');
put('2006',200,184,warn(`<path d="M84 150V118Q84 106 98 100T112 82" stroke="${BK}" stroke-width="15" fill="none"/>`+arr(112,80,10,.45,BK)),.75,.69,'t');put('2007',200,184,warn(`<path d="M116 150V118Q116 106 102 100T88 82" stroke="${BK}" stroke-width="15" fill="none"/>`+arr(88,80,-10,.45,BK)),.75,.69,'t');
put('2048',200,184,warn(arr(108,108,0,.85,BK)+`<path d="M70 150L98 118" stroke="${BK}" stroke-width="13"/>`),.75,.69,'t');put('2051',200,184,warn(man(92,118,.98)+man(122,130,.6)),.75,.69,'t');
put('2042',200,300,`<rect width="200" height="300" rx="16" fill="#fff" stroke="${BK}" stroke-width="4"/><g transform="translate(10 6) scale(.9)">${warn(man(88,120,.85)+man(118,122,.8))}</g>`+tx(100,216,36,'Elderly',BK)+tx(100,258,36,'People',BK),.7,1.05);
put('2053',200,320,`<rect width="200" height="320" rx="16" fill="#fff" stroke="${BK}" stroke-width="4"/><g transform="translate(10 6) scale(.9)">${warn(man(100,112,.85)+[56,82,108,134].map(x=>rect(x,146,14,8,BK)).join(''))}</g>`+tx(100,212,38,'Raised',BK)+tx(100,254,38,'Zebra',BK)+tx(100,296,38,'Crossing',BK),.7,1.12);
put('2043',240,110,`<rect width="240" height="110" rx="10" fill="#e02424"/><rect x="5" y="5" width="230" height="100" rx="7" fill="none" stroke="#fff" stroke-width="4"/>`+tx(120,80,72,'SLOW'),.75,.34);
put('2035',220,190,plate(220,190,'#e02424',tx(110,62,44,'REDUCE')+tx(110,110,44,'SPEED')+tx(110,158,44,'NOW')),.9,.78);
put('1014',200,200,no(man(100,112,1.15)),.45,.45,'c');put('4006',200,90,`<rect width="200" height="90" rx="8" fill="#fff" stroke="${BK}" stroke-width="4"/>`+arr(100,45,90,.85,RED),.45,.2);put('4028',200,90,`<rect width="200" height="90" rx="8" fill="#fff" stroke="${BK}" stroke-width="4"/>`+rect(50,39,100,12,RED)+arr(40,45,-90,.6,RED)+arr(160,45,90,.6,RED),.45,.2);
put('3008',180,180,plate(180,180,CYN,`<path d="M62 140V82a28 28 0 0 1 56 0V104" stroke="#fff" stroke-width="20" fill="none"/>`+arr(118,112,180,.5,'#fff')),.6,.6);put('3433',180,240,plate(180,240,CYN,`<path d="M62 140V82a28 28 0 0 1 56 0V104" stroke="#fff" stroke-width="20" fill="none"/>`+arr(118,112,180,.5,'#fff')+tx(90,206,44,'50m')),.6,.8);
put('3005',180,180,plate(180,180,CYN,`<path d="M90 24L154 146H26z" fill="#fff"/>`+man(90,104,.95)+[48,72,96,120].map(x=>rect(x,136,12,6,BK)).join('')),.6,.6);put('3439',180,180,plate(180,180,CYN,`<path d="M90 24L154 146H26z" fill="#fff"/>`+man(90,104,.95)),.6,.6);
put('3012',180,180,plate(180,180,CYN,tx(90,146,150,'P')),.6,.6);put('3002',180,180,plate(180,180,CYN,rect(78,70,24,96,'#fff')+rect(48,40,84,30,'#d2232a')),.6,.6);
put('3134',200,400,`<rect width="200" height="196" rx="12" fill="${YEL}" stroke="${BK}" stroke-width="4"/><g transform="translate(16 12) scale(.84)">${warn(man(84,122,.82)+man(120,126,.72))}</g><g transform="translate(0 200)">${plate(200,200,'#1426c8',tx(100,62,46,'School')+tx(100,112,46,'Zone')+tx(100,164,27,'Drive Carefully'))}</g>`,.75,1.5);
put('3064',200,190,plate(200,190,CYN,tx(100,62,44,'End Of')+tx(100,110,44,'School')+tx(100,158,44,'Zone')),.7,.66);put('3478',200,190,plate(200,190,'#1426c8',tx(100,62,46,'Silver')+tx(100,112,46,'Zone')+tx(100,162,30,'Slow Down')),.75,.71);put('3479',200,190,plate(200,190,'#1426c8',tx(100,62,44,'End Of')+tx(100,110,44,'Silver')+tx(100,158,44,'Zone')),.7,.66);
put('2089',200,196,`<rect width="200" height="196" rx="12" fill="${YEL}" stroke="${BK}" stroke-width="4"/><g transform="translate(16 12) scale(.84)">${warn(man(82,122,.85)+man(118,122,.8))}</g>`,.75,.73);put('2090',200,196,`<rect width="200" height="196" rx="12" fill="#f0901e" stroke="${BK}" stroke-width="4"/><g transform="translate(16 12) scale(.84)">${warn(man(84,122,.82)+man(120,126,.72))}</g>`,.75,.73);
put('3066',240,170,plate(240,170,CYN,tx(120,58,36,'Left Turn')+tx(120,102,36,'Green Arrow')+tx(120,146,36,'Ahead')),1,.7);put('3475',220,170,plate(220,170,CYN,tx(110,58,38,'Traffic')+tx(110,102,38,'Police')+tx(110,146,34,'Camera')),.9,.7);
put('3157',200,250,plate(200,250,'#1a3f9c',rect(40,96,66,80,'#fff')+rect(50,108,46,24,'#1a3f9c')+arr(130,72,45,1,'#fff')+tx(100,210,26,'Give Way to')+tx(100,238,26,'Buses')),.7,.88);
put('3171',240,190,plate(240,190,CYN,[72,168].map(x=>arr(x,96,0,1.3,'#fff')).join('')+rect(118,30,4,130,'#fff','stroke-dasharray="8"')),1.2,.95);
put('chev',160,200,`<rect width="160" height="200" rx="10" fill="${YEL}" stroke="${BK}" stroke-width="5"/><path d="M112 20L52 100L112 180" stroke="${BK}" stroke-width="42" fill="none"/>`,.6,.75);put('chevr',160,200,`<rect width="160" height="200" rx="10" fill="${YEL}" stroke="${BK}" stroke-width="5"/><path d="M48 20L108 100L48 180" stroke="${BK}" stroke-width="42" fill="none"/>`,.6,.75);
put('barrier',512,100,`<rect width="512" height="100" fill="#fff"/>`+[0,1,2,3,4,5].map(i=>`<path d="M${i*100-40} 100L${i*100+20} 0H${i*100+70}L${i*100+10} 100z" fill="#e2231a"/>`).join(''),2.4,.47);
put('works',400,260,`<rect width="400" height="260" rx="10" fill="#f28a1c"/><rect x="8" y="8" width="384" height="244" rx="6" fill="none" stroke="${BK}" stroke-width="5"/>`+tx(200,88,50,'ROAD OPENS',BK)+tx(200,150,50,'IN A LATER',BK)+tx(200,212,50,'STAGE',BK),1.8,1.17);
put('busstop',160,230,`<rect width="160" height="230" rx="10" fill="#fff"/><rect x="6" y="6" width="148" height="110" rx="6" fill="#0b8a4a"/>`+rect(36,34,88,52,'#fff')+rect(44,42,72,20,'#0b8a4a')+`<circle cx="56" cy="90" r="9" fill="#fff"/><circle cx="104" cy="90" r="9" fill="#fff"/>`+tx(80,146,24,'BUS STOP',BK)+rect(24,160,112,8,'#889')+rect(24,176,90,8,'#889')+rect(24,192,104,8,'#889'),.5,.72);
put('mrt',300,150,`<rect width="300" height="150" rx="8" fill="#20242a"/><rect x="14" y="14" width="86" height="122" rx="8" fill="#d42e12"/>`+tx(57,92,44,'NS8')+tx(200,92,38,'Marsiling'),3,1.5);
put('ad1',300,420,plate(300,420,'#f5efe2',`<rect x="12" y="12" width="276" height="396" fill="#1c7c86"/><circle cx="205" cy="130" r="70" fill="#ffc65c"/><path d="M12 300Q90 210 160 280T288 250V408H12z" fill="#0e4e58"/>`+tx(150,360,40,'Take the')+tx(150,396,34,'scenic way')),1.2,1.7);
// street names: LTA green plates. Text is the real road name nearest the sign
const names=JSON.parse(fs.readFileSync('raw/names.json'));
for(const s of names.streets)put('st:'+s,512,84,`<rect width="512" height="84" rx="8" fill="${GRN}"/><rect x="4" y="4" width="504" height="76" rx="6" fill="none" stroke="#fff" stroke-width="3"/><text x="256" y="58" font-size="${Math.min(50,860/s.length)}" font-weight="bold" text-anchor="middle" fill="#fff">${s}</text>`,1.5,.246);
for(const s of names.dirs){const L=s.split('|'),h=30+L.length*78;put('ad:'+s,480,h,`<rect width="480" height="${h}" rx="12" fill="${GRN}"/><rect x="6" y="6" width="468" height="${h-12}" rx="8" fill="none" stroke="#fff" stroke-width="4"/>`+L.map((l,i)=>{const[a,t]=[l[0],l.slice(1)],y=54+i*78,r={'<':-90,'^':0,'>':90}[a],x=a==='>'?436:44;return arr(x,y,r,.52,'#fff')+`<text x="${a==='>'?396:86}" y="${y+16}" font-size="${Math.min(44,640/t.length)}" font-weight="bold" text-anchor="${a==='>'?'end':'start'}" fill="#fff">${t}</text>`}).join(''),2.6,2.6*h/480)}
for(let i=0;i<10;i++)put('n'+i,72,104,`<text x="36" y="96" font-size="126" font-weight="bold" text-anchor="middle" fill="#fff">${i}</text>`,1,1.44);
for(const c of 'ABCD')put('n'+c,72,104,`<text x="36" y="96" font-size="110" font-weight="bold" text-anchor="middle" fill="#fff">${c}</text>`,1,1.44);
pack();
if(sy+rowh>SH)throw Error('sign atlas overflow '+(sy+rowh));
await sharp(svg(SW,SH,Q)).resize(2048,2048).webp({quality:92,alphaQuality:95}).toFile(O+'signs.webp');await sharp(svg(SW,SH,rect(0,0,SW,SH,'#789')+Q)).resize(1400).png().toFile('shots/signs_atlas.png');
fs.writeFileSync('raw/atlas.json',JSON.stringify({mk,mw:AW,mh:AH,sg,sw:SW,sh:SH,layers:n}));

// ---------- leaf sprays: 2x2 atlas (rain tree, broadleaf, palm frond, shrub)
const LS=1024;let L='';
const leaf=(x,y,l,w,a,h,s,v)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0Q${w} ${-l*.45} 0 ${-l}Q${-w} ${-l*.45} 0 0z" fill="hsl(${h} ${s}% ${v}%)"/>`;
const spray=(ox,oy,fn)=>{L+=`<g transform="translate(${ox} ${oy})">${fn()}</g>`};
spray(0,0,()=>{let o='';for(let b=0;b<64;b++){const a=rr(0,6.28),r=Math.sqrt(R())*150,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r,d=a*57.3+90+rr(-55,55),n=9+R()*5|0,v=rr(17,36),h=rr(76,98);const dx=Math.sin(d/57.3),dy=-Math.cos(d/57.3);o+=`<path d="M${x} ${y}l${dx*n*8} ${dy*n*8}" stroke="hsl(70 25% 22%)" stroke-width="1.6"/>`;for(let i=0;i<n;i++){const X=x+dx*i*8,Y=y+dy*i*8,s=19*(1-Math.abs(i/n-.45)*.8);o+=leaf(X,Y,s,7,d+68,h,rr(38,54),v+rr(-4,5))+leaf(X,Y,s,7,d-68,h,rr(38,54),v+rr(-4,5))}}return o});
spray(512,0,()=>{let o='';for(let i=0;i<300;i++){const a=rr(0,6.28),r=Math.sqrt(R())*190;o+=leaf(256+Math.cos(a)*r,256+Math.sin(a)*r,rr(40,66),rr(15,22),a*57.3+90+rr(-70,70),rr(84,112),rr(36,55),rr(15,36))}return o});
spray(0,512,()=>{let o=`<path d="M256 506Q250 260 256 14" stroke="hsl(70 35% 36%)" stroke-width="9" fill="none"/>`;for(let i=0;i<76;i++){const y=490-i*6.3,t=i/76,l=(1-Math.pow(Math.abs(t-.42)*1.35,2))*215;for(const s of[-1,1])o+=leaf(256,y,l,7,s*rr(50,66),rr(82,100),rr(35,50),rr(20,37))}return o});
spray(512,512,()=>{let o='';for(let i=0;i<420;i++){const a=rr(0,6.28),r=Math.sqrt(R())*200;o+=leaf(256+Math.cos(a)*r,256+Math.sin(a)*r,rr(24,44),rr(9,14),rr(0,360),rr(78,104),rr(38,55),rr(16,40));if(i%26===0)o+=`<circle cx="${256+Math.cos(a)*r}" cy="${256+Math.sin(a)*r}" r="9" fill="hsl(${R()<.5?338:18} 70% 58%)"/>`}return o});
{// bleed colour under the cut-out so mip-maps do not go dark at the edges
 const b=await sharp(svg(LS,LS,L)).ensureAlpha().raw().toBuffer(),m=await sharp(await sharp(b,{raw:{width:LS,height:LS,channels:4}}).png().toBuffer()).resize(64,64).ensureAlpha().raw().toBuffer(),o=Buffer.from(b);
 for(let y=0;y<LS;y++)for(let x=0;x<LS;x++){const i=(y*LS+x)*4,j=((y>>4)*64+(x>>4))*4,a=b[i+3]/255,ma=m[j+3]>8;for(let k=0;k<3;k++)o[i+k]=b[i+k]*a+(ma?m[j+k]:[44,62,24][k])*(1-a)}
 await sharp(o,{raw:{width:LS,height:LS,channels:4}}).webp({quality:88,alphaQuality:95,exact:true}).toFile(O+'leaves.webp');await sharp(o,{raw:{width:LS,height:LS,channels:4}}).flatten({background:'#cde'}).resize(700).png().toFile('shots/leaves.png');}
console.log('layers',n,'signs',Object.keys(sg).length,'rows to',sy+rowh,fs.readdirSync(O).map(f=>f+' '+(fs.statSync(O+f).size/1024|0)+'k').join(', '));
