// The town and the expressway drive as one world, for the tools that make lanes and routes.
import fs from 'node:fs';import zlib from 'node:zlib';import sharp from 'sharp';import {levels} from '../src/Level.js';
const J=f=>JSON.parse(fs.readFileSync(f)),gz=f=>zlib.gunzipSync(fs.readFileSync(f)),D='public/data/',A=J(D+'world.json'),B=J(D+'hw/world.json'),a=J('raw/layers.json'),b=J('raw/cor/layers.json');
const h=gz(D+'hw/high.tz'),lv=levels(J(D+'hw/tiles.json'),gz(D+'hw/surf.tz'),new Int16Array(h.buffer.slice(h.byteOffset,h.byteOffset+h.length)));
const im=await sharp('raw/surf.png').raw().toBuffer({resolveWithObject:true}),SW=im.info.width,SH=im.info.height,SC=im.info.channels,[X0,Y0,X1,Y1]=A.ext,P=A.play;
export const town=(x,y)=>x>=X0&&x<X1&&y>Y0&&y<=Y1;
// kind of ground at height z (0 in the town, which is flat)
export const surf=(x,y,z=0)=>town(x,y)?Math.round(im.data[(((Y1-y)*2|0)*SW+((x-X0)*2|0))*SC]/60):lv.code(x,y,z),high=(x,y,z=0)=>town(x,y)?0:lv.high(x,y,z);
export const open=(x,y,m=0)=>x>P[0]+m&&x<P[2]-m&&y>P[1]+m&&y<P[3]-m||y<P[1]+m+1&&lv.tile(x-m,Math.min(y,Y0-1)-m)>=0&&lv.tile(x+m,Math.min(y,Y0-1)-m)>=0;
const key=w=>w.g[0]+'|'+w.g.at(-1),own=new Set(B.ways.map(key)),j0=A.J.length,W={...A,J:[...A.J,...B.J],heads:[...A.heads,...B.heads.map(q=>({...q,j:q.j<0?q.j:q.j+j0}))],ways:[...A.ways.filter(w=>!own.has(key(w))),...B.ways]};
for(const k of['trees','lamps','posts','humps','zebra','stops','box','bus'])W[k]=[...A[k],...B[k]];
const ids=new Set(a.ways.map(w=>w.id)),L={...a,ways:[...a.ways,...b.ways.filter(w=>!ids.has(w.id))]};for(const k of['rels','sign','rail','lane'])L[k]=[...a[k],...b[k]];
export {W,L,P,B};
