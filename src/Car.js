// Calm automatic saloon: bicycle steering with understeer, creep, soft suspension. +heading turns clockwise seen from above (compass).
export const GEARS=['P','R','N','D'];
const WB=2.62,HW=.88,HF=2.2,HB=2.15,cl=(v,a,b)=>Math.min(b,Math.max(a,v));
export class Car{
  constructor(surf,data){this.hw=data.hw;this.surf=(x,z)=>surf(x,z,this.gy);this.play=data.play;this.cell=new Map;const put=(x,z,r,y=0)=>{const k=`${Math.floor(x/8)}_${Math.floor(z/8)}`;(this.cell.get(k)||this.cell.set(k,[]).get(k)).push([x,z,r,y])};for(const p of data.posts)put(p[0],-p[1],p[2],p[3]);for(const t of data.trees)if(t[2]<3)put(t[0],-t[1],t[2]?.28:.5,t[5]);this.humps=data.humps;this.zebra=data.zebra;this.reset({x:0,z:0,h:0})}
  reset(s){Object.assign(this,{x:s.x,z:s.z,h:s.h,v:0,st:0,yr:0,gear:'P',gy:this.high(s.x,s.z,s.y||0),grade:0,kb:0,pitch:0,pv:0,roll:0,rv:0,y:0,vy:0,odo:s.odo||0,rpm:750,g:1,acc:0,ground:3,slip:0,bump:0,hit:0,hold:true})}
  // the ground under a spot, on the level the car is on
  high(x,z,y=this.gy){return this.hw&&z>800?this.hw.high(x,z,y):0}
  step(dt,c){// c: throttle, brake 0..1, steer -1..1, wet 0..1
    const fw=this.gear==='R'?-1:this.gear==='D'?1:0,v=this.v,av=Math.abs(v),grip=1-.28*c.wet;let a=0;
    if(this.gear==='P'){this.v=0;a=0}else{
      const top=fw>0?1:.28,pw=c.throttle*top;if(fw){const F=Math.min(2.25,Math.max(36,Math.min(46,av*2.2))/Math.max(av,3));a+=fw*F*Math.pow(pw,1.5);const creep=1.75;/* fades out as the brake goes on, so nothing jumps when it lifts */if(fw*v<creep)a+=fw*(creep-fw*v)*.75*cl(1-c.brake/.3,0,1)}
      a-=v*.022+Math.sign(v)*v*v*.0011+(fw?Math.sign(v)*Math.min(.45,av*.09)*cl(1-c.throttle/.08,0,1):0);if(this.gear==='N'||av>.4)a-=this.grade*5.5;const rough=this.ground<2?1:0;if(rough)a-=Math.sign(v)*Math.min(2.2,av*.55);
      const b=Math.pow(c.brake,1.35)*7.6*(1-.5*c.wet);if(b>0){const n=v+a*dt;this.v=Math.abs(n)<=b*dt?0:n-Math.sign(n)*b*dt}else this.v=v+a*dt;this.v=cl(this.v,-6,33)}
    const real=(this.v-v)/dt;this.acc+=(real-this.acc)*Math.min(1,dt*7);
    const lim=cl(.62/(1+av*av*.011),.045,.62),want=c.steer*lim,rate=(c.analog?3.2:1.15)/(1+av*.05);this.st+=cl(want-this.st,-rate*dt,rate*dt);
    let yr=this.v*Math.tan(this.st)/(WB*(1+.0021*av*av));const mx=6.6*grip/Math.max(av,2);this.slip=Math.max(0,Math.abs(yr)/mx-.8);yr=cl(yr,-mx,mx);this.yr+=(yr-this.yr)*Math.min(1,dt*9);this.h+=this.yr*dt;
    const s=Math.sin(this.h),k=Math.cos(this.h);let nx=this.x+s*this.v*dt,nz=this.z-k*this.v*dt;const dist=Math.abs(this.v)*dt;this.odo+=dist;
    // the car position is the rear-axle-to-front midpoint; keep corners out of walls and posts
    this.hit=0;for(const[f,r]of[[HF,HW],[HF,-HW],[HF,0],[-HB,HW],[-HB,-HW],[-HB,0],[0,HW],[0,-HW]]){const px=nx+s*f+k*r,pz=nz-k*f+s*r;let bx=0,bz=0;if(this.surf(px,pz)===4){let g=null;for(let q=.5;q<4&&!g;q+=.5)for(let i=0;i<8;i++){const u=i*.785,ax=px+Math.cos(u)*q,az=pz+Math.sin(u)*q;if(this.surf(ax,az)!==4){g=[ax-px,az-pz];break}}if(g){bx=g[0];bz=g[1]}}
      const cx=Math.floor(px/8),cz=Math.floor(pz/8);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of this.cell.get(`${cx+i}_${cz+j}`)||[]){if(Math.abs((o[3]||0)-this.gy)>3)continue;const dx=px-o[0],dz=pz-o[1],d=Math.hypot(dx,dz),R=o[2]+.12;if(d<R){const m=d||.01;bx+=dx/m*(R-d);bz+=dz/m*(R-d)}}
      if(bx||bz){nx+=bx;nz+=bz;this.hit=Math.max(this.hit,Math.abs(this.v));this.v*=Math.pow(.02,dt*4);if(Math.abs(this.v)>2)this.v*=.5}}
    // posts can pass between corner samples, so test them against the body box too
    const cx=Math.floor(nx/8),cz=Math.floor(nz/8);const near=[...this.dyn||[]];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const L=this.cell.get(`${cx+i}_${cz+j}`);if(L)near.push(...L)}for(const o of near){if(Math.abs((o[3]||0)-this.gy)>3)continue;const dx=o[0]-nx,dz=o[1]-nz,f=dx*s-dz*k,r=dx*k+dz*s,R=o[2];if(f<HF+R&&f>-HB-R&&Math.abs(r)<HW+R){const pf=Math.min(HF+R-f,f+HB+R),pr=HW+R-Math.abs(r);this.hit=Math.max(this.hit,Math.abs(this.v));if(pr<pf){const g=-Math.sign(r)*pr;nx+=k*g;nz+=s*g}else{const g=f>0?-pf:pf;nx+=s*g;nz-=k*g;this.v*=.1}}}
    const P=this.play,hw=this.hw;let lx=cl(nx,P[0]+3,P[2]-3),lz=cl(nz,-P[3]+3,-P[1]-3);if(hw&&(nz>-P[1]-4)&&hw.has(nx,Math.min(-801,-nz-3))&&hw.has(nx-3,Math.min(-801,-nz))&&hw.has(nx+3,Math.min(-801,-nz))){lx=nx;lz=nz}else if(hw&&nz>800){lx=this.x;lz=this.z}this.edge=lx!==nx||lz!==nz;if(this.edge)this.v*=Math.pow(.03,dt*3);this.x=lx;this.z=lz;
    // kerbs and humps kick a damped spring
    const gr=this.surf(this.x+s*1.3-k*HW*.9,this.z-k*1.3-s*HW*.9),lv=gr===3?0:.14;this.bump=0;if(this.gl!==undefined&&lv!==this.gl){this.vy+=(lv>this.gl?1:-.6)*Math.min(1,av*.16);this.bump=Math.min(1,av*.12)}this.gl=lv;this.ground=gr;this.gy=this.high(this.x,this.z);if(hw)hw.y=this.gy;this.grade+=((this.high(this.x+s*1.4,this.z-k*1.4)-this.high(this.x-s*1.4,this.z+k*1.4))/2.8-this.grade)*Math.min(1,dt*9);this.kb+=(lv-this.kb)*Math.min(1,dt*10);this.base=this.kb+this.gy;
    this.onHump=false;for(const h of this.humps){const dx=this.x+s*1.3-h[0],dz=this.z-k*1.3+h[1];if(dx*dx+dz*dz<30){const al=dx*-Math.sin(h[2])-dz*Math.cos(h[2]);if(Math.abs(al)<.9){this.onHump=true;this.vy+=Math.min(2.2,av*.55)*Math.cos(al*1.7)*dt*4.5;this.bump=Math.max(this.bump,Math.min(.8,av*.06))}}}
    this.vy+=(-this.y*95-this.vy*9.5)*dt;this.y+=this.vy*dt;this.pv+=((-this.acc*.0052-this.pitch)*70-this.pv*9)*dt;this.pitch+=this.pv*dt;this.rv+=((this.yr*this.v*.0045-this.roll)*60-this.rv*9)*dt;this.roll+=this.rv*dt;
    // gearbox for sound and rev counter
    const kmh=av*3.6,sh=[0,16,30,45,62,85,300],hy=c.throttle*9;if(this.gear==='D'){if(kmh>sh[this.g]+hy&&this.g<6)this.g++;else if(this.g>1&&kmh<sh[this.g-1]-5+hy*.5)this.g--}else this.g=1;const wr=av*[0,215,130,92,70,56,46][this.g],tr=this.gear==='P'||this.gear==='N'?750+c.throttle*2600:Math.max(750+c.throttle*850,wr*2.05+c.throttle*380);this.rpm+=(tr-this.rpm)*Math.min(1,dt*6)}
  get kmh(){return Math.abs(this.v)*3.6}
}
