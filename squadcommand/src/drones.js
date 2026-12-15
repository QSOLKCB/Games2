// SPDX-License-Identifier: Apache-2.0
import {HZ, UNIT} from './charts.js';
import {CHARTS, clear, d2, near, pursue, stop, tile, walk} from './routes.js';

export const TYPES = {
  k: {name: 'Skate', hp: 33, reach: 108, speed: 6, wind: 16, wait: 30, pulse: 10},
  m: {name: 'Manta', hp: 49, reach: 270, speed: 4, wind: 24, wait: 38, pulse: 12},
  o: {name: 'Spindle', hp: 65, reach: 400, speed: 0, wind: 30, wait: 48, pulse: 18},
  j: {name: 'Moth', hp: 46, reach: 320, speed: 4, wind: 24, wait: 44, pulse: 8},
  g: {name: 'Crab', hp: 96, reach: 306, speed: 3, wind: 58, wait: 56, pulse: 21},
};
export const POOL = 138, DOME = 230;

export function signal(s, type, at, to = at, hue = '') {
  if (s.events.length >= 48) s.events.shift();
  s.events.push({type, tick: s.tick, x: at.x, y: at.y, tx: to.x, ty: to.y, hue});
}

export function spawn(s, type, p, wave = false) {
  const max = TYPES[type].hp + s.stage;
  s.rogues.push({
    id: s.nextId++, x: p.x, y: p.y, type, max, hp: max, wave, path: [],
    facing: -1, flash: 0, wait: 8, wind: 0, lock: null, awake: wave,
  });
  if (wave) signal(s, 'inlet', p);
}

function closest(chart, from, units, radius, requireClear) {
  let best = null, distance = radius ** 2;
  for (const u of units) {
    if (!u.hp) continue;
    const next = d2(from, u);
    if (next > distance || (best && next === distance)) continue;
    if (requireClear && !clear(chart, from, u)) continue;
    distance = next;
    best = u;
  }
  return best;
}

export function covered(chart, bot) {
  return !bot.path.length && tile(chart, bot) === '+';
}

export function shielded(s, bot) {
  const sol = s.bots[1];
  return sol.hp > 0 && sol.boost > 0 && near(sol, bot, DOME);
}

function mend(s, medic) {
  if (s.tick % HZ !== 0) return;
  const chart = CHARTS[s.stage];
  const patients = s.bots.filter(b => b.hp && b.hp < b.max && near(medic, b, 220) && clear(chart, medic, b));
  patients.sort((a, b) => a.hp * b.max - b.hp * a.max);
  for (const patient of medic.boost ? patients : patients.slice(0, 1)) {
    patient.hp = Math.min(patient.max, patient.hp + (medic.boost ? 8 : 2));
    signal(s, 'heal', patient);
  }
}

function crewStep(s, bot) {
  const chart = CHARTS[s.stage];
  for (const key of ['wait', 'jam', 'boost', 'recharge', 'flash']) if (bot[key]) bot[key]--;
  if (!bot.hp) return;
  const marked = bot.target === null ? null : s.rogues.find(f => f.id === bot.target && f.hp);
  if (bot.target !== null && !marked) {
    bot.target = null;
    stop(bot);
  }
  if (marked) {
    if (near(bot, marked, bot.reach) && clear(chart, bot, marked)) stop(bot);
    else if (!bot.path.length || s.tick % 10 === bot.id) pursue(chart, bot, marked);
  }
  let speed = bot.speed;
  if (bot.id === 0 && bot.boost) speed += 3;
  if (bot.jam) speed = Math.max(2, speed >> 1);
  walk(chart, bot, speed);
  if (bot.id === 3) mend(s, bot);
  if (bot.wait) return;
  const focus = marked && near(bot, marked, bot.reach) && clear(chart, bot, marked);
  const target = focus ? marked : closest(chart, bot, s.rogues, bot.reach, true);
  if (!target) return;
  bot.facing = target.x < bot.x ? -1 : 1;
  bot.wait = bot.id === 2 && bot.boost ? 10 : bot.period;
  const power = focus ? Math.ceil(bot.power * 1.5) : bot.path.length ? Math.ceil(bot.power * 0.8) : bot.power;
  bot.damage += Math.min(power, target.hp);
  target.hp = Math.max(0, target.hp - power);
  target.awake = true;
  target.flash = 5;
  signal(s, 'pulse', bot, target, bot.color);
  if (!target.hp) {
    s.disabled++;
    signal(s, 'pop', target);
  }
}

function hit(s, enemy, bot) {
  const chart = CHARTS[s.stage];
  let loss = TYPES[enemy.type].pulse + Math.floor(s.stage / 3);
  if (covered(chart, bot)) {
    loss = Math.ceil(loss / 2);
    s.absorbed++;
  }
  if (shielded(s, bot)) loss = Math.ceil(loss / 3);
  bot.hp = Math.max(0, bot.hp - loss);
  bot.flash = 8;
  if (enemy.type === 'j') bot.jam = HZ * 2;
  if (bot.hp) return;
  bot.boost = 0;
  bot.path = [];
  bot.target = null;
  signal(s, 'down', bot);
}

function resolve(s, enemy, def) {
  const chart = CHARTS[s.stage], point = enemy.lock;
  if (enemy.type === 'g') {
    signal(s, 'pool', point);
    for (const bot of s.bots) if (bot.hp && near(bot, point, POOL) && clear(chart, point, bot)) hit(s, enemy, bot);
  } else {
    const bot = s.bots[point.id];
    if (bot.hp && near(enemy, bot, def.reach + 30) && clear(chart, enemy, bot)) {
      signal(s, 'sting', enemy, bot);
      hit(s, enemy, bot);
    }
  }
  enemy.lock = null;
  enemy.wait = def.wait;
}

function rogueStep(s, enemy) {
  const chart = CHARTS[s.stage], def = TYPES[enemy.type];
  if (enemy.flash) enemy.flash--;
  if (enemy.wind) {
    if (!--enemy.wind) resolve(s, enemy, def);
    return;
  }
  if (enemy.wait) enemy.wait--;
  const exposed = closest(chart, enemy, s.bots, def.reach, true);
  if (exposed) {
    enemy.awake = true;
    enemy.facing = exposed.x < enemy.x ? -1 : 1;
    stop(enemy);
    if (!enemy.wait) {
      enemy.lock = {id: exposed.id, x: exposed.x, y: exposed.y};
      enemy.wind = def.wind;
      if (enemy.type === 'g') signal(s, 'warning', exposed);
    }
    return;
  }
  if (!def.speed) return;
  if (s.tick % 12 === enemy.id % 12 || !enemy.path.length && enemy.awake) {
    const target = closest(chart, enemy, s.bots, enemy.awake ? 32 * UNIT : 5 * UNIT, !enemy.awake);
    if (target) {
      enemy.awake = true;
      // Approaching the occupied relay keeps defence waves on the objective.
      const aim = enemy.wave && s.relay?.active && !near(enemy, s.relay, 155) ? s.relay : target;
      pursue(chart, enemy, aim);
    }
  }
  walk(chart, enemy, def.speed);
}

export function tickDrones(s) {
  // Stable crew and launch order. Disabling a rogue cancels its wind-up.
  for (const bot of s.bots) crewStep(s, bot);
  s.rogues = s.rogues.filter(e => e.hp);
  for (const enemy of s.rogues) rogueStep(s, enemy);
}
