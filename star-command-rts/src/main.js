// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {MAPS,WIDTH,HEIGHT,col,row,cell,objective,pad} from './maps.js';
import {RATE,DATA,BUILDINGS,DOCTRINES,CAPS,RESEARCH} from './rules.js';
import {createGame,order,step,base,army,canQueue,population} from './game.js';
import {placement,visibleTo,landing} from './spatial.js';
import {renderer,atPoint,position} from './render.js';
import {drawUnit,drawBuilding,COLORS} from './art.js';
import {attach,point} from './input.js';
import {createSound} from './sound.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const board=el('board'),guide=el('guide'),html=document.documentElement;
const audio=createSound(), paint=renderer(board,matchMedia('(prefers-reduced-motion: reduce)').matches);
const clock=new FixedClock({step:1/RATE,maxFrame:.1,maxSteps:6});
const input=attach(board,guide,act);
const tour=createTour('star-command-rts',MAPS,
  m=>el('mode').value==='skirmish'?'Destroy all hostile Nexuses':objective(m),choose);
const v={cursor:0,command:null,build:null,box:null,allowed:false};
const verbs={move:'Move',attack:'Attack',patrol:'Patrol',guard:'Guard',harvest:'Harvest'};
const tips={
  harvester:'Automated crystal transport',ranger:'Mobile infantry',scout:'Fast reconnaissance',
  crawler:'Armored walker',mender:'Repairs nearby mobile allies',kite:'Flight over ridges · tier I',
  foundry:'Train Crawlers, Menders and Kites',archive:'Unlock sight and firepower upgrades',
  spire:'Automatic perimeter defence',lens:RESEARCH.lens.tip,phase:RESEARCH.phase.tip,
};
const info=msg=>text('message',msg);
let s,speed,then,padChoice=null,lastPortrait='';
function text(id,value) {
  if(el(id).textContent!==String(value)) el(id).textContent=value;
}
function button(where,id,name,handler,kind) {
  const b=document.createElement('button');
  b.id=id;
  b.onclick=handler;
  if (where==='buildings') {
    const icon=document.createElement('canvas');
    icon.width=icon.height=64;
    icon.setAttribute('aria-hidden','true');
    drawBuilding(icon.getContext('2d'),kind,32,32,0,0,false);
    b.append(icon);
  }
  b.append(name);
  if (kind) {
    const price=document.createElement('b');
    price.textContent=DATA[kind].cost;
    b.append(price);
    b.title=tips[kind];
  }
  el(where).append(b);
}
for (const [kind,label] of Object.entries(verbs)) button('military',kind,label,()=>act(kind));
for (const kind of ['foundry','archive','spire'])
  button('buildings','build-'+kind,DATA[kind].name,()=>act(kind),kind);
const jobs=[...new Set(Object.values(BUILDINGS).flatMap(b=>b.produces))];
for (const kind of jobs) button('factory','train-'+kind,DATA[kind].name,()=>train(kind),kind);

function clearMode() {
  v.box=v.command=v.build=null;
  padChoice?.classList.remove('pad');
  padChoice=null;
}
function choose(stage,play) {
  const mode=el('mode').value, doctrine=el('doctrine').value;
  const settings=mode==='skirmish'?{level:el('level').value,foes:+el('foes').value,stock:+el('stock').value}:{};
  s=createGame(stage,{mode,doctrine,...settings});
  if(!play) s.phase='ready';
  speed=1;
  clock.reset();
  v.cursor=MAPS[stage].starts[0];
  lastPortrait='';
  el('scores').replaceChildren(...s.sides.map((_,side)=>{
    const node=document.createElement('span');
    node.style.color=COLORS[side];
    return node;
  }));
  phase();
}
function phase() {
  then=null;
  input.cancel();
  clearMode();
  const active=s.phase==='playing', paused=s.phase==='paused', end=['won','lost'].includes(s.phase);
  const map=MAPS[s.stage], doctrine=DOCTRINES[s.sides[0].doctrine];
  const won=s.phase==='won' && s.mode==='campaign';
  tour(s.stage,s.phase,won);
  if(s.mode==='skirmish') el('advance').hidden=true;
  const story=s.mode==='skirmish'?
    'Hold your Nexus and eliminate every rival colony. Each side begins with '+s.sides[0].initial+' crystal.':map.story;
  el('brief').hidden=active || paused;
  el('setup').hidden=s.mode!=='skirmish';
  el('control').hidden=!(active || paused);
  el('curtain').hidden=!paused;
  el('pause').disabled=!(active || paused);
  el('restart').disabled=el('back').disabled=s.phase==='ready';
  el('speed').disabled=!active;
  text('pause',paused?'Resume':'Pause');
  text('sector','Sector '+String(s.stage+1).padStart(2,'0'));
  text('planet',map.name);
  text('title',end?(s.phase==='won'?'Sector secured':'Colony lost'):'Make planetfall');
  text('story',end?s.reason+' · '+s.sides[0].kills+' defeated · '+s.sides[0].delivered+' delivered':story);
  text('bonus',doctrine.tip);
  text('start',end?'Retry sector':'Deploy');
  text('doctrine-name',doctrine.name+' · '+s.level+' AI');
  text('mission',objective(s));
  if(active) {
    board.focus({preventScroll:true});
    audio.play(s.stage);
  } else audio.pause();
  if(end) audio.cue(s.phase);
  info(paused?'Orders suspended':active?'Select Fleet, then Attack and a destination. Harvesters work automatically.':
    'Teal marks your colony. Gold crystals feed production.');
  refresh();
}

