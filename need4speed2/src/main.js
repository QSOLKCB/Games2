// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,step,HZ,cornerSpeed,LIMIT} from './game.js';
import {TRACKS,VEHICLES,SERIES,HALF} from './tracks.js';
import {records,capture,TARGET} from './records.js';
import {createTour} from './tour.js';
import {draw,showroom} from './art.js';
import {attach} from './input.js';
import {registerOffline} from './offline.js';
import {createAudio} from './audio.js';

const $=id=>document.getElementById(id);
const text=(id,value)=>{$(id).textContent=value;};
const board=$('road'),ctx=board.getContext('2d',{alpha:false}),data=document.documentElement.dataset;
const chart=$('chart').getContext('2d'),guide=document.querySelector('dialog');
const audio=createAudio(),clock=new FixedClock({step:1/HZ,maxSteps:6,maxFrame:.1});
const book=records(()=>window.localStorage);
const time=ticks=>(ticks/HZ).toFixed(2)+' s';
const signed=ticks=>(ticks>=0?'+':'−')+time(Math.abs(ticks));
let s,driver=0,view='chase',ghost=null,trace=[],lastTime=0,map;
const controls=attach(action,()=>s?.phase);
const tour=createTour('need4speed2',TRACKS,()=> '2 laps · Reach the podium within 2 min',index=>grid(index));
const done=()=>s.phase==='won'||s.phase==='lost';
const live=()=>s.phase==='racing';
const solo=()=>s.mode==='trial';

for(const [i,v] of VEHICLES.entries()){
  const b=document.createElement('button');
  b.title=v.name;
  b.setAttribute('aria-label',v.name);
  b.style.setProperty('--paint',v.color);
  b.onclick=()=>{if(s.phase==='grid')grid(s.stage,i);};
  $('paint').append(b);
}

function grid(index,id=driver){
  if(!Number.isInteger(index)||!TRACKS[index]||$('stage-choice').options[index].disabled)return;
  driver=id;
  audio.stop();
  s=createGame(index,id);
  s.phase='grid';
  trace=[];
  ghost=book.best(index);
  const v=VEHICLES[id];
  text('name',v.name);
  text('type',v.type);
  const car=$('car');
  car.setAttribute('aria-label',v.name);
  const paint=car.getContext('2d');
  paint.clearRect(0,0,car.width,car.height);
  showroom(paint,id);
  Array.from($('paint').children,(b,i)=>b.setAttribute('aria-pressed',String(i===id)));
  const specs=[['Solo top',v.top,84,Math.round(v.top*3.6)+' km/h'],
    ['Launch',v.accel,31],['Cornering',v.turn*v.grip,15.1],['Braking',v.braking,47]];
  $('specs').replaceChildren(...specs.map(([label,value,max,display])=>{
    const row=document.createElement('div'),meter=document.createElement(display?'b':'span');
    if(display)meter.textContent=display;
    else meter.style.setProperty('--level',100*value/max+'%');
    row.append(label,meter);
    return row;
  }));
  transition();
}
function start(mode){
  audio.stop();
  s=createGame(s.stage,driver,mode);
  ghost=solo()?book.best(s.stage):null;
  trace=[];
  transition();
  audio.play(s.stage);
  audio.cue('go');
}
function pause(){
  if(live()){
    s.phase='paused';
    transition();
  }
  audio.stop();
}
function resume(){
  if(s.phase!=='paused')return;
  s.phase='racing';
  transition();
  audio.play(s.stage);
}

function action(name){
  if(name==='suspend'){pause();return;}
  if(guide.open)return;
  if(name==='camera'){
    view=view==='hood'?'chase':'hood';
    text('camera',view==='hood'?'Hood':'Chase');
    $('camera').setAttribute('aria-pressed',String(view==='hood'));
    present();
    if(live())board.focus({preventScroll:true});
  }else if(name==='pause'){
    if(live())pause();else resume();
  }else if(name==='retry'&&s.phase!=='grid')start(s.mode);
  else if(name==='grid'&&!live())grid(s.stage);
  else if(name==='enter'){
    if(s.phase==='paused')resume();
    else if(done()&&!$('advance').hidden)grid(Number($('advance').value));
    else if(done()||s.phase==='grid')start(s.mode);
  }else if(s.phase==='grid'){
    if(name==='trial')start('trial');
    if(name==='previousTrack')grid(s.stage-1);
    if(name==='nextTrack')grid(s.stage+1);
    if(name==='left'||name==='right')grid(s.stage,(driver+(name==='right'?1:3))%4);
  }
}

