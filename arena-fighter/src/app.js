// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {FIGHTERS, HZ, STAGES} from './league.js';
import {DRILLS, attack, chassis, newMatch, pause, step, windowAt} from './world.js';
import {controls} from './input.js';
import {RingSound} from './sound.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
import {portrait} from './fighters.js';
import {logo, renderer} from './render.js';

const $=id=>document.getElementById(id);
const show=(id,text)=>{if ($(id).textContent!==text) $(id).textContent=text;};
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
const selectButtons=[...document.querySelectorAll('#modes button')];
const field=$('field'), draw=renderer(field), sound=new RingSound();
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
const pref=matchMedia('(prefers-reduced-motion: reduce)');
const preferenceKey='games2.arena-fighter.lineup.v1';
const rosterButtons=[], ratings=[], scoreRows=[];
const config={stage:0,mode:'tournament',p1:0,p2:1,drill:0};
let s, selectedSeat=0, previous=null, reduced=pref.matches, customMotion=false;
let preview=0, debug=true, pads=0, campaignStage=0;

function remember() {
  try {localStorage.setItem(preferenceKey,JSON.stringify([config.p1,config.p2]));} catch { /* session only */ }
}
try {
  const raw=localStorage.getItem(preferenceKey);
  if (raw && raw.length<=32) {
    const ids=JSON.parse(raw);
    if (Array.isArray(ids) && ids.length===2 && ids.every(i=>Number.isInteger(i)&&FIGHTERS[i])) {
      [config.p1,config.p2]=ids;
    }
  }
} catch { /* malformed or unavailable storage leaves the default pairing */ }

logo($('logo'));
STAGES.forEach((stage,i)=>$('venue').add(new Option(stage.name,String(i))));
DRILLS.forEach((name,i)=>$('partner').add(new Option(name,String(i))));
for(const [i,kit] of FIGHTERS.entries()) {
  const b=document.createElement('button'), pic=document.createElement('canvas');
  pic.width=pic.height=152;
  pic.setAttribute('aria-hidden','true');
  b.setAttribute('aria-label',kit.name);
  b.title=kit.name+' · '+kit.style;
  b.append(pic);portrait(pic,i);
  b.addEventListener('click',()=>choose(selectedSeat,i));
  $('roster').append(b);rosterButtons.push(b);
}

for (const name of ['Hull','Speed','Reach']) {
  const label=document.createElement('span'), bar=document.createElement('i');
  label.textContent=name;
  label.append(bar);$('ratings').append(label);ratings.push(bar);
}
for (const [key,label] of Object.entries({hits:'Hits',damage:'Damage',throws:'Throws',blocks:'Blocks',perfect:'Perfect',evasions:'Evades',slams:'Rail slams'})) {
  const row=document.createElement('div'), a=document.createElement('span'), title=document.createElement('span'), b=document.createElement('span');
  title.textContent=label;
  row.append(a,title,b);$('card').append(row);
  scoreRows.push({key,a,b});
}
const keys=['left','right','light','heavy','guard','dodge','grab','special'];
const labels=['◀','▶','Light','Heavy','Block','Dodge','Throw','Drive'];
for (const [side,map] of [['A','D','F','G','H','R','T','Y'],['←','→','J','K','L','U','I','O']].entries()) {
  const row=document.createElement('div'), strip=document.createElement('div');
  row.setAttribute('role','group');row.setAttribute('aria-label','Player '+(side+1));
  strip.className='keys';
  const player=document.createElement('b');player.textContent='P'+(side+1);strip.append(player);
  for(const [i,key] of keys.entries()) {
    const b=document.createElement('button');b.dataset.control=key;b.dataset.side=side;
    b.setAttribute('aria-label','P'+(side+1)+' '+(i<2?key:labels[i]));
    b.textContent=labels[i];row.append(b);
    if (i===0) continue;
    const entry=document.createElement('span'), code=document.createElement('kbd');
    code.textContent=i===1?map[0]+' '+map[1]:map[i];
    entry.append(code,i===1?'Move':labels[i]);strip.append(entry);
  }
  $('touch').append(row);$('keybar').append(strip);
}

const tour=createTour('arena-fighter',STAGES,level=>level.brief,(stage,play)=>{
  campaignStage=stage;
  if (config.mode!=='tournament') return;
  config.stage=stage;
  if (play) start();else setup();
});

