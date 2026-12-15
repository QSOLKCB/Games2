// SPDX-License-Identifier: Apache-2.0
import {combatInteger, combatRecord, hitbox2D, hurtbox2D, overlaps2D, sweepContact2D}
  from '../vendor/vanillajs/modules/combat2d/index.js';
import {stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {BAR, MAX, MAX_RINGS, COURTS, CREW, LIMIT, SESSION, MODES, PARTNERS, TRACK, UNIT as U,
  WIDTH, kit, law} from './league.js';

export const KEY = Object.freeze({
  left:1, right:2, up:4, down:8, palm:16, kick:32, cast:64, counter:128, burst:256,
});
const clamp = (x,lo,hi) => Math.max(lo, Math.min(hi,x));
const axis = keys => Number(!!(keys&KEY.right)) - Number(!!(keys&KEY.left));
const toward = f => f.face > 0 ? KEY.right : KEY.left;
const away = f => f.face > 0 ? KEY.left : KEY.right;
const actions = ['burst','counter','cast','kick','palm'];
const unlocked = ['idle','walk','duck','jump','guard'];
export const free = f => unlocked.includes(f.action);
export const move = f => Object.hasOwn(kit(f).moves,f.action) ? kit(f).moves[f.action] : null;
export const low = f => ['duck','low','sweep'].includes(f.action) || f.cover==='low';
export const readyCounter = f => f.action==='counter' && f.age>=1 && f.age<=5;
const safe = f => f.shield>0 || f.action==='escape';
const change = (f,n) => {f.meter=clamp(f.meter+n,0,MAX);};

export function phase(f) {
  const strike=move(f);
  if (strike) {
    if (f.age < strike.spec.windup) return 'windup';
    return f.age < strike.spec.windup+strike.spec.active ? 'active' : 'recover';
  }
  if (['cast','ground','nova'].includes(f.action)) return f.age<f.emit ? 'windup' : 'recover';
  if (f.action==='counter') return readyCounter(f)?'reflect':f.age?'recover':'windup';
  return f.action;
}

export function boxes(f, x=f.x, y=f.y) {
  const height=low(f)?35:f.y?51:66;
  const hurt=hurtbox2D({x,y,hurtbox:{minX:-12*U,maxX:12*U,minY:0,maxY:height*U}});
  const hit=phase(f)==='active'?hitbox2D({x,y,attack:{move:move(f).spec,faceX:f.face,faceY:0}}):null;
  return {hurt,hit};
}

function runner(id, side, meter) {
  return {
    id, side, hp:CREW[id].hp, meter, x:(side?342:138)*U, y:0, vx:0, vy:0, face:side?-1:1,
    action:'idle', age:0, duration:0, emit:0, cover:'', connected:false, link:0,
    castWait:0, shield:0, airDash:false, dir:0, tap:0, tapTTL:0, last:0, request:null,
    chain:0, chainDamage:0,
  };
}
const record = () => ({
  hits:0, rings:0, casts:0, reflects:0, blocks:0, counters:0, clean:0, breaks:0,
  damage:0, best:0, peak:0, jumps:0, dashes:0, spent:0,
});

export function newDuel(options={}) {
  const keys=Reflect.ownKeys(options);
  combatRecord(options,keys);
  if (keys.some(k=>!['mode','stage','p1','p2','drill','seed'].includes(k))) throw new TypeError('unknown option');
  const {mode='arcade', stage=0, p1=0, p2=1, drill=0, seed=2077}=options;
  if(!MODES.includes(mode)) throw new RangeError('unknown mode');
  combatInteger(stage,'court',0,COURTS.length-1);
  combatInteger(p1,'first courier',0,CREW.length-1);
  combatInteger(p2,'second courier',0,CREW.length-1);
  combatInteger(drill,'partner',0,PARTNERS.length-1);
  combatInteger(seed,'seed',0,0xffffffff);
  const rival=mode==='arcade'?COURTS[stage].rival:p2;
  const meter=stage===8||mode==='practice'?MAX:BAR;
  return {
    mode, stage, drill, phase:'playing', tick:0, beat:0, time:LIMIT, round:1, score:[0,0],
    players:[runner(p1,0,meter),runner(rival,1,meter)], stats:[record(),record()],
    random:(seed^Math.imul(0x9e3779b1,stage+1))>>>0, cpu:{wait:0,mask:0},
    rings:[], serial:0, freeze:0, rest:0, decision:'', winner:null, events:[], fx:[],
  };
}

function pose(f, action, duration=0) {
  f.action=action;
  f.duration=duration;
  f.age=f.emit=f.link=0;
  f.connected=false;
  f.cover='';
}

function clearPlayer(f) {
  f.last=f.tap=f.tapTTL=0;
  f.request=null;
  if (free(f)) pose(f,f.y?'jump':'idle');
}

export function pause(s,value) {
  if (value && s.phase==='playing') {
    s.phase='paused';
    clearPlayer(s.players[0]);
    if (s.mode==='versus') clearPlayer(s.players[1]);
  } else if (!value && s.phase==='paused') s.phase='playing';
}

function signal(s,kind,f,value=0,x=f.x,y=f.y+32*U) {
  const event={kind,side:f.side,value,x,y,tick:s.tick};
  s.events.push(event);
  if (!['jump','dash','bell','cast','round'].includes(kind)) {
    if (s.fx.length>=16) s.fx.shift();
    s.fx.push(event);
  }
}
function draw(s,n) {
  s.random=(Math.imul(s.random,1664525)+1013904223)>>>0;
  return (s.random>>>16)%n;
}

// Decisions use the last resolved court, never the other player's current command.
// The chosen direction is held, but an action button is a single edge.
function opponent(s) {
  const [foe,f]=s.players, tour=COURTS[s.stage], cpu=s.cpu;
  const distance=Math.abs(f.x-foe.x)/U;
  const go=toward(f), back=away(f);
  if (s.mode==='practice' && s.drill<5) {
    if (s.drill===1) return back;
    if (s.drill===2) return back|KEY.down;
    if (s.drill===3) return !f.castWait && free(f)?KEY.cast:0;
    if (s.drill===4) return distance>47 ? go : free(f)?KEY.palm:0;
    return 0;
  }
  if (cpu.wait) {
    cpu.wait--;
    return cpu.mask;
  }
  cpu.wait=tour.react-1+draw(s,5);
  const roll=chance=>draw(s,100)<chance;
  const foeMove=move(foe);
  const threat=s.rings.find(r=>r.side!==f.side && (f.x-r.x)*r.vx>=0 &&
    Math.abs(f.x-r.x)<Math.abs(r.vx)*(tour.react+6)+22*U);
  function decide() {
    if (f.action==='stun' && f.meter>=60 && f.chain>=2 && roll(tour.guard+15)) return KEY.burst;
    if (f.link===1) return KEY.kick;
    if (f.link===2 && !f.castWait && roll(60+tour.guard)) return KEY.cast;
    if (!free(f)) {
      // Pick a recovery guard from the most recent visible contact. This
      // punishes a single-height loop but leaves a window for a mix-up.
      if (['block','stun'].includes(f.action) && roll(28+tour.guard)) {
        return back|(foeMove?.level==='low'?KEY.down:0);
      }
      return f.y?go:0;
    }
    if (threat && roll(tour.guard+17)) {
      const until=Math.abs(f.x-threat.x)-threat.radius-12*U;
      if (until<=Math.abs(threat.vx)*6 && roll(tour.guard+15)) return KEY.counter;
      if (threat.y>43*U && threat.type!=='arc') return KEY.down|back;
      if (threat.y<24*U && roll(60)) return KEY.up|go;
      return back|(threat.level==='low'?KEY.down:0);
    }
    if (f.y) {
      if (distance<55 && f.vy<0 && f.y<64*U) return go|KEY.down|KEY.kick;
      if (distance<48 && f.y<33*U) return go|KEY.palm;
      if (distance>110 && !f.castWait && f.y<40*U && roll(tour.cast)) return KEY.cast;
      return go;
    }
    if (foeMove && !foe.connected && phase(foe)!=='recover' && distance<85 && roll(tour.guard)) {
      const wind=foeMove.spec.windup-foe.age;
      if (wind>0 && wind<6 && roll(45)) return KEY.counter;
      return back|(foeMove.level==='low'?KEY.down:0);
    }
    if (foe.y>18*U && distance<64 && roll(50+tour.guard)) return KEY.up|KEY.palm;
    if (f.meter===MAX && distance>74 && roll(67)) return KEY.burst;
    if (distance<144 && foeMove && roll(tour.guard+19)) {
      if (distance<=kit(f).moves.kick.spec.reach/U+11 && phase(foe)==='recover') return KEY.kick;
      if (!f.castWait && distance>64) return low(foe)&&f.meter>=BAR?KEY.cast|KEY.down:KEY.cast;
      if (foeMove.level==='low' && distance>=50) return go|KEY.up;
      if (distance<76) return back|(foeMove.level==='low'?KEY.down:0);
    }
    if (distance>84) {
      if (roll(tour.jump) && distance<182) return KEY.up|go;
      if (!f.castWait && roll(tour.cast)) return KEY.cast|(low(foe)&&f.meter>=BAR?KEY.down:0);
      return distance>tour.spacing || roll(55)?go:back;
    }
    if (distance>58) {
      if (roll(tour.jump)) return go|KEY.up;
      if (roll(54)) return go|KEY.palm;
      return go;
    }
    if (foe.cover && roll(70)) return KEY.kick|(foe.cover==='low'?go:KEY.down);
    if (phase(foe)==='recover' || foe.action==='stun') return distance>46?KEY.kick:KEY.palm;
    if (roll(tour.guard/2)) return back|(roll(55)?KEY.down:0);
    if (roll(21) && distance>40) return KEY.kick;
    if (roll(17) && !f.castWait) return KEY.cast;
    return [KEY.palm,KEY.kick,KEY.down|KEY.palm,KEY.kick|KEY.down,go|KEY.kick,go|KEY.palm][draw(s,6)];
  }
  const result=decide();
  cpu.mask=result&(KEY.left|KEY.right|KEY.down);
  return result;
}

function buffer(f, keys) {
  const edge=keys&~f.last;
  const action=actions.find(name=>edge&KEY[name]);
  const dir=axis(keys);
  if (action) {
    f.request={action,dir,up:!!(keys&KEY.up),down:!!(keys&KEY.down),ttl:7};
  } else if ((edge&KEY.up) && !(keys&KEY.down)) {
    f.request={action:'jump',dir,ttl:5};
  } else if (dir && (edge&(KEY.left|KEY.right))) {
    if (f.tapTTL && dir===f.tap) {
      f.request={action:'dash',dir,ttl:4};
      f.tapTTL=0;
    } else {
      f.tap=dir;
      f.tapTTL=13;
    }
  }
  f.last=keys;
}

export function command(f, request) {
  const {action,dir,up,down}=request;
  if (action==='palm') {
    if (f.y) return 'air';
    if (down) return 'low';
    if (up) return 'rise';
    return dir===f.face?'step':'palm';
  }
  if (action==='kick') {
    if (f.y) return down?'dive':'fly';
    if (down) return 'sweep';
    return dir===f.face?'axe':'kick';
  }
  if (action==='cast') return down?'ground':'cast';
  if (action==='burst' && f.meter===MAX && !['stun','block'].includes(f.action)) return 'nova';
  return action;
}

function spend(s,f,amount) {
  change(f,-amount);
  s.stats[f.side].spent+=amount;
}

// A successful hit opens one link to a higher rank. Blocking does not.
function start(s,f) {
  const req=f.request;
  if (!req) return false;
  const name=command(f,req);
  const k=kit(f), next=k.moves[name];
  const spell=['cast','ground','nova'].includes(name);
  const canLink=f.link && (spell || (next && next.rank>f.link));
  const rescue=name==='burst' && ['stun','block'].includes(f.action);
  if (!free(f) && !canLink && !rescue) return false;
  if (next) {
    const {windup,active,recovery}=next.spec;
    pose(f,name,windup+active+recovery);
  } else if (spell) {
    const cost=name==='nova'?MAX:name==='ground'?BAR:0;
    if ((name!=='nova' && f.castWait) || f.meter<cost) return false;
    spend(s,f,cost);
    pose(f,name,name==='nova'?34:29+k.tempo);
    f.emit=name==='nova'?8:10+k.tempo;
  } else if (name==='burst') {
    if (f.meter<2*BAR) return false;
    spend(s,f,2*BAR);
    pose(f,'escape',16);
    f.chain=f.chainDamage=0;
    s.stats[f.side].breaks++;
    signal(s,'burst',f);
  } else if (name==='counter') {
    if (f.y) return false;
    pose(f,'counter',24);
  } else if (name==='jump') {
    if (f.y) return false;
    pose(f,'jump');
    s.stats[f.side].jumps++;
    signal(s,'jump',f);
  } else if (name==='dash') {
    if (f.y && (law(s)!=='Air dash' || f.airDash)) return false;
    if (f.y) f.airDash=true;
    pose(f,'dash',law(s)==='Long dash'?14:10);
    f.dir=req.dir;
    s.stats[f.side].dashes++;
    signal(s,'dash',f);
  } else return false;
  f.request=null;
  return true;
}

function motor(s,f) {
  f.age++;
  if (f.duration && f.age>=f.duration) {
    if (f.action==='stun') f.chain=f.chainDamage=0;
    pose(f,f.y?'jump':'idle');
  }
  if (f.tapTTL) f.tapTTL--;
  if (f.shield) f.shield--;
  if (f.castWait) f.castWait--;
  const k=kit(f), dir=axis(f.last);
  const started=start(s,f);
  const jump=started && f.action==='jump';
  if (!started && free(f)) {
    const cover=dir===-f.face && !f.y;
    const crouch=!!(f.last&KEY.down) && !f.y;
    const action=f.y?'jump':cover?'guard':crouch?'duck':dir?'walk':'idle';
    if (action!==f.action) pose(f,action);
    f.cover=cover?(crouch?'low':'high'):'';
  }
  if (f.request && --f.request.ttl<=0) f.request=null;
  const dash=f.action==='dash', lunge=f.action==='step' && f.age<6;
  const diving=f.action==='dive' && phase(f)==='active';
  const sliding=f.action==='stun'||f.action==='block'||f.action==='escape';
  const walk=free(f) && (f.y>0 || !(f.last&KEY.down)) && !(f.cover && s.mode==='practice' && f.side===1 && [1,2].includes(s.drill));
  const steering=dash?f.dir:lunge?f.face:walk?dir:0;
  const fast=f.y && (f.last&KEY.down) && !sliding && !dash;
  const speed=dash?51:lunge?33:sliding?65:f.cover?Math.floor(k.run*2/3):k.run;
  // Use gravity for accelerated descent. Extra impulses are applied *after*
  // the motor's speed clamp and would overshoot the terminal speed.
  const body=stepBody2D({x:f.x,y:f.y,vx:f.vx,vy:dash?0:f.vy,grounded:!f.y},
    {x:steering,jump},{
      profile:'platform',bounds:TRACK,
      motor:{speed,acceleration:dash?90:f.y?3:10,drag:sliding?4:9,
        jumpSpeed:k.leap+(law(s)==='High jump'?9:0),gravity:diving?13:fast?8:4,fallSpeed:92},
    });
  const landed=f.y>0 && body.grounded;
  f.x=body.x; f.y=body.y; f.vx=body.vx; f.vy=body.vy;
  if (!f.y) f.airDash=false;
  if (landed && ['dive','air','fly'].includes(f.action)) {
    f.duration=Math.min(f.duration,f.age+7);
  }
  if (law(s)==='Centre pad' && Math.abs(f.x-WIDTH*U/2)<42*U && !f.y && s.beat%6===0) change(f,1);
  if (s.mode==='practice' && s.beat%15===0) change(f,1);
  if (['cast','ground','nova'].includes(f.action) && f.age===f.emit) release(s,f);
}

function separate(s,order) {
  const a=s.players[order], b=s.players[1-order], gap=28*U;
  if (Math.abs(a.y-b.y)<48*U && b.x-a.x<gap) {
    a.x=clamp(Math.floor((a.x+b.x-gap)/2),TRACK.minX,TRACK.maxX-gap);
    b.x=a.x+gap;
  }
  for(const f of s.players) {
    const foe=s.players[1-f.side];
    if (free(f) && f.x!==foe.x) {
      f.face=f.x<foe.x?1:-1;
      if (f.cover && axis(f.last)!==-f.face) f.cover='';
    }
  }
}

function release(s,f) {
  const k=kit(f), type=f.action==='cast'?k.cast:f.action;
  const many=type==='pair'?2:1;
  if (s.rings.length+many>MAX_RINGS) return;
  f.castWait=k.recharge;
  const nova=type==='nova', flat=type==='ground', lowShot=flat||type==='skim';
  for (let i=0;i<many;i++) {
    const speed=nova?79:flat?64:k.speed;
    const y=lowShot?9:nova?33:48;
    s.rings.push({
      id:++s.serial, side:f.side, type, age:0, wait:type==='delay'?21:i*11,
      x:f.x+f.face*14*U, y:(lowShot?0:f.y)+y*U, vx:f.face*speed,
      vy:type==='arc'?41:type==='skip'?-24:type==='wave'?19:0, radius:(nova?16:flat?9:6)*U,
      level:lowShot?'low':type==='arc'?'high':'mid', strength:nova?3:(type==='cut'||flat)?2:1,
      damage:nova?32:flat?19:many===2?8:type==='arc'?18:13+k.force, turns:0,
    });
  }
  s.stats[f.side].casts++;
  signal(s,nova?'nova':'cast',f);
}

function ringStep(s,r) {
  r.age++;
  if (r.wait>0) {r.wait--;return;}
  if (r.type==='surge') r.vx+=Math.sign(r.vx)*Math.min(2,84-Math.abs(r.vx));
  if (r.type==='seek') {
    const target=s.players[1-r.side];
    r.vy=clamp(Math.trunc((target.y+32*U-r.y)/9),-21,21);
  }
  if (r.type==='skip' || r.type==='arc') r.vy-=2;
  if (r.type==='wave') {
    if (r.y>=80*U) r.vy=-19;
    if (r.y<=22*U) r.vy=19;
  }
  r.x+=r.vx;
  r.y+=r.vy;
  if (r.y<r.radius) {
    r.y=r.radius;
    r.vy=r.type==='skip'?37:0;
  }
  if (r.y>184*U) {r.y=184*U;r.vy=-Math.abs(r.vy);}
}

const rect=(x,y,radius)=>({minX:x-radius,maxX:x+radius,minY:y-radius,maxY:y+radius});

// Relative motion reduces moving vs moving to an integer segment against the
// target at its previous centre. Sort exact fractions, then ring IDs for ties.
function flights(s,prev) {
  const paths=[], events=[], hits=[null,null];
  for (const r of s.rings) {
    const x=r.x, y=r.y;
    ringStep(s,r);
    if (r.wait) continue;
    const dx=r.x-x, dy=r.y-y;
    const target=1-r.side, f=s.players[target], p=prev[target];
    if (!safe(f)) {
      const at=sweepContact2D({x,y,dx:dx-(f.x-p.x),dy:dy-(f.y-p.y),radius:r.radius},boxes(f,p.x,p.y).hurt);
      if (at) events.push({at,r,target});
    }
    for (const path of paths) {
      if (path.r.side===r.side) continue;
      const at=sweepContact2D({x,y,dx:dx-path.dx,dy:dy-path.dy,radius:r.radius},rect(path.x,path.y,path.r.radius));
      if (at) events.push({at,r,other:path.r});
    }
    paths.push({r,x,y,dx,dy});
  }
  events.sort((a,b)=>a.at.n*b.at.d-b.at.n*a.at.d ||
    Number(!a.other)-Number(!b.other) || a.r.id-b.r.id);
  const used=new Set();
  for (const {r,other,target} of events) {
    if (used.has(r.id)) continue;
    if (other) {
      if (used.has(other.id)) continue;
      if (r.strength<=other.strength) used.add(r.id);
      if (other.strength<=r.strength) used.add(other.id);
      signal(s,'clash',s.players[r.side],0,r.x,r.y);
      continue;
    }
    if (hits[target]) continue;
    used.add(r.id);
    hits[target]={ring:r,level:r.level,damage:r.damage,stun:21,push:29,
      lift:r.type==='nova'?38:0,from:r.side,dir:Math.sign(r.vx)};
  }
  s.rings=s.rings.filter(r=>!used.has(r.id) && r.age<159 && r.x>=-24*U && r.x<=(WIDTH+24)*U);
  return hits;
}

function melee(from,to,rule) {
  const attack=move(from);
  if (!attack || from.connected || safe(to) || phase(from)!=='active') return null;
  if (!overlaps2D(boxes(from).hit,boxes(to).hurt)) return null;
  from.connected=true;
  const {damage,stun,knockback}=attack.spec;
  const bonus=rule==='Heavy landings' && ['fly','air','dive'].includes(attack.id)?6:0;
  return {from:from.side, dir:from.face, rank:attack.rank, level:attack.level,
    damage:damage+bonus, stun, push:knockback, lift:attack.lift};
}

function burst(s) {
  for (const f of s.players) {
    if (f.action!=='escape' || f.age) continue;
    s.rings=s.rings.filter(r=>r.side===f.side || Math.abs(r.x-f.x)>94*U);
    const other=s.players[1-f.side];
    if (!safe(other) && Math.abs(f.x-other.x)<=94*U) {
      pose(other,'recoil',18);
      other.vx=f.x<other.x?48:-48;
      other.chain=other.chainDamage=0;
    }
  }
}

function deflect(s,target,contact) {
  const from=s.players[contact.from], r=contact.ring;
  const stats=s.stats[target.side];
  stats.counters++;
  pose(target,'return',8);
  target.shield=8;
  if (r) {
    change(target,law(s)==='Mirror bonus'?30:20);
    stats.reflects++;
    if (r.turns<2 && r.age<158) {
      r.side=target.side;
      r.vx=-r.vx;
      r.turns++;
      r.x=target.x+Math.sign(r.vx)*(r.radius+13*U);
      r.damage+=4;
      s.rings.push(r);
    }
    signal(s,'reflect',target);
  } else {
    change(target,19);
    pose(from,'stun',28);
    from.chain=from.chainDamage=0;
    from.vx=-contact.dir*14;
    signal(s,'counter',target);
  }
  s.freeze=Math.max(s.freeze,4);
}

function impact(s,c) {
  const f=s.players[1-c.from], attacker=s.players[c.from];
  const stats=s.stats[c.from];
  const defend=s.stats[f.side];
  if (c.parry) {deflect(s,f,c);return;}
  if (c.block) {
    const cover=f.cover;
    pose(f,'block',10);
    f.cover=cover;
    f.vx=c.dir*18;
    defend.blocks++;
    change(f,4);
    if (c.ring && f.hp>1) { f.hp--;stats.damage++; }
    signal(s,'block',f);
    s.freeze=Math.max(s.freeze,2);
    return;
  }
  f.chain=f.action==='stun'?f.chain+1:1;
  if (f.chain===1) f.chainDamage=0;
  const mult=Math.max(50,100-12*(f.chain-1));
  const points=Math.min(f.hp,Math.max(1,Math.floor((c.damage+(c.clean?4:0))*mult/100)));
  f.hp-=points;
  f.chainDamage+=points;
  stats.best=Math.max(stats.best,f.chain);
  stats.peak=Math.max(stats.peak,f.chainDamage);
  stats.damage+=points;
  stats.hits++;
  if (c.ring) stats.rings++;
  if (c.clean) stats.clean++;
  change(f,7);
  change(attacker,9+(law(s)==='Chain bonus' && f.chain>1?11:0));
  if (!c.ring && !c.trade) attacker.link=c.rank;
  const capped=f.chain>=5;
  pose(f,'stun',capped?16:c.stun+(c.clean?5:0));
  f.vx=c.dir*(capped?55:c.push);
  if (c.lift || f.y) f.vy=c.lift||16;
  if (capped) f.shield=24;
  signal(s,c.clean?'interrupt':c.ring?'ring':'hit',f,points);
  s.freeze=Math.max(s.freeze,points>=13?7:5);
}

function contacts(s,prev) {
  const [p1,p2]=s.players;
  burst(s);
  const distant=flights(s,prev);
  const hits=[melee(p2,p1,law(s))||distant[0],melee(p1,p2,law(s))||distant[1]];
  // Snapshot both defences before either hit takes effect. Simultaneous
  // strikes trade. At most one attack lands on a given courier in a tick.
  for (const [index,c] of hits.entries()) {
    if (!c) continue;
    const f=s.players[index];
    c.parry=readyCounter(f);
    c.block=!!f.cover && (c.level==='mid' || c.level===f.cover);
    c.clean=phase(f)==='windup';
    c.trade=!!hits[1-index];
  }
  // A reflected shot is owned by the returning courier from the next tick.
  for (const c of hits) if (c) impact(s,c);
}

function endRound(s) {
  const [a,b]=s.players;
  const margin=a.hp*kit(b).hp-b.hp*kit(a).hp;
  s.decision=a.hp && b.hp?'time':'knockout';
  s.winner=margin>0?0:margin<0?1:-1;
  s.freeze=0;
  for (const f of s.players) {
    clearPlayer(f);
    if (f.hp===0) pose(f,'out');
  }
  if (s.mode==='practice') {s.rest=54;return;}
  if (margin>=0) s.score[0]++;
  if (margin<=0) s.score[1]++;
  if (Math.max(...s.score)===2) {
    s.phase=s.score[0]===s.score[1]?'draw':s.score[0]>s.score[1]?'won':'lost';
    signal(s,s.phase,a);
  } else {
    s.rest=84;
    signal(s,'bell',a);
  }
}

function nextRound(s) {
  s.round++;
  s.beat=0;
  s.time=LIMIT;
  s.decision='';
  s.winner=null;
  s.rings=[];
  s.cpu={wait:0,mask:0};
  // Start each round with a bar. Unspent charge carries over.
  s.players=s.players.map(f=>runner(f.id,f.side,s.stage===8 || s.mode==='practice'?MAX:Math.max(BAR,f.meter)));
  signal(s,'round',s.players[0]);
}

export function step(s,one=0,two=0) {
  combatInteger(one,'player one',0,511);
  combatInteger(two,'player two',0,511);
  if (s.phase!=='playing') return;
  s.tick++;
  s.events=[];
  s.fx=s.fx.filter(e=>s.tick-e.tick<22);
  if (s.mode==='practice' && s.tick>=SESSION) {
    s.phase='drilled';
    for (const f of s.players) clearPlayer(f);
    return;
  }
  if (s.rest) {
    if (!--s.rest) nextRound(s);
    return;
  }
  if (s.freeze) {
    buffer(s.players[0],one);
    if (s.mode==='versus') buffer(s.players[1],two);
    s.freeze--;
    return;
  }
  const [a,b]=s.players;
  const bot=s.mode==='versus'?two:opponent(s);
  const prev=s.players.map(f=>({x:f.x,y:f.y}));
  const order=a.x===b.x?(a.face===1?0:1):Number(a.x>b.x);
  buffer(a,one);buffer(b,bot);
  motor(s,a);motor(s,b);
  separate(s,order);
  contacts(s,prev);
  s.beat++;
  if (s.mode!=='practice') s.time--;
  if (!s.time || !a.hp || !b.hp) endRound(s);
}