function result(){
  const improved=book.settle(s,trace);
  const p=s.cars[0];
  audio.cue(improved&&solo()?'best':s.phase);
  text('event',solo()?'Time trial · Par '+TRACKS[s.stage].trial+' s':'Championship · '+VEHICLES[driver].name);
  text('heading',s.note);
  text('finish',p.finished?(solo()?'':'P'+s.place+' / ')+time(s.tick):'DNF');
  text('reason',p.contacts+' contacts · '+s.splits.length+' of 6 sectors');
  text('status',improved?(solo()?'New personal ghost':'New best finish')+(book.temporary?' · session only':''):
    solo()&&ghost?'Best · '+time(ghost.ticks):'');
  $('sectors').replaceChildren(...s.splits.map((tick,i)=>{
    const row=document.createElement('div'),value=document.createElement('b');
    value.textContent=time(tick)+(ghost?' · '+signed(tick-ghost.splits[i]):'');
    row.append('S'+(i+1),value);
    return row;
  }));
  ghost=book.best(s.stage);
}

function summary(t){
  const league=book.league(s.stage);
  text('venue',t.name);
  text('location','Round '+String(s.stage+1).padStart(2,'0')+' / 10');
  text('distance',(t.length/1000).toFixed(2)+' km per lap');
  text('weather',t.weather);
  text('pb',ghost?'Personal best · '+time(ghost.ticks):'Trial par · '+t.trial+' s');
  text('tip',t.tip);
  text('league',SERIES[Number(s.stage>=5)]);
  text('points',league.points+' pts · '+(league.champion?'Champion':TARGET+' + 5 podiums'));
  $('rounds').replaceChildren(...league.places.map((place,i)=>{
    const b=document.createElement('span');
    const k=s.stage<5?i:i+5;
    b.textContent=(k+1)+' / '+(place<4?'P'+place:'—');
    b.title=TRACKS[k].name;
    b.className=place<4?'scored':'';
    b.setAttribute('aria-current',String(k===s.stage));
    return b;
  }));
  if(book.temporary)text('points',$('points').textContent+' · session only');
}
function transition(){
  controls.clear();
  clock.reset();
  const {stage,phase}=s,t=TRACKS[stage],parked=phase==='paused';
  tour(stage,live()?'playing':phase,!solo()&&phase==='won');
  $('advance').hidden||=solo();
  $('flag').hidden=live()||parked;
  $('hud').hidden=!live();
  $('pit').hidden=!parked;
  $('pause').hidden=!live();
  $('buttons').hidden=!live();
  $('garage').hidden=phase!=='grid';
  $('result').hidden=!done();
  $('back').hidden=!done();
  $('objective').hidden=solo();
  $('trial').hidden=phase!=='grid';
  text('start',done()?'Retry '+(solo()?'trial':'race'):'Race for points →');
  text('trial','Time trial · '+t.trial+' s');
  if(done())result();
  if(!live()&&!parked)summary(t);
  present();
  if(live()){
    board.focus({preventScroll:true});
    scrollTo(0,0);
  }
  if(parked)$('resume').focus({preventScroll:true});
  if(done())$('heading').scrollIntoView({block:'nearest'});
  lastTime=performance.now();
}

