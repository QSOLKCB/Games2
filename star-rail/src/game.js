// SPDX-License-Identifier: Apache-2.0
import {MISSIONS, track} from './missions.js';

export const HZ = 30;
export const FORK = 120, JUMP = 48;
export const gates = [{x:246, y:260}, {x:714, y:260}];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round = n => Math.round(n) || 0;
// Integer triangle wave. Presentation can interpolate, collision doesn't.
const sweep = (t, p) => Math.abs((t % (4*p)) - 2*p) - p;
const near = (a, b, r) => (a.x-b.x)**2 + (a.y-b.y)**2 <= r*r;
const hulls = {
  D:['drone', 25, 2, 100], F:['fighter', 39, 4, 160],
  T:['turret', 37, 5, 210], C:['capital', 87, 12, 500],
  '*':['pod', 22, 1, 400], B:['boss', 144, 1, 1500]
};
const lanes = [[0],[-1,1],[-1,1,0],[-2,2,-1,1],[-2,2,-1,1,0]];
export function newRun(stage=0) {
  if (!Number.isInteger(stage) || !MISSIONS[stage]) throw RangeError('Unknown sortie');
  return {
    stage, phase:'playing', tick:0, distance:0, leg:0, elapsed:0, wave:0,
    turn:0, fork:0, route:0, jump:0, finale:0, serial:0, kills:0, pods:0, score:0,
    rank:1, hp:100, energy:1000, guard:0, wait:0, vent:0, damage:0,
    reload:0, streak:0, aim:{x:480,y:270}, ships:[], incoming:[], effects:[],
    reason:'', cues:[]
  };
}

// The same perspective transform drives the rail, silhouettes and hit tests.
// The ship leans into a selected fork and the sight shifts the vanishing point.
export function camera(s) {
  const a = sweep(s.tick + 73*s.stage, 110);
  const b = sweep(s.tick + 51*s.stage, 65);
  const yaw = round(a*0.42 + s.turn + (s.aim.x-480)/16);
  return {x:480+yaw, y:255+round(b/3 + (s.aim.y-270)/22), yaw};
}

export function project(cam, x, y, z) {
  return {x:round(cam.x + (620*x-cam.yaw*165)/z), y:round(cam.y + 620*y/z)};
}

function position(s, e, cam) {
  const t = e.age, lane = e.lane, side = Math.sign(lane) || (e.id%2 ? 1 : -1);
  const wide = e.kind==='capital';
  if (e.kind==='boss') {
    e.z = 690 + Math.max(0, 50-t)*17 + sweep(t, 52);
    e.wx = round(sweep(t+64,85)*(e.part+2)*0.65);
    e.wy = sweep(t+13,39);
  } else {
    // The hardpoints are stationary along the rail. Interceptors peel
    // off toward either edge after their firing run, capitals keep pace.
    const pace = wide ? 6 : 10;
    e.z = Math.max(140, 1580 + e.delay - t*pace);
    e.wx = lane*(e.span>3 ? 141 : 211);
    e.wy = e.level;
    if (e.kind==='turret') {
      e.wx = side * (295 - (e.slot%3)*68);
      e.wy = 102 - (e.slot%3)*77;
    } else if (!wide && e.kind!=='pod') {
      const dive = e.kind==='fighter';
      e.wx += side * (sweep(t+e.id*11,44)*(dive ? 3 : 1) + Math.max(0,t-111)*9);
      e.wy += sweep(t+e.slot*37,40)*(dive ? 2 : 1);
    } else if (wide) e.wx += sweep(t,60);
  }
  const pos = project(cam,e.wx,e.wy,e.z);
  e.x = pos.x;
  e.y = pos.y;
  e.r = round(e.size * 620/e.z);
  e.weakX = e.x;
  e.weakY = e.y;
  if (e.kind==='boss') {
    const offset = e.part===2 ? 0 : e.part ? 0.45 : -0.45;
    e.weakX += round(offset*e.r);
    if (s.stage===8 && e.part<2) e.weakY += round(offset*e.r*0.55);
    if (s.stage===5 && e.part<2) e.weakY += round(e.r*sweep(t,45)/135);
  }
}

