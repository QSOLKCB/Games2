// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {length,subtract} from '../vendor/vanillajs/modules/math/index.js';
import {createGame,selected,screened,step,HZ} from './game.js';
import {MISSIONS,routes} from './missions.js';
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
const clock=new FixedClock({step:1/HZ,maxFrame:.2,maxSteps:6});
const log=routes(()=>localStorage);
const audio=createAudio();
const tour=createTour('wing-squadron',MISSIONS,m=>m.name+' · Escort Lark',brief);
let s,view='chase',time=0,last=0;
const controls=attach(act,()=>s.phase);
const buttons=[...document.querySelectorAll('[data-fly]')];

function meter(id,value,warning=false){
  const bar=el(id);
  bar.style.setProperty('--bar',warning?'#ff5786':'#86efff');
  const percent=Math.round(value)+'%';
  bar.style.setProperty('--val',percent);
  bar.textContent=percent;
}
function display(){
  const p=s.ship,m=MISSIONS[s.stage],a=selected(s);
  const {tick,stage,phase,wing,target,lock,leg,route,score,kills}=s;
  const {hull,shield,heat,boost,bank,charge,flare}=p;
  const [x,y,z]=p.position;
  const screen=!!a&&screened(s,a);
  const bolts=s.bolts.length;
  const distance=Math.round(length(subtract(p.position,s.convoy.position)));
  Object.assign(data,{tick,stage,phase,wing,target,lock,leg,route,score,kills,view,x,y,z,
    hull,shield,heat,boost,bank,charge,flare,screen,bolts,distance,convoy:s.convoy.hp,
    track:s.tracking,cutout:p.cutout,speed:length(p.velocity),foes:s.foes.filter(a=>a.hp).length});
  if(phase!=='playing')return;
  meter('hull',hull,hull<=35);
  meter('shield',shield,shield<=20);
  meter('ferry',100*s.convoy.hp/s.convoy.max,s.convoy.hp<=80);
  meter('heat',heat,heat>=75||p.cutout);
  meter('charge',charge);
  write('leg',leg==='fork'?'Fork':(route<0?'Scramble':route?'Dusk':'Dawn')+' · '+data.foes);
  write('wing',wing+' ×'+s.friends.filter(w=>w.hp).length);
  write('timer',Math.ceil((s.limit-tick)/HZ)+' s');
  write('flare',flare?Math.ceil(flare/HZ)+' s':'Flare');
  const warning=distance>2900?'Turn back · Lark '+distance+' / 3800 m':
    p.cutout?'Fire locked · cooling':leg==='fork'?
    a.name+' · '+m.routes[target-20].call+' · '+(target===20?'Hull +50':'Full shield'):
    screen?'Carrier screened · Next for escort':
    s.notice?s.note:bolts>=3&&!flare?'Incoming · Flare to clear '+bolts+' bolts':
    lock?'Locked · fire in bursts':a.name+' · '+Math.round(length(subtract(p.position,a.position)))+' m · Hold Track';
  write('message',warning);
}
function transition(){
  controls.clear();
  clock.reset();
  last=performance.now();
  document.activeElement?.blur();
  const {stage,phase}=s;
  const m=MISSIONS[stage];
  const won=phase==='won',result=won||phase==='lost';
  const game=phase==='playing',paused=phase==='paused';
  if(won)log.save(s);
  tour(stage,phase,won);
  const flags=log.read(stage);
  write('record',[(flags&1)?'Dawn logged':'Dawn open',(flags&2)?'Dusk logged':'Dusk open',
    log.temporary?'session only':''].filter(Boolean).join(' · '));
  el('dock').hidden=game;
  el('launch').hidden=game||paused;
  el('briefing').hidden=phase!=='briefing';
  el('results').hidden=el('back').hidden=!result;
  el('pit').hidden=!paused;
  el('panel').hidden=el('pause').hidden=!game;
  if(game)window.scrollTo(0,0);
  for(const b of buttons)b.classList.remove('on');
  write('start',result?'Fly again':'Launch');
  write('serial','Sortie '+String(stage+1).padStart(2,'0')+' / 10 · '+m.limit/HZ+' s');
  write('name',m.name);write('story',m.brief);write('rule',m.rule);
  write('east',m.routes[0].call+' · Hull +50');
  write('west',m.routes[1].call+' · Full shield');
  write('recap',m.name+' · '+m.rule);
  if(result){
    write('report',m.name+(s.route===-1?'':' · '+(s.route?'Dusk':'Dawn')));
    write('result',won?stage===9?'Seeds delivered':'Crossing clear':'Crossing lost');
    write('reason',s.reason);
    write('score',s.score+' points · '+s.kills+' cleared · '+Math.ceil(s.tick/HZ)+' s');
    audio.cue(phase);
  }else if(game){
    audio.play(stage);
    audio.cue('go');
  }else audio.stop();
  display();
  draw(ctx,s,view,time);
}
function brief(i){s=createGame(i);s.phase='briefing';transition();}
function launch(){
  s=createGame(s.stage);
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
  if(key==='camera'){
    view=view==='chase'?'cockpit':'chase';
    write('camera',view==='chase'?'Cockpit':'Chase');
    el('camera').blur();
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
  }else if(key==='previous'||key==='following'){
    const next=s.stage+(key==='previous'?-1:1);
    const option=el('stage-choice').options[next];
    if(option&&!option.disabled)brief(next);
  }
}
el('start').onclick=el('restart').onclick=launch;
el('back').onclick=el('exit').onclick=()=>act('back');
el('resume').onclick=el('pause').onclick=()=>act('pause');
el('camera').onclick=()=>act('camera');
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
      const cmd=controls.sample();
      for(const button of buttons)button.classList.toggle('on',cmd[button.dataset.fly]);
      step(s,cmd);
      if(s.phase==='playing'&&s.event)audio.cue(s.event);
    });
    if(s.phase!=='playing')transition();
    else{
      time+=Math.min(elapsed,.2);
      audio.drive(length(s.ship.velocity)/225,s.ship.boost);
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
