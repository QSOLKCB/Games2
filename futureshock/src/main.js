// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,step,weather,sheltered,defenders} from './game.js';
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

const tour=createTour('futureshock',MISSIONS,m=>m.name+' · '+m.sites.length+(m.sites.length===1?' engine':' engines'),i=>brief(i));
let s,chart=0,time=0,last=0;
const controls=attach(act,()=>s.phase);

const left=n=>String(n).padStart(2,'0');
function display(){
  const {stage,tick,phase,x,y,z,yaw,hp,energy,heat,hot,shield,scan,scans,guards,
    boosted,restored,quota,seeds,score,kills,fireWait,map,pulseWait}=s;
  const readyToExit=restored===quota;
  const {until,active}=weather(s);
  Object.assign(data,{stage,tick,phase,x,y,z,yaw,hp,energy,heat,hot,shield,scan,scans,guards,
    boosted,restored,quota,seeds,score,kills,fireWait,bolts:s.bolts.length,map,readyToExit,pulseWait,active});
  if(phase!=='playing')return;
  const seconds=Math.ceil((s.limit-tick)/HZ);
  write('timer',Math.floor(seconds/60)+':'+left(seconds%60));
  el('timer').classList.toggle('urgent',seconds<20);
  write('vitals','Hull '+hp+' · Charge '+energy);
  write('squall',active?'SQUALL':'Squall '+Math.ceil(until/HZ)+'s');
  write('engines',restored+'/'+quota+' online');
  const close=s.sites.find(a=>distance(s,a)<=7&&!a.online);
  const count=close?defenders(s,close):0;
  const goal=readyToExit?'Reach the cyan arch':'Clear linked machines and ride into the ring';
  const shelter=sheltered(s);
  const cue=until<=60?shield?'Guard active':shelter?'Squall shelter':'Squall · guard or shelter':
    close?count?'Clear '+count+' linked machine'+(count===1?'':'s'):'Restoring '+Math.ceil(close.progress*2.5)+'%':
    s.note||goal;
  write('message',cue);
  const clock=t=>(t/HZ).toFixed(1)+'s';
  write('ability',shield?'Guard '+clock(shield):scan?'Scan '+clock(scan):
    pulseWait?'Scan in '+clock(pulseWait):'Scan ready');
  el('scan').textContent=scan?'Active':pulseWait?'Wait':'Scan';
  el('coil').textContent=hot?'Cooling':'Fire · '+heat+'%';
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
  write('start',result?'Retry':'Launch');
  write('serial','Basin '+left(chart+1)+' / '+m.sites.length+(m.sites.length===1?' engine / ':' engines / ')+m.limit/HZ+' s');
  write('name',m.name);write('story',m.story);write('rule',m.rule);
  write('recap',m.name);
  write('reminder',m.rule);
  if(result){
    write('report',m.name);
    write('result',won?chart===9?'A sea of sky':'Basin restored':'Signal lost');
    write('reason',s.note);
    write('score',s.score+' points · '+(s.tick/HZ).toFixed(1)+' s · '+s.restored+'/'+s.quota+' engines · '+s.seeds+' seeds');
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
      step(s,controls.sample());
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
