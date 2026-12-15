// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {newRun,step,HZ} from './game.js';
import {MISSIONS,track,brief} from './missions.js';
import {createControls} from './input.js';
import {createRenderer} from './render.js';
import {createSound} from './sound.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const html=document.documentElement, field=el('field'), guide=el('guide');
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:3});
const draw=createRenderer(field,matchMedia('(prefers-reduced-motion: reduce)').matches);
const audio=createSound();
let s, last=null;
const tour=createTour('star-rail',MISSIONS,brief,choose);
const controls=createControls({field,barrier:el('guard'),guide,state:()=>s,launch,pause,restart});
function text(id,content) {
  if (el(id).textContent!==String(content)) el(id).textContent=content;
}

function hud() {
  const m=MISSIONS[s.stage];
  text('quota',s.kills+'/'+m.goal);
  text('rescued',s.pods+'/3');
  text('score',String(s.score).padStart(6,'0'));
  text('hp',s.hp);
  text('cell',Math.floor(s.energy/10));
  el('energy').style.setProperty('--fill',s.energy/10+'%');
  el('shield').style.setProperty('--fill',s.hp+'%');
  const fraction=Math.min(1,s.elapsed/(m.period*track(s).waves.length));
  el('track').firstElementChild.style.width=100*(s.leg+fraction)/3+'%';
  const shield=s.guard ? 'Active' : s.wait ? (s.wait/HZ).toFixed(1)+' s' : s.energy<200 ? 'Charging' : 'Barrier';
  text('guard',shield);
  el('guard').classList.toggle('active',!!s.guard);
}

function menu() {
  const {phase,stage}=s, m=MISSIONS[stage], won=phase==='won', flying=phase==='playing';
  controls.cancel();
  clock.reset();
  last=null;
  html.dataset.phase=phase;
  tour(stage,phase,won);
  el('panel').hidden=flying;
  el('pause').disabled=!flying&&phase!=='paused';
  el('guard').disabled=!flying;
  text('pause',phase==='paused' ? 'Resume' : 'Pause');
  text('overline','Sortie '+String(stage+1).padStart(2,'0')+'   /   '+m.body);
  text('title',({ready:m.name, paused:'Paused', lost:'Flight lost', won:stage===9 ? 'Arc secured' : 'Lane clear'})[phase]??m.name);
  text('story',won ? s.score+' points · '+s.pods+' of 3 pods rescued · '+(s.route===1 ? 'Elite route' : 'Repair route') :
    phase==='lost' ? s.reason+'. Fire at + pods to restore your shield.' : m.story);
  text('start',({ready:'Launch mission', paused:'Resume flight', lost:'Try again', won:'Fly again'})[phase]??'Launch');
  if (flying) {
    field.focus({preventScroll:true});
    audio.play(stage,!!s.finale);
  } else {
    audio.pause();
    if (won || phase==='lost') audio.cue(phase);
  }
  hud();
  draw(s);
}
function choose(stage, begin) {
  s=newRun(stage);
  if (!begin) s.phase='ready';
  menu();
  if (begin) audio.cue('launch');
}
function launch() {
  if (s.phase==='playing' || guide.open) return;
  if (s.phase==='paused') pause();
  else if (s.phase==='won' && !el('advance').hidden) el('advance').click();
  else restart();
}
function restart() { choose(s.stage,true); }
function pause() {
  if (guide.open || !['playing','paused'].includes(s.phase)) return;
  s.phase=s.phase==='paused' ? 'playing' : 'paused';
  menu();
}
function suspend() {
  controls.cancel();
  if (s.phase==='playing') pause();
  else audio.pause();
}
function tick() {
  if (s.phase!=='playing') return;
  step(s,controls.sample());
  if (s.phase!=='playing') return;
  if (s.cues.includes('boss')) audio.play(s.stage,true);
  for (const cue of s.cues) audio.cue(cue);
}
function loop(now) {
  controls.poll();
  if (s.phase==='playing') {
    const seconds=last===null ? 0 : Math.max(0,(now-last)/1000);
    last=now;
    const {steps}=clock.advance(seconds,tick);
    if (s.phase!=='playing') menu();
    else if (steps) {
      hud();
      draw(s);
    }
  }
  requestAnimationFrame(loop);
}

el('pause').onclick=pause;
el('restart').onclick=restart;
el('start').onclick=()=>s.phase==='paused' ? pause() : restart();
el('help').onclick=()=>{
  suspend();
  guide.showModal();
};
el('sound').onclick=async()=>{
  if (audio.enabled) audio.disable();
  else if (!await audio.enable()) {
    text('audio-label','Unavailable');
    return;
  }
  el('sound').setAttribute('aria-pressed',String(audio.enabled));
  text('audio-label',audio.enabled ? 'Sound on' : 'Sound off');
  el('waves').setAttribute('d',audio.enabled ? 'M17 8q4 4 0 8m3-11q7 7 0 14' : 'm17 10 5 5m0-5-5 5');
  if (s.phase==='playing') {
    audio.play(s.stage,!!s.finale);
    field.focus({preventScroll:true});
  }
};
window.addEventListener('blur',suspend);
window.addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',()=>{if (document.hidden) suspend();});
choose(0,false);
window.astrolance=Object.freeze({inspect:()=>structuredClone(s)});
html.dataset.ready='true';
requestAnimationFrame(loop);
registerOffline({
  canReload:()=>s.phase==='ready'&&!guide.open,
  onStatus({state,message}) {
    el('offline').dataset.state=state;
    el('offline').title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  }
});
