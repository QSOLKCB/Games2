// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {MAPS,WIDTH,HEIGHT,col,row,cell,objective,pad,HOME,mirror} from './maps.js';
import {RATE,DATA,UNITS,BUILDINGS,CAPS,STYLES} from './rules.js';
import {createGame,order,step,home,army,canQueue,people,canBuild,score} from './game.js';
import {landing,visibleTo} from './spatial.js';
import {renderer,atPoint,position} from './render.js';
import {drawUnit,drawBuilding} from './art.js';
import {attach,point} from './input.js';
import {createSound} from './sound.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const board=el('board'),guide=el('guide'),html=document.documentElement;
const audio=createSound(),paint=renderer(board,matchMedia('(prefers-reduced-motion: reduce)').matches);
const clock=new FixedClock({step:1/RATE,maxFrame:.1,maxSteps:6});
const input=attach(board,guide,act);
const tour=createTour('combined-arms-rts',MAPS,
  m=>el('mode').value==='skirmish'?'Disable the rival Works':objective(m),choose);
const v={cursor:HOME,command:null,build:null,box:null,allowed:false};
const verbs={move:'Move',attack:'Advance',patrol:'Patrol',guard:'Guard',haul:'Haul'};
const tips={
  hauler:'Carries up to 20 ore to the Works or a Depot.',crew:'Occupies stops and takes cover in ruins.',
  scout:'Reveals distant activity. Fast on roads.',armor:'Heavy field vehicle.',
  tender:'Repairs and resupplies allies. Recovers nearby wrecks.',
  engineer:'Moves to new sites. Repairs and recovers steel.',
  gun:'Long reach. Needs a spotter at distance.',
  works:'Train the field team, builders and trucks.',garage:'Builds Crawlers, Lobbers and Tenders.',
  drill:'Extracts ore from a copper seam.',mill:'Rolls 5 ore into 5 steel every 1.5 s.',
  depot:'Forward base. Speeds dispatch and services the team.',turbine:'Adds eight points of power.',
  fort:'Defends a fixed area while powered.',
};
const hints={
  rail:'Team → Advance → tap a station. Hold it with no rivals nearby. Each train costs 10 steel.',
  forge:'Use a rig to build a second Mill and a Drill on a free seam. Add trucks at the Works.',
  outpost:'Move a rig to the station and build a Depot within five tiles. Keep the team on site.',
  siege:'Build a Garage. Send a team with a Tender and Scout to the red Works in the east.',
};
const info=msg=>text('message',msg);
let s,speed,then,padChoice=null,lastPortrait='';
function text(id,value) {
  if(el(id).textContent!==String(value))el(id).textContent=value;
}
function button(where,id,name,handler,kind) {
  const b=document.createElement('button');
  b.id=id;b.onclick=handler;
  if(where==='buildings') {
    const icon=document.createElement('canvas');
    icon.width=icon.height=64;
    icon.setAttribute('aria-hidden','true');
    drawBuilding(icon.getContext('2d'),kind,32,32,0,0,false);
    b.append(icon);
  }
  b.append(name);
  if(kind) {
    const price=document.createElement('b');
    price.textContent=DATA[kind].cost;
    b.append(price);
    b.title=tips[kind];
  }
  el(where).append(b);
}
const structures=['garage','depot','fort','turbine','drill','mill'];
for(const [kind,label] of Object.entries(verbs))button('actions',kind,label,()=>act(kind));
for(const kind of structures)
  button('buildings','build-'+kind,DATA[kind].name,()=>act(kind),kind);
const jobs=[...new Set(Object.values(BUILDINGS).flatMap(b=>b.produces))];
for(const kind of jobs)button('factory','train-'+kind,DATA[kind].name,()=>train(kind),kind);

