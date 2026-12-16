// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,step,grade,posted,remaining,sight} from './game.js';
import {MISSIONS,HZ,scores} from './missions.js';
import {distance} from './world.js';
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

const tour=createTour('tacticalresponse',MISSIONS,m=>m.name+' · '+m.rooms.length+' scenes',i=>brief(i));
let s,chart=0,time=0,last=0;
const controls=attach(act,()=>s.phase);

const left=n=>String(n).padStart(2,'0');
function display(){
  const {stage,tick,phase,x,z,yaw,hp,tone,films,quota,calmed,orders,casts,misses,switches,
    score,fireWait,map}=s;
  const readyToExit=films===quota;
  Object.assign(data,{stage,tick,phase,x,z,yaw,hp,tone,films,quota,calmed,orders,casts,misses,switches,
    score,fireWait,map,pip:s.crew[0].order,lune:s.crew[1].order,posted:posted(s),readyToExit});
  if(phase!=='playing')return;
  const seconds=Math.ceil((s.limit-tick)/HZ);
  write('timer',Math.floor(seconds/60)+':'+left(seconds%60));
  el('timer').classList.toggle('urgent',seconds<=10);
  write('vitals','Focus '+hp);
  write('tone',tone?'☾ Moon':'★ Star');
  write('films',films+'/'+quota+' films');
  const crew=s.crew.map(d=>d.posted?'set':d.order==='post'?'going':'free');
  write('ability','Pip '+crew[0]+' · Lune '+crew[1]);
  const room=s.rooms[films],a=sight(s).target;
  const cue=readyToExit?'Go to the green exit':
    room.progress?'Recording '+room.progress*5+'%':
    a?.kind==='maestro'&&posted(s)<2?'Maestro needs both marks':
    a?'Cast '+(a.tone?'Moon':'Star')+' · '+a.kind+' ×'+a.hp:
    s.crew.some(d=>d.order==='follow')?'Send Pip and Lune to their marks':
    remaining(s)?'Turn to find the remaining voices':
    distance(s,room.seal)>.65?'Stand on the white seal':'Wait for both assistants';
  write('message',s.note&&s.notice>18&&!room?.progress?s.note:cue);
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
  if(game)window.scrollTo(0,0);
  write('start',result?'Retry':'Enter trial');
  write('serial','Trial '+left(chart+1)+' / '+m.rooms.length+' scenes / '+m.limit/HZ+' s');
  write('name',m.name);write('story',m.story);write('rule',m.rule);
  write('recap',m.name);
  write('reminder',m.rule);
  if(result){
    write('report',m.name);
    write('result',grade(s));
    write('reason',s.note);
    write('review',s.films+'/'+s.quota+' films · '+s.calmed+' settled · '+s.orders+' crew orders');
    write('score',s.score+' points · '+(s.tick/HZ).toFixed(1)+' s · '+s.casts+' casts · '+s.misses+' misses');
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

function frame(now){
  controls.poll();
  const elapsed=Math.max(0,now-last)/1000;
  last=now;
  if(s.phase==='playing'){
    clock.advance(elapsed,()=>{
      if(s.phase!=='playing')return;
      const cmd=controls.sample();
      step(s,cmd);
      if(cmd.pip&&cmd.lune&&s.event==='lune'&&s.crew[0].order==='post')audio.cue('pip');
      if(s.phase==='playing'&&s.event)audio.cue(s.event);
    });
    if(s.phase!=='playing')transition();
    else{
      time+=Math.min(elapsed,.2);display();
      draw(ctx,s,time,reduced.matches);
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