function chosen() {
  return s.buildings.find(b=>b.id===s.selected[0]);
}
function draw() {
  v.allowed=!!v.build && s.sides[0].bank>=DATA[v.build].cost &&
    s.buildings.filter(b=>!b.side).length<CAPS.buildings && placement(s,0,v.cursor);
  paint(s,v);
}
function refresh() {
  const f=s.sides[0], units=s.units.filter(u=>!u.side), buildings=s.buildings.filter(b=>!b.side);
  const current=base(s,0), b=chosen(), group=units.filter(u=>s.selected.includes(u.id));
  const count=population(s,0);
  const queued=buildings.reduce((n,t)=>n+t.queue.length,0);
  const active=s.phase==='playing';
  const readout={phase:s.phase,speed,tick:s.tick,selected:s.selected.length,units:units.length,
    queue:queued,bank:f.bank,signal:f.signal,tier:f.tier,hp:current?.hp??0,kills:f.kills,delivered:f.delivered};
  for(const [key,value] of Object.entries(readout)) if(html.dataset[key]!==String(value)) html.dataset[key]=value;
  text('speed',speed+'×');
  text('bank',f.bank);
  text('population',count+'/'+CAPS.units);
  text('tech',['0','I','II'][f.tier]);
  const secs=Math.floor(s.tick/RATE);
  text('time',Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'));
  for(const [i,side] of s.sides.entries()) {
    const value=!side.alive?'OUT':s.mission==='freight'?side.delivered:
      s.mission==='siege'?base(s,i).hp:s.mission==='science' && side.tier<2?'T'+side.tier:side.signal;
    const node=el('scores').children[i], tag=(i?'R'+i:'YOU')+' '+value;
    if(node.textContent!==tag) node.textContent=tag;
  }
  const unit=group[0], kind=b?.kind ?? unit?.kind;
  if(lastPortrait!==kind) {
    const ctx=el('portrait').getContext('2d');
    ctx.clearRect(0,0,64,64);
    if(unit) {
      ctx.save();ctx.scale(2,2);
      drawUnit(ctx,kind,16,16,0,-.7,0,unit.cargo>0);
      ctx.restore();
    } else drawBuilding(ctx,kind??'nexus',32,32,0,0,false);
    lastPortrait=kind;
  }
  text('selected',!kind?'Command deck':group.length>1?group.length+' units':DATA[kind].name);
  const entity=b??unit??current;
  text('detail',group.length>1 ? group.filter(u=>u.kind==='harvester').length+' miners · '+(group.length-group.filter(u=>u.kind==='harvester').length)+' fleet' :
    entity?entity.hp+'/'+entity.max+' HP'+(b?.build?' · '+Math.ceil(b.build/RATE)+' s to deploy':unit?' · '+(unit.cargo?unit.cargo+' cargo':unit.order):''):'Nexus lost');
  el('military').hidden=!group.length;
  el('factory').hidden=!b || !BUILDINGS[b.kind].produces.length || !!b.build;
  for(const k of Object.keys(verbs)) {
    el(k).disabled=!active;
    el(k).hidden=k==='harvest'?!group.every(u=>u.kind==='harvester'):
      k==='attack' && group.every(u=>u.kind==='harvester');
    el(k).setAttribute('aria-pressed',String(v.command===k));
  }
  for(const k of jobs) {
    const button=el('train-'+k);
    button.hidden=!b || !BUILDINGS[b.kind].produces.includes(k);
    button.disabled=!active || !canQueue(s,b,k);
  }
  el('jobs').hidden=!b?.queue.length;
  if(b?.queue.length) {
    const q=b.queue[0];
    text('job',DATA[q.kind].name+' · '+Math.ceil(q.left/RATE)+' s · '+b.queue.length+'/'+CAPS.queue);
    el('fill').style.width=(100-q.left/q.total*100)+'%';
  }
  for(const k of ['foundry','archive','spire']) {
    const button=el('build-'+k);
    button.disabled=!active || f.bank<DATA[k].cost || buildings.length>=CAPS.buildings;
    button.setAttribute('aria-pressed',String(v.build===k));
  }
  el('rally').disabled=!active || !army(s,0).length;
  el('home').disabled=el('workers').disabled=el('clear').disabled=el('cancel').disabled=!active;
  text('advice',v.build?tips[v.build]+'. Choose a clear 2×2 site.':v.command?
    verbs[v.command]+' · Choose a destination.':b?.kind==='archive'?
    (f.tier===2?'Both upgrades online.':tips[f.tier?'phase':'lens']):b?.kind==='foundry'?
    'Menders repair allies. Kites need tier I.':b?.kind==='nexus'?'Recruit harvesters to expand income.':
    kind?tips[kind]:s.mission==='freight'?'Train harvesters at the Nexus.':s.mission==='science'?
    'Build an Archive and research both tiers.':s.mission==='siege'?'Attack a rival marker to approach its Nexus.':'Hold a beacon for 3 s to capture it.');
  draw();
}
function select(ids) {
  if(!order(s,0,{kind:'select',ids})) return;
  clearMode();
  if(ids.length) audio.cue('select');
  info(!ids.length?'Selection cleared':chosen()?'Pick a production order or a construction site.':
    ids.length+' selected · Tap ground to move or choose an order.');
  refresh();
}
function train(type) {
  const producer=chosen()?.id;
  if(!order(s,0,{kind:'train',producer,type})) {info('Job unavailable. Check your crystal, tier and queue.');return;}
  audio.cue('train');
  info(DATA[type].name+' queued');
  refresh();
}
function direct(kind,cell,target) {
  if(order(s,0,{kind,cell,target,ids:s.selected})) {
    clearMode();
    audio.cue(['engage','attack'].includes(kind)?'attack':'move');
    info((verbs[kind]??'Engage')+' · '+s.selected.length+' units');
  } else info('Order refused. Check the destination, visibility and selected units.');
  refresh();
}
function tap(p) {
  v.cursor=p.cell;
  if (v.build) {
    const type=v.build;
    if (order(s,0,{kind:'build',type,cell:p.cell})) {
      clearMode();
      audio.cue('build');
      info(DATA[type].name+' deploying');
    } else info('Choose a visible, empty 2×2 site near a finished building. Leave routes open.');
    refresh();return;
  }
  if (v.command==='attack') {
    const structure=s.buildings.find(b=>b.side && pad(b.cell).includes(p.cell) && visibleTo(s,0,b));
    if(structure) return direct('engage',p.cell,structure.id);
    // Landing coordinates are charted at briefing. A hidden Nexus can be
    // approached by location, but never designated as an unseen target.
    const start=MAPS[s.stage].starts.find((at,i)=>i && s.sides[i]?.alive && pad(at).includes(p.cell));
    if(start!==undefined) return direct('attack',landing(s,start));
  }
  if (v.command) return direct(v.command,p.cell);
  const target=s.buildings.find(b=>!b.side && pad(b.cell).includes(p.cell)) ?? atPoint(s,p);
  if (target && !target.side && !p.alternate) {
    if (p.add && !chosen() && !target.queue) select([...new Set([...s.selected,target.id])]);
    else select([target.id]);
  } else if (s.selected.length && !chosen()) {
    if (target?.side) direct('engage',p.cell,target.id);
    else direct('move',p.cell);
  } else {
    select([]);
    if(target) info(DATA[target.kind].name+' · '+target.hp+' HP');
    else if (s.sides[0].visible[p.cell]) {
      const vein=s.ore.find(o=>o.cell===p.cell);
      if(vein) info(vein.left+' crystal available');
    }
  }
}
function act(action,value) {
  if (action==='pause' || action==='suspend') {
    if (action==='suspend' && s.phase!=='playing') return;
    if (order(s,0,{kind:s.phase==='paused'?'resume':'pause'})) phase();
    return;
  }
  if(action==='restart') {choose(s.stage,true);return;}
  if(action==='use' && s.phase!=='playing') {
    if(s.phase==='paused') act('pause');
    else if(s.phase==='won' && s.mode==='campaign' && !el('advance').hidden) el('advance').click();
    else choose(s.stage,true);
    return;
  }
  if(s.phase!=='playing') return;
  if(action==='box') {v.box=value;draw();return;}
  if(action==='hover') {if(v.cursor!==value) {v.cursor=value;draw();}return;}
  if(action==='tap'||action==='use') {tap(action==='tap'?value:point(v.cursor));return;}
  if(action==='group') {
    const {a,b,add}=value;
    const ids=s.units.filter(u=>{
      if(u.side) return false;
      const [x,y]=position(u);
      return (x-a.x)*(x-b.x)<=0 && (y-a.y)*(y-b.y)<=0;
    }).map(u=>u.id);
    select(add&&!chosen()?[...new Set([...s.selected,...ids])]:ids);
    return;
  }
  if(action==='rally') return select(army(s,0).map(u=>u.id));
  if(action==='workers') return select(s.units.filter(u=>!u.side && u.kind==='harvester').map(u=>u.id));
  if(action==='home') return select([base(s,0).id]);
  if(action==='clear') return select([]);
  if(action==='speed') speed=speed===4?1:speed*2;
  if(action==='cancel' && order(s,0,{kind:'cancel',producer:chosen()?.id})) info('Last order cancelled. Unused crystal refunded.');
  if(action==='slot' && chosen()) {
    const kind=BUILDINGS[chosen().kind].produces[value];
    if(kind) train(kind);
    return;
  }
  if(['next','previous','action'].includes(action)) {
    const all=[...el('control').querySelectorAll('button:enabled')].filter(b=>!b.closest('[hidden]'));
    if(action==='action') { if(all.includes(padChoice)) padChoice.click();return; }
    padChoice?.classList.remove('pad');
    const index=all.indexOf(padChoice);
    padChoice=all[(index+(action==='next'?1:all.length-1))%all.length];
    padChoice.classList.add('pad');
    info('Right trigger · '+padChoice.textContent);
    return;
  }
  if(['left','right','up','down'].includes(action)) {
    const x=col(v.cursor)+Number(action==='right')-Number(action==='left');
    const y=row(v.cursor)+Number(action==='down')-Number(action==='up');
    if(x>=0 && y>=0 && x<WIDTH && y<HEIGHT) v.cursor=cell(x,y);
    board.focus({preventScroll:true});
  } else if(['foundry','archive','spire'].includes(action)) {
    clearMode();
    v.build=action;
    info('Place '+DATA[action].name+' · '+DATA[action].cost+' crystal · Esc to cancel');
  } else if(Object.hasOwn(verbs,action) && s.selected.length && !chosen()) {
    if(action==='guard') return direct('guard');
    clearMode();
    v.command=action;
    info(verbs[action]+' · Tap destination');
  }
  refresh();
}

for (const id of ['pause','restart','speed','rally','workers','home','clear','cancel']) el(id).onclick=()=>act(id);
for (const id of ['mode','doctrine','level','foes','stock']) el(id).onchange=()=>choose(s.stage,false);
el('start').onclick=()=>choose(s.stage,true);
el('back').onclick=()=>choose(s.stage,false);
el('resume').onclick=()=>act('pause');
el('help').onclick=()=>{input.cancel();act('suspend');guide.showModal();};
guide.addEventListener('close',input.cancel);
el('sound').onclick=async()=>{
  if(audio.enabled) audio.disable();
  else if(await audio.enable()) {if(s.phase==='playing') audio.play(s.stage);}
  else info('Audio unavailable on this device.');
  el('sound').setAttribute('aria-pressed',String(audio.enabled));
  el('waves').setAttribute('d',audio.enabled?'M17 8q4 4 0 8m3-11q6 7 0 14':'m17 10 5 5m0-5-5 5');
};
function frame(now) {
  input.poll(now);
  const seconds=then===null?0:Math.max(0,(now-then)/1000);
  then=now;
  if(s.phase==='playing') {
    const tick=s.tick, selected=s.selected.length;
    clock.advance(seconds,()=>step(s,audio.cue),speed);
    if (s.phase!=='playing') phase();
    else if(s.tick!==tick) {
      if(selected && !s.selected.length) clearMode();
      refresh();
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
