// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {MAPS, ISLANDS, WIDTH, HEIGHT} from './maps.js';
import {createGame, step, order, placement, bossWave, convoy, refund, upgradeCost,
  RATE, TOWERS, PRIORITIES, CAPS, range} from './game.js';
import {renderBoard} from './render.js';
import {drawTower} from './art.js';
import {controls} from './input.js';
import {createSound} from './sound.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el = id=>document.getElementById(id);
const html = document.documentElement, board = el('board'), guide = el('guide');
function text(id,value) {
  if (el(id).textContent !== String(value)) el(id).textContent=value;
}
const clock=new FixedClock({step:1/RATE,maxSteps:12,maxFrame:0.1});
const audio=createSound(), draw=renderBoard(board,matchMedia('(prefers-reduced-motion: reduce)').matches);
const tools=Object.keys(TOWERS);
const buttons=tools.map((kind,i)=>{
  const spec=TOWERS[kind], button=document.createElement('button'), icon=document.createElement('canvas');
  button.dataset.tower=kind;
  button.title=(i+1)+' · '+spec.name+' · '+spec.tip;
  icon.width=icon.height=64;
  icon.setAttribute('aria-hidden','true');
  drawTower(icon.getContext('2d'),kind,32,32,1,-0.8,0,0);
  button.append(icon,document.createElement('span'),document.createElement('b'));
  button.children[1].textContent=spec.name;
  button.children[2].textContent=spec.cost;
  button.onclick=()=>act('tool',i);
  el('tools').append(button);
  return button;
});
let s, speed, cursor, tool, selected, lastTime, lastPaint, lastCursor, allowed;
const tour=createTour('tower-defence',MAPS,
  m=>el('mode').value==='endless' ? 'Survive as many waves as you can.' : 'Hold the light for '+m.waves+' waves.',choose);
const input=controls(board,guide,act);
function music() {
  if (s.phase==='playing') audio.play(s.stage,!s.planning && bossWave(s,s.wave));
  else audio.pause();
}
function choose(stage,play) {
  input.cancel();
  clock.reset();
  lastTime=null;
  lastCursor=null;
  selected=null;
  cursor=88;
  speed=1;
  tool=tools[0];
  s=createGame(stage,el('difficulty').value,el('mode').value);
  if (!play) s.phase='ready';
  phase();
  if (play) {
    audio.cue('start');
    board.focus({preventScroll:true});
  }
}

function phase() {
  const map=MAPS[s.stage], playing=s.phase==='playing', paused=s.phase==='paused';
  const [weather,climate]=ISLANDS[map.biome];
  const won=s.phase==='won', end=won || s.phase==='lost';
  input.cancel();
  lastTime=null;
  music();
  tour(s.stage,s.phase,won);
  el('brief').hidden=playing || paused;
  el('workshop').hidden=!(playing || paused);
  el('curtain').hidden=!paused;
  el('pause').disabled=!(playing || paused);
  el('restart').disabled=s.phase==='ready';
  el('back').disabled=s.phase==='ready';
  el('speed').disabled=!playing;
  text('pause',paused?'Resume':'Pause');
  text('name',map.name);
  text('island','Island '+String(s.stage+1).padStart(2,'0'));
  text('weather',weather);
  text('climate',climate);
  text('headline',won ? 'Beacon lit' : end ? 'Signal lost' : 'Keep the light');
  text('story',end ? s.kills+' defeated · '+s.leaks+' through · '+s.funds.earned+' brass earned' : map.story);
  text('start',end ? 'Try again' : 'Start defence');
  message(playing ? 'Pick a tower and tap open ground. Gold pads boost fire rate.' :
    paused ? 'Orders suspended' : end ? map.story : 'Red gates send ground raiders. Wings follow the dotted line.');
  refresh();
}
function message(note) {text('message',note);}

