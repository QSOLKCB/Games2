// SPDX-License-Identifier: Apache-2.0
import {direction2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {sweepContact2D} from '../vendor/vanillajs/modules/combat2d/index.js';
import {ARENAS} from './arenas.js';

export const HZ = 30, U = 16, WIDTH = 960, HEIGHT = 540, COOLDOWN = 105;
const sq = x => x * x;
const distance = (a,b) => sq(a.x - b.x) + sq(a.y - b.y);
const clamp = (n,m) => Math.max(-m, Math.min(n,m));
const round = x => Math.round(x) || 0;
const unit = (x,y,speed) => {
  const length = Math.hypot(x,y) || 1;
  return [round(speed * x / length), round(speed * y / length)];
};
const hulls = {
  dart:   {r:14, hp:4, speed:57, range:150, delay:46, points:100},
  sentry: {r:16, hp:6, speed:35, range:340, delay:56, points:150},
  brute:  {r:21, hp:9, speed:30, range:238, delay:64, points:225},
  ace:    {r:29, hp:60, speed:70, range:230, delay:37, points:1200},
};
const gates = [[806,278],[678,64],[724,478],[60,65],[68,470],[902,64],[902,475],[474,48],[484,490]];
const walls = ARENAS.map(a => a.rocks.map(({x,y,w,h}) =>
  ({minX:x*U, minY:y*U, maxX:(x+w)*U, maxY:(y+h)*U})));

function spawn(s, kind, entry) {
  const p = s.player;
  let best = -1, spot;
  for (let j=0;j<gates.length;j++) {
    const [x,y] = gates[(entry+j) % gates.length];
    const pos = {x:x*U,y:y*U};
    const gap = Math.min(distance(p,pos),...s.enemies.map(e=>distance(e,pos)));
    if (gap > best) { best = gap; spot = pos; }
    if (gap > sq(245*U)) break;
  }
  const {r,hp} = hulls[kind];
  s.enemies.push({...spot, r, hp, maxHp:hp, kind, id:++s.launched, vx:0, vy:0, flash:0,
    angle:Math.atan2(p.y-spot.y,p.x-spot.x), windup:0, reload:18 + 7*(s.launched%4)});
}

export function newRun(stage=0) {
  if (!Number.isInteger(stage) || stage<0 || stage>=ARENAS.length) throw RangeError('Unknown arena');
  const a = ARENAS[stage];
  const s = {stage, tick:0, phase:'playing', score:0, kills:0, shards:0, launched:0,
    target:a.relays.length ? 0 : -1, charge:0, duel:false, chain:0, chainTime:0, nextSpawn:0,
    player:{x:240*U, y:270*U, vx:0, vy:0, r:16, angle:0, thrust:false, guard:0, cooldown:0,
      hull:100, shield:100, flash:0, recharge:0, reload:0},
    shots:[], enemies:[], events:[], pickups:[]};
  for(let i=0;i<a.count;i++) spawn(s, a.fleet[i % a.fleet.length],i);
  return s;
}

function emit(s,kind,body) {
  s.events.push({kind,x:body.x,y:body.y});
}

// Resolve each axis separately. Even a full-speed ship travels under
// seven pixels per step. The narrowest obstacle is 36 pixels thick.
function fly(s,b) {
  const r = b.r*U;
  for (const horizontal of [true,false]) {
    const axis = horizontal ? 'x' : 'y', velocity = horizontal ? 'vx' : 'vy';
    const limit = (horizontal ? WIDTH : HEIGHT)*U-r;
    const delta = b[velocity];
    if (!delta) continue;
    let to = b[axis]+delta;
    b[axis] = Math.max(r,Math.min(limit,to));
    for (const w of walls[s.stage]) {
      if (b.x+r<=w.minX || b.x-r>=w.maxX || b.y+r<=w.minY || b.y-r>=w.maxY) continue;
      b[axis] = horizontal ? (delta>0 ? w.minX-r : w.maxX+r) : (delta>0 ? w.minY-r : w.maxY+r);
    }
    if (b[axis] !== to) {
      b[velocity] = round(-delta*0.68);
      if (b===s.player && Math.abs(delta)>50) emit(s,'spark',b);
    }
  }
}

// Use pixel coordinates for sight lines so even the arena diagonal fits
// the engine's displacement limit. Physical impacts use subpixels below.
function visible(s,b,e) {
  const x=round(b.x/U), y=round(b.y/U);
  const ray={x,y,dx:round(e.x/U)-x,dy:round(e.y/U)-y,radius:4};
  return !ARENAS[s.stage].rocks.some(w=>sweepContact2D(ray,
    {minX:w.x,minY:w.y,maxX:w.x+w.w,maxY:w.y+w.h}));
}

function focus(s,b) {
  let target, nearest=Infinity;
  for (const e of s.enemies) {
    const d=distance(b,e);
    if (e.hp>0 && d<nearest && visible(s,b,e)) { target=e; nearest=d; }
  }
  if (!target) return [1,0];
  const lead=Math.sqrt(nearest)/248;
  return [target.x-b.x+target.vx*lead, target.y-b.y+target.vy*lead];
}

function pulse(s,b,dx,dy,hostile,spread=0) {
  if (s.shots.length>=96) return;
  const speed = hostile ? 86 + s.stage*5 + (b.kind==='ace'?14:0) : 248;
  const [vx,vy]=unit(dx-dy*spread,dy+dx*spread,speed);
  s.shots.push({x:b.x,y:b.y,vx,vy,hostile,reflected:false,r:hostile?6:4,
    life:hostile?144:82,bank:!hostile});
}

function steer(s,input) {
  const p=s.player;
  for(const k of ['guard','cooldown','flash','recharge','reload']) if(p[k]) p[k]--;
  if (!p.recharge && p.shield<100 && !(s.tick%3)) p.shield++;
  if (input.guard && !p.cooldown) {
    p.cooldown=COOLDOWN;
    p.guard=21;
    emit(s,'guard',p);
  }
  p.thrust=Boolean(input.x || input.y) && !input.brake;
  if (p.thrust) {
    const heading = (input.y===0 ? (input.x>0 ? 0 : 8) : (input.y>0 ? 4-2*input.x : 12+2*input.x));
    const [dx,dy] = direction2D(heading);
    p.vx+=round(dx*9/4096);
    p.vy+=round(dy*9/4096);
  }
  if (input.brake) {
    p.vx=Math.trunc(p.vx*0.68)||0;
    p.vy=Math.trunc(p.vy*0.68)||0;
  } else {
    p.vx-=Math.sign(p.vx);
    p.vy-=Math.sign(p.vy);
  }
  if (sq(p.vx)+sq(p.vy)>sq(103)) [p.vx,p.vy]=unit(p.vx,p.vy,103);
  fly(s,p);
  const aim=input.aim;
  const [dx,dy]=aim ? [aim.x*U-p.x,aim.y*U-p.y] : focus(s,p);
  p.angle=Math.atan2(dy,dx);
  if (input.fire && !p.reload) {
    pulse(s,p,dx||(!dy?1:0),dy,false);
    p.reload=6;
    emit(s,'shot',p);
  }
}

function hurt(s,damage) {
  const p=s.player;
  if (p.flash || p.guard) return;
  p.hull=Math.max(0,p.hull-Math.max(0,damage-p.shield));
  p.shield=Math.max(0,p.shield-damage);
  p.flash=10;
  p.recharge=88;
  s.chainTime=0;
  s.chain=0;
  emit(s,'hit',p);
}

function patrol(s,e) {
  const p=s.player, spec=hulls[e.kind];
  const dx=p.x-e.x, dy=p.y-e.y, d=Math.hypot(dx,dy);
  const clear=visible(s,e,p);
  const side=(e.id%2?1:-1) * (Math.floor((s.tick+e.id*30)/105)%2?1:-1);
  const push=clear ? clamp((d/U-spec.range)/66,1) : 1;
  const turn=clear?side*0.72:side*0.48;
  const [vx,vy]=unit(dx*push-dy*turn,dy*push+dx*turn,spec.speed);
  e.vx+=clamp(vx-e.vx,5);
  e.vy+=clamp(vy-e.vy,5);
  fly(s,e);
  if (e.flash) e.flash--;
  if (e.reload) e.reload--;
  if (e.windup) {
    if (!--e.windup) {
      const spread=e.kind==='ace' && e.hp*2<e.maxHp ? 2 : ['brute','ace'].includes(e.kind)?1:0;
      for(let i=-spread;i<=spread;i++) pulse(s,e,e.tx,e.ty,true,i*0.24);
      e.reload=spec.delay-s.stage*2;
    }
  } else {
    e.angle=Math.atan2(dy,dx);
    if (!e.reload && clear && d<650*U) {
      e.tx=dx || (!dy?1:0);
      e.ty=dy;
      e.windup=e.kind==='sentry'?18:11;
    }
  }
  if(distance(p,e)<sq((p.r+e.r)*U)) {
    const [ix,iy]=unit(p.x-e.x || 1,p.y-e.y,93);
    p.vx=ix;
    p.vy=iy;
    e.vx=-ix;
    e.vy=-iy;
    hurt(s,14);
  }
}

function hit(s,e,q) {
  e.hp-=q.reflected?5:1;
  e.flash=3;
  if(e.hp>0) return emit(s,'spark',q);
  s.kills++;
  s.chain=Math.min(5,s.chain+1);
  s.chainTime=105;
  s.score+=hulls[e.kind].points*s.chain;
  emit(s,'blast',e);
  s.nextSpawn=Math.max(s.nextSpawn,s.tick+36);
  const drop=kind=>{
    if(s.pickups.length<32) s.pickups.push({x:e.x,y:e.y,r:10,kind,life:480});
  };
  if (s.shards<ARENAS[s.stage].shards) drop('shard');
  if (s.kills%3===0) drop('cell');
}

function trace(s,q) {
  if (!--q.life) return false;
  const ray={x:q.x,y:q.y,dx:q.vx,dy:q.vy,radius:q.r*U};
  let first, victim, wall;
  function check(box,b) {
    const contact=sweepContact2D(ray,box);
    if (!contact || (first && first.n*contact.d<=contact.n*first.d)) return;
    first=contact;
    victim=b;
    wall=box;
  }
  for(const box of walls[s.stage]) check(box);
  for(const b of q.hostile?[s.player]:s.enemies) {
    if (b.hp<=0) continue;
    const r=(b.guard ? 32 : b.r-2)*U;
    if(Math.abs(b.x-q.x)>r+ray.radius+Math.abs(q.vx) || Math.abs(b.y-q.y)>r+ray.radius+Math.abs(q.vy)) continue;
    check({minX:b.x-r,minY:b.y-r,maxX:b.x+r,maxY:b.y+r},b);
  }
  const time=first ? first.n/first.d : 1;
  q.x+=round(q.vx*time);
  q.y+=round(q.vy*time);
  if(victim===s.player) {
    if (!victim.guard) { hurt(s,19+s.stage); return false; }
    q.reflected=true;
    q.hostile=false;
    q.life=75;
    q.bank=true;
    [q.vx,q.vy]=unit(...focus(s,q),285);
    s.score+=75;
    emit(s,'reflect',q);
    return true;
  }
  if(victim) { hit(s,victim,q); return false; }
  const r=ray.radius;
  const edgeX=q.x<=r || q.x>=WIDTH*U-r, edgeY=q.y<=r || q.y>=HEIGHT*U-r;
  if (wall || edgeX || edgeY) {
    emit(s,'spark',q);
    if (!q.bank) return false;
    q.bank=false;
    const xFace=wall && (q.x===wall.minX-r || q.x===wall.maxX+r);
    if(edgeX || xFace) q.vx=-q.vx;
    if(edgeY || (wall && !xFace)) q.vy=-q.vy;
    q.x=Math.max(r+1,Math.min(WIDTH*U-r-1,q.x+Math.sign(q.vx)));
    q.y=Math.max(r+1,Math.min(HEIGHT*U-r-1,q.y+Math.sign(q.vy)));
  }
  return true;
}

function objectives(s,a) {
  const p=s.player;
  s.pickups=s.pickups.filter(item=>{
    const d=distance(p,item);
    if (d<=sq(38*U)) {
      if (item.kind==='cell') {
        p.hull=Math.min(100,p.hull+24);
        p.shield=Math.min(100,p.shield+32);
      } else s.shards++;
      s.score+=100;
      emit(s,'collect',item);
      return false;
    }
    if(d<sq(105*U) && visible(s,item,p)) {
      const [vx,vy]=unit(p.x-item.x,p.y-item.y,164);
      item.x+=vx;
      item.y+=vy;
    }
    return --item.life>0;
  });
  if (s.target!==-1) {
    const gate=a.relays[s.target];
    if(sq(p.x-gate.x*U)+sq(p.y-gate.y*U)<=sq(gate.r*U)) {
      if(++s.charge===60) {
        s.charge=0;
        if (++s.target===a.relays.length) s.target=-1;
        s.score+=500;
        p.shield=100;
        emit(s,'clear',p);
      }
    } else s.charge=Math.max(0,s.charge-2);
  }
  if(s.target===-1 && s.shards>=a.shards && s.kills>=a.kills) {
    if (!a.ace || (s.duel && !s.enemies.length)) {
      s.phase='won';
      s.score+=p.hull*10+Math.floor((a.seconds*HZ-s.tick)/HZ)*20;
      emit(s,'won',p);
    } else if(!s.duel) {
      s.duel=true;
      s.enemies=[];
      s.shots=[];
      p.shield=100;
      spawn(s,'ace',s.stage);
      emit(s,'clear',p);
    }
  } else if(s.tick>=s.nextSpawn && s.enemies.length<a.count) {
    spawn(s,a.fleet[s.launched%a.fleet.length],s.launched);
    s.nextSpawn=s.tick+28;
  }
}

function checkInput({x,y,fire,guard,brake,aim}) {
  if(![-1,0,1].includes(x) || ![-1,0,1].includes(y) ||
    ![fire,guard,brake].every(b=>typeof b==='boolean') ||
    (aim!==null && (!Number.isInteger(aim.x) || !Number.isInteger(aim.y) ||
      aim.x<0 || aim.x>WIDTH || aim.y<0 || aim.y>HEIGHT))) throw RangeError('Invalid flight input');
}

export const IDLE=Object.freeze({x:0,y:0,fire:false,guard:false,brake:false,aim:null});
export function step(s,input=IDLE) {
  if(s.phase!=='playing') return;
  checkInput(input);
  const a=ARENAS[s.stage];
  s.events=[];
  s.tick++;
  if(s.chainTime && !--s.chainTime) s.chain=0;
  steer(s,input);
  for (const e of s.enemies) patrol(s,e);
  s.shots=s.shots.filter(q=>trace(s,q));
  s.enemies=s.enemies.filter(e=>e.hp>0);
  if (s.player.hull>0) objectives(s,a);
  if (s.phase==='playing' && (!s.player.hull || s.tick>=a.seconds*HZ)) {
    s.phase='lost';
    emit(s,'lost',s.player);
  }
}
