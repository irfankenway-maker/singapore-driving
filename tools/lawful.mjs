// Does everybody keep the rules? Watches every car and walker the game runs, everywhere on the map near ten junctions, and counts each break.
// node tools/lawful.mjs [minutes each] [port] [which places] ; no picture, silent
import {chromium} from 'playwright';
const MIN=+process.argv[2]||10,PORT=process.argv[3]||5291,ONLY=process.argv[4];
const PL=[['Marsiling MRT','-330,-150'],['Admiralty MRT','2500,700'],['Avenue 3 / Marsiling','-460,-150'],['Avenue 3 / Avenue 1','-60,-140'],['Avenue 2 / Avenue 7','1300,520'],['Woodlands Square','1035,330'],['Avenue 1 school','100,-485'],['Champions Way','1610,-380'],['Woodlands Drive 50','1552,318'],['An-Nur Mosque','-592,837']];
const TM=[['day',13,0],['peak',18,1],['night',22,0]];const S=[];PL.forEach((p,i)=>{if(!ONLY||ONLY.split(',').includes(String(i)))for(const t of TM)S.push([...p,...t])});
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--mute-audio']});const out=[];let n=0;
await Promise.all(Array.from({length:6},async()=>{while(n<S.length){const[name,at,tn,h,bus]=S[n++];const c=await b.newContext({viewport:{width:160,height:90}}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message.slice(0,200)));
 await p.goto(`http://localhost:${PORT}/?test=1&menu=0&quality=medium&at=${at}&time=${h}&weather=clear`);await p.waitForFunction('window.__g&&(__g.ready||__g.err)',null,{timeout:60000});
 const r=await p.evaluate(async([MIN,h,bus])=>{const g=__g,f=g.tf,P=g.pp,sig=g.sig;g.hold=true;const me={x:g.car.x,y:-g.car.z,h:g.car.h,v:0,T:{L:.1,W:.1}};let spot=null;for(let r=0;r<120&&!spot;r+=3)for(let k=0;k<16&&!spot;k++){const x=me.x+Math.cos(k*.3927)*r,y=me.y+Math.sin(k*.3927)*r;let ok=1;for(let j=0;j<8;j++)if(f.surf(x+4*Math.cos(j*.785),-(y+4*Math.sin(j*.785)))===3)ok=0;if(ok)spot=[x,y]}[me.x,me.y]=spot;
  const dens=h<17?.92:h<20.5?1:.65,o={dens,lit:h>=19?1:0,bus:!!bus,fx:Math.sin(me.h),fy:Math.cos(me.h)},B={},ex=[],seen=new Set;const hit=(k,c,d='')=>{B[k]=(B[k]||0)+1;if(ex.filter(e=>e[0]===k).length<4)ex.push([k,Math.round(c.x),Math.round(c.y),+t.toFixed(1),c.k||'person',d])};
  const world=await(await fetch('data/world.json')).json(),ow=world.ways.filter(w=>w.o),wg=new Map;for(const w of ow)for(let i=1;i<w.g.length;i++){const[a,b]=w.g[i-1],[c,d]=w.g[i],l=Math.hypot(c-a,d-b);for(let s=0;s<=l;s+=15){const k=((a+(c-a)*s/l)/30|0)+','+((b+(d-b)*s/l)/30|0);(wg.get(k)||wg.set(k,[]).get(k)).push([a,b,c,d,l])}}
  const wrong=c=>{let B0=null;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const[a,b,x,y,l]of wg.get(((c.x/30|0)+i)+','+((c.y/30|0)+j))||[]){const u=(x-a)/l,v=(y-b)/l,q=Math.max(0,Math.min(l,(c.x-a)*u+(c.y-b)*v)),d=Math.hypot(a+u*q-c.x,b+v*q-c.y);const w=u*Math.sin(c.h)+v*Math.cos(c.h);if(d<4.5){if(w>.5)return false;if(d<2&&w<-.7)B0=1}}return!!B0};
  let t=0;const st=new Map,cars=new Set,ppl=new Set;let kmh=0,ns=0,crossings=0,lines=0;const dt=1/30;
  for(let i=0;i<MIN*60*30;i++){t+=dt;sig.t=t;f.update(dt,me,P.w,o);P.update(dt,me,f.cars,{dens:.95,fx:o.fx,fy:o.fy});if(t<5)continue;
   for(const w of P.w){ppl.add(w);const s=st.get(w)||st.set(w,{}).get(w),road=f.surf(w.x,-w.y)===3;if(w.st==='cross'&&s.st!=='cross'){crossings++;if(w.X.j>=0&&sig.state(w.X.j,w.X.a).walk!==1)hit('person starts without green man',w)}
     if(w.st==='cross'&&w.X.j>=0&&road&&!sig.state(w.X.j,w.X.a).walk){if(!s.red){s.red=1;hit('person on road at red man',w)}}else s.red=0;if(road&&w.st!=='cross'){if(!s.off){s.off=1;hit('person on road away from a crossing',w,w.st)}}else s.off=0;s.st=w.st}
   for(const c of f.cars){cars.add(c.id);kmh+=c.v;ns++;const s=st.get(c)||st.set(c,{l:c.l,s:c.s,ind:0,it:0}).get(c),F=c.T.L/2;
     if(c.ind){s.it+=dt;s.id=c.ind}else s.it=0;
     // front wheels over the stop line
     const l=c.l;let d0=-c.s;for(const q of[l,...c.plan.slice(0,3)]){if(q.s){const d=d0+q.s[0]-F,k=q.i;if(s.ln===k&&s.ld>0&&d<=0){lines++;const S=sig.state(q.s[1],q.s[2]);if(!(c.lj===q.s[1]&&c.ld<48)&&S.c==='r'&&!(S.r&&c.plan.slice(0,5).some(z=>z.t===2)))hit('car over line on red',c,'v '+c.v.toFixed(1))}s.ln=k;s.ld=d;break}d0+=q.T;if(d0>20)break}
     if(c.v*3.6>c.l.v+1){if(!s.sp){s.sp=1;hit('car over the limit',c,(c.v*3.6).toFixed(0)+' in '+c.l.v)}}else s.sp=0;
     for(const[cs,xi]of l.cr){const x=f.X[xi],d=cs-c.s-F;if(s.cx?.[xi]>0&&d<=0&&c.v>.5){const pt=f.at(l,cs,{});const near=(x.on||[]).some(w=>{const dx=pt.x-w.x,dy=pt.y-w.y,r=Math.hypot(dx,dy);return r<2.3||r<4.5&&(dx*Math.sin(w.h)+dy*Math.cos(w.h))/r>.8&&w.v>.3});if(near)hit(x.j<0?'car did not stop for person at zebra':'car did not give way at light crossing',c,'v '+c.v.toFixed(1)+' '+(x.on||[]).filter(w=>Math.hypot(pt.x-w.x,pt.y-w.y)<4.5).map(w=>Math.hypot(pt.x-w.x,pt.y-w.y).toFixed(1)+'m t0 '+w.t0+' lane '+l.i+(l.t?'t':'')+' cs '+cs.toFixed(1)))}(s.cx||={})[xi]=d}
     if(bus&&c.k!=='bus'&&l.b&&!l.t){if(!s.b){s.b=1;hit('car in bus lane in its hours',c)}}else s.b=0;
     if(i%15===0){if(!l.t&&!c.off&&wrong(c)){if(!s.w){s.w=1;hit('car the wrong way',c,'lane '+l.i+' h '+(c.h*57.3).toFixed(0))}}else s.w=0;
      if(c.v<.2){s.q=(s.q||0)+.5}else{s.q=0}if(s.q===3&&world.box.some(z=>Math.hypot(z[0]-c.x,z[1]-c.y)<z[2]*.8))hit('car stopped in yellow box',c,c.br+' '+c.why)}
     // a turn: signalled for three seconds before the wheel goes over
     if(l!==s.l){if(l.t&&!s.l.t&&l.T>5&&Math.abs(l.dh)>.6){if(s.it<2.95&&(s.age||0)>4)hit('turn signalled under 3 s',c,s.it.toFixed(1))}s.l=l}s.age=(s.age||0)+dt;
     if(c.blk?.T&&c.why===3&&c.v>4&&c.blk.v>1&&Math.cos(c.blk.h-c.h)>.95&&Math.abs((c.blk.x-c.x)*Math.cos(c.h)-(c.blk.y-c.y)*Math.sin(c.h))<1.5){const gap=Math.hypot(c.blk.x-c.x,c.blk.y-c.y)-F-c.blk.T.L/2;if(gap/c.v<.6){s.g=(s.g||0)+dt;if(s.g>.5&&!s.gg){s.gg=1;hit('car following under 0.6 s',c,(gap/c.v).toFixed(2))}}else s.g=s.gg=0}
     if(c.ghost>0&&c.vis&&!s.gh){s.gh=1;hit('car through car in view',c)}
     if(i%6===0)for(const q of f.cars){if(q.id<=c.id)continue;const dx=q.x-c.x,dy=q.y-c.y;if(dx*dx+dy*dy>200)continue;const ax=[[Math.sin(c.h),Math.cos(c.h)],[Math.cos(c.h),-Math.sin(c.h)],[Math.sin(q.h),Math.cos(q.h)],[Math.cos(q.h),-Math.sin(q.h)]];let on=1;for(const[u,v]of ax){const r=m=>(m.T.L/2-.12)*Math.abs(Math.sin(m.h)*u+Math.cos(m.h)*v)+(m.T.W/2-.12)*Math.abs(Math.cos(m.h)*u-Math.sin(m.h)*v);if(Math.abs(dx*u+dy*v)>r(c)+r(q)){on=0;break}}const k=c.id+'_'+q.id;if(on&&!seen.has(k)){seen.add(k);hit('cars touching',c,q.k+' lanes '+c.l.i+(c.l.t?'t':'')+'/'+q.l.i+(q.l.t?'t':'')+' v '+c.v.toFixed(1)+'/'+q.v.toFixed(1)+' off '+c.off.toFixed(1)+'/'+q.off.toFixed(1)+' lc '+!!c.lc+!!q.lc+' g '+(c.ghost>0)+(q.ghost>0)+' at '+q.x.toFixed(0)+','+q.y.toFixed(0))}}
     // pulled out in front: another car has to brake hard for this one in a junction
     if(l.t&&c.v>1&&!s.cut)for(const q of f.cars)if(q.blk===c&&q.a<-4.5&&q.v>5&&Math.abs(Math.sin(q.h-c.h))>.4){s.cut=1;hit('turned across traffic',c,'other at '+(q.v*3.6).toFixed(0))}}
   if(i%600===0)await new Promise(r=>setTimeout(r))}
  if(h>=19&&!o.lit)hit('no headlights',me);return{cars:cars.size,people:ppl.size,crossings,lines,kmh:+(kmh/ns*3.6).toFixed(1),shifts:f.stat.shifts||0,B,ex}},[MIN,h,bus]);
 out.push({name,tn,...r,er});await c.close()}}));await b.close();
const T={cars:0,people:0,crossings:0,lines:0,shifts:0},B={};for(const r of out){for(const k in T)T[k]+=r[k];for(const k in r.B)B[k]=(B[k]||0)+r.B[k];console.log(r.name.padEnd(22),r.tn.padEnd(6),'km/h',r.kmh,JSON.stringify(r.B),r.er.join())}
console.log('TOTAL',MIN*out.length,'min',JSON.stringify(T),JSON.stringify(B,null,1));if(process.env.EX)for(const r of out)for(const e of r.ex)console.log(r.name,r.tn,JSON.stringify(e));
