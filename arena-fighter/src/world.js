// SPDX-License-Identifier: Apache-2.0
import {combatInteger, combatRecord, hitbox2D, hurtbox2D, overlaps2D} from '../vendor/vanillajs/modules/combat2d/index.js';
import {stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {FIGHTERS, GRIP, HZ, ROUND, SCALE, SLIP_TIME, STAGES, WIDTH} from './league.js';

export const KEY = Object.freeze({
  left: 1, right: 2, light: 4, heavy: 8, guard: 16, dodge: 32, grab: 64, special: 128,
});
export const MODES = Object.freeze(['tournament', 'versus', 'training']);
export const DRILLS = Object.freeze(['Stand', 'Block', 'Heavy', 'Spar']);
export const PRACTICE_LIMIT = 30 * 60 * HZ;
const attacks = ['light', 'heavy', 'grab', 'special'];
const buttons = ['dodge', 'special', 'grab', 'heavy', 'light'];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const held = (keys, bit) => (keys & bit) !== 0;
const axis = keys => Number(held(keys, KEY.right)) - Number(held(keys, KEY.left));
const forward = f => f.face === 1 ? KEY.right : KEY.left;
const back = f => f.face === 1 ? KEY.left : KEY.right;
export const chassis = f => FIGHTERS[f.id];
export const attack = f => attacks.includes(f.action) ? chassis(f)[f.action] : null;
export const free = f => ['idle','walk','guard'].includes(f.action);
export const vulnerable = f => !((f.action === 'dodge' && f.age < 10) || f.age < (attack(f)?.slip ?? 0));

export function windowAt(f) {
  const move = attack(f);
  if (!move) return f.action;
  const {windup, active} = move.spec;
  return f.age < windup ? 'startup' : f.age < windup + active ? 'active' : 'recovery';
}

export function boxes(f) {
  const r = chassis(f).radius;
  const hurt = hurtbox2D({x:f.x, y:0, hurtbox:{minX:-r,minY:0,maxX:r,maxY:175*SCALE}});
  const hit = windowAt(f) === 'active'
    ? hitbox2D({x:f.x, y:0, attack:{move:attack(f).spec, faceX:f.face, faceY:0}})
    : null;
  return {hurt, hit};
}

export function floor(s) {
  const t = s.mode === 'training' ? s.practiceTime : ROUND - s.time;
  let rule = STAGES[s.stage].rule;
  const critical = s.fighters.some(f => f.hp * 3 <= chassis(f).hull);
  if (rule === 'crown') {
    const heated = s.fighters.some(f => f.hp * 3 <= 2 * chassis(f).hull);
    rule = critical || t >= 1800 ? 'rush' : heated || t >= 900 ? 'hot' : 'vice';
  }
  const span = rule === 'vice' ? Math.min(1200, t) : 0;
  const edge = (66 + Math.floor(span / 6)) * SCALE;
  const belt = rule === 'belt' ? (t % 480 < 240 ? 6 : -6) : 0;
  const gust = rule === 'gale' && t % 180 >= 120 ? (t % 360 < 180 ? 15 : -15) : 0;
  const rush = rule === 'rush' && (critical || t >= 30 * HZ);
  const label = {
    quay:'Standard', belt: belt > 0 ? 'Belt →' : '← Belt', ice:'Long slides',
    hot:'Hot guard', spring:'Cool centre', coil:'Fast charge',
    vice: span < 1200 ? 'Rails closing' : 'Rails locked',
    gale: gust ? (gust > 0 ? 'Gust →' : '← Gust') : 'Gust in ' + Math.ceil((120 - t % 180) / HZ),
    rush: rush ? 'Double damage' : 'Surge at ⅓',
  }[rule];
  return {rule, minX:edge, maxX:WIDTH-edge, belt, gust, rush, label};
}

function fighter(id, side) {
  return {
    id, side, x:(side ? 704 : 320)*SCALE, face:side ? -1 : 1, hp:FIGHTERS[id].hull,
    guardTicks:0, heat:0, cool:0, charge:0, slip:0, slide:0, push:0, slam:false, tossed:false,
    action:'idle', age:0, length:0, spent:false, braced:false, last:0, queue:'', ttl:0,
  };
}

function scorecard() {
  return {hits:0, damage:0, blocks:0, perfect:0, breaks:0, throws:0, evasions:0, specials:0, slams:0};
}

export function newMatch(options={}) {
  const fields = Reflect.ownKeys(options);
  combatRecord(options, fields);
  if (fields.some(k => !['stage','p1','p2','mode','drill','seed'].includes(k))) throw new TypeError('unknown match field');
  const {stage=0, mode='tournament', p1=0, p2=1, drill=0, seed=2026} = options;
  combatInteger(stage, 'stage', 0, STAGES.length-1);
  combatInteger(p1, 'first fighter', 0, FIGHTERS.length-1);
  combatInteger(p2, 'second fighter', 0, FIGHTERS.length-1);
  combatInteger(drill, 'training partner', 0, DRILLS.length-1);
  combatInteger(seed, 'seed', 0, 0xffffffff);
  if (!MODES.includes(mode)) throw new RangeError('unknown mode');
  const opponent = mode === 'tournament' ? STAGES[stage].rival : p2;
  const s = {
    mode, stage, drill, phase:'playing', tick:0, seed:(seed ^ (stage+1)*65497) >>> 0,
    score:[0,0], stats:[scorecard(),scorecard()], round:1, time:ROUND, practiceTime:0,
    fighters:[fighter(p1,0), fighter(opponent,1)], cpu:{wait:0, keys:0, seen:'', repeats:0},
    stop:0, rest:0, verdict:'', winner:null, fx:[], events:[], lastImpact:null,
  };
  return s;
}

export function pause(s, paused) {
  if (s.phase === 'playing' && paused) {
    s.phase = 'paused';
    cancel(s);
  } else if (s.phase === 'paused' && !paused) {
    s.phase = 'playing';
  }
}

function cancel(s) {
  for (const f of s.fighters) {
    if (f.side && s.mode !== 'versus') continue;
    f.last = f.ttl = 0;
    f.queue = '';
    if (free(f) && f.action !== 'idle') enter(f, 'idle');
    f.guardTicks = 0;
  }
}

function enter(f, action, length=0) {
  f.action = action;
  f.age = 0;
  f.length = length;
  f.spent = f.braced = false;
  f.tossed = f.slam = false;
}

function note(s, type, f, damage=0) {
  const e = {tick:s.tick, side:f.side, x:f.x, type, damage};
  s.events.push(e);
  if (damage || ['block','break','perfect','slip','parry','clash','brace'].includes(type)) {
    s.lastImpact = e;
    if (s.fx.length === 8) s.fx.shift();
    s.fx.push(e);
  }
}

function roll(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed >>> 16;
}

// Only the last published poses are visible to the CPU. It commits to movement
// for a reaction interval, then takes another look. No access to device bits.
function opponent(s) {
  const [rival, f] = s.fighters;
  const gap = Math.abs(rival.x - f.x);
  const kit = chassis(f);
  if (s.mode === 'training' && s.drill !== 3) {
    if (s.drill === 1) return KEY.guard;
    if (s.drill === 2) return gap > kit.heavy.spec.reach + chassis(rival).radius ? forward(f) : KEY.heavy;
    return 0;
  }
  const ai = s.cpu, plan = STAGES[s.stage];
  if (ai.wait > 0) {
    ai.wait--;
    return ai.keys;
  }
  const chance = percent => roll(s) % 100 < percent;
  const predictable = s.stage > 0 && ai.repeats >= 3 && ['light', 'heavy'].includes(ai.seen);
  function decide() {
    const reach = gap - chassis(rival).radius;
    const intent = attack(rival);
    // After three identical swings the opponent can anticipate the pattern.
    // Commit to a guard or an answer in the exposed recovery, using only the
    // observed attack phase and distance. A feint or throw can still bait it.
    if (predictable && intent && !intent.throw) {
      const incoming = !rival.spent && windowAt(rival) !== 'recovery';
      if (incoming && gap <= intent.spec.reach + kit.radius + 44) {
        if (f.heat >= 56 && !f.slip) return back(f) | KEY.dodge;
        if (reach <= kit.light.spec.reach && intent.spec.windup - rival.age > kit.light.spec.windup) return KEY.light;
        return KEY.guard;
      }
      if (!incoming) {
        if (reach <= kit.light.spec.reach) return KEY.light;
        if (reach <= kit.heavy.spec.reach + 32) return KEY.heavy;
        if (!f.charge && kit.special.drive) return KEY.special;
        return forward(f);
      }
    }
    // A repeated pattern is easier to read. Bait a guard, then change to a throw.
    if (ai.repeats >= 2 && reach < 560 && !intent?.throw && chance(18 + 6*s.stage)) {
      if (ai.seen === 'grab') return KEY.light;
      if (rival.action !== 'guard' && f.heat < 72) return KEY.guard;
    }
    if (intent && !rival.spent && gap < intent.spec.reach + kit.radius + 100 && chance(plan.guard)) {
      if (intent.throw || f.heat >= 65) return f.slip ? KEY.light : back(f) | KEY.dodge;
      if (kit.special.parry && !f.charge && chance(65)) return KEY.special;
      return KEY.guard;
    }
    if (reach > kit.heavy.spec.reach + 40) {
      const length = kit.special.spec.reach + (kit.special.drive ?? 0)*6;
      if (!f.charge && reach <= length && chance(plan.drive)) return KEY.special;
      return forward(f);
    }
    if (!free(f) && f.length - f.age > plan.pace) return forward(f);
    if (reach <= kit.grab.spec.reach && chance(rival.action === 'guard' ? 87 : plan.grab)) return KEY.grab;
    if (!f.charge && chance(plan.drive)) return KEY.special;
    if (rival.action === 'guard' && chance(plan.grab + 20)) return forward(f);
    if (rival.action === 'stun' || (intent && windowAt(rival) === 'recovery')) {
      if (reach <= kit.light.spec.reach && chance(30 + 6*s.stage)) return KEY.light;
    }
    if (chance(13 + s.stage)) return f.slip ? KEY.guard : back(f) | KEY.dodge;
    if (reach > kit.heavy.spec.reach) return forward(f);
    if (reach <= kit.light.spec.reach && chance(54)) return KEY.light;
    return KEY.heavy;
  }
  ai.keys = decide();
  ai.wait = plan.pace - 1 + roll(s) % 5;
  return ai.keys;
}

function buffer(f, keys) {
  const down = keys & ~f.last;
  f.last = keys;
  const action = buttons.find(name => held(down, KEY[name]));
  if (action) {
    f.queue = action;
    f.ttl = 7;
  }
}

function planMove(s, f, surface) {
  const kit = chassis(f);
  f.age++;
  if (f.length && f.age >= f.length) enter(f, 'idle');
  if (f.slip) f.slip--;
  f.charge = Math.max(0, f.charge - (surface.rule === 'coil' ? 2 : 1));
  if (f.cool) f.cool--;
  if (surface.rule === 'spring' && Math.abs(f.x - WIDTH/2) <= 112*SCALE) f.heat = Math.max(0, f.heat-2);
  const dir = axis(f.last);
  f.guardTicks = held(f.last, KEY.guard) ? f.guardTicks + 1 : 0;
  if (free(f)) {
    const action = f.queue || (held(f.last, KEY.heavy) ? 'heavy' : held(f.last, KEY.light) ? 'light' : '');
    if (action === 'dodge' && !f.slip) {
      enter(f, 'dodge', 19);
      f.slip = SLIP_TIME;
      f.slide = dir || -f.face;
      note(s, 'dodge', f);
    } else if (attacks.includes(action) && (action !== 'special' || !f.charge)) {
      const {windup, active, recovery} = kit[action].spec;
      enter(f, action, windup + active + recovery);
      if (action === 'special') {
        f.charge = kit.recharge;
        s.stats[f.side].specials++;
      }
      if (!f.side) {
        const ai = s.cpu;
        ai.repeats = ai.seen === action ? Math.min(3, ai.repeats + 1) : 1;
        ai.seen = action;
      }
      note(s, action, f);
    } else {
      const next = held(f.last, KEY.guard) ? 'guard' : dir ? 'walk' : 'idle';
      if (f.action !== next) enter(f, next);
    }
    f.ttl = 0;
  }
  if (!f.cool && f.heat && f.action !== 'guard') f.heat--;
  if (f.ttl) f.ttl--;
  if (!f.ttl) f.queue = '';
  const a = attack(f);
  const driving = a?.drive && f.age >= a.spec.windup-4 && windowAt(f) !== 'recovery' && !f.spent;
  let speed = f.action === 'walk' ? dir * kit.speed : 0;
  if (f.action === 'dodge' && f.age < 12) speed = f.slide * (48 - f.age*2);
  if (driving) speed = a.drive * f.face;
  if (f.action === 'heavy' && windowAt(f) === 'startup' && f.age + 3 >= a.spec.windup) speed = f.face * 12;
  const anchored = f.action === 'guard' || f.action === 'block';
  const drift = surface.belt + (anchored ? 0 : surface.gust);
  return speed + drift + f.push;
}

function moveBoth(s, surface) {
  const [a,b] = s.fighters;
  const left = a.x < b.x ? a : b, right = left === a ? b : a;
  left.face = 1;
  right.face = -1;
  for (const f of s.fighters) {
    const dx = planMove(s, f, surface);
    const x = clamp(f.x, surface.minX, surface.maxX);
    const bounds = {minX:surface.minX, maxX:surface.maxX, minY:0, maxY:1};
    f.x = stepBody2D({x}, {impulseX:dx}, {profile:'shmup',bounds}).x;
    const wall = f.push < 0 ? surface.minX : surface.maxX;
    if (f.slam && f.push && f.x === wall) {
      const extra = Math.min(f.hp, 6);
      f.hp -= extra;
      f.slam = false;
      f.push = 0;
      const stats = s.stats[1-f.side];
      stats.slams++;
      stats.damage += extra;
      note(s, 'slam', f, extra);
      s.stop = 5;
    }
    f.push -= Math.sign(f.push) * Math.min(Math.abs(f.push), surface.rule === 'ice' ? 2 : 4);
  }
  confine(s, surface);
}

// Facing preserves order through simultaneous movement and flips on a throw.
function confine(s, surface) {
  const [a,b] = s.fighters;
  const left = a.face === 1 ? a : b, right = left === a ? b : a;
  left.x = Math.max(left.x, surface.minX);
  right.x = Math.min(right.x, surface.maxX);
  const room = chassis(left).radius + chassis(right).radius + 8*SCALE;
  if (right.x-left.x < room) {
    left.x = clamp(Math.floor((left.x+right.x-room)/2), surface.minX, surface.maxX-room);
    right.x = left.x + room;
  }
}

function contact(f, target) {
  const a = attack(f);
  if (!a || f.spent || windowAt(f) !== 'active') return null;
  if (!overlaps2D(boxes(f).hit, boxes(target).hurt)) return null;
  return {from:f, to:target, move:a, name:f.action, priority:a.throw ? 1 : a.priority};
}

function settle(s, c, surface) {
  const {from, to, move, name} = c;
  const account = s.stats[from.side], defence = s.stats[to.side];
  if (!move.throw && (to.action === 'guard' || to.action === 'block')) {
    defence.blocks++;
    if (to.action === 'guard' && to.guardTicks <= 4) {
      to.heat = Math.max(0, to.heat - 30);
      defence.perfect++;
      enter(from, 'stun', 17);
      from.push = -from.face * 16;
      note(s, 'perfect', to);
      s.stop = 4;
      return;
    }
    to.cool = 45;
    to.heat += move.heat + (surface.rule === 'hot' ? 14 : 0);
    if (to.heat >= GRIP) {
      to.heat = 0;
      enter(to, 'break', 44);
      account.breaks++;
      note(s, 'break', to);
      s.stop = 7;
    } else {
      enter(to, 'block', 9);
      to.push = from.face * 10;
      note(s, 'block', to);
      s.stop = 3;
    }
    return;
  }
  const defender = attack(to);
  const starting = windowAt(to) === 'startup';
  if (starting && defender.parry && !move.throw) {
    // The counter only triggers on real incoming contact. It has no second hit.
    to.spent = true;
    enter(to, 'riposte', 14);
    const damage = Math.min(from.hp, surface.rush ? 48 : 24);
    from.hp -= damage;
    defence.damage += damage;
    defence.hits++;
    enter(from, 'stun', 26);
    from.push = to.face * 38;
    from.slam = true;
    s.stop = 7;
    note(s, 'parry', from, damage);
    return;
  }
  const brace = starting && defender.armor && !to.braced && !move.throw;
  const damage = Math.min(to.hp, (surface.rush ? 2 : 1) * (brace ? Math.ceil(move.spec.damage/2) : move.spec.damage));
  to.hp -= damage;
  account.hits++;
  account.damage += damage;
  s.stop = Math.max(s.stop, name === 'light' ? 3 : 6);
  if (brace) {
    to.braced = true;
    note(s, 'brace', to, damage);
    return;
  }
  enter(to, 'stun', move.spec.stun);
  if (move.throw) {
    account.throws++;
    [from.x,to.x] = [to.x,from.x];
    from.face *= -1;
    to.face *= -1;
    to.tossed = true;
  }
  if (move.pull) {
    const gap = Math.abs(to.x-from.x) - chassis(from).radius - chassis(to).radius - 8*SCALE;
    to.x -= from.face * Math.max(0, gap);
  }
  to.push = from.face * move.spec.knockback;
  to.slam = move.spec.knockback >= 30;
  note(s, move.throw ? 'toss' : name === 'special' ? 'drive' : 'hit', to, damage);
}

// Both contacts are collected before resolution. One contact per window.
// Equal strikes trade, simultaneous attempted throws separate without a side bias.
function resolve(s, surface) {
  const [a,b] = s.fighters;
  const touches = [contact(a,b), contact(b,a)].filter(Boolean);
  const hits = [];
  for (const c of touches) {
    c.from.spent = true;
    if (vulnerable(c.to)) hits.push(c);
    else {
      s.stats[c.to.side].evasions++;
      note(s, 'slip', c.to);
    }
  }
  if (hits.length === 2) {
    const [x,y] = hits;
    if (x.move.throw && y.move.throw) {
      for (const f of [a,b]) {
        enter(f, 'stun', 13);
        f.push = -f.face * 28;
      }
      note(s, 'clash', a);
      s.stop = 4;
      return;
    }
    if (x.priority !== y.priority) hits.splice(x.priority < y.priority ? 0 : 1, 1);
  }
  for (const c of hits) {
    const hp = c.to.hp;
    settle(s, c, surface);
    c.heal = c.move.heal && c.to.hp < hp && !c.to.braced;
  }
  for (const c of hits) {
    if (c.heal && c.from.hp) c.from.hp = Math.min(chassis(c.from).hull, c.from.hp + c.move.heal);
  }
}

function decideRound(s) {
  const [a,b] = s.fighters;
  const diff = a.hp * chassis(b).hull - b.hp * chassis(a).hull;
  s.verdict = !a.hp || !b.hp ? 'KO' : 'Time';
  s.winner = diff ? (diff > 0 ? 0 : 1) : -1;
  for (const f of s.fighters) if (!f.hp) enter(f, 'ko');
  s.stop = 0;
  cancel(s);
  if (s.mode === 'training') {
    s.rest = 60;
    return;
  }
  if (diff >= 0) s.score[0]++;
  if (diff <= 0) s.score[1]++;
  if (Math.max(...s.score) === 2) {
    s.phase = s.score[0] === s.score[1] ? 'draw' : s.score[0] > s.score[1] ? 'won' : 'lost';
    note(s, s.phase, a);
  } else {
    s.rest = 90;
    note(s, 'bell', a);
  }
}

export function step(s, first=0, second=0) {
  // Reject both commands before any state or random stream can change.
  combatInteger(first, 'P1 buttons', 0, 255);
  combatInteger(second, 'P2 buttons', 0, 255);
  if (s.phase !== 'playing') return;
  s.events = [];
  s.tick++;
  s.fx = s.fx.filter(e => s.tick-e.tick < 24);
  if (s.mode === 'training' && s.tick >= PRACTICE_LIMIT) {
    s.phase = 'drilled';
    cancel(s);
    return;
  }
  if (s.rest) {
    if (--s.rest === 0) {
      s.round++;
      s.fighters = s.fighters.map(f => fighter(f.id, f.side));
      s.cpu = {wait:0, keys:0, seen:'', repeats:0};
      s.time = ROUND;
      s.practiceTime = 0;
      s.verdict = '';
      s.winner = s.lastImpact = null;
      note(s, 'round', s.fighters[0]);
    }
    return;
  }
  buffer(s.fighters[0], first);
  if (s.mode === 'versus') buffer(s.fighters[1], second);
  if (s.stop) {
    s.stop--;
    return;
  }
  if (s.mode !== 'versus') buffer(s.fighters[1], opponent(s));
  const surface = floor(s);
  moveBoth(s, surface);
  if (s.fighters.every(f => f.hp)) resolve(s, surface);
  if (s.mode === 'training') s.practiceTime = (s.practiceTime + 1) % ROUND;
  else s.time--;
  // Publish the new rails and positions together. The next tick may be
  // frozen or terminal, so we cannot wait for the next movement pass.
  if (surface.rule === 'vice' || STAGES[s.stage].rule === 'crown') {
    const next = floor(s);
    if (next.minX > surface.minX) confine(s, next);
  }
  if (!s.time || s.fighters.some(f => !f.hp)) decideRound(s);
}
