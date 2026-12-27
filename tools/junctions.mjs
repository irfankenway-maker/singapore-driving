// Thirty simulated minutes of heavy traffic at each of several junctions, picture off, silent.
// Counts cars overlapping, waits over 60 s that are not a red light, and cars the game had to free or take away.
// node tools/junctions.mjs [minutes] [port]
import {chromium} from 'playwright';
const MIN=+process.argv[2]||30,PORT=process.argv[3]||5291,ONLY=process.argv[4];
const S=[['Avenue 2 / Avenue 7','1300,520',19],['Avenue 3 / Marsiling','-460,-150',10],['Avenue 3 / Avenue 1','-60,-140',17.6],['Woodlands Square','1035,330',17.6],['Avenue 1 school','100,-485',8],['Admiralty','2500,700',13]].filter((s,i)=>!ONLY||ONLY.split(',').includes(String(i)));
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--mute-audio']});
const R=await Promise.all(S.map(async([n,at,h])=>{const p=await(await b.newContext({viewport:{width:160,height:90}})).newPage(),er=[];p.on('pageerror',e=>er.push(e.message.slice(0,200)));
 await p.goto(`http://localhost:${PORT}/?test=1&menu=0&quality=high&at=${at}&time=${h}&weather=clear`);await p.waitForFunction('window.__g&&__g.ready',null,{timeout:60000});
 return{place:n,...await p.evaluate(async MIN=>{const g=__g,f=g.tf;g.hold=true;const me={x:g.car.x+Math.cos(g.car.h)*18,y:-g.car.z-Math.sin(g.car.h)*18,h:g.car.h,v:0,T:{L:.1,W:.1}},o={dens:1,lit:0,fx:Math.sin(g.car.h),fy:Math.cos(g.car.h)};
  // the watcher stands off the road, so that it blocks nobody
  let spot=null;for(let r=0;r<120&&!spot;r+=3)for(let k=0;k<16&&!spot;k++){const x=g.car.x+Math.cos(k*.3927)*r,y=-g.car.z+Math.sin(k*.3927)*r;let ok=1;for(let j=0;j<8;j++)if(f.surf(x+4*Math.cos(j*.785),-(y+4*Math.sin(j*.785)))===3)ok=0;if(ok)spot=[x,y]}[me.x,me.y]=spot;
  const TP=new Set;let t=0,n=0,spd=0,gone=0,worst=0,frozen=0;const pairs=new Map,W=new Map,wait=new Map,still=new Map,where={};
  const at=(k,c)=>{const q=k+' '+Math.round(c.x/20)*20+','+Math.round(c.y/20)*20;where[q]=(where[q]||0)+1};
  // the car at the front of a queue is at a red or amber light
  const red=c=>{let q=c;for(let i=0;i<40;i++){const n=q.blk?.id?q.blk:q.why===2?q.hq:null;if(!n||n.v>.6)break;q=n}let d=-q.s-q.T.L/2;for(const l of[q.l,...q.plan]){if(l.s&&d+l.s[0]>-2){return q.why===1&&d+l.s[0]<14&&g.sig.state(l.s[1],l.s[2]).c!=='g'}d+=l.T;if(d>14)break}return false};
  for(let i=0;i<MIN*1200;i++){t+=.05;g.sig.t=t;const had=new Set(f.cars);f.update(.05,me,g.pp.w,o);g.pp.update(.05,me,f.cars,o);const now=new Set(f.cars);
   for(const c of had)if(!now.has(c)&&Math.hypot(c.x-me.x,c.y-me.y)<240){gone++;at('taken',c)}
   if(i%10)continue;
   for(const w of g.pp.w)for(const c of f.cars){const dx=w.x-c.x,dy=w.y-c.y,s=Math.sin(c.h),k=Math.cos(c.h);if(c.v>.6&&Math.abs(dx*s+dy*k)<c.T.L/2+.1&&Math.abs(dx*k-dy*s)<c.T.W/2+.1){const q=c.id+':'+(w.pid||=Math.random());if(!TP.has(q)){TP.add(q);at('person',c)}}}
   for(const c of f.cars){n++;spd+=c.v;const w=c.v<.3&&!red(c)?(W.get(c)||0)+.5:0;W.set(c,w);worst=Math.max(worst,w);const st=c.v<.3?(still.get(c)||0)+.5:0;still.set(c,st);if(st===180){frozen++;at('frozen',c)}if(w===60){wait.set(c.id,1);at('wait',c)}
    for(const q of f.cars){if(q.id<=c.id)continue;const dx=q.x-c.x,dy=q.y-c.y;if(dx*dx+dy*dy>200)continue;
     // true box against box, 12 cm slack each side
     const ax=[[Math.sin(c.h),Math.cos(c.h)],[Math.cos(c.h),-Math.sin(c.h)],[Math.sin(q.h),Math.cos(q.h)],[Math.cos(q.h),-Math.sin(q.h)]];let hit=1;for(const[u,v]of ax){const r=m=>(m.T.L/2-.12)*Math.abs(Math.sin(m.h)*u+Math.cos(m.h)*v)+(m.T.W/2-.12)*Math.abs(Math.cos(m.h)*u-Math.sin(m.h)*v);if(Math.abs(dx*u+dy*v)>r(c)+r(q)){hit=0;break}}
     if(hit){const k=c.id+'_'+q.id;if(!pairs.has(k)){pairs.set(k,1);at('overlap '+c.l.t+q.l.t,c)}}}}
   if(i%1000===0)await new Promise(r=>setTimeout(r))}
  return{minutes:MIN,touchedPeople:TP.size,cars:W.size,avgKmh:+(spd/n*3.6).toFixed(1),overlaps:pairs.size,waitsOver60s:wait.size,longestWait:worst,still3min:frozen,forcedThrough:f.stat.stuck,takenAway:gone,ranRed:f.stat.ran,where:Object.entries(where).sort((a,b)=>b[1]-a[1]).slice(0,7)}},MIN),errors:er}}));
const sum={};for(const r of R){console.log(JSON.stringify(r));for(const k of['overlaps','waitsOver60s','still3min','forcedThrough','takenAway','ranRed','touchedPeople'])sum[k]=(sum[k]||0)+r[k]}console.log('TOTAL',JSON.stringify(sum));await b.close();
