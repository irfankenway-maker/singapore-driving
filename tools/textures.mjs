// Builds every texture the world uses. CC0 photo materials + facades, markings, signs and leaves drawn here.
import sharp from 'sharp';import fs from 'node:fs';import {signAtlas} from './signs.mjs';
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
const {sg,Q,SW,SH,H:rows}=signAtlas(JSON.parse(fs.readFileSync('raw/names.json')),R,3840,k=>/^ad:/.test(k)?.5:/^st:/.test(k)?.6:1);
await sharp(svg(SW,SH,Q)).resize(2048,SH/2560*2048).webp({quality:92,alphaQuality:95}).toFile(O+'signs.webp');await sharp(svg(SW,SH,rect(0,0,SW,SH,'#789')+Q)).resize(1400).png().toFile('shots/signs_atlas.png');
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
console.log('layers',n,'signs',Object.keys(sg).length,'rows to',rows,fs.readdirSync(O).map(f=>f+' '+(fs.statSync(O+f).size/1024|0)+'k').join(', '));
