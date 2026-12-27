// Spoken directions. Each one is a list of short pieces plus a street or place name, so the same pieces can be recorded later for devices that have no voice of their own.
export const LINES={start:'Let’s go.',head:'You are on',in:'In',then:'then',reroute:'Finding another way.',arrived:'You have arrived at',willArrive:'you will arrive.',stop:'You have reached your stop,',added:'Added a stop at',leftLane:'Keep to the left lane.',leftLanes:'Use the left lanes.',rightLane:'Keep to the right lane.',rightLanes:'Use the right lanes.',midLane:'Use the middle lane.',sigL:'Check your mirror, signal left, then check your left blind spot.',sigR:'Check your mirror, signal right, then check your right blind spot.'};
export const TURN={left:'turn left',right:'turn right',bearleft:'keep left',bearright:'keep right',uturn:'make a U-turn'};
const STEPS=[50,100,150,200,300,400,500,600,800,1000];
export const metres=d=>{let b=STEPS[0];for(const s of STEPS)if(Math.abs(s-d)<Math.abs(b-d))b=s;return b===1000?'one kilometre':`${b} metres`};
// a step as pieces: what to do, then where
export const turnWords=(s,names)=>{const t=TURN[s.ty]||'carry on';if(s.park===1)return[t,'into the car park'];if(s.park)return[t];if(s.out)return[t,...(s.nm?['onto',names[s.nm]]:['out of the car park'])];return[t,...(s.nm&&names[s.nm]?['onto',names[s.nm]]:[])]};
export class Say{
  constructor(g){this.g=g;this.log=[];this.v=null;this.q=0;const s=window.speechSynthesis;if(s){const f=()=>{const V=s.getVoices(),w=l=>V.filter(v=>v.lang.replace('_','-').toLowerCase().startsWith(l)).sort((a,b)=>b.localService-a.localService)[0];this.v=w('en-sg')||w('en-gb')||w('en-au')||w('en');};f();s.addEventListener?.('voiceschanged',f)}}
  get on(){return this.g.S.voice==='1'&&!this.g.muted&&this.g.S.vol>0}
  text(p){return p.filter(Boolean).join(' ').replace(/ ([,.])/g,'$1').replace(/([a-z0-9])$/i,'$1.').replace(/^./,c=>c.toUpperCase()).replace(/([a-z0-9]) (Check|Use|Keep to)/g,'$1. $2').replace(/([a-z0-9]) then /g,'$1, then ')}
  now(p){this.add(p,1)}
  add(p,cut){const t=this.text(p);this.log.push(t);if(this.log.length>400)this.log.shift();if(!this.on||!this.v&&!window.speechSynthesis?.getVoices().length)return;const s=window.speechSynthesis;if(cut&&this.q){s.cancel();this.q=0}else if(this.q>1)return;const u=new SpeechSynthesisUtterance(t);if(this.v){u.voice=this.v;u.lang=this.v.lang}else u.lang='en-SG';u.rate=1;u.volume=Math.min(1,+this.g.S.vvol||.8);this.q++;const R=this.g.radio;R?.duck(1);const e=()=>{this.q=Math.max(0,this.q-1);if(!this.q)R?.duck(0)};u.onend=e;u.onerror=e;s.speak(u)}
  stop(){if(this.q){window.speechSynthesis?.cancel();this.q=0;this.g.radio?.duck(0)}}
}
