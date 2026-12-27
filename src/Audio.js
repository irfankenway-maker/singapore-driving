// All sound is synthesised: engine, tyres, rain, wipers, indicator, chimes and thunder.
export class Audio_{
  constructor(){this.vol=.7;this.on=false}
  start(muted){if(this.ctx){this.ctx.resume();return}if(muted)return;const C=this.ctx=new(window.AudioContext||webkitAudioContext)(),g=(v,to)=>{const n=C.createGain();n.gain.value=v;n.connect(to);return n};this.out=g(this.vol,C.destination);const comp=C.createDynamicsCompressor();comp.connect(this.out);this.bus=comp;
    const nb=C.createBuffer(1,C.sampleRate*3,C.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.985*b+.15*w;d[i]=w*.35+b*.5}this.nb=nb;
    const noise=(type,f,q)=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;const l=C.createBiquadFilter();l.type=type;l.frequency.value=f;l.Q.value=q;const v=g(0,comp);s.connect(l);l.connect(v);s.start(0,Math.random()*2);return{f:l,g:v}};
    this.eng=[];const ef=C.createBiquadFilter();ef.type='lowpass';ef.frequency.value=320;const ev=g(0,comp);ef.connect(ev);for(const[m,t,a]of[[.5,'sine',.5],[1,'triangle',.5],[1.5,'sine',.18],[2,'sawtooth',.09],[4,'sawtooth',.025]]){const o=C.createOscillator();o.type=t;o.frequency.value=25*m;o.connect(g(a,ef));o.start();this.eng.push([o,m])}this.ev=ev;this.ef=ef;
    this.road=noise('lowpass',300,.4);this.rain=noise('highpass',1500,.3);this.roof=noise('bandpass',420,.8);this.wetT=noise('bandpass',2600,.6);this.ac=noise('lowpass',500,.2);this.on=true}
  set volume(v){this.vol=v;if(this.out)this.out.gain.setTargetAtTime(v,this.ctx.currentTime,.05)}
  blip(f,t=.05,v=.12,type='sine',f2){const C=this.ctx;if(!C||!this.on)return;const o=C.createOscillator(),g=C.createGain(),n=C.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.004);g.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(g);g.connect(this.bus);o.start();o.stop(n+t+.02)}
  puff(f,q,t,v,del=0){const C=this.ctx;if(!C||!this.on)return;const s=C.createBufferSource(),l=C.createBiquadFilter(),g=C.createGain(),n=C.currentTime+del;s.buffer=this.nb;l.type='bandpass';l.frequency.value=f;l.Q.value=q;g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(v,n+Math.min(.05,t*.2));g.gain.exponentialRampToValueAtTime(.0001,n+t);s.connect(l);l.connect(g);g.connect(this.bus);s.start(n,Math.random());s.stop(n+t+.05)}
  tick(on){this.puff(on?2300:1700,5,.035,.55);this.blip(on?1150:900,.018,.05,'square')}
  chime(){this.blip(659,.5,.06);setTimeout(()=>this.blip(880,.6,.05),110)}
  good(){this.blip(523,.3,.05);setTimeout(()=>this.blip(784,.45,.05),90)}
  click(){this.blip(520,.05,.05,'triangle')}
  thump(v){this.puff(75,1.2,.2,1.6*v);this.blip(62,.14,.3*v,'sine',38)}
  wipe(){this.puff(520,1.4,.42,.12)}
  thunder(del){this.puff(90,.5,3.8,1.5,del);this.puff(160,.6,1.2,.9,del+.12);this.puff(60,.6,5,1.2,del+.5)}
  horn(on){const C=this.ctx;if(!C)return;if(on&&!this.h){const g=C.createGain();g.gain.value=0;g.gain.setTargetAtTime(.1,C.currentTime,.01);g.connect(this.bus);this.h=[g,...[415,523].map(f=>{const o=C.createOscillator();o.type='sawtooth';o.frequency.value=f;const l=C.createBiquadFilter();l.frequency.value=1900;o.connect(l);l.connect(g);o.start();return o})]}else if(!on&&this.h){const[g,...o]=this.h;g.gain.setTargetAtTime(0,C.currentTime,.03);o.forEach(x=>x.stop(C.currentTime+.3));this.h=null}}
  update(car,thr,rain,wet,inside,paused){const C=this.ctx;if(!C)return;const n=C.currentTime,s=(p,v)=>p.setTargetAtTime(paused?0:v,n,.08),v=Math.abs(car.v),k=inside?1:1.5;for(const[o,m]of this.eng)o.frequency.setTargetAtTime(car.rpm/60*2*m,n,.05);this.ef.frequency.setTargetAtTime(170+car.rpm*.07+thr*330,n,.08);s(this.ev.gain,(.1+thr*.13)*k);/* a soft low rumble only: no wind, and it stops growing at town speed */s(this.road.g.gain,Math.min(.06,v*.0045)*k);this.road.f.frequency.setTargetAtTime(120+Math.min(v,14)*3,n,.1);s(this.rain.g.gain,rain*(inside?.035:.12));s(this.roof.g.gain,rain*(inside?.42:.12));s(this.wetT.g.gain,wet*Math.min(.09,v*.0055));s(this.ac.g.gain,inside?.03:0)}
}
