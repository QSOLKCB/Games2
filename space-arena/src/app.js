// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {newRun,step,HZ,COOLDOWN} from './game.js';
import {ARENAS,goals,aceStatus} from './arenas.js';
import {createRenderer} from './render.js';
import {createControls} from './controls.js';
import {createAudio} from './sound.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const byId=id=>document.getElementById(id);
const html=document.documentElement, canvas=byId('field'), guide=byId('guide');
const clock=new FixedClock({step:1/HZ,maxFrame:0.1,maxSteps:3});
const audio=createAudio(), draw=createRenderer(canvas,matchMedia('(prefers-reduced-motion: reduce)').matches);
const tour=createTour('space-arena',ARENAS,goals,choose);
let s,lastTime=null;
const controls=createControls({canvas, start, pause, restart, phase:()=>s.phase});

const text=(id,value)=>{
  if (byId(id).textContent!==String(value)) byId(id).textContent=value;
};

const icons={
  rivals:'M1 4l9 4 2-6 2 6 9-4-6 15-5 3-5-3zm6 6 2 5h6l2-5-5 3z',
  shards:'M12 0 23 12 12 24 1 12zm0 5-6 7 6 7 6-7z',
  gates:'M12 1a11 11 0 1 0 .1 0zm0 3a8 8 0 1 1-.1 0zm0 5a3 3 0 1 0 .1 0z',
  ace:'M1 5l7 4 4-7 4 7 7-4-4 14H5z',
};
const tasks = [['rivals','Rivals'],['shards','Shards'],['gates','Relays'],['ace','Ace']];
for(const [id,name] of tasks) {
  const row=document.createElement('div');
  row.className='row '+id;
  row.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+
    icons[id]+'"/></svg>'+name+'<b id="'+id+'"></b>';
  byId('orders').append(row);
}
const track=ARENAS.map(()=>byId('track').appendChild(document.createElement('i')));

function meter(id,value,label=value) {
  text(id,label);
  byId(id+'-gauge').style.setProperty('--fill',value+'%');
}

function hud() {
  const p=s.player, a=ARENAS[s.stage];
  meter('hull',p.hull);
  meter('shield',p.shield);
  meter('mirror',100*(1-p.cooldown/COOLDOWN),p.guard?'On':p.cooldown?(p.cooldown/HZ).toFixed(1):'OK');
  text('score',String(s.score).padStart(6,'0'));
  text('chain',s.chain>1?'×'+s.chain:'');
  const t=a.seconds-Math.floor(s.tick/HZ);
  text('time',Math.floor(t/60)+':'+String(t%60).padStart(2,'0'));
  const requirements=[a.kills,a.shards,a.relays.length,a.ace?1:0];
  const earned=[s.kills,s.shards,s.target<0?a.relays.length:s.target,Number(s.phase==='won')];
  tasks.forEach(([id],i)=>{
    const row=byId(id).parentElement;
    row.hidden=!requirements[i];
    if (row.hidden) return;
    row.classList.toggle('done',earned[i]>=requirements[i]);
    text(id,id==='ace' ? aceStatus(s) :
      Math.min(earned[i],requirements[i])+'/'+requirements[i]);
  });
  if (s.phase==='won') {
    text('tip',s.stage===ARENAS.length-1 ? 'Starfall Cup complete. Revisit any arena to improve your score.' :
      'Arena secured. Launch the next flight or replay this one for a higher score.');
  } else text('tip',s.duel?'Reflect the fan back toward the ace.':a.tip);
}

function layout() {
  const {phase,stage}=s;
  const playing=phase==='playing', paused=phase==='paused', won=phase==='won', lost=phase==='lost';
  const final=won && stage===ARENAS.length-1;
  html.dataset.phase=phase;
  tour(stage,phase,won);
  const options=byId('stage-choice').options;
  track.forEach((node,i)=>{
    const complete=options[i+1] ? !options[i+1].disabled : byId('progress').textContent.includes('Complete');
    node.className=i===stage && !won ? 'here' : complete ? 'done' : '';
  });
  byId('start').hidden=playing || paused || won;
  text('start',lost?'Try again':'Launch');
  byId('pause').hidden=!playing && !paused;
  text('pause',paused?'Resume':'Pause');
  byId('restart').hidden=phase==='ready' || lost;
  text('restart',won?'Replay arena':'Restart');
  byId('result').hidden=playing || phase==='ready';
  text('outcome',paused?'Flight paused':won?(final?'Cup won':'Arena clear'):s.player.hull?'Time up':'Hull lost');
  text('summary',paused?ARENAS[stage].name:s.score+' points · '+s.kills+' rivals down');
  audio.sync(phase,stage);
  controls.clear();
  clock.setPaused(!playing);
  lastTime=null;
  hud();
  draw(s,ARENAS[stage]);
  if(playing) canvas.focus({preventScroll:true});
}

function choose(stage,launch) {
  s=newRun(stage);
  if(!launch) s.phase='ready';
  layout();
}
function start() {
  if(s.phase==='playing') return;
  if(s.phase==='paused') return pause();
  if(s.phase==='won' && !byId('advance').hidden) return byId('advance').click();
  restart();
}
function restart() { choose(s.stage,true); }
function pause() {
  if(s.phase==='playing') s.phase='paused';
  else if(s.phase==='paused' && !guide.open && !document.hidden) s.phase='playing';
  else return;
  layout();
}
function suspend() {
  controls.clear();
  if(s.phase==='playing') pause();
}

byId('start').onclick=start;
byId('restart').onclick=restart;
byId('pause').onclick=pause;
byId('sound').onclick=async()=>{
  const on=await audio.enable(!audio.enabled);
  byId('sound').setAttribute('aria-pressed',String(on));
  text('audio-label',on?'Sound on':'Sound off');
  if(s.phase==='playing') canvas.focus({preventScroll:true});
};
byId('help').onclick=()=>{
  suspend();
  guide.showModal();
};
window.addEventListener('blur',suspend);
window.addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) suspend(); });

function simulate() {
  step(s,controls.sample(s.player));
  if(s.phase!=='playing') layout();
  for(const event of s.events) audio.cue(event.kind);
}

function frame(now) {
  controls.poll();
  const elapsed=lastTime===null?0:Math.max(0,(now-lastTime)/1000);
  lastTime=now;
  const {steps}=clock.advance(elapsed,simulate);
  if(steps && s.phase==='playing') {
    hud();
    draw(s,ARENAS[s.stage]);
  }
  requestAnimationFrame(frame);
}

choose(0,false);
window.voidCircuit=Object.freeze({inspect:()=>structuredClone(s)});
html.dataset.ready='true';
requestAnimationFrame(frame);
registerOffline({
  canReload:()=>s.phase==='ready' && !guide.open,
  onStatus:({state,message})=>{
    const el=byId('offline');
    el.dataset.state=state;
    el.title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  }
});
