// SPDX-License-Identifier: Apache-2.0
import {MAPS,WIDTH,SIZE,d2,col,row,valid} from './maps.js';
import {DATA,BUILDINGS,RESEARCH,UNITS,DOCTRINES,TILE,CAPS,costTime,cargoLimit} from './rules.js';
import {clearRay,visibleTo,sight,dock,landing,open,placement,route,slots} from './spatial.js';
import {think} from './ai.js';

const silent=()=>{};
const own=(table,k)=>typeof k==='string' && Object.hasOwn(table,k);
export const army=(s,side)=>s.units.filter(u=>u.side===side && u.kind!=='harvester');
export const base=(s,side)=>s.buildings.find(b=>b.side===side && b.kind==='nexus');
export const population=(s,side)=>s.units.filter(u=>u.side===side).length +
  s.buildings.reduce((n,b)=>n+(b.side===side ? b.queue.filter(q=>own(UNITS,q.kind)).length : 0),0);

function structure(s,side,kind,cell) {
  const hp=BUILDINGS[kind].hp;
  const build=kind==='nexus'?0:costTime(s.sides[side],kind);
  s.buildings.push({id:s.serial++,side,kind,cell,hp,max:hp,build,queue:[],cooldown:0});
  s.revision++;
  s.dirty=true;
}
function recruit(s,side,kind,cell) {
  const hp=Math.ceil(UNITS[kind].hp*(s.sides[side].doctrine==='lumen'?1.25:1));
  s.units.push({id:s.serial++,side,kind,cell,hp,max:hp,order:kind==='harvester'?'harvest':'guard',
    destination:cell,origin:cell,follow:null,contact:null,path:[],next:null,progress:0,revision:s.revision,
    cargo:0,ore:null,work:0,cooldown:0,facing:col(cell)<WIDTH/2?1:-1});
  s.dirty=true;
}
function faction(doctrine,bank) {
  return {doctrine,bank,initial:bank,spent:0,refunded:0,delivered:0,discarded:0,tier:0,
    research:null,signal:0,kills:0,alive:true,visible:new Uint8Array(SIZE),explored:new Uint8Array(SIZE)};
}
export function createGame(stage=0,options={}) {
  if (!Number.isInteger(stage) || !MAPS[stage] || !options || typeof options!=='object' || Array.isArray(options))
    throw RangeError('Invalid sector');
  const map=MAPS[stage];
  const {mode='campaign',doctrine='tide',level=map.level,foes=map.foes,stock=320}=options;
  if (!own(DOCTRINES,doctrine) || !['campaign','skirmish'].includes(mode) ||
      !['line','ace','cadet'].includes(level) || ![1,2,3].includes(foes) || ![200,320,520].includes(stock) ||
      (mode==='campaign' && (level!==map.level || foes!==map.foes || stock!==320)))
    throw RangeError('Invalid expedition settings');
  const s={stage,mode,level,mission:mode==='skirmish'?'siege':map.mission,goal:mode==='skirmish'?0:map.goal,
    tick:0,phase:'playing',winner:null,reason:'',serial:1,revision:0,dirty:true,
    sides:[],units:[],buildings:[],shots:[],effects:[],selected:[],
    ore:map.ore.map(cell=>({cell,left:2400})),
    beacons:map.beacons.map(cell=>({cell,owner:-1,candidate:-1,charge:0,contested:false}))};
  for (let i=0;i<=foes;i++) {
    const other=doctrine==='tide'?'lumen':'tide';
    s.sides.push(faction(i%2?other:doctrine,stock));
    structure(s,i,'nexus',map.starts[i]);
  }
  for (let i=0;i<s.sides.length;i++) {
    const home=base(s,i);
    const start=slots(s,dock(s,home,MAPS[stage].beacons[0]),4);
    ['harvester','ranger','ranger','scout'].forEach((kind,j)=>recruit(s,i,kind,start[j]));
  }
  sight(s);
  s.dirty=false;
  return s;
}

function pay(f,amount) {
  f.spent+=amount;
  f.bank-=amount;
}
export function canQueue(s,b,type) {
  if (!b || !s.buildings.includes(b) || b.hp<=0 || b.build || b.queue.length>=CAPS.queue || !BUILDINGS[b.kind].produces.includes(type)) return false;
  const f=s.sides[b.side], spec=DATA[type];
  if (spec.cost>f.bank) return false;
  if (own(RESEARCH,type)) return f.research===null && spec.tier===f.tier+1;
  return population(s,b.side)<CAPS.units && (!spec.tier || spec.tier<=f.tier);
}
function production(s,side,{kind,producer,type}) {
  const b=s.buildings.find(b=>b.id===producer && b.side===side), f=s.sides[side];
  if (!b) return false;
  if (kind==='cancel') {
    if (!b.queue.length) return false;
    const job=b.queue.pop();
    if (own(RESEARCH,job.kind)) f.research=null;
    const refund=Math.floor(job.cost*job.left/job.total);
    f.refunded+=refund;
    f.bank+=refund;
    return true;
  }
  if (!canQueue(s,b,type)) return false;
  const {cost,time}=DATA[type];
  b.queue.push({kind:type,cost,total:time,left:time});
  if (own(RESEARCH,type)) f.research=type;
  pay(f,cost);
  return true;
}

