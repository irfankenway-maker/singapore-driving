// The car radio: four stations. Tracks stream one at a time, so nothing is loaded until the radio is on.
import {TRACKS} from './tracks.js';
export const STATIONS=[['off','Radio off'],['classical','Classical'],['lofi','Lofi'],['synth','Synth'],['calm','Calm']];
export class Radio{
  constructor(S,au,onTrack){this.S=S;this.au=au;this.onTrack=onTrack;this.i={};this.st='off';this.fail=0}
  get station(){return STATIONS.find(s=>s[0]===this.S.radio)?.[0]||'off'}
  name(){return STATIONS.find(s=>s[0]===this.station)[1]}
  // needs the sound system, which the browser only allows after the first press
  wire(){if(this.el||!this.au.ctx)return!!this.el;const C=this.au.ctx,e=this.el=new Audio();e.preload='none';const s=C.createMediaElementSource(e),l=C.createBiquadFilter(),h=C.createBiquadFilter();h.type='highpass';h.frequency.value=70;l.type='lowpass';l.frequency.value=9500;this.g=C.createGain();this.g.gain.value=0;this.lp=l;s.connect(h);h.connect(l);l.connect(this.g);this.g.connect(this.au.out);
    e.addEventListener('ended',()=>this.next());e.addEventListener('playing',()=>{this.fail=0});e.addEventListener('error',()=>{if(e.getAttribute('src')&&++this.fail<4)setTimeout(()=>this.next(),900)});return true}
  next(){const s=this.st;if(s==='off')return;this.i[s]=(this.i[s]??-1)+1;this.load(s)}
  load(s,at=0){const L=TRACKS[s],t=L[this.i[s]%L.length];this.now=t;const e=this.el;e.src=`music/${t.f}.mp3`;if(at)e.addEventListener('loadedmetadata',()=>{if(at<e.duration-8)e.currentTime=at},{once:true});this.play();this.onTrack?.(t,s)}
  play(){this.el.play().catch(()=>{this.blocked=true})}
  // called whenever the station, volume or pause state may have changed
  sync(paused,inside=true){if(!this.wire())return;const s=this.station,n=this.au.ctx.currentTime;if(s!==this.st){const old=this.st;if(old!=='off'){(this.pos||={})[old]=this.el.currentTime}this.g.gain.cancelScheduledValues(n);this.g.gain.setTargetAtTime(0,n,.05);this.st=s;clearTimeout(this.tm);this.tm=setTimeout(()=>{if(s==='off'){this.el.pause();this.now=null;return}if(this.i[s]===undefined)this.i[s]=Math.random()*TRACKS[s].length|0;this.load(s,this.pos?.[s]||0);this.level()},220);return}
    if(paused!==this.pz){this.pz=paused;if(s!=='off'){if(paused){this.g.gain.setTargetAtTime(0,n,.12);clearTimeout(this.pt);this.pt=setTimeout(()=>this.pz&&this.el.pause(),600)}else{this.play();this.level()}}}else if(this.blocked&&!paused&&s!=='off'){this.blocked=false;this.play()}
    if(inside!==this.ins){this.ins=inside;this.lp.frequency.setTargetAtTime(inside?9500:900,n,.15);this.level()}}
  level(){if(this.g&&!this.pz)this.g.gain.setTargetAtTime(+this.S.mvol*(this.ins===false?.35:1)*(this.dk?.25:1),this.au.ctx.currentTime,.25)}
  // softer while the sat-nav speaks
  duck(v){this.dk=v;this.level()}
  cycle(d=1){const i=STATIONS.findIndex(s=>s[0]===this.station);this.S.radio=STATIONS[(i+d+STATIONS.length)%STATIONS.length][0]}
}