const running=()=>s.phase==='playing'||s.phase==='paused';
const devices=controls({
  state:()=>s, padSeat:()=>Number($('pad-seat').value),
  connected:n=>{
    pads=n;
    show('pad-info',n ? n+' standard pad'+(n===1?'':'s')+' connected' : 'Keyboard · Touch · Gamepad');
    $('seat-label').hidden=config.mode!=='versus'||pads!==1;
  },
  menu:()=>{
    if ($('guide').open) return;
    if (running()) togglePause();
    else if (!$('advance').hidden && s.phase==='won') $('advance').click();
    else start();
  },
  next:(side,dir)=>{
    const id=side ? config.p2 : config.p1;
    choose(side,(id+dir+FIGHTERS.length)%FIGHTERS.length);
  },
});

function choose(side,index) {
  if (s.phase!=='ready' || side && config.mode==='tournament') return;
  selectedSeat=side;
  if (side) config.p2=index; else config.p1=index;
  remember();
  setup();
}

function profile() {
  const id=selectedSeat?config.p2:config.p1, kit=FIGHTERS[id];
  const tournament=config.mode==='tournament';
  $('seats').hidden=tournament;
  $('roster').classList.toggle('seat2',!!selectedSeat);
  show('seat-title',tournament?'Choose your fighter':selectedSeat?'Choose opponent':'Choose fighter');
  show('choose2',config.mode==='training'?'Bot':'P2');
  pressed($('choose1'),!selectedSeat);
  pressed($('choose2'),!!selectedSeat);
  rosterButtons.forEach((button,i)=>pressed(button,i===id));
  show('pilot',kit.name);
  show('style',kit.style);
  const values=[kit.hull/196,kit.speed/26,kit.heavy.spec.reach/624];
  ratings.forEach((bar,i)=>bar.style.setProperty('--n',Math.round(values[i]*100)+'%'));
  const name=document.createElement('b');
  name.textContent=kit.title+' · ';
  $('technique').replaceChildren(name,kit.hint);
}

function live() {
  const [a,b]=s.fighters;
  const training=s.mode==='training';
  show('round',training?'Training':'Round '+s.round);
  show('clock',training?'No timer':Math.ceil(s.time/HZ)+' s');
  show('score',chassis(a).name+'  '+s.score[0]+' − '+s.score[1]+'  '+chassis(b).name);
  for(const {key,a,b} of scoreRows) {
    if (a.textContent!==String(s.stats[0][key])) a.textContent=s.stats[0][key];
    if (b.textContent!==String(s.stats[1][key])) b.textContent=s.stats[1][key];
  }
  show('stats',s.fighters.map((f,i)=>'P'+(i+1)+' '+chassis(f).name+' · '+f.hp+' hull · '+f.heat+' heat · '+windowAt(f)).join('. '));
  if (training) {
    const f=s.fighters[0], move=attack(f)?.spec;
    const timing=move ? ' · '+[move.windup,move.active,move.recovery].join('/') : '';
    show('frame-data','Tick '+s.tick+' · '+f.action+' '+(f.age+1)+timing+'\n'+windowAt(f)+' / rival '+windowAt(b));
  }
}

function sync() {
  const ready=s.phase==='ready', paused=s.phase==='paused', current=running();
  const tournament=s.mode==='tournament', training=s.mode==='training';
  const root=document.documentElement;
  root.dataset.phase=s.phase;root.dataset.mode=s.mode;
  devices.clear();
  clock.setPaused(s.phase!=='playing');
  previous=null;
  if (s.phase!=='playing') sound.quiet();
  if (tournament) tour(s.stage,s.phase,s.phase==='won');
  else $('advance').hidden=true;
  $('setup').hidden=!ready;
  $('result').hidden=ready;
  $('free-stage').hidden=tournament;
  $('tour').hidden=!tournament;
  $('partner-label').hidden=!training;
  $('seat-label').hidden=s.mode!=='versus'||pads!==1;
  $('venue').disabled=$('partner').disabled=$('pad-seat').disabled=!ready;
  $('lab').hidden=!training;
  $('frame').disabled=!paused;
  $('start').hidden=!ready;
  $('pause').hidden=!current;
  $('menu').hidden=$('restart').hidden=ready;
  $('restart').classList.toggle('primary',!current&&$('advance').hidden);
  $('pause').classList.toggle('primary',paused);
  $('touch').lastElementChild.hidden=$('keybar').lastElementChild.hidden=s.mode!=='versus';
  for(const button of selectButtons) {
    pressed(button,button.dataset.mode===s.mode);
    button.disabled=current;
  }
  show('pause',paused?'Resume':'Pause');
  show('quick-pause',paused?'Resume':'Pause');
  show('start',training?'Start training':s.mode==='versus'?'Start match':'Start bout');
  show('cup',tournament?'First to two rounds':training?'Practice ring':'Two players');
  show('rule',training?'Practice':'First to two');
  const win=tournament?(s.stage===9?'Flywheel Cup champion!':'Bout won. Next rival unlocked.'):'Player 1 wins.';
  const message={
    won:win,lost:tournament?'Defeat. Retry this bout.':'Player 2 wins.',paused:'Paused. Controls released.',
    draw:'Draw. Fight again to decide it.',drilled:'Training complete. Restart for a new session.',
  }[s.phase];
  show('message',message || '');
  if (ready) profile(); else live();
  if (s.phase==='playing') field.focus({preventScroll:true});
  draw(s,{debug,reduced,preview});
}