function march(s,u,destination) {
  const path=route(s,u.next??u.cell,destination,u.kind==='kite');
  if (!path) return false;
  u.destination=destination;
  u.revision=s.revision;
  u.path=path;
  return true;
}
function commandGroup(s,side,cmd) {
  const {ids,kind,cell}=cmd;
  if (!Array.isArray(ids) || !ids.length || ids.length>CAPS.units || new Set(ids).size!==ids.length) return false;
  const units=Array.from(ids,id=>s.units.find(u=>u.side===side && u.id===id));
  if (units.some(u=>!u)) return false;
  const target=kind==='engage' && [...s.buildings,...s.units].find(e=>e.id===cmd.target);
  if (kind==='engage' && (!target || target.side===side || !visibleTo(s,side,target))) return false;
  if (kind==='harvest' && (!s.ore.some(v=>v.cell===cell && v.left) ||
      !s.sides[side].visible[cell] || units.some(u=>u.kind!=='harvester'))) return false;
  if (kind!=='guard' && !target && !open(s,cell)) return false;
  const anchor=target ? (target.queue?dock(s,target,units[0].cell):landing(s,target.cell)) : cell;
  const occupied=target ? s.units.filter(u=>u.side===side && u.follow===target.id && !ids.includes(u.id))
    .map(u=>u.destination) : [];
  const places=kind==='guard' ? units.map(u=>u.next??u.cell) : slots(s,anchor,units.length,occupied);
  if (!places) return false;
  // Paths, IDs and every formation slot must be valid before the first write.
  const trial=units.map((u,i)=>{
    const next={...u,order:kind,origin:u.next??u.cell,follow:target?target.id:null,contact:target?target.cell:null,work:0,
      ore:kind==='harvest'?cell:null};
    return march(s,next,places[i]) ? next : null;
  });
  if (trial.includes(null)) return false;
  units.forEach((u,i)=>Object.assign(u,trial[i]));
  return true;
}

function disengage(u) {
  u.follow=u.contact=null;
  u.order='attack';
}
// Contact changes are independent of movement and firing. Update a visible
// moving target's entire formation together, retaining the last routes in fog.
function track(s) {
  for (const u of s.units) {
    if (u.follow===null) continue;
    const e=s.units.find(v=>v.id===u.follow) ?? s.buildings.find(v=>v.id===u.follow);
    if (!e || !visibleTo(s,u.side,e)) {disengage(u);continue;}
    if (e.queue || s.tick%10 || u.contact===e.cell) continue;
    const ids=s.units.filter(v=>v.side===u.side && v.follow===e.id).map(v=>v.id);
    commandGroup(s,u.side,{kind:'engage',target:e.id,ids});
  }
}

export function order(s,side,cmd) {
  if (!Number.isInteger(side) || !s.sides[side]?.alive || !cmd || typeof cmd!=='object' ||
      Array.isArray(cmd) || !Object.hasOwn(cmd,'kind')) return false;
  const {kind,ids,type,cell}=cmd, f=s.sides[side];
  if (side===0 && kind==='resume' && s.phase==='paused') { s.phase='playing'; return true; }
  if (s.phase!=='playing') return false;
  if (side===0 && kind==='pause') { s.phase='paused'; return true; }
  if (kind==='select') {
    if (side!==0 || !Array.isArray(ids) || ids.length>CAPS.units || new Set(ids).size!==ids.length) return false;
    const all=ids.length===1 ? [...s.buildings,...s.units] : s.units;
    if (!Array.from(ids).every(id=>all.some(e=>e.side===side && e.id===id))) return false;
    s.selected=ids.slice();
    return true;
  }
  if (kind==='build') {
    if (!own(BUILDINGS,type) || type==='nexus' || BUILDINGS[type].cost>f.bank ||
        s.buildings.filter(b=>b.side===side).length>=CAPS.buildings || !placement(s,side,cell)) return false;
    pay(f,BUILDINGS[type].cost);
    structure(s,side,type,cell);
    return true;
  }
  if (kind==='train' || kind==='cancel') return production(s,side,cmd);
  if (['harvest','move','attack','engage','guard','patrol'].includes(kind)) return commandGroup(s,side,cmd);
  return false;
}

