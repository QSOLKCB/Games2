// SPDX-License-Identifier: Apache-2.0
import {NavigationGrid,findPath,formationSlots} from '../vendor/vanillajs/modules/navigation/index.js';
import {W,H,N,MAPS,at,X,Y,cells,around,valid,dist,hearth,flip} from './maps.js';
import {RATE,FRAMES,KITS,MODS,BASES,BLUEPRINTS,POLICIES,LIMITS,LINK,VENT_COST,vector,validDesign,price,refitCost} from './rules.js';
import {think} from './ai.js';

const xy=i=>[X(i),Y(i)];
const index=([x,y])=>at(x,y);
const adjacent=cells.map(around);
const grids=new WeakMap();
export const mapOf=s=>MAPS[s.stage];
export const owned=(s,i)=>s.units.filter(u=>u.side===i);
export const baseAt=(s,c)=>s.bases.find(b=>b.cell===c);
export const keep=(s,i)=>baseAt(s,hearth(i));
export const online=b=>b && b.linked && !b.building && b.hp>0;
export const open=(s,c)=>valid(c)&&!'#~'.includes(mapOf(s).tiles[c])&&!baseAt(s,c);
export const squad=(s,i)=>owned(s,i).filter(u=>s.teams[i].ids.includes(u.id));
export const population=(s,i)=>owned(s,i).length+s.bases.reduce((n,b)=>n+(b.side===i?b.queue.length:0),0);
export const activeBells=s=>{
  const m=mapOf(s);
  return m.mode==='round'?[m.pads[Math.floor(s.beat/2)%m.pads.length]]:m.pads;
};
export const tide=s=>[5,8,11,13,10,7][s.beat%6];
export const ringing=s=>s.period-s.tick%s.period;
export const protectedKeep=(s,i)=>mapOf(s).mode==='breach'&&s.teams[1-i].notes<mapOf(s).goal;
export function control(s,c) {
  let n=0;
  for(const u of s.units)if(u.hp>0&&!u.lock&&dist(c,u.cell)<=2)n+=u.side?1:-1;
  return n===0?-1:n>0?1:0;
}
function grid(s) {
  let cached=grids.get(s);
  if(!cached || cached.version!==s.version){
    const board=new NavigationGrid({width:W,height:H,blocked:cells.filter(c=>!open(s,c)).map(xy)});
    cached={version:s.version,board};grids.set(s,cached);
  }
  return cached.board;
}
export function route(s,a,b) {
  if(!valid(a)||!valid(b))return null;
  const r=findPath(grid(s),xy(a),xy(b),{maxExpanded:N});
  return r.status==='found'?r.path.slice(1).map(index):null;
}