function clearMode() {
  v.box=v.command=v.build=null;
  padChoice?.classList.remove('pad');
  padChoice=null;
}
function choose(stage,play) {
  const mode=el('mode').value;
  const settings=mode==='skirmish'?{style:el('style').value,opening:el('opening').value,stock:+el('stock').value}:{};
  s=createGame(stage,{mode,...settings});
  if(!play)s.phase='ready';
  speed=1;clock.reset();v.cursor=HOME;lastPortrait='';
  phase();
}
function phase() {
  then=null;input.cancel();clearMode();
  const active=s.phase==='playing', paused=s.phase==='paused', end=['won','lost'].includes(s.phase);
  const map=MAPS[s.stage],f=s.sides[0],custom=s.mode==='skirmish';
  tour(s.stage,s.phase,!custom&&s.phase==='won');
  if(custom)el('advance').hidden=true;
  el('brief').hidden=active||paused;
  el('setup').hidden=!custom;
  el('control').hidden=!(active||paused);
  el('curtain').hidden=!paused;
  el('pause').disabled=!(active||paused);
  el('restart').disabled=el('back').disabled=s.phase==='ready';
  el('speed').disabled=!active;
  text('pause',paused?'Resume':'Pause');
  text('sector','District '+String(s.stage+1).padStart(2,'0'));
  text('planet',map.name);
  text('title',end?(s.phase==='won'?'Shift complete':'Contract lost'):custom?'Yard challenge':map.name);
  const intro=custom?'Rival works compete for the valley. Both teams start with '+f.initial+' steel and the same equipment.':map.story;
  text('story',end?s.reason+' · '+f.forged+' steel rolled · '+f.salvaged+' recovered · '+f.delivered+' ore delivered':intro);
  text('hint',hints[s.mission]);
  text('start',end?'Try again':'Begin shift');
  text('opponent',STYLES[s.style]+' · '+s.mode);
  text('mission',objective(s));
  if(active){board.focus({preventScroll:true});audio.play(s.stage);}
  else audio.pause();
  if(end)audio.cue(s.phase);
  info(paused?'Orders suspended':active?hints[s.mission]:'Blue Works in the west · Red Foundry in the east');
  refresh();
}
const chosen=()=>s.buildings.find(b=>b.id===s.selected[0]);
const format=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
function draw() {
  v.allowed=!!v.build&&canBuild(s,0,v.build,v.cursor);
  text('terrain',String(col(v.cursor)+1).padStart(2,'0')+' / '+String(row(v.cursor)+1).padStart(2,'0')+
    ' · '+MAPS[s.stage].tiles[v.cursor]);
  paint(s,v);
}
function refresh() {
  const f=s.sides[0],units=s.units.filter(u=>!u.side),buildings=s.buildings.filter(b=>!b.side);
  const current=home(s,0),b=chosen(),group=units.filter(u=>s.selected.includes(u.id));
  const active=s.phase==='playing',queue=buildings.reduce((n,e)=>n+e.queue.length,0);
  const {steel,ore,forged,delivered,kills,supply,demand}=f;
  const readout={phase:s.phase,speed,tick:s.tick,selected:s.selected.length,units:units.length,
    queue,steel,ore,forged,delivered,kills,supply,demand,hp:current?.hp??0,score:score(s,0),rival:score(s,1)};
  for(const [key,value] of Object.entries(readout))if(html.dataset[key]!==String(value))html.dataset[key]=value;
  text('speed',speed+'×');
  text('steel',steel);text('ore',ore);
  text('grid',demand+'/'+supply);
  el('power-meter').classList.toggle('short',demand>supply);
  text('count',people(s,0)+'/'+CAPS.units);
  text('time',format(Math.ceil((s.limit-s.tick)/RATE))+' left');
  text('you','BLUE  '+readout.score);text('red','RED  '+readout.rival);
  const unit=group[0],kind=b?.kind??unit?.kind;
  if(lastPortrait!==kind) {
    const c=el('portrait').getContext('2d');
    c.clearRect(0,0,64,64);
    if(unit){c.save();c.scale(2,2);drawUnit(c,kind,16,16,0,-.6,0,unit.cargo>0);c.restore();}
    else drawBuilding(c,kind??'works',32,32,0,0,false);
    // Keep DOM, gamepad and keyboard order identical for every producer.
    if(b)for(const job of BUILDINGS[kind].produces)el('factory').append(el('train-'+job));
    lastPortrait=kind;
  }
  text('selected',!kind?'Dispatch desk':group.length>1?group.length+' selected':DATA[kind].name);
  const e=unit??b??current;
  let detail=e?e.hp+'/'+e.max+' HP':'Works offline';
  if(group.length>1)detail=group.filter(u=>u.ammo).length+' supplied · '+group.filter(u=>!u.ammo&&UNITS[u.kind].ammo).length+' empty';
  else if(unit)detail+=' · '+(unit.kind==='hauler'?unit.cargo+'/20 ore':UNITS[kind].ammo?unit.ammo+' supply':unit.order);
  else if(b)detail+=' · '+(b.build?Math.ceil(b.build/RATE)+' s to open':!b.powered?(b.off?'Off':'No power'):
    kind==='drill'?b.ore+' ore stored':DATA[kind].power+' grid');
  else detail=forged+' rolled · '+f.salvaged+' recovered';
  text('detail',detail);
  el('actions').hidden=!group.length;
  el('factory').hidden=!b||!BUILDINGS[b.kind].produces.length||!!b.build;
  const trucks=group.every(u=>u.kind==='hauler');
  for(const k of Object.keys(verbs)) {
    el(k).disabled=!active;
    el(k).hidden=k==='haul'?!trucks:k==='attack'&&trucks;
    el(k).setAttribute('aria-pressed',String(v.command===k));
  }
  for(const k of jobs) {
    const button=el('train-'+k);
    button.hidden=!b||!BUILDINGS[b.kind].produces.includes(k);
    button.disabled=!active||!canQueue(s,b,k);
  }
  el('power').hidden=!b||!!b.build||DATA[kind].power>=0;
  el('power').disabled=!active;
  text('power',b?.off?'Restore power':'Switch off · save '+Math.abs(DATA[kind]?.power??0)+' grid');
  el('jobs').hidden=!b?.queue.length;
  if(b?.queue.length) {
    const q=b.queue[0];
    text('job',DATA[q.kind].name+' · '+(b.powered?Math.ceil(q.left/RATE)+' s':'halted')+' · '+b.queue.length+'/5');
  }
  for(const k of structures) {
    const button=el('build-'+k);
    button.disabled=!active||steel<DATA[k].cost||buildings.length>=CAPS.buildings||!units.some(u=>u.kind==='engineer');
    button.setAttribute('aria-pressed',String(v.build===k));
  }
  el('rally').disabled=!active||!army(s,0).length;
  el('workers').disabled=!active||!units.some(u=>u.kind==='engineer');
  el('trucks').disabled=!active||!units.some(u=>u.kind==='hauler');
  el('home').disabled=el('clear').disabled=el('cancel').disabled=!active;
  text('advice',v.build?tips[v.build]+' Grid '+DATA[v.build].power+'.':v.command?verbs[v.command]+' · Choose a location.':
    demand>supply?'Grid overloaded. Add a Turbine or switch off a load.':kind?tips[kind]:'Build on clear land within five tiles of a rig.');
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
  if(!order(s,0,{kind:'train',producer,type})) {info('Job unavailable. Check your steel, power and queue.');return;}
  audio.cue('train');
  info(DATA[type].name+' queued');
  refresh();
}
function direct(kind,cell,target) {
  if(order(s,0,{kind,cell,target,ids:s.selected})) {
    clearMode();
    audio.cue('order');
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
    } else info('Choose a visible, empty 2×2 site within five tiles of a rig. Keep roads clear.');
    refresh();return;
  }
  if (v.command==='attack') {
    const structure=s.buildings.find(b=>b.side && pad(b.cell).includes(p.cell) && visibleTo(s,0,b));
    if(structure) return direct('engage',p.cell,structure.id);
    if(pad(mirror(HOME,2)).includes(p.cell))return direct('attack',landing(s,mirror(HOME,2)));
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
      const vein=s.seams.find(o=>pad(o.cell).includes(p.cell));
      if(vein) info(vein.left+' ore in this seam');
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
  if(action==='workers'||action==='trucks')
    return select(s.units.filter(u=>!u.side&&u.kind===(action==='workers'?'engineer':'hauler')).map(u=>u.id));
  if(action==='power'&&order(s,0,{kind:'power',producer:chosen()?.id}))info(chosen().off?'Power off':'Power requested');
  if(action==='home') return select([home(s,0).id]);
  if(action==='clear') {input.cancelDrag();return select([]);}
  if(action==='speed') speed=speed===4?1:speed*2;
  if(action==='cancel' && order(s,0,{kind:'cancel',producer:chosen()?.id})) info('Last order cancelled. Unused steel refunded.');
  if(action==='slot' && chosen()) {
    const kind=BUILDINGS[chosen().kind].produces[value];
    if(kind) train(kind);
    return;
  }
  if(['next','previous','action'].includes(action)) {
    const all=[...el('control').querySelectorAll('button:enabled')].filter(b=>!b.closest('[hidden]'));
    if(action==='action') { if(all.includes(padChoice)) padChoice.click();return; }
    padChoice?.classList.remove('pad');
    const index=all.indexOf(padChoice)<0&&action==='previous'?0:all.indexOf(padChoice);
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
  } else if(structures.includes(action)) {
    clearMode();
    v.build=action;
    info('Place '+DATA[action].name+' · '+DATA[action].cost+' steel · Esc to cancel');
  } else if(Object.hasOwn(verbs,action) && s.selected.length && !chosen()) {
    if(action==='guard'||action==='haul')return direct(action);
    clearMode();
    v.command=action;
    info(verbs[action]+' · Tap destination');
  }
  refresh();
}

for (const id of ['pause','restart','speed','rally','workers','trucks','home','clear','cancel','power']) el(id).onclick=()=>act(id);
for (const id of ['mode','style','stock','opening']) el(id).onchange=()=>choose(s.stage,false);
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
  el('waves').setAttribute('d',audio.enabled?'M17 8q4 4 0 8m3-11q6 7 0 14':'m16 9 6 6m0-6-6 6');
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