function produce(s,b,sound) {
  if (b.build) {
    if (!--b.build) { s.dirty=true; if (!b.side) sound('ready'); }
    return;
  }
  const job=b.queue[0];
  if (!job || --job.left>0) return;
  const f=s.sides[b.side];
  if (own(RESEARCH,job.kind)) {
    f.tier=DATA[job.kind].tier;
    f.research=null;
    s.dirty=true;
    if (!b.side) sound('research');
  } else {
    const at=dock(s,b,MAPS[s.stage].beacons[0]);
    const used=s.units.flatMap(u=>u.next===null?[u.cell]:[u.cell,u.next]);
    const spot=slots(s,at,1,used);
    if (!spot) {job.left=1;return;}
    recruit(s,b.side,job.kind,spot[0]);
    if (!b.side) sound('ready');
  }
  b.queue.shift();
}

// A new structure can occupy a future destination. Find a replacement
// without displacing another formation member or either end of its patrol.
function relocate(s,u,at) {
  if (open(s,at)) return at;
  const exclude=[];
  if (u.order==='patrol') exclude.push(u.origin===at ? u.destination : u.origin);
  for (const other of s.units) {
    if (other===u || other.side!==u.side) continue;
    exclude.push(other.destination);
    if (other.order==='patrol') exclude.push(other.origin);
  }
  return slots(s,landing(s,at),1,exclude)?.[0] ?? -1;
}
function travel(s,u) {
  if (u.revision!==s.revision) {
    const goal=relocate(s,u,u.destination);
    if (goal<0 || !march(s,u,goal)) {
      u.order='guard';u.follow=u.contact=null;u.path=[];u.destination=u.next??u.cell;
    }
    u.revision=s.revision;
  }
  if (u.next===null && u.path.length) u.next=u.path.shift();
  if (u.next===null) return;
  u.facing=u.next-u.cell;
  u.progress+=UNITS[u.kind].speed;
  if (u.progress>=TILE) {
    u.cell=u.next;
    u.next=null;
    u.progress=u.path.length ? u.progress-TILE : 0;
    s.dirty=true;
  }
}
function harvest(s,u,sound) {
  if (u.next!==null || u.path.length) return;
  const f=s.sides[u.side],home=base(s,u.side);
  const vein=s.ore.find(v=>v.cell===u.ore && v.left);
  if (u.cargo && (!vein || u.cargo>=cargoLimit(f))) {
    const drop=dock(s,home,u.cell);
    if (u.cell!==drop) { march(s,u,drop); return; }
    f.bank+=u.cargo;
    f.delivered+=u.cargo;
    u.cargo=0;
    if (!u.side) sound('harvest');
    return;
  }
  if (!vein) {
    // Spread unassigned workers across nearby shelves before doubling up.
    const load=v=>d2(v.cell,u.cell)+16*s.units.filter(w=>w.side===u.side && w.ore===v.cell).length;
    const next=s.ore.filter(v=>v.left && f.explored[v.cell]).sort((a,b)=>load(a)-load(b))[0];
    if(!next) return;
    u.ore=next.cell;
    return;
  }
  if (u.cell!==vein.cell) { march(s,u,vein.cell); return; }
  if (++u.work<36) return;
  const load=Math.min(vein.left,cargoLimit(f)-u.cargo);
  vein.left-=load;
  u.work=0;
  u.cargo+=load;
}
function pulse(s,kind,a,b) {
  if(s.effects.length<CAPS.effects) s.effects.push({kind,from:a,at:b,life:6});
}
function strike(s,a,targets,sound) {
  const spec=DATA[a.kind], f=s.sides[a.side];
  if (!spec.range || a.build || a.order==='move') return false;
  let best=null,rank=Infinity;
  for (const b of targets) {
    if (spec.repair ? (a.side!==b.side || b.hp===b.max || b===a || b.queue) : a.side===b.side) continue;
    const distance=d2(a.cell,b.cell);
    if (distance>spec.range**2 || !visibleTo(s,a.side,b)) continue;
    if (a.kind!=='kite' && b.kind!=='kite' && !clearRay(MAPS[s.stage],a.cell,b.cell)) continue;
    const score=a.follow===b.id?-1:distance+(b.kind==='nexus'?20:0);
    if (score<rank) {best=b;rank=score;}
  }
  if (!best) return false;
  if (a.cooldown===0 && s.shots.length<CAPS.shots) {
    const power=spec.repair?-spec.repair:Math.round(spec.power*(f.tier===2?1.3:1));
    s.shots.push({side:a.side,from:a.cell,at:best.cell,target:best.id,power,life:4});
    a.cooldown=spec.delay;
    if (best.side===0 && best.kind==='nexus' && s.tick%5===0) sound('alarm');
  }
  // Incidental fire must not pin a group pursuing an explicit contact.
  return !spec.repair && (a.follow==null || a.follow===best.id);
}
function advance(s,u,sound) {
  const arrived=u.next===null && !u.path.length;
  if (u.order==='harvest') harvest(s,u,sound);
  else if (u.order==='patrol' && arrived && u.origin!==u.destination) {
    const back=relocate(s,u,u.origin);
    u.origin=u.destination;
    if (!march(s,u,back)) u.order='guard';
  } else if (arrived && u.order==='move') u.order='guard';
  travel(s,u);
}

