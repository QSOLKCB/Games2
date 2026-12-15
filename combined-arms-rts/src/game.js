// SPDX-License-Identifier: Apache-2.0
import {MAPS,SIZE,HOME,cell,col,row,d2,flank,valid,pad} from './maps.js';
import {DATA,UNITS,BUILDINGS,CAPS,RATE,RANGE,SEAM,STORE,TRAIN,TILE,STYLES,CAPACITY,own} from './rules.js';
import {open,landing,slots,route,dock,placement,sight,visibleTo,clearRay,movementCost} from './spatial.js';
import {think} from './ai.js';

export const home=(s,i)=>s.buildings.find(b=>b.side===i&&b.kind==='works');
export const army=(s,i)=>s.units.filter(u=>u.side===i&&!['hauler','engineer'].includes(u.kind));
export const people=(s,i)=>s.units.filter(u=>u.side===i).length+
  s.buildings.reduce((n,b)=>n+(b.side===i?b.queue.length:0),0);
const entity=(s,id)=>s.units.find(u=>u.id===id)??s.buildings.find(b=>b.id===id);
const active=b=>!b.build&&b.powered;
const silent=()=>{};
// Round cosmetic bearings to a microradian. Trigonometric implementations
// may differ in their last bit across JS engines. Keep snapshots portable.
const bearing=(from,to)=>Math.round(Math.atan2(row(to)-row(from),col(to)-col(from))*1e6)/1e6;
function effect(s,kind,at,side) {
  if(s.effects.length<CAPS.effects)s.effects.push({kind,at,side,life:12});
}
function account(steel) {
  return {initial:steel,steel,ore:20,forged:0,paid:0,refunds:0,salvaged:0,spilled:0,delivered:0,
    spentService:0,trains:0,stationTicks:0,seconds:0,kills:0,supply:0,demand:0,
    visible:new Uint8Array(SIZE),explored:new Uint8Array(SIZE)};
}
function build(s,side,kind,cell,instant=false) {
  const spec=BUILDINGS[kind];
  s.buildings.push({id:s.serial++,side,kind,cell,hp:spec.hp,max:spec.hp,
    build:instant?0:spec.time,powered:instant,queue:[],cooldown:0,ore:0,work:0});
  s.revision++;
  s.dirty=true;
}
function recruit(s,side,kind,cell) {
  const spec=UNITS[kind];
  s.units.push({id:s.serial++,side,kind,cell,next:null,hp:spec.hp,max:spec.hp,ammo:spec.ammo??0,
    facing:side?Math.PI:0,order:kind==='hauler'?'haul':'guard',progress:0,path:[],revision:s.revision,
    origin:cell,destination:cell,cargo:0,job:null,follow:null,lastSeen:null,cooldown:0});
  s.dirty=true;
}
function power(s) {
  // A first-built consumer has priority. Toggling priority by shedding a
  // load is explicit, so stalled production never discards paid work.
  for(let i=0;i<2;i++) {
    const f=s.sides[i], list=s.buildings.filter(b=>b.side===i&&!b.build);
    f.supply=list.reduce((v,b)=>v+Math.max(0,BUILDINGS[b.kind].power),0);
    f.demand=0;
    let left=f.supply;
    for(const b of list) {
      const cost=Math.max(0,-BUILDINGS[b.kind].power);
      if(!b.off) f.demand+=cost;
      const on=!b.off && cost<=left;
      if(on)left-=cost;
      if(on!==b.powered)s.dirty=true;
      b.powered=on;
    }
  }
}
export function createGame(stage=0,opts={}) {
  if(!Number.isInteger(stage)||!MAPS[stage]||!opts||typeof opts!=='object'||Array.isArray(opts))
    throw RangeError('Invalid district');
  const map=MAPS[stage], {mode='campaign',style=map.style,stock=260,opening='standard'}=opts;
  if(!['campaign','skirmish'].includes(mode)||!own(STYLES,style)||![170,260,420].includes(stock)||
     !['standard','motor','convoy'].includes(opening)||
     (mode==='campaign'&&(style!==map.style||stock!==260||opening!=='standard')))
    throw RangeError('Invalid setup');
  const s={stage,style,mode,opening,mission:mode==='campaign'?map.mission:'siege',goal:map.goal,
    limit:RATE*(mode==='campaign'?map.seconds:600),phase:'playing',tick:0,serial:1,revision:0,
    sides:[account(stock),account(stock)],seams:map.seams.map(cell=>({cell,left:SEAM})),
    stops:map.stops.map(cell=>({cell,owner:-1,contested:false,charge:0})),units:[],buildings:[],
    effects:[],shots:[],wrecks:[],selected:[],reason:'',winner:null,dirty:true};
  for(let i=0;i<2;i++) {
    const site=(k,at)=>build(s,i,k,flank(at,i,2),true);
    site('works',HOME);site('turbine',cell(1,14));site('drill',cell(3,5));site('mill',cell(5,13));
    if(opening==='motor')site('garage',cell(8,8));
    const start=(k,x,y)=>recruit(s,i,k,flank(cell(x,y),i));
    start('engineer',5,10);start('hauler',3,8);
    start('crew',6,9);start('crew',6,11);start('scout',6,10);
    if(opening==='motor')start('armor',5,9);
    if(opening==='convoy'){start('tender',5,9);start('hauler',2,8);start('crew',4,12);}
  }
  power(s);sight(s);s.dirty=false;
  return s;
}

