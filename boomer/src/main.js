// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,step,spells,preview,sight} from './game.js';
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

const tour=createTour('boomer',MISSIONS,m=>m.name+' · '+m.quota+' keys',i=>brief(i));
let s,chart=0,time=0,last=0;
const controls=attach(act,()=>s.phase);

const left=n=>String(n).padStart(2,'0');
function display(){
  const {stage,tick,phase,x,z,yaw,hp,mana,spell,keys,quota,secrets,kills,shots,hits,switches,
    dashes,dash,cool,combo,best,score,fireWait,map}=s;
  const readyToExit=keys===quota;
  Object.assign(data,{stage,tick,phase,x,z,yaw,hp,mana,spell,keys,quota,secrets,kills,shots,hits,
    switches,dashes,dash,cool,combo,best,score,fireWait,map,readyToExit});
  if(phase!=='playing')return;
  const seconds=Math.ceil((s.limit-tick)/HZ);
  write('timer',Math.floor(seconds/60)+':'+left(seconds%60));
  el('timer').classList.toggle('urgent',seconds<=10);
  write('vitals','HP '+hp);
  write('tone',spells[spell].name);
  write('films',keys+'/'+quota+' keys');
  write('ability','Mana '+mana+' · Dash '+(dash?'active':cool?(Math.ceil(cool/2)/10).toFixed(1)+'s':'ready'));
  const {target:a,distantCrack}=sight(s);
  const pending=s.items.filter(p=>p.kind==='key').sort((a,b)=>distance(s,a)-distance(s,b))[0];
  const cue=preview(s)!==spell?'Low mana · next cast uses Shard':
    a?a.kind.toUpperCase()+' · '+a.hp+' HP':
    distantCrack?'Move closer to break the fracture':
    readyToExit?'All keys · enter the green rift':
    pending?'Key on ground · '+Math.ceil(distance(s,pending))+' away':
    'Break Idols and Titans · find gold keys';
  write('message',s.note&&s.notice>10?s.note:cue);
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
  write('start',result?'Retry':'Enter keep');
  write('serial','Keep '+left(chart+1)+' / '+m.quota+' keys / '+m.limit/HZ+' s');
  write('name',m.name);write('story',m.story);write('rule',m.rule);
  write('recap',m.name);
  write('reminder',m.rule);
  if(result){
    write('report',m.name);
    write('result',won?s.stage===9?'Sunrise':'Rift cleared':'Eclipsed');
    write('reason',s.note);
    write('review',s.keys+'/'+s.quota+' keys · '+s.kills+' defeated · '+s.secrets+'/2 relics');
    write('score',s.score+' points · '+(s.tick/HZ).toFixed(1)+' s · best chain ×'+s.best);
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
      if(s.fireWait===spells[s.spell].wait&&s.shot?.life===4&&
        !['shard','briar','winter'].includes(s.event))audio.cue(spells[s.spell].name.toLowerCase());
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