function spawn(s, line) {
  for (const [i, key] of [...line].entries()) {
    if (s.ships.length>=18) break;
    const [kind,size,base,points] = hulls[key];
    const hp = key==='B' ? 38 + s.stage*4 : base + (s.stage>=6 && key!=='*' ? 1 : 0);
    const e = {kind, size, hp, max:hp, points, id:++s.serial,
      age:0, slot:i, span:line.length, lane:lanes[line.length-1][i]*(s.wave%2 ? 1 : -1),
      level:((i*2+s.wave+s.stage)%5-2)*57, delay:i*66,
      flash:0, part:0, lock:key==='B' ? 46 : 0, fire:key==='B' ? 72 : 69+i*9};
    position(s,e,camera(s));
    s.ships.push(e);
  }
}

export function target(e) {
  // Sight capture includes a small aim tolerance, even at the horizon.
  return {x:e.weakX, y:e.weakY, r:e.kind==='boss' ? 38 : Math.max(27,round(e.r*0.84)+12)};
}
export const visible = e => e.x>=5 && e.x<=955 && e.y>=8 && e.y<=532;
export function lockOn(s) {
  let shot, closest=Infinity;
  for (const e of s.ships) {
    const p=target(e);
    if (e.hp>0 && !e.lock && visible(e) && e.z<closest && near(s.aim,p,p.r)) {
      closest=e.z;
      shot=e;
    }
  }
  return shot;
}

function effect(s, type, x, y, life, size=1) {
  if (s.effects.length===40) s.effects.shift();
  s.effects.push({type,x,y,life,size,start:s.tick});
}
function upgrade(s) {
  if (s.rank<(s.route===1 ? 4 : 3)) {
    s.rank++;
    s.cues.push('upgrade');
    effect(s,'upgrade',480,375,39,s.rank);
  } else s.score+=250;
}

function fire(s) {
  const hit=lockOn(s);
  const {x,y}=s.aim;
  s.reload=5;
  s.energy-=39;
  s.cues.push('fire');
  effect(s,'beam',x,y,4,s.rank);
  if (s.fork) {
    const gate = gates.findIndex(p=>near(s.aim,p,85));
    if (gate!==-1) {
      s.route=gate===0 ? -1 : 1;
      s.fork=1;
    }
  }
  if (!hit) {
    s.streak=0;
    return;
  }
  s.energy=Math.min(1000,s.energy+18);
  hit.flash=3;
  hit.hp-=s.rank;
  if (hit.hp>0) {
    s.cues.push('hit');
    effect(s,'hit',x,y,7);
    return;
  }
  s.cues.push('burst');
  effect(s,'burst',hit.weakX,hit.weakY,17,Math.min(95,hit.r+15));
  if (hit.kind==='boss' && hit.part<2) {
    hit.part++;
    s.energy=1000;
    if (s.pods===3) s.hp=Math.min(100,s.hp+15);
    hit.lock=38;
    hit.hp=hit.max;
    hit.fire=hit.age+55;
    s.score+=600;
    spawn(s,hit.part===1 ? 'DD' : 'FF');
    return;
  }
  if (hit.kind==='pod') {
    s.pods++;
    s.hp=Math.min(100,s.hp+12);
    s.energy=1000;
    effect(s,'rescue',x,y,35);
  } else if (hit.kind==='boss') {
    s.finale=1;
  } else {
    s.kills++;
    if (s.kills===6 || s.kills===16) upgrade(s);
  }
  s.streak=Math.min(8,s.streak+1);
  s.score+=hit.points+15*(s.streak-1);
}

function volley(s,e) {
  const boss=e.kind==='boss', heavy=e.kind==='capital';
  const count=boss ? 1+e.part : heavy ? 2 : 1;
  for (let i=0;i<count && s.incoming.length<24;i++) {
    const flight=(boss ? 32 : 39) + i*(s.stage===9 ? 11 : 7);
    s.incoming.push({x:e.x,y:e.y,left:flight,flight,damage:boss ? 12 : heavy ? 10 : 8});
  }
  e.fire+=boss ? [57,49,43][e.part] - Math.floor(s.stage/2) : heavy ? 53 : 90;
}

function advanceFleet(s) {
  const cam=camera(s);
  for (const e of s.ships) {
    e.age++;
    if (e.flash) e.flash--;
    if (e.lock) e.lock--;
    position(s,e,cam);
    if (e.kind!=='boss' && e.z<=150) e.hp=0;
  }
}

