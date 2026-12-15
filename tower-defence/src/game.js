// SPDX-License-Identifier: Apache-2.0
import {MAPS, WIDTH} from './maps.js';
import {field, canReach} from './routes.js';

export const RATE = 30, TILE = 256;
export const CAPS = {towers:48, enemies:96, wave:160, shots:144, effects:96};
export const PRIORITIES = ['First', 'Strong', 'Near', 'Weak', 'Air'];
export const TOWERS = {
  pulse:  {name:'Pulse',  cost:55,  range:2.75, delay:12, hit:9,  color:'#ffbb45', tip:'Rapid fire · ground & air'},
  arc:    {name:'Arc',    cost:95,  range:2.5,  delay:25, hit:18, color:'#70efac', tip:'Chains to 3 · ignores armor'},
  frost:  {name:'Frost',  cost:75,  range:2.4,  delay:27, hit:7,  color:'#6befff', tip:'Chills clusters · ground & air'},
  mortar: {name:'Mortar', cost:110, range:3.9,  delay:42, hit:44, color:'#ff7351', tip:'Ground blast · 1.5 tile blind spot'},
  flak:   {name:'Flak',   cost:70,  range:4.3,  delay:15, hit:27, color:'#b497ff', tip:'Burst damage · air only'},
  prism:  {name:'Prism',  cost:125, range:3.15, delay:10, hit:10, color:'#ff83ca', tip:'Ramps up to triple · pierces armor'},
};
export const FLEET = {
  scout:  {hp:42,  speed:10, bounty:4, damage:9},
  swarm:  {hp:25,  speed:15, bounty:3, damage:6},
  armor:  {hp:104, speed:7,  bounty:6, damage:16},
  wing:   {hp:38,  speed:16, bounty:5, damage:10},
  medic:  {hp:74,  speed:9,  bounty:6, damage:12},
  jammer: {hp:88,  speed:10, bounty:7, damage:14},
  boss:   {hp:670, speed:6,  bounty:35,damage:55},
};
const strength = {calm:75, normal:100, storm:120};
export const cx = i => (i % WIDTH) * TILE + TILE / 2;
export const cy = i => Math.floor(i / WIDTH) * TILE + TILE / 2;
const distance = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
const nearby = (a,b,n) => distance(a,b) <= (TILE*n)**2;
export const refund = t => Math.floor(t.spent * 0.7);
export const upgradeCost = t => Math.ceil(TOWERS[t.kind].cost * (t.level === 1 ? 0.8 : 1.35));
export const bossWave = (s, n) => n % 5 === 0 || (s.mode === 'campaign' && n === MAPS[s.stage].waves);
export const blackout = s => MAPS[s.stage].biome === 'dusk' && s.elapsed % 180 >= 120;
export function range(s,t) {
  const dust = MAPS[s.stage].biome === 'mesa' && (s.wave + Number(s.planning)) % 2 === 0;
  return (TOWERS[t.kind].range + (t.level - 1)*0.28) * (dust && t.kind !== 'flak' ? 0.85 : 1);
}

export function createGame(stage=0, difficulty='normal', mode='campaign') {
  const map = MAPS[stage];
  if (!Number.isInteger(stage) || !map || typeof difficulty !== 'string' ||
      !Object.hasOwn(strength,difficulty) || !['campaign','endless'].includes(mode))
    throw RangeError('Invalid campaign settings');
  const money = 245 + stage*16 + (difficulty === 'calm' ? 60 : 0);
  const route = field(map,[]);
  if (!route) throw Error('Disconnected island');
  return {stage, difficulty, mode, phase:'playing', planning:true, tick:0, elapsed:0,
    wave:0, queue:[], interval:0, sent:0, money, hp:100, kills:0, leaks:0, serial:0,
    funds:{initial:money, earned:0, spent:0, refunded:0},
    route, towers:[], enemies:[], shots:[], effects:[]};
}

