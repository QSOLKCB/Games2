// SPDX-License-Identifier: Apache-2.0
import {combatInteger, combatRecord} from '../vendor/vanillajs/modules/combat2d/index.js';
import {COLS, ROWS, UNIT, HZ, MISSIONS} from './charts.js';
import {CREW, BOOST, RECHARGE, newLog, checkLog, attributes} from './crew.js';
import {CHARTS, FORMATIONS, cell, centre, clear, near, route, slots, stop, walk} from './routes.js';
import {spawn, signal, tickDrones} from './drones.js';

export const RADII = {rescue: 109, scan: 109, hold: 163, link: 99, escort: 208, evac: 218};
export const LABELS = {
  rescue: 'Rescue the chick', scan: 'Survey the gauge', hold: 'Defend the buoy',
  link: 'Hold all switches together', escort: 'Escort the skiff', evac: 'Extract all survivors',
};

export const objective = s => MISSIONS[s.stage].steps[s.leg];
export const active = s => s.bots.filter(bot => bot.hp);
export const group = s => active(s).filter(bot => s.mask & (1 << bot.id));
export const liveMask = s => active(s).reduce((mask, b) => mask | (1 << b.id), 0);
export const carriers = s => s.chicks.filter(c => c.rider !== null);
export const atPost = (bot, p, radius) => !bot.path.length && near(bot, p, radius);

function beginLeg(s) {
  const chart = CHARTS[s.stage], leg = objective(s);
  s.posts = [...leg.marks].map(mark => ({...chart.marks[mark], mark, lit: false}));
  s.progress = 0;
  s.legAge = 0;
  s.relay = leg.kind === 'hold' ? {...s.posts[0], hp: 100, active: false} : null;
  s.ferry = null;
  if (leg.kind === 'escort') {
    const ferry = {...s.posts[0], active: false, path: [], facing: 1, trail: []};
    ferry.path = route(chart, ferry, s.posts[1]);
    ferry.length = ferry.path.length;
    s.ferry = ferry;
  }
}

export function newRun(stage = 0, log = newLog()) {
  combatInteger(stage, 'mission', 0, MISSIONS.length - 1);
  checkLog(log);
  const chart = CHARTS[stage];
  const starts = slots(chart, chart.marks.S, CREW.length, 0);
  const bots = starts.map((p, id) => {
    const stats = attributes(log, id);
    return {...p, id, ...stats, hp: stats.max, facing: 1, path: [], target: null,
      escort: false, boost: 0, recharge: 0, wait: 0, jam: 0, flash: 0, damage: 0};
  });
  const s = {
    phase: 'playing', reason: '', tick: 0, limit: MISSIONS[stage].seconds * HZ, stage,
    leg: 0, bots, rogues: [], mask: 15, formation: 0, packs: 2, cargo: false,
    nextId: 10, chicks: [], events: [], incoming: [], disabled: 0, absorbed: 0,
    orders: 0, used: 0, recoveries: 0, commands: 0,
  };
  for (const p of chart.starts) spawn(s, p.type, p);
  beginLeg(s);
  return s;
}

function direct(s, point, team, escort) {
  const chart = CHARTS[s.stage];
  const reserve = active(s).filter(b => !team.includes(b)).map(b => b.path.at(-1) ?? b);
  const goals = slots(chart, point, team.length, s.formation, reserve);
  if (goals.length !== team.length) return false;
  const paths = goals.map((goal, i) => route(chart, team[i], goal));
  if (paths.some(p => !p)) return false;
  team.forEach((bot, i) => {
    bot.target = null;
    bot.escort = escort;
    bot.path = paths[i];
  });
  signal(s, 'order', point);
  return true;
}

