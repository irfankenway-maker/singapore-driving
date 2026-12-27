// Extras for the Steam Deck file only (desktop/). In a browser window.deck does not exist and nothing here runs.
export const onDeck=!!window.deck;
export function setupDeck(g,act){
  const d=window.deck;if(!d)return;const{ui,au,S}=g;document.body.classList.add('deck');
  act.quit=()=>{dispatchEvent(new Event('pagehide'));d.quit()};act.update=()=>{dispatchEvent(new Event('pagehide'));d.update()};
  for(const[id,where]of[['title','.in'],['pause','.scr']]){const b=document.createElement('button');b.className='bt';b.dataset.a='quit';b.textContent='Quit game';ui.$(id).querySelector(where).append(b)}
  // a waiting update: a button on the start and pause screens, one short note while driving
  let told='';const btn=['title','pause'].map(id=>{const b=document.createElement('button');b.className='bt';b.dataset.a='update';b.hidden=true;b.style.outline='2px solid #ffc548';ui.$(id).querySelector('[data-a=quit]').before(b);return b});
  d.onUpdate(u=>{for(const b of btn){b.hidden=!u;b.disabled=!u?.ready;b.textContent=!u?'':u.ready?`Restart to update to ${u.version}`:`Downloading update ${u.version}: ${u.percent}%`}if(u?.ready&&told!==u.version){told=u.version;if(!ui.stack.length)ui.tip('Update ready','Restart from the pause menu when you like.')}});
  ui.$('ky').textContent='RT accelerate \u00a0 LT brake \u00a0 Left stick steer \u00a0 D-pad gear and radio \u00a0 L1 R1 signal \u00a0 Y view \u00a0 View map';
  // what the Deck's screen really does: the browser inside can believe in 90 while the Deck runs at 60 or lower
  d.onScreen(s=>{g.screenHz=s.limit?Math.min(s.limit,s.hz):s.hz});
  d.onAwake(()=>{if(g.st.play)au.ctx?.resume()});
}