function forecast() {
  if (!s.planning) return (bossWave(s,s.wave)?'Dreadnought · ':'')+
    (s.queue.length-s.sent+s.enemies.length)+' raiders left';
  const next=convoy(s);
  const flags=['wing','armor','medic','jammer','boss'].filter(k=>next.includes(k));
  return [next.length+' incoming',...flags].join(' · ');
}
function meters() {
  html.dataset.tick=s.tick;
  html.dataset.wave=s.wave;
  html.dataset.cash=s.money;
  html.dataset.hp=s.hp;
  html.dataset.kills=s.kills;
  html.dataset.planning=s.planning;
  text('cash',s.money);
  text('hp',s.hp);
  text('round',s.wave+' / '+(s.mode==='endless'?'∞':MAPS[s.stage].waves));
  text('forecast',forecast());
  for (const [i,b] of buttons.entries()) b.classList.toggle('poor',s.money<TOWERS[tools[i]].cost);
  if (selected) el('upgrade').disabled=selected.level===3 || s.money<upgradeCost(selected) || s.phase!=='playing';
}

function paint() {
  // Re-evaluate requests on dispatch even when the preview was valid.
  if (cursor!==lastCursor || lastCursor===null) {
    allowed=cursor>=0 && !selected && !!placement(s,cursor,tool).route;
    lastCursor=cursor;
  }
  draw(s,cursor,tool,allowed,selected);
  lastPaint=s.tick;
}
function refresh() {
  html.dataset.phase=s.phase;
  html.dataset.speed=speed;
  html.dataset.towers=s.towers.length;
  text('speed',speed+'×');
  text('count',s.towers.length+' / '+CAPS.towers);
  const disabled=s.phase!=='playing';
  buttons.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(!selected && tool===tools[i]));
    b.disabled=disabled;
  });
  el('orders').hidden=!selected;
  el('wave').disabled=disabled || !s.planning;
  text('wave',s.planning ? 'Send wave '+(s.wave+1)+'  ▸' : 'Wave '+s.wave+' in motion');
  const spec=TOWERS[selected?.kind ?? tool];
  text('inspect',spec.name+(selected ? ' · Level '+selected.level : ' · '+spec.cost+' brass'));
  if (selected) {
    text('priority','Target · '+PRIORITIES[selected.priority]);
    text('upgrade',selected.level===3?'Max level':'Upgrade '+upgradeCost(selected));
    text('sell','Sell '+refund(selected));
    el('sell').disabled=el('priority').disabled=disabled;
    text('hint','Range '+range(s,selected).toFixed(1)+(MAPS[s.stage].tiles[selected.cell]==='+'?' · Boosted':''));
  } else text('hint',spec.tip);
  meters();
  lastCursor=null;
  paint();
}

