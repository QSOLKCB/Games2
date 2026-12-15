// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {COURTS, CREW, HZ, PARTNERS, UNIT, kit, law} from './league.js';
import {newDuel, pause, step, phase, move} from './duel.js';
import {controls, actions} from './controls.js';
import {Sound} from './score.js';
import {emblem, portrait, render} from './display.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const $=id=>document.getElementById(id);
function text(id,value) {
  if($(id).textContent!==value) $(id).textContent=value;
}
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
const sound=new Sound(), field=$('field'),draw=render(field);
const pref=matchMedia('(prefers-reduced-motion: reduce)');
const config={p1:0,p2:1,mode:'arcade',stage:0,drill:0};
const key='games2.street-duel.couriers.v1';
const selections=[],ratings=[],stats=[];
const modes=[...$('modes').children];
let s,seat=0,campaign=0,gamepads=0,preview=0,previous=null;
let reduced=pref.matches,custom=false,debug=true;
const active=()=>['playing','paused'].includes(s.phase);
const paint=()=>draw(s,{preview,reduced,debug});

try {
  const data=localStorage.getItem(key);
  if(data && data.length<=32) {
    const choice=JSON.parse(data);
    if(Array.isArray(choice)&&choice.length===2&&choice.every(i=>Number.isInteger(i)&&CREW[i])) {
      [config.p1,config.p2]=choice;
    }
  }
} catch { /* Invalid or unavailable storage keeps the initial pairing. */ }

emblem($('logo'));
COURTS.forEach(({name},i)=>$('venue').add(new Option(name,String(i))));
PARTNERS.forEach((name,i)=>$('partner').add(new Option(name,String(i))));
for(const [id,c] of CREW.entries()) {
  const b=document.createElement('button'),pic=document.createElement('canvas'),name=document.createElement('span');
  pic.width=pic.height=32;
  pic.setAttribute('aria-hidden','true');
  name.textContent=c.name;
  b.style.setProperty('--coat',c.colors[0]);
  b.title=c.name+' · '+c.kind+' · '+c.technique;
  b.append(pic,name);
  b.addEventListener('click',()=>choose(seat,id));
  $('roster').append(b);selections.push(b);portrait(pic,id);
}
for(const name of ['Pace','Leap','Reach']) {
  const label=document.createElement('span'),bar=document.createElement('i');
  label.textContent=name;label.append(bar);
  $('ratings').append(label);ratings.push(bar);
}
for(const [field,name] of Object.entries({damage:'Damage',best:'Best chain',peak:'Combo damage',
  blocks:'Blocks',counters:'Counters',reflects:'Returns',spent:'Spent'})) {
  const group=document.createElement('div'),a=document.createElement('b'),b=document.createElement('em');
  group.append(a,' '+name+' ',b);$('match-data').append(group);
  stats.push({field,a,b});
}

const labels=['◀','▶','▲','▼','Palm','Kick','Cast','Counter','Burst'];
for(const [side,map] of [['A D W S','F','G','H','R','T'],['← → ↑ ↓','J','K','L','U','I']].entries()) {
  const bank=document.createElement('div'),arrows=document.createElement('div'),strikes=document.createElement('div');
  const strip=document.createElement('div'),seatName=document.createElement('b');
  seatName.textContent='P'+(side+1);
  bank.setAttribute('role','group');bank.setAttribute('aria-label','Player '+(side+1));
  bank.className='bank';arrows.className='dpad';strip.className='keys';
  bank.append(arrows,seatName,strikes);strip.append(seatName.cloneNode(true));
  for(const [i,action] of actions.entries()) {
    const b=document.createElement('button');
    b.dataset.control=action;b.dataset.side=side;b.textContent=labels[i];
    b.setAttribute('aria-label','P'+(side+1)+' '+action);
    (i<4?arrows:strikes).append(b);
  }
  for(const [j,label] of map.entries()) {
    const span=document.createElement('span'),code=document.createElement('kbd');
    code.textContent=label;
    span.append(code,j===0?'Move':labels[j+3]);strip.append(span);
  }
  $('touch').append(bank);$('keybar').append(strip);
}