// The construction network is rebuilt from each Keep. An unpowered site
// retains its paid work, but cannot project range or run its systems.
export function links(s) {
  for(const b of s.bases)b.linked=b.kind==='keep'&&b.hp>0;
  for(const root of s.bases.filter(b=>b.linked)){
    const queue=[root];
    for(const parent of queue)for(const b of s.bases)
      if(b.side===parent.side&&!b.linked&&b.hp>0&&dist(parent.cell,b.cell)<=LINK**2){
        b.linked=true;
        if(!b.building)queue.push(b);
      }
  }
}
export function inReach(s,i,c) {
  return s.bases.some(b=>b.side===i&&online(b)&&dist(b.cell,c)<=LINK**2);
}
export function canPlace(s,i,kind,c) {
  if(!valid(c)||!s.teams[i]||typeof kind!=='string'||!Object.hasOwn(BASES,kind)||kind==='keep')return false;
  if(!open(s,c)||!inReach(s,i,c)||s.teams[i].glass<BASES[kind].cost||
     s.bases.filter(b=>b.side===i).length>=LIMITS.bases)return false;
  if(mapOf(s).tiles[c] !== (kind==='tap'?'*':'.'))return false;
  if(s.units.some(u=>u.cell===c||u.path[0]===c||u.dest===c))return false;
  // A blocked articulation or even one sealed production dock is illegal.
  const floor=cells.filter(j=>j!==c&&open(s,j));
  const free=new Set(floor);
  if(!adjacent[c].some(x=>free.has(x))||s.bases.some(b=>!adjacent[b.cell].some(x=>free.has(x))))return false;
  const queue=[floor[0]];
  free.delete(floor[0]);
  for(const pos of queue)for(const x of adjacent[pos])if(free.delete(x))queue.push(x);
  return free.size===0;
}
function addBase(s,side,kind,cell,complete=false) {
  const data=BASES[kind];
  const b={side,kind,cell,id:s.next++,hp:data.hp,max:data.hp,building:complete?0:data.work,
    linked:false,queue:[],cool:0};
  s.bases.push(b);s.version++;links(s);
  return b;
}
function equip(u,[frame,kit,mod]) {
  const stats=FRAMES[frame];
  Object.assign(u,{frame,kit,mod,max:stats.hp,reach:stats.reach+KITS[kit].reach,
    pace:stats.pace-(mod==='jets'?2:0),shield:MODS[mod].shield});
}
function addUnit(s,side,cell,design) {
  const u={id:s.next++,side,cell,heat:0,lock:0,cool:0,dest:cell,path:[],travel:0,
    stance:'march',target:0,version:s.version,facing:side?-1:1};
  equip(u,design);u.hp=u.max;
  s.units.push(u);
}
function team(glass) {
  return {initial:glass,glass,income:0,spent:0,returned:0,vent:0,ids:[],wings:[[],[]],notes:0,kills:0};
}
export function createGame(stage=0,{style,skirmish=false,stock=180}={}) {
  if(!Number.isInteger(stage)||!MAPS[stage])throw RangeError('island');
  if(typeof skirmish!=='boolean'||![120,180,260].includes(stock)||(!skirmish&&(stock!==180||style!==undefined)))
    throw RangeError('opening');
  style??=POLICIES[stage%3];
  if(!POLICIES.includes(style))throw RangeError('rival');
  const s={stage,skirmish,style,stock,phase:'playing',reason:'',tick:0,beat:0,limit:RATE*(155+stage*12),
    period:RATE*MAPS[stage].seconds,next:1,version:0,teams:[team(stock),team(stock)],bases:[],units:[],fx:[]};
  for(let i=0;i<2;i++) {
    const mirror=c=>i?flip(c):c;
    addBase(s,i,'keep',hearth(i),true);
    addUnit(s,i,mirror(at(3,5)),BLUEPRINTS[0]);
    addUnit(s,i,mirror(at(2,4)),BLUEPRINTS[1]);
    if(stage>1||skirmish)addUnit(s,i,mirror(at(2,6)),BLUEPRINTS[2]);
    if(stage>=5)addBase(s,i,'tap',mirror(at(3,8)),true);
    if(stage>=7)addBase(s,i,'prism',mirror(at(4,5)),true);
  }
  return s;
}
function spend(team,cost) {team.glass-=cost;team.spent+=cost;}
function reserved(s,i) {
  return s.bases.reduce((n,b)=>b.side===i?n+b.queue.reduce((m,q)=>m+q.cost,0):n,0);
}
export function factory(s,i,id) {
  return s.bases.find(b=>b.side===i&&b.id===id&&['bay','keep'].includes(b.kind));
}
function checked(s,i,ids) {
  if(!Array.isArray(ids)||!ids.length||ids.length>LIMITS.frames||new Set(ids).size!==ids.length)return null;
  const units=owned(s,i).filter(u=>ids.includes(u.id)&&u.hp>0);
  return units.length===ids.length?units:null;
}
export function order(s,i,a) {
  if(s.phase!=='playing'||(i!==0&&i!==1)||!a||typeof a!=='object'||Object.getPrototypeOf(a)!==Object.prototype)return false;
  if(!Object.hasOwn(a,'kind')||Reflect.ownKeys(a).some(k=>typeof k!=='string'||
     !Object.hasOwn(Object.getOwnPropertyDescriptor(a,k),'value')))return false;
  if(Object.hasOwn(a,'ids')&&!vector(a.ids,LIMITS.frames))return false;
  const t=s.teams[i];
  if(a.kind==='build'){
    if(!canPlace(s,i,a.type,a.cell))return false;
    spend(t,BASES[a.type].cost);
    addBase(s,i,a.type,a.cell);return true;
  }
  if(a.kind==='train'||a.kind==='cancel'){
    const b=factory(s,i,a.id);
    if(!b)return false;
    if(a.kind==='cancel') {
      if(!b.queue.length)return false;
      const q=b.queue.pop();
      const refund=Math.floor(q.cost*q.left/q.work);
      t.glass+=refund;t.returned+=refund;return true;
    }
    if(!online(b)||!validDesign(a.design)||b.queue.length>=LIMITS.queue||
        population(s,i)>=LIMITS.frames||price(a.design)>t.glass)return false;
    const cost=price(a.design),work=FRAMES[a.design[0]].work;
    spend(t,cost);
    b.queue.push({design:[...a.design],left:work,work,cost});return true;
  }
  if(a.kind==='select'&&Array.isArray(a.ids)&&!a.ids.length){t.ids=[];return true;}
  const list=checked(s,i,a.ids);
  if(!list)return false;
  if(a.kind==='select'){t.ids=list.map(u=>u.id);return true;}
  if(a.kind==='assign'&&(a.wing===0||a.wing===1)){t.wings[a.wing]=list.map(u=>u.id);return true;}
  if(a.kind==='refit'){
    if(list.length!==1||!validDesign(a.design)||refitCost(a.design)>t.glass)return false;
    const [u]=list;
    if(u.frame!==a.design[0]||(u.kit===a.design[1]&&u.mod===a.design[2])||
       !s.bases.some(b=>factory(s,i,b.id)&&online(b)&&dist(b.cell,u.cell)<=4))return false;
    spend(t,refitCost(a.design));
    const oldPace=u.pace;
    equip(u,a.design);
    // Preserve the completed fraction without granting an extra tile.
    u.travel=Math.floor(u.travel*u.pace/oldPace);
    u.cool=Math.max(u.cool,RATE);return true;
  }
  if(a.kind==='vent'){
    if(t.vent||t.glass<VENT_COST||!list.some(u=>u.heat||u.lock))return false;
    spend(t,VENT_COST);t.vent=RATE*9;
    for(const u of list){u.heat=0;u.lock=0;}
    return true;
  }
  if(a.kind==='hold'){
    for(const u of list)Object.assign(u,{dest:u.cell,travel:0,path:[],stance:'hold',target:0});
    return true;
  }
  if(!['march','rush'].includes(a.kind)||!valid(a.cell))return false;
  let dest=a.cell, target=0;
  const building=baseAt(s,dest);
  if(building){
    const candidates=adjacent[dest].filter(c=>open(s,c));
    dest=candidates.sort((a,b)=>dist(a,list[0].cell)-dist(b,list[0].cell))[0];
    if(building.side!==i)target=building.id;
  }
  if(!open(s,dest))return false;
  const slots=formationSlots(grid(s),xy(dest),list.length,{maxExpanded:N});
  if(slots.status!=='found')return false;
  const plans=list.map((u,k)=>{
    const to=index(slots.slots[k]),path=route(s,u.cell,to);
    if(!path)return null;
    return {dest:to,path,travel:path.length&&path[0]===u.path[0]?u.travel:0,
      stance:a.kind,target,version:s.version};
  });
  if(plans.some(p=>!p))return false;
  list.forEach((u,k)=>Object.assign(u,plans[k]));
  return true;
}