// All commands come through this boundary, including pad and touch commands.
// Rejected orders leave paths, resources and the accepted command count intact.
export function order(s, input) {
  if (!input || typeof input !== 'object' || !Object.hasOwn(Object.getOwnPropertyDescriptor(input, 'kind') ?? {}, 'value'))
    throw TypeError('command record');
  const {kind} = input;
  const fields = {
    select: ['mask'], move: ['x', 'y'], focus: ['id'], form: ['slot'],
    patch: [], boost: [], stop: [], tow: [],
  };
  if (typeof kind !== 'string' || !Object.hasOwn(fields, kind)) throw RangeError('command kind');
  combatRecord(input, ['kind', ...fields[kind]]);
  if (kind === 'focus') combatInteger(input.id, 'rogue id', 10, 255);
  if (s.phase !== 'playing' || s.commands >= 24) return false;
  const team = group(s);
  if (kind === 'select') {
    s.mask = combatInteger(input.mask, 'selection', 1, 15);
  } else if (kind === 'form') {
    s.formation = combatInteger(input.slot, 'formation', 0, FORMATIONS.length - 1);
  } else if (kind === 'patch') {
    const patients = s.bots.filter(b => (s.mask & (1 << b.id)) && b.hp < b.max);
    if (!s.packs || !patients.length) return false;
    for (const bot of patients) {
      if (!bot.hp) s.recoveries++;
      bot.hp = Math.min(bot.max, bot.hp + 48);
      bot.jam = 0;
      signal(s, 'heal', bot);
    }
    s.packs--;
    s.used++;
  } else {
    if (!team.length) return false;
    if (kind === 'move') {
      const x = combatInteger(input.x, 'column', 0, COLS - 1);
      const y = combatInteger(input.y, 'row', 0, ROWS - 1);
      if (!direct(s, centre([x, y]), team, false)) return false;
    } else if (kind === 'tow') {
      if (!s.ferry || !direct(s, centre(cell(s.ferry)), team, true)) return false;
    } else if (kind === 'boost') {
      const ready = team.filter(b => !b.recharge);
      if (!ready.length) return false;
      for (const b of ready) {
        b.boost = BOOST;
        b.recharge = RECHARGE;
        signal(s, 'boost', b, b, b.color);
      }
    } else {
      const enemy = kind === 'focus' && s.rogues.find(e => e.id === input.id);
      if (kind === 'focus' && !enemy) return false;
      for (const b of team) {
        stop(b);
        b.escort = false;
        b.target = enemy ? enemy.id : null;
      }
      if (enemy) signal(s, 'focus', enemy);
    }
  }
  s.commands++;
  s.orders++;
  return true;
}

function finish(s, phase, reason) {
  s.phase = phase;
  s.reason = reason;
  signal(s, phase, s.posts[0]);
}

function complete(s) {
  if (objective(s).kind === 'evac') {
    finish(s, 'won', s.stage === MISSIONS.length - 1 ? 'All ten beacons alight' : 'Crew aboard');
    return;
  }
  signal(s, 'complete', s.posts.at(-1));
  // Finishing a field task tops up working crew. A shutdown still needs a pack.
  for (const bot of active(s)) bot.hp = Math.min(bot.max, bot.hp + 18);
  for (const bot of s.bots) if (bot.escort) {
    bot.escort = false;
    stop(bot);
  }
  s.leg++;
  beginLeg(s);
}

function forecast(s, leg) {
  for (const [time, inlet, types] of leg.waves) {
    if (time * HZ !== s.legAge) continue;
    const gate = CHARTS[s.stage].marks[inlet];
    for (const [i, type] of [...types].entries())
      s.incoming.push({...gate, type, tick: s.tick + HZ + 10 * i});
  }
  s.legAge++;
}