// A cancellation must fit even if the stores fill while a line is idle.
function room(s,i) {
  let free=CAPS.steel-s.sides[i].steel;
  for(const b of s.buildings)if(b.side===i)
    for(const job of b.queue)free-=Math.floor(job.cost*job.left/job.total);
  return free;
}
function pay(f,n) { f.steel-=n; f.paid+=n; }
export function canQueue(s,b,kind) {
  return !!b && s.buildings.includes(b) && active(b) && b.hp>0 && BUILDINGS[b.kind].produces.includes(kind)
    && b.queue.length<CAPS.queue && s.sides[b.side].steel>=UNITS[kind].cost && people(s,b.side)<CAPS.units;
}
export function canBuild(s,side,kind,at) {
  if(!own(BUILDINGS,kind)||kind==='works'||!valid(at)||!s.sides[side]||
     s.sides[side].steel<BUILDINGS[kind].cost||s.buildings.filter(b=>b.side===side).length>=CAPS.buildings)return false;
  return s.units.some(u=>u.kind==='engineer'&&u.side===side&&d2(u.cell,at)<=RANGE*RANGE)&&placement(s,side,kind,at);
}
function march(s,u,to) {
  const path=route(s,u.next??u.cell,to);
  if(!path)return false;
  u.path=path;u.destination=to;u.revision=s.revision;
  return true;
}
function group(s,side,cmd) {
  const {kind,ids,cell}=cmd;
  if(!Array.isArray(ids)||!ids.length||ids.length>CAPS.units||new Set(ids).size!==ids.length)return false;
  const units=Array.from(ids,id=>s.units.find(u=>u.id===id&&u.side===side));
  if(units.some(u=>!u))return false;
  const target=kind==='engage'&&entity(s,cmd.target);
  if(kind==='engage'&&(!target||target.side===side||!visibleTo(s,side,target)))return false;
  if(kind==='haul'&&units.some(u=>u.kind!=='hauler'))return false;
  const park=['guard','haul'].includes(kind);
  const anchor=target?(target.queue?dock(s,target,units[0].cell):target.cell):cell;
  if(!park&&!open(s,anchor))return false;
  const reserved=target?s.units.filter(u=>u.side===side&&u.follow===target.id&&!ids.includes(u.id)).map(u=>u.destination):[];
  const places=park?units.map(u=>u.next??u.cell):slots(s,anchor,units.length,reserved);
  if(!places)return false;
  const next=units.map((u,i)=>{
    const ghost={...u,order:kind,follow:target?target.id:null,lastSeen:target?target.cell:null,
      job:null,origin:u.next??u.cell};
    return march(s,ghost,places[i])?ghost:null;
  });
  if(next.some(v=>!v))return false;
  units.forEach((u,i)=>Object.assign(u,next[i]));
  return true;
}
export function order(s,side,cmd) {
  if((side!==0&&side!==1)||!cmd||typeof cmd!=='object'||Array.isArray(cmd)||!Object.hasOwn(cmd,'kind'))return false;
  const {kind,ids,type,cell,producer}=cmd, f=s.sides[side];
  if(!side&&kind==='resume'&&s.phase==='paused'){s.phase='playing';return true;}
  if(s.phase!=='playing')return false;
  if(!side&&kind==='pause'){s.phase='paused';return true;}
  if(!side&&kind==='select') {
    if(!Array.isArray(ids)||ids.length>CAPS.units||new Set(ids).size!==ids.length||
       !Array.from(ids).every(id=>{const e=entity(s,id);return e && !e.side && (!e.queue||ids.length===1);}))return false;
    s.selected=ids.slice();return true;
  }
  if(kind==='build') {
    if(!canBuild(s,side,type,cell))return false;
    pay(f,BUILDINGS[type].cost);build(s,side,type,cell);return true;
  }
  if(['train','cancel','power'].includes(kind)) {
    const b=s.buildings.find(t=>t.id===producer&&t.side===side);
    if(!b||b.build)return false;
    if(kind==='power') {
      if(BUILDINGS[b.kind].power>=0)return false;
      b.off=!b.off;power(s);sight(s);return true;
    }
    if(kind==='cancel') {
      const job=b.queue.at(-1);
      if(!job)return false;
      const refund=Math.floor(job.cost*job.left/job.total);
      b.queue.pop();f.steel+=refund;f.refunds+=refund;return true;
    }
    if(!canQueue(s,b,type))return false;
    const {cost,time}=UNITS[type];
    b.queue.push({kind:type,cost,total:time,left:time});pay(f,cost);return true;
  }
  if(['guard','attack','patrol','engage','move','haul'].includes(kind))return group(s,side,cmd);
  return false;
}