function setup() {
  s=newMatch(config);
  s.phase='ready';
  sync();
}
function start() {
  sound.quiet();
  s=newMatch(config);
  clock.reset();
  sync();
  sound.cue('round');
  const rect=field.getBoundingClientRect();
  if (rect.top<0 || rect.bottom>innerHeight) field.scrollIntoView({block:'start'});
}
function togglePause() {
  if (!running()) return;
  pause(s,s.phase!=='paused');
  sync();
}
function autoPause() {
  if (s.phase==='playing') togglePause();
}

for (const button of selectButtons) button.addEventListener('click',()=>{
  if (running()) return;
  config.mode=button.dataset.mode;
  config.stage=config.mode==='tournament'?campaignStage:Number($('venue').value);
  selectedSeat=0;
  setup();
});
$('choose1').addEventListener('click',()=>{selectedSeat=0;profile();});
$('choose2').addEventListener('click',()=>{selectedSeat=1;profile();});
$('venue').addEventListener('change',()=>{config.stage=Number($('venue').value);setup();});
$('partner').addEventListener('change',()=>{config.drill=Number($('partner').value);setup();});
for (const name of ['start','restart','quick-restart']) $(name).addEventListener('click',start);
for (const name of ['pause','quick-pause']) $(name).addEventListener('click',togglePause);
for (const name of ['menu','quick-menu']) $(name).addEventListener('click',setup);
$('boxes').addEventListener('click',()=>{
  debug=!debug;
  pressed($('boxes'),debug);
  show('boxes',debug?'Hitboxes on':'Hitboxes off');
  draw(s,{debug,reduced,preview});
});
$('frame').addEventListener('click',()=>{
  if (s.mode!=='training' || s.phase!=='paused') return;
  pause(s,false);
  step(s);
  pause(s,true);
  sync();
});
$('help').addEventListener('click',()=>{autoPause();$('guide').showModal();});
window.addEventListener('blur',autoPause);
window.addEventListener('pagehide',autoPause);
document.addEventListener('visibilitychange',()=>{if (document.hidden) autoPause();});
$('sound').addEventListener('click',async()=>{
  $('sound').disabled=true;
  try {
    await sound.toggle();
    pressed($('sound'),sound.enabled);
    show('sound',sound.enabled?'Sound on':'Sound off');
  } catch { show('sound','No audio'); }
  finally { $('sound').disabled=false; }
  if (s.phase==='playing') field.focus({preventScroll:true});
});

function motion() {
  pressed($('motion'),reduced);
  show('motion',reduced?'Motion reduced':'Reduce motion');
  draw(s,{debug,reduced,preview});
}
$('motion').addEventListener('click',()=>{
  customMotion=true;
  reduced=!reduced;
  motion();
  if (s.phase==='playing') field.focus({preventScroll:true});
});
pref.addEventListener('change',()=>{if (!customMotion) {reduced=pref.matches;motion();}});

function frame(now) {
  devices.poll();
  const elapsed=previous===null?0:Math.max(0,(now-previous)/1000);
  previous=now;
  if (s.phase==='playing') {
    const result=clock.advance(elapsed,()=>{
      step(s,...devices.sample());
      if (!running()) sync();
      sound.play(s);
    });
    if (result.steps) {
      live();
      draw(s,{reduced,debug});
    }
  } else if (s.phase==='ready' && !reduced) {
    const next=Math.floor(now*.03)%3600;
    if (next!==preview) {preview=next;draw(s,{preview});}
  }
  requestAnimationFrame(frame);
}

setup();
motion();
registerOffline({canReload:()=>s.phase==='ready'&&!$('guide').open,onStatus:({state,message})=>{
  $('offline').dataset.state=state;
  show('offline',message);
  $('connection').classList.toggle('ready',state==='ready');
  show('connection',state==='ready'?'Offline ready':state==='installing'?'Installing…':state==='update'?'Update ready':'Local play');
}});
window.frictionArena=Object.freeze({inspect:()=>structuredClone(s)});
document.documentElement.dataset.ready='true';
requestAnimationFrame(frame);
