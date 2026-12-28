// A quiet instructor. Every rule is in our own words; "p" is the printed page of the Traffic Police handbook it comes from (see docs/RULES.md).
export const RULES={
  signal:{t:'Next time, signal earlier',s:'Check mirrors and blind spot, then signal before you turn.'},
  left:{t:'Keep left',s:'The right lane is for overtaking and right turns.'},
  red:{t:'Red light ahead',s:'Ease off and stop behind the white line.'},
  amber:{t:'Amber means stop',s:'Only carry on if you are too close to stop safely.'},
  ran:{t:'That light was red',s:'Always stop behind the line and wait for green. Carry on when it is safe.'},
  green:{t:'Green light',s:'Check that the junction is clear, then go.'},
  over:{t:'Ease off a little',s:''},
  limit:{t:'',s:''},
  zebra:{t:'Zebra crossing',s:'Slow down and be ready to stop for anyone crossing.'},
  hump:{t:'Road hump',s:'Slow down before it, not on it.'},
  lights:{t:'Headlights on',s:'Needed from 7 pm to 7 am.'},
  rainlights:{t:'Raining: headlights on',s:'Be seen, and leave more space. Wet roads need about twice the distance to stop.'},
  wrong:{t:'You are facing oncoming traffic',s:'In Singapore we drive on the left. Turn around when it is clear.'},
  kerb:{t:'Back onto the road',s:'Steer gently. No rush.'},
  silver:{t:'Silver Zone',s:'Slow down. Older people may need more time to cross.'},
  giveway:{t:'Turning right: give way',s:'Let oncoming traffic pass first, unless you have the green arrow.'},
  people:{t:'Someone is crossing',s:'Stop and let them reach the other side.'},
  gap:{t:'Leave more space',s:'Stay three seconds behind the vehicle in front.'},
  box:{t:'Yellow box',s:'Enter only if your way out is clear.'},
  edge:{t:'This road opens in a later stage',s:'Turn around when it is safe.'},
  start:{t:'Hold the brake, then choose D',s:''},
  go:{t:'Release the brake to roll',s:'Press the accelerator gently.'},
  bus:{t:'Bus lane',s:'Open to you now. Keep out on weekdays, 7.30 to 9.30 am and 5 to 8 pm.'},
  busin:{t:'Bus lane in use',s:'Move one lane right when it is clear. Buses only until the hours end.'},
  soon:{t:'Turning here? Signal now',s:'Let others know early, then check your blind spot.'},
  stopped:{t:'Nice stop',s:'Right behind the line.'},
  join:{t:'Joining the expressway',s:'Speed up on the slip road, signal right, check your blind spot, then merge into a gap.'},
  xleft:{t:'Keep left on the expressway',s:'The far right lane is for overtaking. Move back left when it is clear.'},
  pass:{t:'Overtaking? On the right',s:'Mirrors, signal right, blind spot, pass, then move back left.'},
  exit:{t:'Your exit is coming up',s:'Get into the left lane early and signal left. Slow down on the slip road, not before.'},
  slip:{t:'Slow down on the slip road',s:''},
  slow:{t:'Pick up speed',s:'Driving far below the flow is risky on an expressway. Follow the traffic in the left lane.'}};