function production(s,b,sound) {
  if(b.build) {
    if(!--b.build){power(s);s.dirty=true;if(!b.side)sound('ready');}
    return;
  }
  if(!b.powered)return;
  const f=s.sides[b.side];
  if(b.kind==='drill') {
    const seam=s.seams.find(a=>a.cell===b.cell);
    if(seam.left && b.ore<STORE && ++b.work>=RATE) {
      const n=Math.min(4,seam.left,STORE-b.ore);
      seam.left-=n;b.ore+=n;b.work=0;
    }
  }
  if(b.kind==='mill'&&f.ore>=5&&room(s,b.side)>=5&&++b.work>=18) {
    f.ore-=5;f.forged+=5;f.steel+=5;b.work=0;
    if(!b.side&&f.forged%50===0)sound('forge');
  }
  const job=b.queue[0];
  if(!job||--job.left>0)return;
  const used=s.units.flatMap(u=>u.next===null?[u.cell]:[u.cell,u.next]);
  const spot=slots(s,dock(s,b,s.stops[0].cell),1,used);
  if(!spot){job.left=1;return;}
  recruit(s,b.side,job.kind,spot[0]);b.queue.shift();
  if(!b.side)sound('ready');
}

function reroute(s,u,to) {
  if(open(s,to))return march(s,u,to);
  const avoid=[];
  for(const other of s.units) {
    if(other.side!==u.side)continue;
    if(other!==u)avoid.push(other.destination);
    if(other.order==='patrol'&&other.origin!==to)avoid.push(other.origin);
  }
  const dest=slots(s,landing(s,to),1,avoid);
  return !!dest&&march(s,u,dest[0]);
}
function move(s,u) {
  if(u.revision!==s.revision&&!reroute(s,u,u.destination)) {
    u.order='guard';u.follow=u.lastSeen=null;u.path=[];u.destination=u.next??u.cell;u.revision=s.revision;
  }
  if(u.next===null&&u.path.length)u.next=u.path.shift();
  if(u.next===null)return;
  u.facing=bearing(u.cell,u.next);
  u.progress+=Math.floor(UNITS[u.kind].speed*12/movementCost(MAPS[s.stage],u.next));
  if(u.progress>=TILE){
    u.cell=u.next;u.next=null;u.progress=u.path.length?u.progress-TILE:0;s.dirty=true;
  }
}
function haul(s,u,sound) {
  if(u.next!==null||u.path.length)return;
  const f=s.sides[u.side],load=!!u.cargo;
  const candidates=s.buildings.filter(b=>b.side===u.side&&active(b)&&
    (load?['works','depot'].includes(b.kind):b.kind==='drill'&&(b.ore||s.seams.find(v=>v.cell===b.cell).left)));
  if(!candidates.length)return;
  const rank=b=>d2(u.cell,b.cell)+(load?0:80*s.units.filter(v=>v!==u&&v.job===b.id&&!v.cargo).length-2*b.ore);
  const b=candidates.find(b=>b.id===u.job)??candidates.sort((a,b)=>rank(a)-rank(b)||a.id-b.id)[0];
  const at=dock(s,b,u.cell);
  if(u.cell!==at){u.job=b.id;march(s,u,at);return;}
  if(load) {
    const n=Math.min(CAPS.ore-f.ore,u.cargo);
    if(!n)return;
    f.ore+=n;f.delivered+=n;u.cargo-=n;
    if(!u.side)sound('load');
  } else {
    if(b.ore<CAPACITY&&s.seams.find(v=>v.cell===b.cell).left)return;
    u.cargo=Math.min(CAPACITY,b.ore);b.ore-=u.cargo;
  }
  u.job=null;
  effect(s,'load',u.cell,u.side);
}
function service(s,side,at,radius,mechanic,sound) {
  const f=s.sides[side];
  if(mechanic) {
    const w=s.wrecks.find(w=>d2(at,w.cell)<=4&&w.steel<=room(s,side));
    if(w) {
      f.steel+=w.steel;f.salvaged+=w.steel;s.wrecks.splice(s.wrecks.indexOf(w),1);
      effect(s,'recover',w.cell,side);if(!side)sound('recover');
    }
  }
  if(!f.steel)return;
  const inReach=e=>e.side===side&&d2(at,e.cell)<=radius**2;
  const target=s.units.find(u=>inReach(u)&&(u.hp<u.max||u.ammo<(UNITS[u.kind].ammo??0)))??
    (mechanic&&s.buildings.find(b=>inReach(b)&&!b.build&&b.hp<b.max));
  if(!target)return;
  pay(f,1);f.spentService++;
  target.hp=Math.min(target.max,target.hp+16);
  if(!target.queue)target.ammo=Math.min(UNITS[target.kind].ammo??0,target.ammo+7);
  effect(s,'repair',target.cell,side);
  if(!side&&s.tick%36===0)sound('repair');
}

