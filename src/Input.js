// Keyboard, gamepad and touch merged into throttle, brake, steer plus one-shot actions.
// a trigger's travel: nothing in the first 4%, then an even rise from zero to full at 97%
export const trig=v=>v<=.04?0:v>=.97?1:(v-.04)/.93;
export class Input{
  constructor(on){this.on=on;this.k={};this.t={steer:0,gas:0,brake:0,act:false};this.throttle=this.brake=this.steer=0;this.analog=false;this.pb=[];this.last='key';
    const map={KeyE:'right',KeyQ:'left',KeyX:'hazard',KeyC:'camera',KeyL:'lights',KeyR:'wipers',KeyG:'gearUp',KeyF:'gearDown',KeyP:'pause',Escape:'pause',KeyH:'horn',KeyM:'mute',KeyB:'radio',KeyN:'track',KeyT:'map'};
    addEventListener('keydown',e=>{if(e.target.matches?.('input,select'))return;if(!e.repeat&&map[e.code])on(map[e.code],true);if(/^(Arrow|Space)/.test(e.code)&&document.body.dataset.menu!=='1')e.preventDefault();this.k[e.code]=1;this.last='key'});addEventListener('keyup',e=>{this.k[e.code]=0;if(e.code==='KeyH')on('horn',false)});addEventListener('blur',()=>{this.k={};this.t.gas=this.t.brake=0})}
  update(dt){const K=this.k,z=(a,b)=>K[a]||K[b]?1:0;let gas=z('KeyW','ArrowUp'),br=Math.max(z('KeyS','ArrowDown'),K.Space?1:0),st=z('KeyD','ArrowRight')-z('KeyA','ArrowLeft');let an=false;
    const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected&&p.mapping==='standard');this.pad=!!g;if(g){const dz=v=>Math.abs(v)<.1?0:(v-Math.sign(v)*.1)/.9,x=dz(g.axes[0]),b=g.buttons.map(q=>q.value>.5);if(Math.abs(x)>0){st=Math.sign(x)*Math.pow(Math.abs(x),1.6);an=true}gas=Math.max(gas,trig(g.buttons[7].value));br=Math.max(br,trig(g.buttons[6].value));if(b.some(Boolean)||Math.abs(x)>.2)this.last='pad';const A={4:'left',5:'right',3:'camera',2:'wipers',1:'back',12:'padUp',13:'padDown',14:'padLeft',15:'padRight',0:'ok',9:'pause',8:'map',10:'horn'};for(const i in A)if(b[i]!==!!this.pb[i]){if(b[i])this.on(A[i],true);else if(A[i]==='horn')this.on('horn',false)}this.pb=b}
    const t=this.t;if(t.act||t.gas||t.brake){this.last='touch'}if(t.act||(this.last==='touch'&&!st)){st=t.steer;an=true}gas=Math.max(gas,t.gas);br=Math.max(br,t.brake);if(br>.01)gas=0; // the brake always wins
    
    const e=(a,b,u,d)=>a+Math.max(-d*dt,Math.min(u*dt,b-a));this.throttle=e(this.throttle,gas,this.last==='pad'?9:1.7,5);this.brake=e(this.brake,br,this.last==='pad'?9:2.1,6);this.steer=an?st:e(this.steer,st,2.4,3.4);this.analog=an}
}
