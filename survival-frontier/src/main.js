// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,createWild,encode,decode,here,step,HZ,clock as hourOfDay,day,tasks,stop} from './game.js';
import {MISSIONS,scores} from './missions.js';
import {draw,pick} from './art.js';
import {attach} from './input.js';
import {createAudio} from './audio.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const write=(id,value)=>{el(id).textContent=value;};
const ctx=el('sky').getContext('2d',{alpha:false});
const data=document.documentElement.dataset;
const guide=document.querySelector('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new FixedClock({step:1/HZ,maxFrame:.25,maxSteps:5});
const log=scores(()=>localStorage);
const audio=createAudio();
const tour=createTour('survival-frontier',MISSIONS,m=>m.name+' · '+m.limit+' hours',i=>brief(i));
let s,chart=0,time=0,last=0,dirty=false,initial='';
const controls=attach(act,()=>s.phase,(x,y)=>pick(s,x,y));

const key='games2.survival-frontier.journal.v1';
const left=n=>String(n).padStart(2,'0');
const tips={tree:'Use to gather wood',reed:'Use for reeds',herb:'Use for herbs',fruit:'Use for fruit',
  spring:'Use to drink and fill three flasks',wreck:'Use to salvage radio parts',
  survivor:'Use to help · costs one kit',shelter:'Rest six hours to heal',dock:'Use to hail the ferry',
  fire:'Warmth within two steps',bridge:'Permanent bridge'};
function display(){
  const {stage,tick,phase,x,z,hour,hp,food,water,free,score,seed,night,weather,crafted,gathered,rescued,camps,signals,coat}=s;
  const tile=here(s);
  Object.assign(data,{stage,tick,phase,x,z,hour,hp,food,water,free,score,seed,night,weather,crafted,gathered,
    rescued,camps,signals,coat,tile,path:s.path.length,dirty,...s.bag});
  if(phase!=='playing')return;
  write('time','Day '+day(s)+' · '+left(hourOfDay(s))+':00');
  write('skyline',weather+' · '+(s.limit-hour)+' h left');
  write('vitals','Health '+hp+' · Food '+food+' · Water '+water);
  el('vitals').classList.toggle('warn',hp<=25||food<=20||water<=20);
  const b=s.bag;
  write('bag','Wood '+b.wood+' · Reed '+b.reed+' · Herb '+b.herb+' · Fruit '+b.fruit+
    ' · Flask '+b.flask+' · Kit '+b.kit+' · Raft '+b.raft+(coat?' · Coat on':''));
  write('goals',free?'Surveyed '+s.seen.filter(Boolean).length+'/220 · survive 30 days':
    tasks(s).join(' · ')||'Use the dock to leave');
  const tip=s.path.length?'Walking · '+s.path.length+' left':tips[tile]??
    (water<25?'Drink or find a spring':food<25?'Eat some fruit':'Scout ahead or build here');
  write('message',tile+' · '+(s.note||tip));
}

function transition(){
  controls.clear();stop(s);
  clock.reset();
  last=performance.now();
  document.activeElement?.blur();
  const {phase,free}=s,m=MISSIONS[chart];
  const won=phase==='won',result=won||phase==='lost';
  const game=phase==='playing',paused=phase==='paused';
  if(won&&!free)log.save(s);
  tour(chart,free?'paused':phase,won&&!free);
  const best=log.read(chart);
  write('record',(best?'Best '+best:'No score')+(log.temporary?' · session only':''));
  el('record').hidden=free;
  el('dock').hidden=game;
  el('launch').hidden=game||paused;
  el('briefing').hidden=phase!=='briefing';
  el('results').hidden=el('back').hidden=!result;
  el('pit').hidden=!paused;
  el('panel').hidden=el('pause').hidden=!game;
  el('studio').hidden=!(phase==='briefing'||free&&paused);
  el('new-world').hidden=free;
  el('save').hidden=!free;
  write('storage',free?(dirty?'Unsaved progress. Save before leaving.':'One local journal · separate from routes.'):'Survive a season. Pause to save one expedition.');
  if(game)window.scrollTo(0,0);
  write('start',result?'Retry':'Begin route');
  write('serial','Route '+left(chart+1)+' / '+m.weather+' / '+m.limit+' h');
  write('name',m.name);write('story',m.story);write('rule',m.rule);
  write('recap',free?'Wild · '+s.seed:m.name);
  write('reminder',free?'Restart begins a fresh expedition with this seed.':m.rule);
  if(result){
    write('report',free?'Wild · '+s.seed:m.name);
    write('result',won?free?'Season complete':chart===9?'Home waters':'All aboard':'Stranded');
    write('reason',s.note);
    write('score',s.score+' points · '+s.hour+' hours · '+s.seen.filter(Boolean).length+' tiles surveyed');
    audio.cue(s.event);
  }else if(game){
    audio.play(s.stage);audio.cue('start');
  }else audio.stop();
  display();draw(ctx,s,time,reduced.matches);
}
function brief(i){
  chart=i;dirty=false;
  s=createGame(i);s.phase='briefing';transition();
}
function openWild(world){
  dirty=false;s=world;transition();
}
function discard(){
  return !dirty||confirm('Leave this expedition without saving changes?');
}
function launch(){
  if(!discard())return;
  if(s.free){initial='';openWild(createWild(s.seed));}
  else{s=createGame(chart);transition();}
}
function act(key){
  const phase=s.phase;
  if(key==='suspend'){
    if(phase==='playing'){s.phase='paused';transition();}
    audio.stop();
    return;
  }
  if(guide.open)return;
  if(phase==='playing'){
    if(key==='pause')act('suspend');
  }else if(key==='retry')launch();
  else if(key==='back'){if(discard())brief(chart);}
  else if(phase==='paused'){
    if(key==='pause'||key==='enter'){s.phase='playing';transition();}
  }else if(key==='enter'){
    if(phase==='won'&&!el('advance').hidden)el('advance').click();
    else launch();
  }else if(!s.free&&(key==='previous'||key==='following')){
    const next=chart+(key==='previous'?-1:1);
    const option=el('stage-choice').options[next];
    if(option&&!option.disabled)brief(next);
  }
}
el('start').onclick=el('restart').onclick=launch;
el('back').onclick=el('exit').onclick=()=>act('back');
el('resume').onclick=el('pause').onclick=()=>act('pause');
el('help').onclick=()=>{
  controls.clear();act('suspend');
  guide.showModal();guide.scrollTop=0;
};
el('close').onclick=()=>guide.close();
guide.addEventListener('close',()=>{controls.clear();el('help').blur();});
el('sound').onclick=async()=>{
  const button=el('sound');
  button.blur();button.disabled=true;
  if(audio.enabled)audio.disable();
  else if(await audio.enable()&&s.phase==='playing')audio.play(s.stage);
  write('sound',audio.enabled?'Sound on':'Sound off');
  button.setAttribute('aria-pressed',String(audio.enabled));
  button.disabled=false;
};


el('creative').onclick=()=>{
  const seed=el('seed').value;
  if(!/^[1-9][0-9]{0,5}$/.test(seed))return write('storage','Use a seed from 1 to 999999.');
  initial='';openWild(createWild(Number(seed)));
};
el('save').onclick=()=>{
  const raw=encode(s);
  try{
    const old=localStorage.getItem(key);
    if(old!==null&&old!==raw&&old!==initial&&!confirm('Replace the existing Wild journal?'))return;
    if(localStorage.getItem(key)!==old)throw Error('Changed');
    localStorage.setItem(key,raw);
  }catch{return write('storage','Save failed. Keep the expedition open.');}
  initial=raw;dirty=false;display();write('storage','Journal saved at hour '+s.hour+'.');
};
el('load').onclick=()=>{
  let world;
  try{
    const text=localStorage.getItem(key);
    if(text===null)return write('storage','No Wild journal saved here.');
    world=decode(text);initial=text;
  }catch{return write('storage','Cannot read journal. Existing data left in place.');}
  openWild(world);
};
window.addEventListener('beforeunload',e=>{
  if(dirty){e.preventDefault();e.returnValue=true;}
});
function frame(now){
  controls.poll();
  const elapsed=Math.max(0,now-last)/1000;
  last=now;
  if(s.phase==='playing'){
    clock.advance(elapsed,()=>{
      if(s.phase!=='playing')return;
      const cmd=controls.sample(),previous=s.hour;
      step(s,cmd);
      if(s.free&&s.hour!==previous)dirty=s.phase==='playing';
      if(s.phase==='playing'&&s.event)audio.cue(s.event);
      if(cmd.op||previous!==s.hour)display();
      else data.tick=s.tick;
    });
    if(s.phase!=='playing')transition();
    else{
      time+=Math.min(elapsed,.2);
      draw(ctx,s,time,reduced.matches);
    }
  }else if(s.phase==='briefing'&&!guide.open&&!reduced.matches){
    time+=Math.min(elapsed,.1);
    draw(ctx,s,time);
  }
  requestAnimationFrame(frame);
}
brief(0);
data.ready='true';
registerOffline({canReload:()=>s.phase==='briefing'&&!guide.open,
  onStatus:({state,message})=>{el('offline').dataset.state=state;write('offline',message);}});
requestAnimationFrame(frame);