function strikes(s) {
  for (const e of s.ships) {
    if (e.hp>0 && e.kind!=='pod' && e.age>=e.fire && visible(e)) volley(s,e);
  }
  for (const bolt of s.incoming) {
    if (--bolt.left>0) continue;
    if (s.guard) {
      s.score+=40;
      effect(s,'parry',480,380,12);
    } else if (!s.damage) {
      s.hp=Math.max(0,s.hp-bolt.damage);
      s.damage=17;
      s.streak=0;
      s.cues.push('damage');
    }
  }
  s.incoming=s.incoming.filter(b=>b.left>0);
  s.ships=s.ships.filter(e=>e.hp>0);
}

function finish(s,reason) {
  s.reason=reason;
  s.phase=reason ? 'lost' : 'won';
  if (!reason) s.score+=s.hp*10+(s.pods===3 ? 1500 : 0);
  s.cues.push(s.phase);
}

function progress(s) {
  const m=MISSIONS[s.stage], leg=track(s);
  if (s.finale) {
    if (--s.finale===0) {
      const survived=s.ships.some(e=>e.kind==='boss');
      if (survived) return finish(s,'The command ship escaped');
      s.jump=JUMP;
      s.incoming=[];
      s.ships=[];
    }
    return;
  }
  if (s.fork) {
    if (--s.fork===0) {
      if (!s.route) s.route=-1;
      if (s.route===1) {
        upgrade(s);
        s.score+=750;
      } else {
        s.hp=Math.min(100,s.hp+32);
        s.energy=1000;
      }
      s.jump=JUMP;
      s.cues.push('gate');
    }
    return;
  }
  if (s.elapsed===s.wave*m.period && s.wave<leg.waves.length) spawn(s,leg.waves[s.wave++]);
  s.elapsed++;
  if (s.wave!==leg.waves.length || s.ships.length || s.incoming.length) return;
  if (s.leg===0) {
    s.fork=FORK;
    s.cues.push('gate');
  } else if (s.leg===1) {
    s.jump=JUMP;
    s.cues.push('gate');
  } else if (s.kills<m.goal) {
    finish(s,'Lane blocked · '+s.kills+' of '+m.goal+' hostiles down');
  } else if (m.boss) {
    s.finale=HZ*(35+s.stage);
    s.energy=1000;
    spawn(s,'B');
    s.cues.push('boss');
  } else s.jump=JUMP;
}

export function step(s, command={}) {
  if (s.phase!=='playing') return;
  if (!command || typeof command!=='object' || Array.isArray(command)) throw TypeError('Invalid command');
  const {x=s.aim.x,y=s.aim.y,fire:firing=false,guard=false}=command;
  if (!Number.isFinite(x)||!Number.isFinite(y)||typeof firing!=='boolean'||typeof guard!=='boolean')
    throw TypeError('Invalid flight controls');
  s.aim={x:clamp(round(x),10,950),y:clamp(round(y),10,530)};
  s.cues=[];
  s.tick++;
  s.distance+=s.jump ? 27 : (s.finale ? 4 : 10);
  s.effects=s.effects.filter(p=>s.tick-p.start<p.life);
  for (const key of ['damage','guard','wait','reload','vent']) if (s[key]) s[key]--;
  s.energy=Math.min(1000,s.energy+(s.reload || firing ? 3 : 10));
  if (s.jump) {
    s.turn=s.leg===0 ? round(s.route*95*(JUMP-s.jump)/JUMP) : 0;
    if (--s.jump===0) {
      if (s.leg===2) return finish(s,'');
      s.leg++;
      s.elapsed=s.wave=0;
    }
    return;
  }
  s.turn-=Math.sign(s.turn)*Math.min(2,Math.abs(s.turn));
  if (guard && !s.wait && s.energy>=200) {
    s.guard=29;
    s.wait=78;
    s.energy-=200;
    s.cues.push('shield');
  }
  advanceFleet(s);
  if (firing && !s.reload && !s.vent) {
    if (s.energy>=39) fire(s);
    else s.vent=48;
  }
  strikes(s);
  if (s.hp<=0) finish(s,'Shields depleted');
  else progress(s);
}