function place(cell) {
  cursor=cell;
  selected=s.towers.find(t=>t.cell===cell);
  if (selected) message('Upgrade, change priority or sell. Tap open ground to build again.');
  else if (order(s,{kind:'build',cell,tower:tool})) {
    audio.cue('build');
    message(TOWERS[tool].name+' built. Tap the tower to manage it.');
  } else message(placement(s,cell,tool).error);
  refresh();
}
function act(action,value) {
  if (action==='suspend' || action==='pause') {
    if (action==='suspend' && s.phase!=='playing') return;
    if (order(s,{kind:s.phase==='paused'?'resume':'pause'})) {
      phase();
      if (s.phase==='playing') board.focus({preventScroll:true});
    }
    return;
  }
  if (action==='restart') {choose(s.stage,true); return;}
  if (action==='use' && s.phase!=='playing') {
    if (s.phase==='paused') act('pause');
    else if (s.phase==='won' && !el('advance').hidden) el('advance').click();
    else choose(s.stage,true);
    return;
  }
  if (s.phase!=='playing') return;
  if (action==='hover') {
    if (cursor!==value && !selected) { cursor=value; paint(); }
    return;
  }
  if (action==='tap') {place(value); return;}
  if (action==='use') {
    if (!selected) {place(cursor<0 ? 88 : cursor); return;}
    action='upgrade';
  }
  if (['left','right','up','down'].includes(action)) {
    if (cursor<0) cursor=88;
    const x=cursor%WIDTH, y=Math.floor(cursor/WIDTH);
    if (action==='left' && x>0) cursor--;
    if (action==='right' && x<WIDTH-1) cursor++;
    if (action==='up' && y>0) cursor-=WIDTH;
    if (action==='down' && y<HEIGHT-1) cursor+=WIDTH;
    selected=null;
    board.focus({preventScroll:true});
    message('Column '+(cursor%WIDTH+1)+' · Row '+(Math.floor(cursor/WIDTH)+1));
  } else if (['tool','clear','previous','next'].includes(action)) {
    selected=null;
    if (action==='clear') cursor=-1;
    else if (action==='tool') tool=tools[value];
    else tool=tools[(tools.indexOf(tool)+(action==='previous'?5:1))%tools.length];
    message(TOWERS[tool].tip);
    board.focus({preventScroll:true});
  } else if (action==='speed') {
    speed=speed===4 ? 1 : speed*2;
  } else if (action==='wave') {
    if (!order(s,{kind:'wave'})) return;
    clock.reset();
    lastTime=null;
    music();
    const boss=bossWave(s,s.wave);
    audio.cue(boss?'boss':'start');
    message(boss ? 'Dreadnought inbound · 55 damage' : ISLANDS[MAPS[s.stage].biome][1]);
    board.focus({preventScroll:true});
  } else if (selected && order(s,{kind:action,cell:selected.cell})) {
    if (action==='sell') {selected=null; audio.cue('sell'); message('Tower sold. Route updated.');}
    if (action==='upgrade') {audio.cue('upgrade'); message('Power and reach increased.');}
  } else return;
  refresh();
}
for (const id of ['speed','pause','restart','wave','sell','upgrade','priority'])
  el(id).onclick=()=>act(id);
el('resume').onclick=()=>act('pause');
el('start').onclick=()=>choose(s.stage,true);
el('back').onclick=()=>choose(s.stage,false);
for (const id of ['mode','difficulty']) el(id).onchange=()=>choose(s.stage,false);
el('help').onclick=()=>{input.cancel(); act('suspend'); guide.showModal();};
guide.addEventListener('close',input.cancel);
el('sound').onclick=async()=>{
  if (audio.enabled) audio.disable();
  else if (await audio.enable()) music();
  else message('Sound unavailable on this device.');
  el('sound').setAttribute('aria-pressed',String(audio.enabled));
  el('waves').setAttribute('d',audio.enabled?'M17 8q4 4 0 8m3-11q6 7 0 14':'m17 10 5 5m0-5-5 5');
};

function frame(now) {
  input.poll(now);
  const seconds=lastTime===null ? 0 : Math.max(0,(now-lastTime)/1000);
  lastTime=now;
  if (s.phase==='playing' && !s.planning) {
    const money=s.money;
    clock.advance(seconds,()=>step(s,audio.cue),speed);
    if (s.phase!=='playing') {
      phase();
      audio.cue(s.phase);
    } else if (s.planning) {
      music();
      message('Wave clear · Refit your towers before the next convoy.');
      refresh();
    } else if (s.tick!==lastPaint) {
      if (s.money!==money || Math.floor(lastPaint/6)!==Math.floor(s.tick/6)) lastCursor=null;
      meters();
      paint();
    }
  }
  requestAnimationFrame(frame);
}
choose(0,false);
html.dataset.ready='true';
requestAnimationFrame(frame);
registerOffline({
  canReload:()=>s.phase==='ready' && !guide.open,
  onStatus:({state,message})=>{
    el('offline').dataset.state=state;
    el('offline').title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  },
});
