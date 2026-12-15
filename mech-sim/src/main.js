// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,inside,blocked,step,HZ} from './game.js';
import {KITS,MISSIONS,scores} from './missions.js';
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
const tour=createTour('mech-sim',MISSIONS,m=>m.name+' · '+m.tasks.length+' links',i=>brief(i));
let s,view='cockpit',time=0,last=0;
const controls=attach(act,()=>s.phase);
const buttons=[...document.querySelectorAll('[data-ride]')];

const kits=[...document.querySelectorAll('#kits button')];

function display(){
  const {tick,stage,kit,phase,score,kills,p,done,lock,target,linked,surface,contact}=s;
  const {x,z,yaw,twist,speed,heat,hull,left,right,legs,hot,energy,ward,vent,sprint}=p;
  const g=s.goals[done];
  const near=inside(s),guard=blocked(s);
  const bolts=s.bolts.length;
  Object.assign(data,{tick,stage,kit,phase,score,kills,done,view,lock,target,linked,surface,contact,
    x,z,yaw,twist,speed,heat,hull,left,right,legs,hot,energy,ward,vent,sprint,near,blocked:guard,bolts});
  if(phase!=='playing')return;
  for(const id of ['hull','left','right','legs','heat','energy']){
    const bar=el(id).parentElement,level=p[id];
    const high=id==='heat',warning=high?level>=75||hot:level<=25;
    bar.style.setProperty('--bar',warning?'#ff715e':high?'#ffbf58':'#c5f774');
    bar.style.setProperty('--value',Math.round(level)+'%');
    write(id,Math.round(level)+'%');
  }
  write('goal',g.name);
  write('step',(done+1)+' / '+s.goals.length);
  write('timer',Math.ceil((s.limit-tick)/HZ)+' s');
  write('vent',vent?Math.ceil(vent/HZ)+' s':'Vent');
  const range=Math.ceil(Math.hypot(x-g.x,z-g.z));
  const hint=hot?'Overheated · vent or cool below 42':
    near&&guard?(lock&&target===g.guard?'Core locked · pulse the warden':'Hold Guide + Track to face the warden'):
    near&&Math.abs(speed)>1?'Brake to link · release drive':
    near&&energy<1?'Release Ward to recharge for link':
    near?(linked?'Linking':'Hold Link')+' · '+Math.floor(100*g.progress/g.need)+'%':
    contact?'Solid wall · reverse or hold Guide':
    s.notice?s.note:
    heat>=78?'Thermal warning · vent or ease off':
    bolts?'Incoming ×'+bolts+' · Ward for cover':
    lock?'Locked · '+s.foes[target].kind+(energy<KITS[kit].draw?' · charging':' · pulse'):
    'Guide + Forward · '+range+' m · '+surface;
  write('message',hint);
}
function transition(){
  controls.clear();
  clock.reset();
  last=performance.now();
  document.activeElement?.blur();
  const {stage,kit,phase}=s;
  const m=MISSIONS[stage],k=KITS[kit];
  const won=phase==='won',result=won||phase==='lost';
  const game=phase==='playing',paused=phase==='paused';
  if(won)log.save(s);
  tour(stage,phase,won);
  const best=log.read(stage);
  write('record',(best?'Best '+best:'No score')+(log.temporary?' · session only':''));
  el('dock').hidden=game;
  el('launch').hidden=game||paused;
  el('briefing').hidden=phase!=='briefing';
  el('results').hidden=el('back').hidden=!result;
  el('pit').hidden=!paused;
  el('panel').hidden=el('pause').hidden=!game;
  if(game)window.scrollTo(0,0);
  for(const b of buttons)b.classList.remove('on');
  for(const [i,b] of kits.entries())b.setAttribute('aria-pressed',String(i===kit));
  write('start',result?'Retry':'Deploy '+k.name);
  write('serial','Zone '+String(stage+1).padStart(2,'0')+' / '+m.weather+' / '+m.limit/HZ+' s');
  write('name',m.name);write('story',m.brief);write('rule',m.rule);write('frame',k.note);
  write('recap',k.name+' · '+m.name+' · '+m.rule);
  if(result){
    write('report',m.name+' / '+k.name);
    write('result',won?stage===9?'Tide turned':'Extracted':'Signal lost');
    write('reason',s.reason);
    write('score',s.score+' points · '+s.done+' links · '+s.kills+' offline · '+Math.ceil(s.tick/HZ)+' s');
    audio.cue(phase);
  }else if(game){
    audio.play(stage);
    audio.cue('go');
  }else audio.stop();
  display();
  draw(ctx,s,view,time);
}
function brief(i,kit=s?.kit??0){
  s=createGame(i,kit);
  s.phase='briefing';
  transition();
}
function launch(){
  s=createGame(s.stage,s.kit);
  transition();
}
function act(key){
  const phase=s.phase;
  if(key==='suspend'){
    if(phase==='playing'){s.phase='paused';transition();}
    audio.stop();
    return;
  }
  if(guide.open)return;
  if(key==='chart'){
    view=view==='cockpit'?'chart':'cockpit';
    write('chart',view==='chart'?'Cab':'Map');
    el('chart').blur();
    display();
    draw(ctx,s,view,time);
  }else if(phase==='playing'){
    if(key==='pause')act('suspend');
  }else if(key==='retry')launch();
  else if(key==='back')brief(s.stage);
  else if(phase==='paused'){
    if(key==='pause'||key==='enter'){s.phase='playing';transition();}
  }else if(key==='enter'){
    if(phase==='won'&&!el('advance').hidden)el('advance').click();
    else launch();
  }else if(key==='lighter'||key==='heavier'){
    brief(s.stage,(s.kit+(key==='lighter'?2:1))%3);
  }else if(key==='previous'||key==='following'){
    const next=s.stage+(key==='previous'?-1:1);
    const option=el('stage-choice').options[next];
    if(option&&!option.disabled)brief(next);
  }
}
for(const [i,b] of kits.entries())b.onclick=()=>brief(s.stage,i);
el('start').onclick=el('restart').onclick=launch;
el('back').onclick=el('exit').onclick=()=>act('back');
el('resume').onclick=el('pause').onclick=()=>act('pause');
el('chart').onclick=()=>act('chart');
el('help').onclick=()=>{
  controls.clear();act('suspend');
  guide.showModal();guide.scrollTop=0;
};
el('close').onclick=()=>guide.close();
guide.addEventListener('close',()=>{controls.clear();el('help').blur();});
el('sound').onclick=async()=>{
  const button=el('sound');
  button.blur();
  button.disabled=true;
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
      const cmd=controls.sample(inside(s));
      for(const button of buttons)button.classList.toggle('on',cmd[button.dataset.ride]);
      const guarded=s.p.ward;
      step(s,cmd);
      if(s.phase==='playing'&&!guarded&&s.p.ward)audio.cue('ward');
      if(s.phase==='playing'&&s.event)audio.cue(s.event);
    });
    if(s.phase!=='playing')transition();
    else{
      time+=Math.min(elapsed,.2);
      audio.drive(Math.abs(s.p.speed)/22,s.p.sprint);
      display();
      draw(ctx,s,view,time);
    }
  }else if(s.phase==='briefing'&&!guide.open&&!reduced.matches){
    time+=Math.min(elapsed,.1);
    draw(ctx,s,view,time);
  }
  requestAnimationFrame(frame);
}
brief(0);
data.ready='true';
registerOffline({canReload:()=>s.phase==='briefing'&&!guide.open,
  onStatus:({state,message})=>{el('offline').dataset.state=state;write('offline',message);}});
requestAnimationFrame(frame);