function strike(s,a,targets,sound) {
  const spec=DATA[a.kind];
  if(!spec.damage||a.order==='move'||(a.queue?!active(a):!a.ammo))return false;
  let best,score=Infinity;
  const map=MAPS[s.stage];
  for(const b of targets) {
    if(a.side===b.side)continue;
    const r=d2(a.cell,b.cell);
    if(r>spec.range**2||!visibleTo(s,a.side,b))continue;
    if(a.kind==='gun'?r<5:!clearRay(map,a.cell,b.cell))continue;
    const rank=a.follow===b.id?-1:r+(b.queue?10:0);
    if(rank<score){score=rank;best=b;}
  }
  if(!best)return false;
  if(!a.cooldown&&s.shots.length<CAPS.shots) {
    const cover=['ruin','wood'].includes(map.tiles[best.cell])&&!best.queue;
    const damage=Math.ceil(spec.damage*(cover ? .7 : 1));
    s.shots.push({side:a.side,at:best.cell,from:a.cell,target:best.id,damage,life:6});
    a.cooldown=spec.delay;
    if(!a.queue){a.ammo--;if(a.next===null)a.facing=bearing(a.cell,best.cell);}
    if(!a.side&&s.tick%5===0)sound('fire');
    if(!best.side&&best.kind==='works'&&s.tick%6===0)sound('alert');
  }
  return a.follow==null||a.follow===best.id;
}
function resolve(s,sound) {
  if(!s.shots.length)return;
  let removed=false;
  s.shots=s.shots.filter(p=>{
    const e=entity(s,p.target);
    if(!e||e.hp<=0)return false;
    p.at=e.cell;
    if(--p.life)return true;
    e.hp-=p.damage;
    effect(s,'hit',e.cell,e.side);
    if(e.hp<=0){removed=true;s.sides[p.side].kills++;}
    return false;
  });
  if(!removed)return;
  const alive=e=>{
    if(e.hp>0)return true;
    if(e.queue){s.revision++;s.sides[e.side].spilled+=e.ore;}
    else {
      s.sides[e.side].spilled+=e.cargo;
      if(s.wrecks.length<CAPS.wrecks)s.wrecks.push({cell:e.cell,steel:Math.floor(DATA[e.kind].cost/3)});
    }
    effect(s,'down',e.cell,e.side);
    return false;
  };
  s.units=s.units.filter(alive);s.buildings=s.buildings.filter(alive);
  s.selected=s.selected.filter(id=>entity(s,id));
  for(const u of s.units)if(u.job!==null&&!entity(s,u.job))u.job=null;
  s.shots=s.shots.filter(p=>entity(s,p.target));
  power(s);s.dirty=true;
}
function contact(s) {
  for(const u of s.units) {
    if(u.follow===null)continue;
    const e=entity(s,u.follow);
    if(!e||!visibleTo(s,u.side,e)){u.follow=u.lastSeen=null;u.order='attack';continue;}
    if(!e.queue&&s.tick%10===0&&u.lastSeen!==e.cell) {
      const ids=s.units.filter(v=>v.side===u.side&&v.follow===e.id).map(v=>v.id);
      group(s,u.side,{kind:'engage',ids,target:e.id});
    }
  }
}
function dispatch(s,sound) {
  const powered=[false,false];
  for(const stop of s.stops) {
    const owner=stop.owner;
    stop.contested=false;stop.owner=-1;
    for(const u of s.units) {
      if(!UNITS[u.kind].damage||d2(stop.cell,u.cell)>6)continue;
      if(stop.owner>=0&&stop.owner!==u.side){stop.contested=true;stop.owner=-1;break;}
      stop.owner=u.side;
    }
    if(stop.owner!==owner){stop.charge=0;if(stop.owner===0)sound('capture');}
    const f=s.sides[stop.owner];
    if(!f)continue;
    const depot=s.buildings.some(b=>b.kind==='depot'&&active(b)&&b.side===stop.owner&&d2(b.cell,stop.cell)<=25);
    if(depot)powered[stop.owner]=true;
    if(s.mission==='rail') {
      stop.charge=Math.min(TRAIN,stop.charge+(depot?2:1));
      if(stop.charge>=TRAIN&&f.steel>=10) {
        stop.charge=0;pay(f,10);f.trains++;
        effect(s,'train',stop.cell,stop.owner);
        if(!stop.owner)sound('order');
      }
    }
  }
  // Credit time under load, once per side even if it holds several stops.
  for(let side=0;side<2;side++)if(powered[side]) {
    const f=s.sides[side];
    f.stationTicks++;
    f.seconds=Math.floor(f.stationTicks/RATE);
  }
}
export const score=(s,side)=>s.mission==='siege'?home(s,side)?.hp??0:
  s.sides[side][{forge:'forged',rail:'trains',outpost:'seconds'}[s.mission]];