// Preview and dispatch use the same validation. No trial placement touches state.
export function placement(s, cell, kind) {
  const map = MAPS[s.stage];
  if (!Number.isInteger(cell) || cell < 0 || cell >= map.tiles.length ||
      typeof kind !== 'string' || !Object.hasOwn(TOWERS,kind)) return {error:'Unknown tile or tower'};
  if (s.phase !== 'playing') return {error:'Defence inactive'};
  if (!'.+'.includes(map.tiles[cell]) || s.towers.some(t => t.cell === cell)) return {error:'Choose open ground'};
  if (s.towers.length >= CAPS.towers) return {error:'Tower limit reached'};
  if (s.money < TOWERS[kind].cost) return {error:'Need more brass'};
  const route = field(map,[...s.towers,{cell}]);
  if (!canReach(route,s.enemies)) return {error:'Leave a route open for every raider'};
  return {route};
}

export function convoy(s, n = s.wave + 1) {
  const count = Math.min(CAPS.wave, 8 + 2*n + s.stage);
  const list = [];
  for (let i=0; i<count; i++) {
    const j = i + s.stage;
    let kind = 'scout';
    if (n >= 2 && j % 4 === 1) kind = 'swarm';
    if (n + s.stage >= 3 && j % 6 === 3) kind = 'armor';
    if (n >= 3 && j % 5 === 0) kind = 'wing';
    if (n + s.stage >= 6 && j % 10 === 7) kind = 'medic';
    if (n + s.stage >= 8 && j % 12 === 6) kind = 'jammer';
    if (s.stage % 3 === 2 && n % 3 === 0 && i % 3 === 2) kind = 'wing';
    if (s.stage % 3 === 1 && n % 3 === 1 && i % 5 === 4) kind = 'armor';
    if (bossWave(s,n) && i === count-3) kind = 'boss';
    list.push(kind);
  }
  return list;
}

export function order(s, command) {
  if (!command || typeof command !== 'object' || Array.isArray(command)) return false;
  const {kind,cell,tower} = command;
  if (kind === 'resume' && s.phase === 'paused') { s.phase = 'playing'; return true; }
  if (s.phase !== 'playing') return false;
  if (kind === 'pause') { s.phase = 'paused'; return true; }
  if (kind === 'wave') {
    if (!s.planning) return false;
    s.queue = convoy(s);
    s.wave++;
    s.interval = Math.max(6, 22 - s.wave - Math.floor(s.stage/2));
    s.sent = s.elapsed = 0;
    s.planning = false;
    return true;
  }
  if (kind === 'build') {
    const {route} = placement(s,cell,tower);
    if (!route) return false;
    const cost = TOWERS[tower].cost;
    s.towers.push({cell, kind:tower, x:cx(cell), y:cy(cell), level:1, spent:cost,
      priority:0, cooldown:0, lock:0, charge:0, angle:-Math.PI/2, fired:-15, jammed:false});
    s.route = route;
    s.funds.spent += cost;
    s.money -= cost;
    return true;
  }
  const t = s.towers.find(item => item.cell === cell);
  if (!t) return false;
  if (kind === 'priority') {
    t.priority = (t.priority + 1) % PRIORITIES.length;
  } else if (kind === 'sell') {
    const towers = s.towers.filter(item => item !== t);
    const route = field(MAPS[s.stage],towers);
    if (!canReach(route,s.enemies)) return false;
    s.towers = towers;
    s.route = route;
    s.funds.refunded += refund(t);
    s.money += refund(t);
  } else if (kind === 'upgrade') {
    const cost = upgradeCost(t);
    if (t.level >= 3 || s.money < cost) return false;
    t.spent += cost;
    t.level++;
    s.funds.spent += cost;
    s.money -= cost;
  } else return false;
  return true;
}

function spawn(s, map, kind) {
  const data = FLEET[kind];
  const cell = kind === 'wing' ? map.air : map.starts[(s.sent + s.wave) % map.starts.length];
  const scale = 100 + s.stage*7 + (s.wave-1)*(14 + s.stage) + Math.max(0,s.wave-10)**2;
  const hp = Math.ceil(data.hp * scale * strength[s.difficulty] / 10000);
  s.enemies.push({kind, id:++s.serial, hp, max:hp, cell, next:s.route.next[cell], along:0,
    x:cx(cell), y:cy(cell), angle:0, hit:0, chill:0, remaining:0});
  s.sent++;
}

