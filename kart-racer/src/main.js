// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,step,standings,startScores,HZ,CHARGE,LIMIT} from './game.js';
import {DRIVERS,TRACKS,CUPS,HALF} from './tracks.js';
import {createTour} from './tour.js';
import {draw,portrait} from './art.js';
import {createAudio} from './audio.js';
import {attach} from './input.js';
import {registerOffline} from './offline.js';

const $=id=>document.getElementById(id);
const board=$('road'), ctx=board.getContext('2d',{alpha:false}), data=document.documentElement.dataset;
const audio=createAudio(), clock=new FixedClock({step:1/HZ,maxSteps:6,maxFrame:.1});
const ordinal=['1st','2nd','3rd','4th','5th','6th'];
let s, driver=0, cup=null, lastTime=0;
const controls=attach(action,()=>s?.phase);
const tour=createTour('kart-racer',TRACKS,()=> '2 laps · Finish in the top three',stage=>grid(stage));

function icon(id) {
  const face=document.createElement('canvas');
  face.width=face.height=112;
  portrait(face.getContext('2d'),id,56,56,54);
  return face;
}
for(const [id,c] of DRIVERS.entries()){
  const b=document.createElement('button');
  b.append(icon(id));
  b.title=c.name+' · '+c.animal;
  b.setAttribute('aria-label',b.title);
  b.onclick=()=>pick(id);
  $('drivers').append(b);
}
function pick(id){
  if(s.phase!=='grid')return;
  driver=id;
  grid(s.stage);
}
function grid(stage){
  if(!Number.isInteger(stage)||!TRACKS[stage]||$('stage-choice').options[stage].disabled)return;
  audio.stop();
  cup=null;
  s=createGame(stage,driver);
  s.phase='grid';
  $('rider').textContent=DRIVERS[driver].name+' · '+DRIVERS[driver].animal;
  Array.from($('drivers').children,(b,i)=>b.setAttribute('aria-pressed',String(i===driver)));
  view();
}

function start(stage=s.stage) {
  audio.stop();
  s=createGame(stage,driver);
  view();
  audio.play(stage);
  audio.cue('go');
}
function pause(){
  if(s.phase==='racing'){
    s.phase='paused';
    view();
  }
  audio.stop();
}
function resume(){
  if(s.phase!=='paused')return;
  s.phase='racing';
  view();
  audio.play(s.stage);
}
function nextHeat(){
  if(!cup||!settled()||s.stage%5===4)return;
  cup.prior=standings(s,cup.prior).scores;
  start(s.stage+1);
}
function settled(){return s.phase==='won'||s.phase==='lost';}

function action(name){
  if(name==='suspend'){pause();return;}
  if(guide.open)return;
  if(name==='grid'&&s.phase!=='racing')grid(cup?.entry??s.stage);
  else if(name==='previousTrack'&&s.phase==='grid')grid(s.stage-1);
  else if(name==='nextTrack'&&s.phase==='grid')grid(s.stage+1);
  else if(name==='retry'&&s.phase!=='grid')start();
  else if(name==='pause'){
    if(s.phase==='racing')pause();
    else if(s.phase==='paused')resume();
  }else if(name==='cup'&&s.phase==='grid'){
    cup={entry:s.stage,prior:startScores()};
    start(s.stage<5?0:5);
  }else if(name==='enter'){
    if(s.phase==='paused')resume();
    else if(s.phase==='grid')start();
    else if(settled()){
      if(!$('heat').hidden)nextHeat();
      else if(!$('advance').hidden)grid(Number($('advance').value));
      else if(cup)grid(cup.entry);
      else start();
    }
  }else if(s.phase==='grid'&&['left','right'].includes(name))pick((driver+(name==='right'?1:5))%6);
}

function result(){
  const table=cup?standings(s,cup.prior):null;
  const final=cup&&s.stage%5===4;
  const order=s.order.map(i=>s.cars[i].id);
  if(cup)order.sort((a,b)=>table.scores[b]-table.scores[a]);
  $('scores').replaceChildren(...order.map(id=>{
    const li=document.createElement('li');
    const score=document.createElement('span');
    if(id===driver)li.className='you';
    score.textContent=cup?table.scores[id]+' pts':ordinal[order.indexOf(id)];
    li.append(icon(id),DRIVERS[id].name,score);
    return li;
  }));
  $('event').textContent=cup?CUPS[Number(s.stage>=5)]+' · '+(1+s.stage%5)+'/5':TRACKS[s.stage].name;
  $('finish').textContent=final?(table.rank===1?'Cup champions!':'Cup · '+ordinal[table.rank-1]):
    !s.cars[0].finished?'Time expired':ordinal[s.place-1]+(s.phase==='won'?' · Podium!':' · Finish');
  $('summary').textContent=(s.cars[0].finished?(s.tick/HZ).toFixed(2)+' s':'Timed out')+
    (cup?' · Heat '+ordinal[s.place-1]+' · Overall '+ordinal[table.rank-1]:
      ' · '+s.cars[0].boosts+' bursts · '+s.cars[0].pickups+' boxes');
  if(cup&&!final){
    $('heat').hidden=false;
    $('heat').textContent='Next · '+TRACKS[s.stage+1].name;
  }
}