function seats() {
  $('player').hidden=config.mode!=='versus'||gamepads!==1;
  text('pad-info',gamepads?gamepads+' gamepad'+(gamepads===1?'':'s')+' connected':'Keyboard · Touch · Gamepad');
}
const devices=controls({
  state:()=>s,padSeat:()=>Number($('pad-seat').value),
  connected:n=>{gamepads=n;seats();},
  menu:()=>{
    if($('guide').open)return;
    if(active())togglePause();
    else if(! $('advance').hidden && s.phase==='won')$('advance').click();
    else start();
  },
  next:(side,dir)=>{
    if($('guide').open)return;
    const old=side?config.p2:config.p1;
    choose(side,(old+dir+CREW.length)%CREW.length);
  },
});
const tour=createTour('street-duel',COURTS,stage=>stage.hint,(stage,play)=>{
  campaign=stage;
  if(config.mode!=='arcade')return;
  config.stage=stage;
  if(play)start();else setup();
});

function choose(side,id) {
  if(s.phase!=='ready'||(side&&config.mode==='arcade'))return;
  seat=side;
  if(side)config.p2=id;
  else config.p1=id;
  try {localStorage.setItem(key,JSON.stringify([config.p1,config.p2]));} catch { /* Session only. */ }
  sound.play('select');
  setup();
}
function roster() {
  const id=seat?config.p2:config.p1,c=CREW[id];
  $('seats').hidden=s.mode==='arcade';
  text('choose',seat?'Choose your rival':'Choose your courier');
  text('choose2',s.mode==='practice'?'Bot':'P2');
  pressed($('choose1'),!seat);pressed($('choose2'),seat);
  $('roster').classList.toggle('second',!!seat);
  selections.forEach((button,i)=>pressed(button,id===i));
  text('signature',c.name+' / '+c.technique);
  text('tip',c.tip);
  const values=[c.run/27,c.leap/89,c.moves.kick.spec.reach/(64*UNIT)];
  ratings.forEach((el,i)=>el.style.setProperty('--n',Math.round(values[i]*100)+'%'));
}
function live() {
  const [a,b]=s.players;
  text('stats',s.players.map(f=>kit(f).name+' '+f.hp+' HP, charge '+f.meter+', '+phase(f)).join('. '));
  if(s.mode==='practice') {
    const spec=move(a)?.spec, windows=spec?' · '+[spec.windup,spec.active,spec.recovery].join('/'):'';
    text('frames','Tick '+s.tick+' · '+a.action+' '+a.age+' / '+phase(a)+windows+
      '\nRival '+phase(b)+' · '+b.chain+' hits · '+b.chainDamage+' damage');
  }
  if(s.phase!=='playing'||s.mode==='practice')for(const row of stats) {
    row.a.textContent=s.stats[0][row.field];row.b.textContent=s.stats[1][row.field];
  }
}

function sync() {
  const ready=s.phase==='ready',playing=s.phase==='playing',paused=s.phase==='paused';
  const practice=s.mode==='practice',arcade=s.mode==='arcade';
  const root=document.documentElement;
  root.dataset.phase=s.phase;root.dataset.mode=s.mode;
  previous=null;
  devices.clear();
  clock.setPaused(!playing);
  sound.stop();
  if(playing)sound.play(s.stage%3);
  if(arcade)tour(s.stage,s.phase,s.phase==='won');
  else {
    $('advance').hidden=true;
    text('objective',law(s)+' · '+(practice?'Practice drill':'First to two'));
  }
  for(const button of modes)pressed(button,button.dataset.mode===s.mode);
  $('tour').hidden=!arcade;
  $('open-court').hidden=arcade;
  $('drill').hidden=!practice;
  $('lab').hidden=!practice||ready;
  $('frame').disabled=!paused;
  $('touch').hidden=!active();
  $('touch').lastElementChild.hidden=$('keybar').lastElementChild.hidden=s.mode!=='versus';
  $('setup').hidden=$('start').hidden=!ready;
  $('menu').hidden=$('restart').hidden=ready;
  $('pause').hidden=!active();
  $('match-data').hidden=ready||(playing&&!practice);
  text('pause',paused?'Resume':'Pause');pressed($('pause'),paused);
  text('start',practice?'Practice':'Fight');
  $('restart').classList.toggle('bright',!active()&&$('advance').hidden);
  const victory=s.stage===9?'Circuit champion!':'Clear · '+COURTS[s.stage].name;
  const result={
    lost:arcade?'Defeat · Retry this stage':'P2 wins',
    won:arcade?victory:'P1 wins',drilled:'Session complete',draw:'Draw · Rematch',
    paused:'Paused',playing:practice?'Practice':COURTS[s.stage].name,
  };
  text('result',result[s.phase]||'');
  seats();
  if(ready)roster();
  else live();
  if(playing)field.focus({preventScroll:true});
  paint();
}
function setup() {
  s=newDuel(config);
  s.phase='ready';
  sync();
}
function start() {
  s=newDuel(config);
  clock.reset();
  sync();
  sound.play('round');
  alignCourt();
}
// The touch banks can be taller than the canvas on a short landscape screen.
function alignCourt() {
  if(!active())return;
  const court=$('machine'),bounds=court.getBoundingClientRect();
  if(bounds.top<0||bounds.bottom>innerHeight-55)court.scrollIntoView({block:'start'});
}
function togglePause() {
  if(!active())return;
  pause(s,s.phase==='playing');
  sync();
}
function autoPause() {
  if(s.phase==='playing')togglePause();
}