const D=Math.PI/180,ad=(a,b)=>Math.abs(((a-b+540)%360)-180);
export class Guide{
  constructor(data,sig,show,hide){this.sig=sig;this.show=show;this.hide=hide;this.bus=data.bus||[];this.cd={};this.on=true;this.segs=new Map;this.zeb=data.zebra;this.hump=data.humps;this.J=data.J;this.silver=data.silver||[];this.school=data.school||[];this.box=data.box||[];const put=(x,y,s)=>{const k=`${Math.floor(x/40)}_${Math.floor(y/40)}`;const a=this.segs.get(k)||this.segs.set(k,[]).get(k);if(a.at(-1)!==s)a.push(s)};
    for(const w of data.ways)for(let i=1;i<w.g.length;i++){const a=w.g[i-1],b=w.g[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const s={a,b,l,w,br:(Math.atan2(b[0]-a[0],b[1]-a[1])/D+360)%360,z:w.z?(w.z[i-1]+w.z[i])/2:0};for(let t=0;t<=l+20;t+=20)put(a[0]+(b[0]-a[0])*Math.min(1,t/l),a[1]+(b[1]-a[1])*Math.min(1,t/l),s)}
    this.reset()}
  reset(){this.mc={};this.road=null;this.lim=0;this.h0=null;this.turn=0;this.sigT=0;this.prev={};this.leftT=0;this.wrongT=0;this.offT=0;this.t=0;this.wait=null}
  // inside an official school zone the lower limit holds to its very edge
  zone(x,y){for(const z of this.school){let c=false;for(let i=0,j=z.length-1;i<z.length;j=i++)if((z[i][1]>y)!==(z[j][1]>y)&&x<(z[j][0]-z[i][0])*(y-z[i][1])/(z[j][1]-z[i][1])+z[i][0])c=!c;if(c)return true}return false}
  tell(id,cd=22,over){if(this.mark&&!((this.mc||={})[id]>this.t)){this.mc[id]=this.t+(id==='ran'?4:12);this.mark(id)}if(!this.on&&id!=='edge')return false;if((this.cd[id]||0)>this.t)return false;if(this.quiet>this.t&&!over)return false;this.cd[id]=this.t+cd;this.quiet=this.t+3.6;this.last=id;const r=RULES[id];this.show(id,r.t,r.s);return true}
  // yellow bus lane line to the right of the car: 1 solid, 0 broken, null none
  busAt(x,y,h,lo=.4,hi=3.9){const s=Math.sin(h),c=Math.cos(h);for(const b of this.bus)for(let i=1;i<b.g.length;i++){const p=b.g[i-1],q=b.g[i],fp=(p[0]-x)*s+(p[1]-y)*c,fq=(q[0]-x)*s+(q[1]-y)*c;if(fp*fq>0)continue;const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.05||Math.abs(fq-fp)/l<.9)continue;const t=fp/(fp-fq),r=(p[0]+(q[0]-p[0])*t-x)*c-(p[1]+(q[1]-p[1])*t-y)*s;if(r>lo&&r<hi)return b.s}return null}
  near(x,y,h,named){let best=null;const cx=Math.floor(x/40),cy=Math.floor(y/40),hd=(h/D%360+360)%360;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of this.segs.get(`${cx+i}_${cy+j}`)||[]){if(named&&(!s.w.n||/_link/.test(s.w.h)))continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((x-s.a[0])*dx+(y-s.a[1])*dy)/(s.l*s.l))),px=x-s.a[0]-dx*t,py=y-s.a[1]-dy*t,d=Math.hypot(px,py);let an=ad(hd,s.br);if(!s.w.o)an=Math.min(an,180-an);const sc=d+an*.09+Math.min(20,Math.abs(s.z-(this.gy||0))*5);if(!best||sc<best.sc)best={sc,d,s,an:ad(hd,s.br),off:(px*dy-py*dx)/s.l}}return best}
  update(dt,car,st){this.t+=dt;this.gy=car.gy||0;const up=Math.abs(this.gy)>3;const x=car.x,y=-car.z,hd=(car.h/D%360+360)%360,v=Math.abs(car.v),n=this.near(x,y,car.h);if(n&&n.d<14){const R=n.s.w;if(R.n&&!/_link/.test(R.h))this.road=R;else if(!this.road)this.road=this.near(x,y,car.h,true)?.s.w||R;this.seg=n}const w=this.road,sw=n?.s.w;
    const ls=w?w.s>40&&this.zone(x,y)?40:w.s:0;if(w&&n&&ls!==this.lim&&n.d<8&&n.an<50){if(this.lim){{RULES.limit.t=`${ls} km/h road`;RULES.limit.s=w.n;this.tell('limit',14)}}this.lim=ls}
    if(!st.driving)return;
    if(car.edge)this.tell('edge',8,true);
    if(car.gear==='P'){if(this.t>1.2)this.tell('start',14)}else if(car.gear==='D'&&v<.2&&st.brake&&!this.moved)this.tell('go',30);if(v>1){this.moved=true;if(this.last==='go')this.hide()}if(car.gear!=='P'&&this.last==='start')this.hide();
    this.overT=v*3.6>this.lim+4?(this.overT||0)+dt:0;if(this.overT>1.4&&this.lim){RULES.over.s=`The limit here is ${this.lim} km/h.`;this.tell('over',16)}
    const main=/primary|secondary|tertiary/.test(sw?.h||''),peak=st.dow>0&&st.dow<6&&(st.hour>=7.5&&st.hour<9.5||st.hour>=17&&st.hour<20);
    const bl=v>1?this.busAt(x,y,car.h):null;this.busT=bl===1?(this.busT||0)+dt:0;if(this.busT>1.2&&this.t>10)this.tell(peak?'busin':'bus',peak?25:300);
    if(n&&sw?.o&&n.d<7&&n.an>125&&v>1.5&&car.gear==='D'){this.wrongT+=dt;if(this.wrongT>1.1)this.tell('wrong',9,true)}else this.wrongT=0;
    if(car.ground<2&&v>.8){this.offT+=dt;if(this.offT>.9)this.tell('kerb',14)}else this.offT=0;
    // keep left: sitting to the right of the centre of a multi-lane one-way road
    if(main&&sw.l>=2&&!(peak&&this.busAt(x,y,car.h,-7.5,7.5)!==null)&&n.an<14&&n.d<9&&n.off>sw.l*1.35-1.6&&v>7&&!st.ind&&!this.nearJ){this.leftT+=dt;if(this.leftT>9){this.tell('left',55);this.leftT=0}}else this.leftT=Math.max(0,this.leftT-dt*2);
    // the expressway: joining, keeping left, overtaking, leaving
    const X=sw&&/motorway/.test(sw.h),lk=X&&/_link/.test(sw.h),big=X&&!lk&&n.d<sw.l*2+3;if(lk&&!this.wasX&&v>5&&this.t-(this.xT??-99)>25)this.tell('join',90,true);if(big){if(!this.wasX)this.x0=this.t;this.wasX=true;this.xT=this.t;
      if(sw.l>=3&&n.an<14&&n.off>sw.l*1.75-3.6&&v>12&&!st.ind){this.xl=(this.xl||0)+dt;if(this.xl>14){this.tell('xleft',70);this.xl=0}}else this.xl=Math.max(0,(this.xl||0)-dt*2);
      this.xs=v<13&&st.clear&&this.t-this.x0>12?(this.xs||0)+dt:0;if(this.xs>5)this.tell('slow',60);
      this.xp=st.slowAhead&&v>10?(this.xp||0)+dt:0;if(this.xp>3.5&&!st.ind)this.tell('pass',120);
      if(st.exit>120&&st.exit<650)this.tell('exit',60,true)}
    else if(X===false){this.wasX=false}else if(lk&&this.wasX&&this.t-this.xT>1.2){this.wasX=false;if(v*3.6>62){RULES.slip.s=`It bends and ends in town. ${Math.min(60,sw.s||50)} km/h or less now.`;this.tell('slip',60,true)}}
    // turning without a signal
    if(this.h0===null||this.t-this.hT>5||v<.6){this.h0=car.h;this.hT=this.t;this.r0=w}const tn=(car.h-this.h0)/D;if(st.ind)this.sigT=this.t;if(Math.abs(tn)>38&&car.gear==='D'){/* the lever may cancel halfway round a U-turn: the rest of the same turn, within 40 m, still counts as signalled */const ss=Math.sign(tn),so=this.so,sg=this.t-this.sigT<=7;if(sg)this.so=[x,y,ss];if(!sg&&!(so&&so[2]===ss&&Math.hypot(so[0]-x,so[1]-y)<40)&&Math.abs(tn)<150&&(this.nearJ||this.r0?.n!==w?.n)&&!this.bend?.())this.tell('signal',30);this.h0=car.h;this.hT=this.t;this.r0=w}
    // lights
    this.nearJ=false;let look=null;if(!up)for(let j=0;j<this.J.length;j++){const J=this.J[j],dc=Math.hypot(J.c[0]-x,J.c[1]-y);if(dc>130)continue;if(dc<48)this.nearJ=true;J.ap.forEach((a,i)=>{const s=Math.sin(a.b*D),c=Math.cos(a.b*D),dx=a.p[0]-x,dy=a.p[1]-y,f=dx*s+dy*c-2.2,r0=dx*c-dy*s,r=Math.abs(r0),k=`${j}_${i}`,pf=this.prev[k];this.prev[k]=f;if(ad(hd,a.b)>35||!a.v)return;const S=this.sig.state(j,i),turn=st.ind===1||-r0>a.w/2-3;if(r<a.w/2+3.4){if(pf>0&&f<=0&&pf-f<4&&v>1.2){if(S.c==='r'&&!(S.r&&turn))this.tell('ran',6,true)}if(f>-1&&f<85&&(!look||f<look.f))look={f,S,k,turn}}})}
    this.look=look;if(look){const{f,S,turn}=look;if(S.c==='g'&&st.ind===1&&!S.r&&f>4&&f<34&&v>1.5)this.tell('giveway',60);if(S.c==='g'&&turn&&!st.ind&&f>10&&f<42&&v>2&&v<8.5&&car.acc<-.5)this.tell('soon',90);if(S.c==='r'&&!(S.r&&turn)&&v>5.5&&f<62&&f>6)this.tell('red',26);if(S.c==='a'&&f>v*v/7+4&&f<60&&v>5)this.tell('amber',26);if(S.c==='r'&&v<.15&&f>-.4&&f<3.2&&!this.wait){this.wait=look.k;this.tell('stopped',45)}if(this.wait===look.k&&S.c==='g'){this.wait=null;this.tell('green',12)}}else this.wait=null;
    for(const z of this.silver){let c=false;for(let i=0,j=z.length-1;i<z.length;j=i++)if((z[i][1]>y)!==(z[j][1]>y)&&x<(z[j][0]-z[i][0])*(y-z[i][1])/(z[j][1]-z[i][1])+z[i][0])c=!c;if(c&&v>1)this.tell('silver',240)}
    if(!up)for(const b of this.box){const dx=b[0]-x,dy=b[1]-y,f=dx*Math.sin(car.h)+dy*Math.cos(car.h),r=dx*Math.cos(car.h)-dy*Math.sin(car.h);if(v>3&&f>10+b[2]*.5&&f<32+b[2]*.5&&Math.abs(r)<b[2]*.6)this.tell('box',150)}
    if(st.near)this.tell('people',20,true);this.gapT=st.gap?(this.gapT||0)+dt:0;if(this.gapT>2.2)this.tell('gap',60);
    const ahead=(px,py,m)=>{const dx=px-x,dy=py-y,f=dx*Math.sin(car.h)+dy*Math.cos(car.h),r=Math.abs(dx*Math.cos(car.h)-dy*Math.sin(car.h));return f>4&&f<m&&r<6};
    if(v>4&&!up){for(const z of this.zeb)if(ahead(z[0],z[1],45)){this.tell('zebra',40);break}if(v*3.6>26)for(const h of this.hump)if(ahead(h[0],h[1],34)){this.tell('hump',45);break}}
    if(!st.lights){if(st.rain>.05)this.tell('rainlights',40);else if(st.hour>=19||st.hour<7)this.tell('lights',40)}
  }
}