function mini(t){
  if(map?.track!==t){
    const xs=t.nodes.map(n=>n.x),zs=t.nodes.map(n=>n.z);
    const x0=Math.min(...xs),z0=Math.min(...zs);
    const w=Math.max(...xs)-x0,h=Math.max(...zs)-z0;
    const scale=Math.min(256/w,160/h);
    const xy=p=>[150+(p.x-x0-w/2)*scale,100+(p.z-z0-h/2)*scale];
    const path=new Path2D();
    for(const p of t.nodes)path.lineTo(...xy(p));
    map={track:t,path,xy};
  }
  chart.clearRect(0,0,300,200);
  chart.lineJoin='round';
  for(const [color,width] of [['#111820cc',14],['#fcfbef',6]]){
    chart.lineWidth=width;chart.strokeStyle=color;chart.stroke(map.path);
  }
  for(let i=s.cars.length-1;i>=0;i--){
    const [x,y]=map.xy(t.sample(s.cars[i].distance));
    chart.beginPath();chart.arc(x,y,i?7:12,0,Math.PI*2);
    chart.fillStyle=i?'#69e8e2':'#ff6730';chart.fill();
    chart.lineWidth=3;chart.strokeStyle='#121b24';chart.stroke();
  }
}
function present(){
  const p=s.cars[0],t=TRACKS[s.stage];
  const pace=solo()&&live()&&s.tick>0?ghost?.at(s.tick):null;
  draw(ctx,s,view,pace);
  mini(t);
  Object.assign(data,{stage:s.stage,phase:live()?'playing':s.phase,tick:s.tick,driver,mode:s.mode,
    distance:p.distance,speed:p.speed,lateral:p.lateralSpeed,offset:p.offset,gear:p.gear,
    place:s.place,lap:s.lap,view,ghost:ghost?.ticks??0,pace:pace?.distance??0,contacts:p.contacts});
  if(!live())return;
  text('place',solo()?'TT':'P'+s.place+'/4');
  text('lap','Lap '+s.lap+'/2');
  text('timer',time(s.tick));
  text('gear',p.gear);
  text('speed',Math.round(p.speed*3.6));
  $('rpm').style.width=(100*p.rpm)+'%';
  $('bar').style.width=(100*p.distance/(2*t.length))+'%';
  const turn=t.bend(p.distance+42);
  const cap=cornerSpeed(s.stage,p.id,turn);
  text('turn',Math.abs(turn)<.003?'Straight':(turn>0?'↱ ':'↰ ')+Math.round(3.6*cap));
  text('warning',p.speed<2?'Hold ↑ / Gas':s.notice?s.note:Math.abs(p.offset)>HALF?'Shoulder':
    p.skid>.4?'Losing grip':p.speed>cap+6?'Brake':p.draft>.25?'Slipstream':'');
  text('pace',LIMIT-s.tick<=600?'Limit · '+Math.ceil((LIMIT-s.tick)/HZ)+' s':
    solo()?ghost&&s.sector?'Split '+signed(s.splits.at(-1)-ghost.splits[s.sector-1]):'Par '+t.trial+' s':'');
  audio.drive(p.speed/92,p.skid>.23,p.rpm,driver);
}
function frame(now){
  controls.poll();
  if(live()){
    const elapsed=Math.max(0,now-lastTime)/1000;
    lastTime=Math.max(now,lastTime);
    clock.advance(elapsed,()=>{
      if(!live())return;
      const cmd=controls.sample();
      if(!step(s,cmd))return;
      if(solo())capture(trace,cmd);
      if(s.event&&live())audio.cue(s.event);
    });
    if(done())transition();
    else present();
  }
  requestAnimationFrame(frame);
}
$('start').onclick=()=>{if(s.phase==='grid'||done())start(s.mode);};
$('prev').onclick=()=>action('left');
$('next').onclick=()=>action('right');
$('trial').onclick=()=>action('trial');
$('camera').onclick=()=>action('camera');
$('pause').onclick=pause;
$('restart').onclick=()=>action('retry');
$('resume').onclick=resume;
$('exit').onclick=$('back').onclick=()=>action('grid');
$('sound').onclick=async()=>{
  if(audio.enabled)audio.disable();
  else if(await audio.enable()&&live())audio.play(s.stage);
  $('sound').setAttribute('aria-pressed',String(audio.enabled));
  if(live())board.focus({preventScroll:true});
};
$('help').onclick=()=>{pause();controls.clear();guide.showModal();};
$('close').onclick=()=>guide.close();
guide.onclose=()=>{controls.clear();if(s.phase==='paused')$('resume').focus();};
grid(0);
data.ready='true';
requestAnimationFrame(frame);
registerOffline({canReload:()=>s.phase==='grid',onStatus:({state,message})=>{
  $('offline').dataset.state=state;
  text('offline',state==='ready'?'Offline ready':message);
}});