function beside(map,i,tile) {
  return map.tiles[i-WIDTH] === tile || map.tiles[i+WIDTH] === tile ||
    (i%WIDTH > 0 && map.tiles[i-1] === tile) || (i%WIDTH < WIDTH-1 && map.tiles[i+1] === tile);
}
function move(s, map, e) {
  let speed = FLEET[e.kind].speed;
  if (e.chill > 0) { speed *= e.kind === 'boss' ? 0.8 : 0.55; e.chill--; }
  if (e.hit > 0) e.hit--;
  if (e.kind === 'wing') {
    const dx = cx(map.goal)-cx(map.air), dy = cy(map.goal)-cy(map.air);
    const length = Math.round(Math.hypot(dx,dy));
    e.along += Math.round(speed * (map.biome === 'alpine' ? 1.3 : 1));
    e.remaining = length - e.along;
    e.angle = Math.atan2(dy,dx);
    e.x = cx(map.air) + Math.round(dx*e.along/length);
    e.y = cy(map.air) + Math.round(dy*e.along/length);
    return e.remaining <= 0;
  }
  if (map.biome === 'lagoon' && beside(map,e.cell,'~')) speed *= 1.25;
  if (map.biome === 'glade' && s.tick % 15 === 0 && beside(map,e.cell,'T'))
    e.hp = Math.min(e.max,e.hp + Math.ceil(e.max*0.025));
  e.along += Math.round(speed);
  if (e.along >= TILE) {
    e.along -= TILE;
    e.cell = e.next;
    if (e.cell === map.goal) return true;
    e.next = s.route.next[e.cell];
  }
  const dx = cx(e.next)-cx(e.cell), dy = cy(e.next)-cy(e.cell);
  e.x = cx(e.cell) + dx*e.along/TILE;
  e.y = cy(e.cell) + dy*e.along/TILE;
  e.angle = Math.atan2(dy,dx);
  e.remaining = (s.route.dist[e.next]+1)*TILE - e.along;
  return false;
}

function rank(t,e,d) {
  switch (PRIORITIES[t.priority]) {
    case 'Strong': return -e.hp;
    case 'Near': return d;
    case 'Weak': return e.hp;
    case 'Air': return e.remaining + (e.kind === 'wing' ? 0 : 200*TILE);
    default: return e.remaining;
  }
}
function fire(s, t, jammers, sound) {
  t.jammed = jammers.some(j => nearby(j,t,2));
  if (t.cooldown > 0) {
    const relay = MAPS[s.stage].tiles[t.cell] === '+';
    t.cooldown -= (t.jammed || (!relay && blackout(s))) ? 2 : relay ? 5 : 4;
    if (t.cooldown > 0) return;
  }
  if (s.shots.length === CAPS.shots) return;
  let best = Infinity, target = null;
  const radius = (range(s,t)*TILE)**2;
  for (const e of s.enemies) {
    if ((t.kind === 'flak' && e.kind !== 'wing') || (t.kind === 'mortar' && e.kind === 'wing')) continue;
    const d = distance(t,e);
    if (d > radius || (t.kind === 'mortar' && d < (1.5*TILE)**2)) continue;
    const score = rank(t,e,d);
    if (score < best) { best = score; target = e; }
  }
  if (!target) { t.charge = t.lock = 0; return; }
  const spec = TOWERS[t.kind];
  t.charge = t.kind === 'prism' && t.lock === target.id ? Math.min(4,t.charge+1) : 0;
  t.lock = target.id;
  t.angle = Math.atan2(target.y-t.y,target.x-t.x);
  t.cooldown = spec.delay * 4;
  t.fired = s.tick;
  const duration = t.kind === 'mortar' ? 11 : ['arc','prism'].includes(t.kind) ? 1 : 4;
  s.shots.push({kind:t.kind, id:target.id, x:t.x, y:t.y, tx:target.x, ty:target.y,
    power:Math.round(spec.hit * [0,1,1.85,3.35][t.level] * (1+t.charge/2)), life:duration, duration});
  sound(t.kind === 'frost' ? 'freeze' : t.kind === 'mortar' ? 'blast' : 'fire');
}

