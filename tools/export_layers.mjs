// All source layers -> one JSON in local metres (x east, y north) for the Python geometry step
import {readShp,clip,osm} from './geo.mjs';import fs from 'node:fs';
const B=[-1500,-1100,3300,1500],inb=g=>g.some(p=>p[0]>B[0]&&p[0]<B[2]&&p[1]>B[1]&&p[1]<B[3]);
const S=(n,k)=>readShp(`raw/lta/shp/${n}`).flatMap(f=>f.g.map(g=>({g,p:k?f.p:undefined}))).filter(f=>inb(f.g));
const C=(n,keys)=>clip(n).filter(f=>inb(typeof f.g[0]==='number'?[f.g]:f.t==='Polygon'?f.g[0]:f.g)).map(f=>({g:f.g,p:Object.fromEntries(keys.map(k=>[k,f.p[k]]))}));
const {N,W,R}=osm(),ways=[],nodes=[];
for(const w of W.values()){if(!Object.keys(w.t).length)continue;const g=w.n.map(i=>N.get(i)?.p).filter(Boolean);if(g.length>1&&inb(g))ways.push({id:w.id,g,n:w.n,t:w.t})}
for(const n of N.values())if(Object.keys(n.t).length&&inb([n.p]))nodes.push(n);
const rels=R.filter(r=>r.tags&&(r.tags.building||r.tags.type==='restriction')).map(r=>({t:r.tags,m:r.members.map(m=>({...m,g:m.type==='way'&&W.get(m.ref)?W.get(m.ref).n.map(i=>N.get(i)?.p).filter(Boolean):undefined}))}));
const d=n=>`${n}/${n}_Sep2026/${n}`;
fs.writeFileSync('raw/layers.json',JSON.stringify({kerb:S(d('KerbLine')),foot:S(d('Footpath')),link:S(d('CoveredLinkWay')),cross:S(d('RoadCrossing')),hump:S(d('RoadHump')),rail:S(d('Railing')),paint:S(d('StreetPaint')),strip:S(d('SpeedRegulatingStrip')),boll:S(d('Bollard')),pob:S('PedestrainOverheadbridge_UnderPass/PedestrainOverheadbridge_UnderPass_Sep2026/PedestrainOverheadbridge',1),
 lane:C('lane',['TYP_CD','TYP_NAM']),arrow:C('arrow',['TYP_CD','BEARG_NUM']),word:C('word',['DESC_TXT','BEARG_NUM']),lamp:C('lamp',['LAMPPOST_NUM']),busstop:C('busstop',['BUS_STOP_NUM','BUS_ROOF_NUM']),
 sign:readShp('raw/lta/shp/TrafficSign/TrafficSign/TrafficSign').filter(f=>inb(f.g[0])).map(f=>({g:f.g[0][0],p:f.p})),signal:C('signal',['TYP_NAM','BEARG_NUM','UNIQUE_ID']),bridge:C('bridge',['STRUCTURE_NAME']),guard:C('guardrail',[]),
 school:clip('school').map(f=>f.g),silver:clip('silver').map(f=>f.g),ways,nodes,rels}));