function effect(s,from,to,kind,side) {
  if(s.fx.length>=LIMITS.fx)s.fx.shift();
  s.fx.push({from,to,kind,side,left:kind==='burst'?6:3});
}
function linkWork(s,cue) {
  for(const t of s.teams)if(t.vent)t.vent--;
  let changed=false;
  for(const b of s.bases){
    if(!b.linked)continue;
    if(b.building){
      if(--b.building===0){changed=true;if(!b.side)cue('ready');}
      continue;
    }
    if(b.cool)b.cool--;
    const [q]=b.queue;
    if(!q)continue;
    q.left-=b.kind==='bay'?2:1;
    if(q.left>0)continue;
    // Reserve a free launch square. If the apron is busy, use the nearest
    // available square in the same connected region instead of stacking.
    const spaces=adjacent[b.cell].filter(c=>open(s,c));
    const blocked=[...new Set(s.units.flatMap(u=>[u.cell,...u.path.slice(0,1)]))];
    const spawn=formationSlots(grid(s),xy(spaces[0]),1,{exclude:blocked.map(xy),maxExpanded:N});
    if(spawn.status!=='found'){q.left=0;continue;}
    b.queue.shift();
    addUnit(s,b.side,index(spawn.slots[0]),q.design);
    if(!b.side)cue('ready');
  }
  if(changed)links(s);
  if(s.tick%RATE===0)for(const [i,t] of s.teams.entries()){
    const taps=s.bases.filter(b=>b.side===i&&b.kind==='tap'&&online(b)).length;
    const amount=Math.min(2+taps*3,LIMITS.glass-reserved(s,i)-t.glass);
    t.glass+=amount;t.income+=amount;
  }
}
function heat(s,u,value,cue) {
  u.heat=Math.min(100,u.heat+value);
  if(u.heat===100&&!u.lock){
    u.lock=22;
    if(!u.side)cue('overheat');
  }
}
function march(s,u) {
  if(u.version!==s.version){
    u.version=s.version;
    const path=route(s,u.cell,u.dest);
    if(!path||path[0]!==u.path[0])u.travel=0;
    if(!path)u.dest=u.cell;
    u.path=path??[];
  }
  if(u.cool)u.cool--;
  if(u.lock)u.lock--;
  const cooling=mapOf(s).tiles[u.cell]===':';
  u.heat=Math.max(0,u.heat-(u.lock?4:1)-(cooling?3:0)-(u.mod==='sink'?1:0));
  if(!u.path.length||u.lock)return;
  const next=u.path[0];
  if(X(next)!==X(u.cell))u.facing=Math.sign(X(next)-X(u.cell));
  if(++u.travel>=u.pace){
    u.travel=0;u.cell=u.path.shift();
  }
}
function targetFor(s,u,repair,range,entities) {
  let best=null,min=Infinity;
  for(const e of entities) {
    if(e===u||repair!==(e.side===u.side)||(repair&&e.hp===e.max))continue;
    if(e.kind==='keep'&&protectedKeep(s,e.side)&&!repair)continue;
    const d=dist(u.cell,e.cell);
    if(d>range**2)continue;
    const rank=repair?e.hp/e.max:e.id===u.target?-1:d+(e.kind?25:0);
    if(rank<min){min=rank;best=e;}
  }
  return best;
}
// Resolve a tick as one exchange, including repairs. No ordering advantage
// for an earlier assembly id when both sides would fall on the same tick.
function exchange(s,cue) {
  const all=s.units.concat(s.bases), hits=new Map();
  for(const u of all){
    if(u.cool||u.lock||(!u.kind&&u.stance==='rush'&&u.path.length))continue;
    if(u.kind&&(!online(u)||!['keep','prism','aegis'].includes(u.kind)))continue;
    const kit=u.kind?(u.kind==='aegis'?'mend':'arc'):u.kit;
    const repair=kit==='mend',spec=KITS[kit];
    const target=targetFor(s,u,repair,u.kind?(u.kind==='keep'?3:4):u.reach,all);
    if(!target)continue;
    const value=u.kind?(repair?14:u.kind==='prism'?26:18):spec.power;
    const delta=hits.get(target)??{damage:0,repair:0};
    if(repair)delta.repair+=value;
    else delta.damage+=value-(FRAMES[target.frame]?.armor??0);
    hits.set(target,delta);
    u.cool=u.kind?11:spec.reload;
    if(!u.kind){
      heat(s,u,spec.heat,cue);
      if(X(target.cell)!==X(u.cell))u.facing=Math.sign(X(target.cell)-X(u.cell));
    }
    effect(s,u.cell,target.cell,kit,u.side);cue(kit);
  }
  let changed=false;
  for(const [e,hit] of hits){
    if(e.shield){
      const used=Math.min(e.shield,hit.damage);
      e.shield-=used;hit.damage-=used;
    }
    e.hp=Math.max(0,Math.min(e.max,e.hp+hit.repair-hit.damage));
    if(e.hp===0){
      s.teams[1-e.side].kills++;
      effect(s,e.cell,e.cell,'burst',e.side);cue('burst');changed=true;
    } else if(!e.side&&e.kind==='keep'&&hit.damage)cue('damage');
  }
  if(!changed)return;
  const ids=new Set(all.filter(e=>e.hp).map(e=>e.id));
  for(const t of s.teams){
    t.ids=t.ids.filter(id=>ids.has(id));
    t.wings=t.wings.map(w=>w.filter(id=>ids.has(id)));
  }
  for(const u of s.units)if(u.target&&!ids.has(u.target))u.target=0;
  s.units=s.units.filter(e=>e.hp);
  if(s.bases.some(b=>!b.hp)){
    s.bases=s.bases.filter(b=>b.hp);
    s.version++;links(s);
  }
}
function ring(s,cue) {
  const m=mapOf(s),points=[0,0];
  for(const c of activeBells(s)){
    const side=control(s,c);
    if(side>=0){
      points[side]++;effect(s,c,c,'capture',side);
    }
  }
  if(points[0])cue('capture');
  for(const [i,t] of s.teams.entries())
    t.notes+=points[i]+(m.mode==='harmony'&&points[i]>=2?1:0);
  if(m.tide)for(const u of s.units)if(Math.abs(X(u.cell)-tide(s))<=1)heat(s,u,55,cue);
  s.beat++;
}
function finish(s) {
  const m=mapOf(s), a=s.teams[0].notes,b=s.teams[1].notes;
  if(!keep(s,0)||!keep(s,1)){
    s.phase=keep(s,0)?'won':'lost';
    s.reason=!keep(s,0)?'Our Keep fell':'The rival Keep fell';
  } else if(m.mode!=='breach'&&Math.max(a,b)>=m.goal&&a!==b){
    s.phase=a>b?'won':'lost';s.reason=a>b?'The island sings':'The rival choir prevailed';
  } else if(s.tick>=s.limit){
    s.phase='lost';s.reason='The cloud tide rose';
  }
}
export function step(s,cue=()=>{}) {
  if(s.phase!=='playing')return false;
  s.tick++;
  s.fx=s.fx.filter(f=>--f.left>0);
  linkWork(s,cue);
  think(s,a=>order(s,1,a));
  for(const u of s.units)march(s,u);
  exchange(s,cue);
  if(s.tick%s.period===0)ring(s,cue);
  finish(s);
  return true;
}