function settle(s) {
  const lost=!home(s,0), won=!home(s,1);
  let result=lost||won?(lost?1:0):null;
  if(result===null&&s.mission!=='siege') {
    const met=[0,1].filter(i=>score(s,i)>=s.goal);
    if(met.length===1)result=met[0];
    else if(met.length===2&&score(s,0)!==score(s,1))result=score(s,0)>score(s,1)?0:1;
  }
  if(result===null&&s.tick>=s.limit)result=1;
  if(result===null)return;
  s.phase=result===0?'won':'lost';s.winner=result;
  s.reason=lost||won?'Works shut down':s.tick>=s.limit?'Shift ended':
    s.mission==='rail'?'Timetable complete':s.mission==='forge'?'Contract filled':'Forward base online';
}
export function step(s,sound=silent) {
  if(s.phase!=='playing')return;
  s.tick++;
  s.effects=s.effects.filter(e=>--e.life>0);
  resolve(s,sound);
  if(s.dirty){sight(s);s.dirty=false;}
  contact(s);
  if(!home(s,0)||!home(s,1)){settle(s);return;}
  think(s,1,order);
  for(const b of s.buildings)production(s,b,sound);
  const all=[...s.units,...s.buildings];
  for(const a of all) {
    if(a.cooldown)a.cooldown--;
    const busy=strike(s,a,all,sound);
    if(a.queue) {
      if(active(a)&&['works','depot'].includes(a.kind)&&s.tick%RATE===0)service(s,a.side,a.cell,5,false,sound);
      continue;
    }
    if(['tender','engineer'].includes(a.kind)&&s.tick%RATE===0)service(s,a.side,a.cell,4,true,sound);
    if(busy&&a.next===null)continue;
    if(a.order==='haul')haul(s,a,sound);
    if(a.order==='patrol'&&!a.path.length&&a.next===null&&a.origin!==a.destination) {
      const old=a.origin;a.origin=a.destination;
      if(!reroute(s,a,old))a.order='guard';
    }
    move(s,a);
    if(a.order==='move'&&a.next===null&&!a.path.length)a.order='guard';
  }
  dispatch(s,sound);
  if(s.dirty){sight(s);s.dirty=false;}
  contact(s);settle(s);
}