function resolve(s,sound) {
  const all=[...s.units,...s.buildings];
  s.shots=s.shots.filter(p=>{
    const e=all.find(v=>v.id===p.target && v.hp>0);
    if (!e) return false;
    p.at=e.cell;
    if (--p.life>0) return true;
    e.hp=Math.min(e.max,e.hp-p.power);
    pulse(s,p.power<0?'repair':'hit',e.cell,e.cell);
    if (e.hp<=0) {
      s.sides[p.side].kills++;
      if (e.kind==='nexus') s.sides[e.side].alive=false;
    }
    return false;
  });
  if (!all.some(e=>e.hp<=0)) return;
  function alive(e) {
    const f=s.sides[e.side];
    if (e.hp>0 && f.alive) return true;
    if (e.queue) {
      s.revision++;
      if (e.queue.some(j=>own(RESEARCH,j.kind))) f.research=null;
    } else f.discarded+=e.cargo;
    if (e.hp<=0) {
      pulse(s,'down',e.cell,e.cell);
      sound('down');
    }
    s.dirty=true;
    return false;
  }
  s.buildings=s.buildings.filter(alive);
  s.units=s.units.filter(alive);
  const remaining=new Set([...s.units,...s.buildings].map(e=>e.id));
  s.selected=s.selected.filter(id=>remaining.has(id));
  s.shots=s.shots.filter(p=>remaining.has(p.target) && s.sides[p.side].alive);
  for (const u of s.units) if(u.follow!==null && !remaining.has(u.follow)) disengage(u);
}

function capture(s,sound) {
  for (const p of s.beacons) {
    if (p.owner!==-1 && !s.sides[p.owner].alive) { p.owner=-1;s.dirty=true; }
    let side=-1;
    p.contested=false;
    for (const u of s.units) {
      if (u.kind==='harvester' || d2(p.cell,u.cell)>2) continue;
      if (side>=0 && side!==u.side) {p.contested=true;break;}
      side=u.side;
    }
    if (p.contested || side<0 || side===p.owner) {
      p.charge=0;p.candidate=-1;
    } else {
      if (p.candidate!==side) { p.charge=0;p.candidate=side; }
      if (++p.charge===45) {
        p.owner=side;p.candidate=-1;p.charge=0;
        s.dirty=true;
        sound('capture');
      }
    }
    if (p.owner>=0 && !p.contested && s.tick%15===0) {
      const f=s.sides[p.owner];
      if (s.mission!=='science' || f.tier===2) f.signal++;
    }
  }
}
function settle(s) {
  const live=s.sides.flatMap((f,i)=>f.alive?[i]:[]);
  let winner=live.length===1 ? live[0] : null;
  if (winner===null && s.mission!=='siege')
    winner=live.find(i=>(s.mission==='freight'?s.sides[i].delivered:s.sides[i].signal)>=s.goal)??null;
  if (winner===null && s.sides[0].alive) return;
  s.winner=winner;
  s.phase=winner===0?'won':'lost';
  s.reason=!s.sides[0].alive?'Nexus destroyed':live.length===1?'Last Nexus standing':
    s.mission==='freight'?'Freight delivered':'Signal complete';
}

export function step(s,sound=silent) {
  if (s.phase!=='playing') return;
  s.tick++;
  s.effects=s.effects.filter(e=>--e.life>0);
  resolve(s,sound);
  if (s.dirty) {sight(s);s.dirty=false;}
  for (let i=1;i<s.sides.length;i++) if (s.sides[i].alive) think(s,i,order);
  for (const b of s.buildings) produce(s,b,sound);
  const targets=[...s.units,...s.buildings];
  for (const a of targets) {
    if (a.cooldown) a.cooldown--;
    const fighting=strike(s,a,targets,sound);
    if (!a.queue && (!fighting || a.next!==null)) advance(s,a,sound);
  }
  capture(s,sound);
  if (s.dirty) {sight(s);s.dirty=false;}
  track(s);
  settle(s);
}