function tow(s) {
  const chart = CHARTS[s.stage], ferry = s.ferry;
  const close = active(s).some(b => near(b, ferry, RADII.escort) && clear(chart, b, ferry));
  if (close) ferry.active = true;
  s.posts[0].lit = close;
  if (ferry.active) forecast(s, objective(s));
  if (close) {
    const length = ferry.path.length;
    walk(chart, ferry, 3);
    if (length !== ferry.path.length) {
      ferry.trail.unshift(centre(cell(ferry)));
      if (ferry.trail.length > 4) ferry.trail.pop();
    }
  }
  if (!ferry.path.length) return complete(s);
  if (s.tick % 8 !== 0 || !s.bots.some(b => b.escort && b.hp)) return;
  // Assigned crew follow the turns of the skiff. Unassigned members keep
  // their own destinations, even if one is manually guiding the skiff.
  const followers = active(s).filter(b => b.escort);
  const aims = slots(chart, centre(cell(ferry)), followers.length, s.formation);
  followers.forEach((b, i) => {
    const goal = i === 0 ? ferry.path[0] : ferry.trail[i - 1] ?? aims[i];
    if (goal && !near(b.path.at(-1) ?? b, goal, 1)) b.path = route(chart, b, goal) ?? b.path;
  });
}

function objectives(s) {
  const leg = objective(s), chart = CHARTS[s.stage], team = active(s);
  if (leg.kind === 'escort') return tow(s);
  const radius = RADII[leg.kind];
  const staffed = s.posts.map(p => {
    const keeper = team.find(b => atPost(b, p, radius) && clear(chart, b, p));
    p.lit = !!keeper;
    return keeper;
  });
  let working = staffed.every(Boolean);
  if (leg.kind === 'evac') {
    working = team.every(b => atPost(b, s.posts[0], radius)) && carriers(s).length === s.chicks.length;
    s.posts[0].lit = working;
  }
  if (s.relay) {
    const relay = s.relay;
    if (working) relay.active = true;
    if (!relay.active) return;
    if (s.legAge % 10 === 9) {
      const threats = s.rogues.filter(e => near(e, relay, 138) && clear(chart, e, relay));
      relay.hp = Math.max(0, relay.hp - 2 * threats.length - (working ? 0 : 3));
      if (!relay.hp) return finish(s, 'lost', 'Buoy overwhelmed');
    }
  }
  forecast(s, leg);
  if (!working) {
    if (!s.relay) s.progress = 0;
    return;
  }
  const rush = ['scan', 'rescue'].includes(leg.kind) && staffed[0].id === 0 && staffed[0].boost;
  s.progress = Math.min(leg.ticks, s.progress + (rush ? 2 : 1));
  if (s.progress < leg.ticks) return;
  if (leg.kind === 'rescue') {
    const bot = staffed[0];
    s.chicks.push({x: bot.x, y: bot.y, rider: bot.id});
  }
  complete(s);
}

function pickups(s) {
  const chart = CHARTS[s.stage];
  for (const bot of active(s)) {
    if (!s.cargo && near(bot, chart.marks.$, 68)) {
      s.cargo = true;
      s.packs++;
      signal(s, 'salvage', chart.marks.$);
    }
  }
  for (const c of s.chicks) {
    if (c.rider !== null && !s.bots[c.rider].hp) {
      c.rider = null;
      signal(s, 'drop', c);
    }
    if (c.rider === null) {
      const rescuer = active(s).find(b => near(b, c, UNIT) && clear(chart, b, c));
      if (!rescuer) continue;
      c.rider = rescuer.id;
      signal(s, 'salvage', c);
    }
    const bot = s.bots[c.rider];
    c.x = bot.x;
    c.y = bot.y;
  }
}

export function step(s) {
  if (s.phase !== 'playing') return;
  s.tick++;
  s.commands = 0;
  s.events = s.events.filter(e => s.tick - e.tick < 20);
  for (const entry of s.incoming) if (s.tick === entry.tick) spawn(s, entry.type, entry, true);
  s.incoming = s.incoming.filter(e => e.tick > s.tick);
  tickDrones(s);
  if (!liveMask(s)) return finish(s, 'lost', 'Crew offline');
  pickups(s);
  if (!s.packs && s.cargo && active(s).length < 3) {
    const needed = MISSIONS[s.stage].steps.slice(s.leg).some(leg =>
      leg.kind === 'link' && leg.marks.length > active(s).length);
    if (needed) return finish(s, 'lost', 'Too few crew for the link');
  }
  objectives(s);
  if (s.phase === 'playing' && s.tick >= s.limit) finish(s, 'lost', 'Tide reached the launch');
}