for(const button of modes)button.addEventListener('click',()=>{
  if(active())return;
  config.mode=button.dataset.mode;
  config.stage=config.mode==='arcade'?campaign:Number($('venue').value);
  seat=0;
  setup();
});
$('choose1').addEventListener('click',()=>{seat=0;roster();});
$('choose2').addEventListener('click',()=>{seat=1;roster();});
$('venue').addEventListener('change',()=>{config.stage=Number($('venue').value);setup();});
$('partner').addEventListener('change',()=>{config.drill=Number($('partner').value);setup();});
$('start').addEventListener('click',start);
$('restart').addEventListener('click',start);
$('pause').addEventListener('click',togglePause);
$('menu').addEventListener('click',setup);
$('help').addEventListener('click',()=>{autoPause();$('guide').showModal();});
$('boxes').addEventListener('click',()=>{
  debug=!debug;pressed($('boxes'),debug);
  text('boxes',debug?'Boxes on':'Boxes off');
  paint();
});
$('frame').addEventListener('click',()=>{
  if(s.mode!=='practice'||s.phase!=='paused')return;
  pause(s,false);step(s);pause(s,true);sync();
});
window.addEventListener('blur',autoPause);
window.addEventListener('pagehide',autoPause);
window.addEventListener('resize',alignCourt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();});
$('sound').addEventListener('click',async()=>{
  $('sound').disabled=true;
  try {
    await sound.toggle();
    pressed($('sound'),sound.enabled);
    text('sound',sound.enabled?'Sound on':'Sound off');
    if(s.phase==='playing')sound.play(s.stage%3);
  } catch { text('sound','No audio'); }
  finally { $('sound').disabled=false; }
  if(s.phase==='playing')field.focus({preventScroll:true});
});
function motion() {
  pressed($('motion'),reduced);
  text('motion',reduced?'Motion reduced':'Reduce motion');
  paint();
}
$('motion').addEventListener('click',()=>{
  custom=true;reduced=!reduced;motion();
  if(s.phase==='playing')field.focus({preventScroll:true});
});
pref.addEventListener('change',()=>{if(!custom){reduced=pref.matches;motion();}});

function frame(now) {
  devices.poll();
  const dt=previous===null?0:Math.max(0,(now-previous)/1000);
  previous=now;
  if(s.phase==='playing') {
    const {steps}=clock.advance(dt,()=>{
      step(s,...devices.sample());
      if(s.phase!=='playing')sync();
      for(const e of s.events)sound.play(e.kind);
    });
    if(steps) {live();paint();}
  } else if(!reduced&&s.phase==='ready') {
    const next=Math.floor(now*.03)%3600;
    if(next!==preview) {preview=next;paint();}
  }
  requestAnimationFrame(frame);
}
setup();
motion();
registerOffline({canReload:()=>s.phase==='ready'&&!$('guide').open,onStatus:({state,message})=>{
  $('offline').dataset.state=state;
  text('offline',message);
}});
window.rivalCircuit=Object.freeze({inspect:()=>structuredClone(s)});
document.documentElement.dataset.ready='true';
requestAnimationFrame(frame);
