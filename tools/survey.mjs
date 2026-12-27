import {readShp,clip,osm} from './geo.mjs';import fs from 'node:fs';import sharp from 'sharp';import {execSync} from 'node:child_process';
const cnt=(a,k)=>{const c={};for(const f of a){const v=typeof k==='function'?k(f):f.p[k];c[v]=(c[v]||0)+1}return Object.entries(c).sort((x,y)=>y[1]-x[1])};
for(const s of execSync("find raw/lta/shp -name '*.shp'").toString().trim().split('\n')){const r=readShp(s.replace(/\.shp$/,''));console.log(s.split('/').pop(),r.length,'t'+r[0]?.t,JSON.stringify(r[0]?.p).slice(0,330))}
const lane=clip('lane'),arrow=clip('arrow'),sign=clip('sign'),sig=clip('signal'),word=clip('word');
console.log(cnt(lane,'TYP_NAM').map(x=>x[1]+' '+x[0]).join('\n'));console.log(cnt(arrow,'TYP_NAM').join(' | '));console.log(cnt(sig,'TYP_NAM').join(' | '));console.log(cnt(word,'DESC_TXT').slice(0,40).join(' | '));console.log(cnt(sign,'TYP_CD').slice(0,90).join(' | '));