function view(){
  controls.clear();
  clock.reset();
  lastTime=performance.now();
  const {stage,phase}=s, race=phase==='racing', parked=phase==='paused';
  const track=TRACKS[stage];
  // Cups score all five heats in order and never write Tour unlocks.
  tour(stage,race?'playing':phase,!cup&&phase==='won');
  $('advance').hidden||=!!cup;
  $('flag').hidden=race||parked;
  $('hud').hidden=!race;
  $('pit').hidden=!parked;
  $('pause').hidden=!race;
  $('buttons').hidden=!race;
  $('menu').hidden=phase!=='grid';
  $('result').hidden=!settled();
  $('back').hidden=!settled();
  $('heat').hidden=true;
  $('objective').hidden=!!cup;
  $('start').textContent=settled()?'Retry this race':'Race now →';
  $('cup').hidden=phase!=='grid';
  $('cup').textContent='Start '+CUPS[Number(stage>=5)]+' · 5 heats';
  $('serial').textContent=(cup?'Heat '+(1+stage%5):'Tour '+(stage+1))+' / '+(cup?5:10);
  $('venue').textContent=track.name;
  $('tip').textContent=track.tip;
  if(settled())result();
  present();
  if(race){
    board.focus({preventScroll:true});
    board.scrollIntoView({block:'nearest'});
    scrollTo(0,0);
  }
  if(parked)$('resume').focus({preventScroll:true});
  if(settled())$('finish').scrollIntoView({block:'nearest'});
}

function present(){
  draw(ctx,s);
  const p=s.cars[0], track=TRACKS[s.stage];
  const distance=p.distance/(track.laps*track.road.length);
  Object.assign(data,{stage:s.stage,tick:s.tick,phase:s.phase==='racing'?'playing':s.phase,place:s.place,driver,lap:s.lap,
    distance:p.distance,speed:p.speed,offset:p.offset,lateral:p.lateralSpeed,item:p.item,
    boosts:p.boosts,drift:p.drift,guard:p.guard,mode:cup?'cup':'tour'});
  if(s.phase!=='racing')return;
  $('place').textContent=ordinal[s.place-1];
  $('time').textContent=Math.ceil((LIMIT-s.tick)/HZ)+'s';
  $('lap').textContent='Lap '+s.lap+'/2';
  $('held').textContent=p.item||'No item';
  $('speed').textContent=Math.round(p.speed*3.6)+' km/h';
  $('drift').textContent=p.drift>=CHARGE?'Release!':'Drift '+Math.floor(100*p.drift/CHARGE)+'%';
  $('line').style.width=(distance*100)+'%';
  $('feedback').textContent=Math.abs(p.offset)>HALF?'Back to road!':s.notice?s.message:
    p.guard?'Bubble on':s.tick<160?'Steer · Auto gas':'';
  audio.drive(p.speed/62,!!p.drift);
}

function frame(now){
  controls.poll();
  if(s.phase==='racing'){
    const elapsed=Math.max(0,now-lastTime)/1000;
    lastTime=Math.max(lastTime,now);
    clock.advance(elapsed,()=>{
      if(!step(s,controls.sample()))return;
      if(s.event)audio.cue(s.event);
    });
    if(settled())view();
    else present();
  }
  requestAnimationFrame(frame);
}

$('start').onclick=()=>{if(settled()||s.phase==='grid')start();};
$('restart').onclick=()=>action('retry');
$('pause').onclick=pause;
$('resume').onclick=resume;
$('cup').onclick=()=>action('cup');
$('back').onclick=$('exit').onclick=()=>action('grid');
$('heat').onclick=nextHeat;
$('sound').onclick=async()=>{
  if(audio.enabled)audio.disable();
  else if(await audio.enable()&&s.phase==='racing')audio.play(s.stage);
  $('sound').setAttribute('aria-pressed',String(audio.enabled));
  if(s.phase==='racing')board.focus({preventScroll:true});
};
const guide=document.querySelector('dialog');
$('help').onclick=()=>{pause();controls.clear();guide.showModal();};
$('close').onclick=()=>guide.close();
guide.onclose=()=>{controls.clear();if(s.phase==='paused')$('resume').focus();};
grid(0);
data.ready='true';
requestAnimationFrame(frame);
registerOffline({canReload:()=>s.phase==='grid',onStatus:({state,message})=>{
  $('offline').dataset.state=state;
  $('offline').textContent=state==='ready'?'Offline ready':message;
}});