function effect(s,kind,x,y,tx=x,ty=y) {
  if (s.effects.length < CAPS.effects) s.effects.push({kind,x,y,tx,ty,life:9});
}
function damage(e, shot) {
  const armor = e.kind === 'armor' && !['prism','arc'].includes(shot.kind);
  e.hp -= Math.max(1, Math.round(shot.power * (armor ? 0.5 : 1)));
  if (shot.kind === 'frost') e.chill = 45;
  e.hit = 4;
}
function impact(s,shot,target) {
  const {kind,x,y,tx,ty} = shot;
  if (kind === 'arc' || kind === 'prism') effect(s,kind,x,y,tx,ty);
  else effect(s,kind,tx,ty);
  if (kind === 'arc') {
    if (!target) return;
    const chain = [target];
    damage(target,shot);
    for (let i=1; i<3; i++) {
      const next = s.enemies.find(e => e.hp>0 && !chain.includes(e) && nearby(e,target,1.8));
      if (!next) break;
      effect(s,kind,target.x,target.y,next.x,next.y);
      damage(next,shot);
      chain.push(next);
      target = next;
    }
  } else if (kind === 'pulse' || kind === 'prism') {
    if (target) damage(target,shot);
  } else {
    for (const e of s.enemies) {
      if ((kind === 'mortar' && e.kind === 'wing') || (kind === 'flak' && e.kind !== 'wing')) continue;
      if (nearby(e,{x:tx,y:ty},kind === 'mortar' ? 1.3 : 1)) damage(e,shot);
    }
  }
}

function earn(s,amount) {
  s.money += amount;
  s.funds.earned += amount;
}
const quiet = () => {};
export function step(s,sound=quiet) {
  if (s.phase !== 'playing' || s.planning) return;
  const map = MAPS[s.stage];
  s.tick++;
  if (s.elapsed % s.interval === 0 && s.sent < s.queue.length && s.enemies.length < CAPS.enemies)
    spawn(s,map,s.queue[s.sent]);
  s.elapsed++;
  s.effects = s.effects.filter(f => --f.life > 0);
  s.enemies = s.enemies.filter(e => {
    if (!move(s,map,e)) return true;
    s.hp = Math.max(0,s.hp-FLEET[e.kind].damage);
    s.leaks++;
    effect(s,'leak',cx(map.goal),cy(map.goal));
    sound('leak');
    return false;
  });
  if (s.hp === 0) {
    s.phase = 'lost';
    return;
  }
  if (s.tick % 30 === 0) {
    for (const healer of s.enemies) {
      if (healer.kind !== 'medic') continue;
      effect(s,'heal',healer.x,healer.y);
      for (const e of s.enemies)
        if (nearby(e,healer,1.8)) e.hp = Math.min(e.max,e.hp+Math.ceil(e.max*0.07));
    }
  }
  s.shots = s.shots.filter(shot => {
    const target = s.enemies.find(e => e.id === shot.id && e.hp > 0);
    if (target) { shot.tx = target.x; shot.ty = target.y; }
    if (--shot.life > 0) return true;
    impact(s,shot,target);
    return false;
  });
  s.enemies = s.enemies.filter(e => {
    if (e.hp > 0) return true;
    earn(s,FLEET[e.kind].bounty);
    s.kills++;
    effect(s,'down',e.x,e.y);
    sound('down');
    return false;
  });
  const jammers = s.enemies.filter(e => e.kind === 'jammer');
  for (const t of s.towers) fire(s,t,jammers,sound);
  if (!s.enemies.length && s.sent === s.queue.length) {
    earn(s,30+s.wave*2);
    s.shots = [];
    s.effects = [];
    for (const t of s.towers) { t.cooldown = t.lock = t.charge = 0; t.fired = -15; }
    if (s.mode === 'campaign' && s.wave === map.waves) s.phase = 'won';
    else { s.planning = true; sound('wave'); }
  }
}
