// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,save,restore,step,clearance} from './game.js';
import {MISSIONS,HZ,scores} from './missions.js';
import {tile,ray} from './world.js';
import {draw} from './art.js';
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

const tour=createTour('immersive-fps',MISSIONS,m=>m.name+' · '+m.depth+' m',i=>brief(i));
let s,chart=0,time=0,last=0;
const controls=attach(act,()=>s.phase);
const slot='games2.immersive-fps.bookmark.v1';
const left=n=>String(n).padStart(2,'0');
function hint(){
  const c=tile(s);
  if(s.map)return 'Map closes on the next order';
  if(c==='X')return clearance(s)||'Use to ride the lift';
  if(c==='v')return 'Use to clear all steam';
  if(c==='~')return 'Steam · move now to avoid 12 damage';
  if(!s.tuned&&'ABC'.includes(c))return c+' · Use raises '+s.links['ABC'.indexOf(c)]+' by one';
  const e=ray(s,s.dir);
  if(e)return 'Pulse ahead · '+e.kind+' × '+e.hp;
  return s.tuned?clearance(s)||'Reach X and Use the lift':'Stand on a dial and Use · cycle 0 → 1 → 2 → 0';
}
function display(){
  const {stage,tick,phase,turn,x,y,dir,hp,score,kills,patches,cells,keys,chimes,quota,tuned,pitches,logs,map}=s;
  Object.assign(data,{stage,tick,phase,turn,x,y,dir,hp,score,kills,patches,cells,keys,chimes,quota,tuned,pitches,logs,map});
  if(phase!=='playing')return;
  write('time','Beat '+turn+' / '+s.limit);
  write('vitals','Hull '+hp+'% · Chimes '+chimes+'/'+quota);
  el('vitals').classList.toggle('warn',hp<=25||s.limit-turn<=15);
  write('bag','Patches '+patches+' · Cells '+cells+' · '+(keys?'Brass key':'Logs '+logs+'/1'));
  write('goals',tuned?'Chord held  '+pitches:'Chord  '+pitches+'  →  '+s.target);
  write('links',tuned?'Seals open':s.links.map((v,i)=>'ABC'[i]+'→'+v).join('  '));
  write('message',s.note||(!turn?MISSIONS[stage].rule:''));
  write('hint',hint());
}
function transition(){
  controls.clear();clock.reset();
  last=performance.now();
  document.activeElement?.blur();
  const {phase}=s,m=MISSIONS[chart];
  const won=phase==='won',result=won||phase==='lost';
  const game=phase==='playing',paused=phase==='paused';
  if(won)log.save(s);
  tour(chart,phase,won);
  const best=log.read(chart);
  write('record',(best?'Best '+best:'No score')+(log.temporary?' · session only':''));
  el('dock').hidden=game;
  el('launch').hidden=game||paused;
  el('briefing').hidden=phase!=='briefing';
  el('results').hidden=el('back').hidden=!result;
  el('pit').hidden=!paused;
  el('panel').hidden=el('pause').hidden=!game;
  el('load').hidden=phase!=='briefing';
  write('storage','');
  if(game)window.scrollTo(0,0);
  write('start',result?'Retry':'Dive in');
  write('serial','Dive '+left(chart+1)+' / '+m.depth+' m / '+m.limit+' beats');
  write('name',m.name);write('story',m.story);write('rule',m.rule);
  write('recap',m.name);
  write('reminder',m.rule);
  if(result){
    write('report',m.name);
    write('result',won?chart===9?'Open air':'In transit':'Signal lost');
    write('reason',s.note);
    write('score',s.score+' points · '+s.turn+' beats · '+s.kills+' silenced · '+s.logs+'/1 log');
    audio.cue(s.event);
  }else if(game){
    audio.play(s.stage);audio.cue('start');
  }else audio.stop();
  display();draw(ctx,s,time,reduced.matches);
}
function brief(i){
  chart=i;
  s=createGame(i);s.phase='briefing';transition();
}
function launch(){
  s=createGame(chart);transition();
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
  else if(key==='back'){brief(chart);}
  else if(phase==='paused'){
    if(key==='pause'||key==='enter'){s.phase='playing';transition();}
  }else if(key==='enter'){
    if(phase==='won'&&!el('advance').hidden)el('advance').click();
    else launch();
  }else if((key==='previous'||key==='following')){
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
el('save').onclick=()=>{
  if(s.phase!=='paused')return;
  const raw=save(s);
  try{
    const old=localStorage.getItem(slot);
    if(old!==null&&old!==raw&&!confirm('Replace the saved dive?'))return;
    if(localStorage.getItem(slot)!==old)throw Error('Changed');
    localStorage.setItem(slot,raw);
  }catch{return write('storage','Save failed. Keep this dive open.');}
  write('storage','Saved dive '+(s.stage+1)+' at beat '+s.turn+'.');
};
el('load').onclick=()=>{
  if(s.phase!=='briefing')return;
  try{
    const raw=localStorage.getItem(slot);
    if(raw===null)return write('storage','No saved dive here.');
    const highest=[...el('stage-choice').options].filter(o=>!o.disabled).length-1;
    s=restore(raw,highest);
  }catch{return write('storage','Cannot load dive. Saved data left in place.');}
  chart=s.stage;transition();
};
function frame(now){
  controls.poll();
  const elapsed=Math.max(0,now-last)/1000;
  last=now;
  if(s.phase==='playing'){
    clock.advance(elapsed,()=>{
      if(s.phase!=='playing')return;
      const cmd=s.since>=2?controls.sample():{};
      step(s,cmd);
      if(cmd.op){
        if(s.phase==='playing'){
          audio.cue(s.event);
          if(s.hurt)audio.cue('burst');
        }
        display();
      }else data.tick=s.tick;
    });
    if(s.phase!=='playing')transition();
    else{
      time+=Math.min(elapsed,.2);
      if(!reduced.matches||s.since<6)draw(ctx,s,time,reduced.matches);
    }
  }else if(s.phase==='briefing'&&!guide.open&&!reduced.matches){
    time+=Math.min(elapsed,.1);draw(ctx,s,time);
  }
  requestAnimationFrame(frame);
}
brief(0);
data.ready='true';
registerOffline({canReload:()=>s.phase==='briefing'&&!guide.open,
  onStatus:({state,message})=>{el('offline').dataset.state=state;write('offline',message);}});
requestAnimationFrame(frame);
