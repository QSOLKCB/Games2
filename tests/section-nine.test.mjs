// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../squadcommand/vendor/vanillajs/modules/time/index.js';
import {COLS, ROWS, UNIT, HZ, MISSIONS} from '../squadcommand/src/charts.js';
import {CHARTS, cell, centre, clear, slots, route, walk, tile, FORMATIONS} from '../squadcommand/src/routes.js';
import {CREW, COST, attributes, openLog, newLog, balance, checkLog, refit, recordReturn} from '../squadcommand/src/crew.js';
import {newRun, order, liveMask, step, objective} from '../squadcommand/src/mission.js';
import {spawn, shielded, covered, tickDrones} from '../squadcommand/src/drones.js';
import {cues, score} from '../squadcommand/src/sound.js';
import {drive, nextRefit} from './section-driver.mjs';

const move = (s, x, y) => order(s, {kind: 'move', x, y});
const pick = (s, mask) => order(s, {kind: 'select', mask});
const act = (s, kind) => order(s, {kind});
function run(s, ticks) { for (let i = 0; i < ticks; i++) step(s); }
function bare() {
  // Isolated mechanics fixtures only. Campaign routes below use fresh starts.
  const s = newRun();
  s.rogues = [];
  return s;
}

test('all ten island charts have connected water-free paths to every post, enemy, inlet and cache', () => {
  assert.equal(MISSIONS.length, 10);
  assert.equal(new Set(MISSIONS.map(m => m.rows.join(''))).size, 10);
  assert.equal(new Set(MISSIONS.map(m => m.steps.map(l => l.kind).join())).size, 10);
  const classes = new Set(), objectives = new Set();
  for (const [index, chart] of CHARTS.entries()) {
    const spec = MISSIONS[index];
    assert.equal(spec.steps.at(-1).kind, 'evac');
    assert.equal(spec.steps.at(-1).marks, 'X');
    const all = [...Object.values(chart.marks), ...chart.starts];
    for (const spot of all) {
      const trail = route(chart, {...chart.marks.S, path: []}, spot);
      assert.ok(trail && trail.length < COLS * ROWS);
      assert.ok(trail.every(point => chart.grid.walkable(cell(point))));
    }
    for (const b of chart.starts) classes.add(b.type);
    let count = chart.starts.length;
    for (const leg of spec.steps) {
      objectives.add(leg.kind);
      for (const [delay, gate, foes] of leg.waves) {
        assert.ok(delay >= 0 && chart.marks[gate]);
        if (leg.kind === 'hold') assert.ok((delay + 1) * HZ < leg.ticks);
        count += foes.length;
      }
    }
    assert.ok(count < 80);
  }
  assert.deepEqual([...classes].sort(), ['g', 'j', 'k', 'm', 'o']);
  assert.deepEqual([...objectives].sort(), ['escort', 'evac', 'hold', 'link', 'rescue', 'scan']);
});

test('four crew have independent routes, damage, posts, targets and ability timers', () => {
  const s = newRun(), initial = structuredClone(s.bots);
  pick(s, 1); assert.ok(move(s, 2, 2));
  pick(s, 2); assert.ok(move(s, 3, 9));
  pick(s, 4); assert.ok(order(s, {kind: 'focus', id: 11}));
  pick(s, 8); assert.ok(act(s, 'boost'));
  run(s, 15);
  assert.equal(s.bots[0].path.at(-1).y, centre([2, 2]).y);
  assert.equal(s.bots[1].path.at(-1).x, centre([3, 9]).x);
  assert.equal(s.bots[2].target, 11);
  assert.equal(s.bots[3].x, initial[3].x);
  assert.ok(s.bots[3].boost > 0 && s.bots.slice(0, 3).every(b => !b.boost));
  assert.ok(s.bots.slice(0, 3).every((b, i) => b.x !== initial[i].x || b.y !== initial[i].y));
  pick(s, 1);
  assert.ok(act(s, 'stop'));
  run(s, 18);
  assert.equal(s.bots[0].path.length, 0);
  assert.notEqual(s.bots[1].path.length, 0);
  assert.equal(new Set(s.bots.map(b => b.power)).size, 4);
});

test('three formations occupy distinct cells, respect another group and route around blocked placements', () => {
  const s = bare(), chart = CHARTS[0];
  const lines = FORMATIONS.map((name, i) => slots(chart, centre([9, 4]), 4, i));
  assert.equal(new Set(lines.map(row => JSON.stringify(row))).size, 3);
  for (const row of lines) {
    assert.equal(new Set(row.map(p => cell(p).join())).size, 4);
    assert.ok(row.every(p => chart.grid.walkable(cell(p))));
  }
  pick(s, 3); move(s, 3, 5);
  pick(s, 12); move(s, 3, 5);
  run(s, 300);
  assert.equal(new Set(s.bots.map(b => cell(b).join())).size, 4);
  assert.ok(s.bots.every(b => b.path.length === 0));
});

test('redirect mid-stride stays cardinal, no wall clipping, invalid terrain keeps last orders', () => {
  const s = bare(), chart = CHARTS[0];
  move(s, 16, 2);
  for (let i = 0; i < 520; i++) {
    if (i === 61) assert.ok(move(s, 17, 8));
    if (i === 94) {
      const before = structuredClone(s);
      assert.equal(move(s, 5, 2), false);
      assert.equal(move(s, 0, 0), false);
      assert.deepEqual(s, before);
    }
    const xy = s.bots.map(b => [b.x, b.y]);
    step(s);
    for (const [k, b] of s.bots.entries()) {
      assert.ok(chart.grid.walkable(cell(b)));
      assert.ok(xy[k][0] === b.x || xy[k][1] === b.y);
    }
  }
  assert.ok(s.bots.every(b => b.path.length === 0));
});

test('command schema rejects unknown keys, invalid bits, bad coordinates and executable data atomically', () => {
  for (const index of [-1, 10, 0.5, Infinity, NaN, '0', null]) assert.throws(() => newRun(index));
  const s = newRun(), before = structuredClone(s);
  let touched = false;
  const invalid = [null, [], {kind: 'select', mask: 0}, {kind: 'pause'}, {kind: 'form', slot: 3},
    {kind: 'move', x: 5, y: 1.1}, {kind: 'move', x: 20, y: 3}, {kind: 'focus', id: Infinity},
    {kind: 'patch', free: true}, {kind: 'select', mask: 16}, {kind: 'move', x: 0, y: NaN},
    {get kind() { touched = true; }}, {kind: 'select', get mask() { touched = true; }}];
  for (const cmd of invalid) assert.throws(() => order(s, cmd));
  assert.equal(order(s, {kind: 'focus', id: 55}), false);
  assert.equal(touched, false);
  assert.deepEqual(s, before);
  for (let i = 0; i < 24; i++) assert.ok(pick(s, 2));
  assert.equal(pick(s, 1), false);
  step(s);
  assert.ok(pick(s, 1));
});

test('closed basalt corners stop pulses while silt halves movement', () => {
  const chart = CHARTS[0];
  assert.equal(clear(chart, centre([4, 2]), centre([7, 2])), false);
  assert.equal(clear(chart, centre([4, 2]), centre([5, 1])), false);
  assert.ok(clear(chart, centre([4, 1]), centre([7, 1])));
  const slow = {...centre([7, 6]), path: [centre([8, 6])]};
  assert.equal(tile(CHARTS[1], slow), ':');
  walk(CHARTS[1], slow, 6);
  assert.equal(slow.x, centre([7, 6]).x + 3);
});

function incoming({reeds = false, dome = false, type = 'k'} = {}) {
  const s = bare(), pip = s.bots[0];
  Object.assign(pip, centre([4, reeds ? 7 : 6]));
  Object.assign(s.bots[1], centre([3, 6]));
  for (const b of s.bots) b.wait = 20;
  if (dome) { pick(s, 2); act(s, 'boost'); }
  assert.equal(covered(CHARTS[0], pip), reeds);
  assert.equal(shielded(s, pip), dome);
  spawn(s, type, centre([5, reeds ? 7 : 6]));
  const e = s.rogues[0];
  e.wait = 0;
  tickDrones(s);
  assert.ok(e.wind);
  assert.equal(pip.hp, pip.max);
  run(s, e.wind);
  return s;
}

test('reeds halve incoming damage, a guard dome stacks, a Moth slows its target', () => {
  for (const [opts, loss] of [[{}, 10], [{reeds: true}, 5], [{dome: true}, 4], [{reeds: true, dome: true}, 2]]) {
    const s = incoming(opts);
    assert.equal(s.bots[0].max - s.bots[0].hp, loss);
    assert.equal(s.absorbed, Number(!!opts.reeds));
  }
  assert.ok(incoming({type: 'j'}).bots[0].jam);
});

test('a Crab marks a fixed pool which moving away avoids', () => {
  const s = bare(), at = centre([4, 6]);
  Object.assign(s.bots[0], at);
  spawn(s, 'g', centre([6, 6]));
  s.rogues[0].wait = 0;
  for (const b of s.bots) b.wait = 100;
  step(s);
  const clone = structuredClone(s);
  assert.equal(s.rogues[0].lock.id, 0);
  pick(s, 1);
  move(s, 0, 6);
  run(s, 58); run(clone, 58);
  assert.equal(s.bots[0].hp, s.bots[0].max);
  assert.ok(clone.bots[0].hp < s.bots[0].hp);
});

test('a focus order concentrates pulses and increases their strength', () => {
  const s = bare();
  spawn(s, 'k', centre([3, 6]));
  spawn(s, 'k', centre([2, 4]));
  for (const b of s.bots.slice(1)) b.wait = 5;
  const auto = structuredClone(s);
  pick(s, 1);
  assert.ok(order(s, {kind: 'focus', id: s.rogues[1].id}));
  step(s); step(auto);
  assert.equal(auto.bots[0].damage, 8);
  assert.equal(s.bots[0].damage, 12);
  assert.equal(s.rogues[0].hp, s.rogues[0].max);
  assert.equal(auto.rogues[1].hp, auto.rogues[1].max);
});

test('kits only spend on selected patients and the gold case can only be collected once', () => {
  const s = bare();
  assert.equal(act(s, 'patch'), false);
  assert.equal(s.packs, 2);
  s.bots[1].hp = 0;
  s.bots[3].hp = 5;
  pick(s, 2);
  assert.ok(act(s, 'patch'));
  assert.equal(s.bots[1].hp, 48);
  assert.equal(s.bots[3].hp, 5);
  assert.equal(s.recoveries, 1);
  pick(s, 8);
  assert.ok(act(s, 'patch'));
  assert.equal(act(s, 'patch'), false);
  assert.equal(s.bots[3].hp, 53);
  move(s, 12, 9);
  run(s, 500);
  assert.equal(s.cargo, true);
  assert.equal(s.packs, 1);
});

test('Pip accelerates first aid, then waits for recharge', () => {
  const s = bare(), plain = bare();
  for (const game of [s, plain]) Object.assign(game.bots[0], CHARTS[0].marks.A);
  pick(s, 1);
  assert.ok(act(s, 'boost'));
  assert.equal(act(s, 'boost'), false);
  run(s, HZ * 2); run(plain, HZ * 2);
  assert.equal(s.chicks.length, 1);
  assert.equal(plain.chicks.length, 0);
  assert.equal(plain.progress, HZ * 2);
  run(s, HZ * 20);
  assert.ok(act(s, 'boost'));
});

test('a dropped chick blocks evacuation until another rescuer picks it up', () => {
  const s = bare(), chart = CHARTS[0];
  Object.assign(s.bots[0], chart.marks.A);
  run(s, objective(s).ticks);
  assert.equal(s.chicks[0].rider, 0);
  s.bots[0].hp = 0;
  const live = s.bots.slice(1);
  for (const b of live) Object.assign(b, chart.marks.X);
  run(s, HZ * 2);
  assert.equal(s.chicks[0].rider, null);
  assert.equal(s.progress, 0);
  Object.assign(live[0], chart.marks.A);
  step(s);
  assert.equal(s.chicks[0].rider, 1);
  Object.assign(live[0], chart.marks.X);
  run(s, HZ * 2);
  assert.equal(s.phase, 'won');
});

test('linked switches require simultaneous occupation and an exhausted crew can fail', () => {
  const s = newRun(3);
  s.rogues = [];
  Object.assign(s.bots[0], s.posts[0]);
  run(s, 60);
  assert.equal(s.progress, 0);
  Object.assign(s.bots[1], s.posts[1]);
  run(s, 45);
  assert.equal(s.progress, 45);
  Object.assign(s.bots[0], CHARTS[3].marks.S);
  step(s);
  assert.equal(s.progress, 0);
  for (const b of s.bots.slice(1)) b.hp = 0;
  s.packs = 0;
  step(s);
  assert.equal(s.phase, 'playing', 'one more kit still reachable');
  s.cargo = true;
  step(s);
  assert.equal(s.reason, 'Too few crew for the link');
});

test('an abandoned buoy drains to defeat and a distant skiff waits', () => {
  const hold = newRun(2);
  hold.rogues = [];
  Object.assign(hold.bots[0], hold.posts[0]);
  step(hold);
  assert.ok(hold.relay.active);
  Object.assign(hold.bots[0], CHARTS[2].marks.S);
  run(hold, 350);
  assert.equal(hold.phase, 'lost');
  assert.equal(hold.reason, 'Buoy overwhelmed');
  const tow = newRun(4);
  tow.rogues = [];
  const before = structuredClone(tow.ferry);
  run(tow, 75);
  assert.deepEqual(tow.ferry, before);
  pick(tow, 3); act(tow, 'tow');
  run(tow, 220);
  assert.ok(tow.ferry.active && tow.ferry.path.length < before.path.length);
  assert.deepEqual(tow.bots.map(b => b.escort), [true, true, false, false]);
});

test('eventual timeout and total shutdown latch defeat and all late commands are ignored', () => {
  const s = newRun();
  run(s, s.limit);
  assert.equal(s.phase, 'lost');
  assert.equal(s.reason, 'Tide reached the launch');
  const quiet = structuredClone(s);
  run(s, 300);
  assert.equal(move(s, 5, 6), false);
  assert.deepEqual(s, quiet);
  const full = newRun();
  for (const b of full.bots) b.hp = 0;
  step(full);
  assert.equal(full.reason, 'Crew offline');
  assert.equal(newRun().phase, 'playing');
});

test('clock bounds, pause and variable presentation rates preserve identical simulation', () => {
  function project(hz) {
    const clock = new FixedClock({step: 1 / HZ, maxFrame: 0.1, maxSteps: 3});
    const s = newRun();
    move(s, 16, 2);
    const before = structuredClone(s);
    clock.setPaused(true);
    clock.advance(3600, () => step(s));
    assert.deepEqual(s, before);
    clock.setPaused(false);
    for (let i = 0; i < hz * 5; i++) clock.advance(1 / hz, () => step(s));
    assert.equal(s.tick, 150);
    const gap = clock.advance(900, () => step(s));
    assert.equal(gap.steps, 3);
    assert.ok(gap.dropped > 899);
    return s;
  }
  assert.deepEqual(project(30), project(144));
  assert.deepEqual(project(60), project(59));
});

test('distinct returns and best records accumulate without farming unearned kit', () => {
  const initial = newLog();
  let log = recordReturn(initial, 0, 3, false, 900);
  assert.equal(balance(initial), 0);
  assert.equal(balance(log), 2);
  log = recordReturn(log, 0, 12, true, 885);
  assert.equal(balance(log), 3);
  assert.equal(log.sorties[0].intact, false);
  log = recordReturn(log, 0, 15, true, 1100);
  assert.equal(balance(log), 4);
  assert.equal(log.sorties[0].best, 885);
  assert.equal(attributes(log, 2).returns, 1);
  for (const i of [1, 2]) log = recordReturn(log, i, 15, false, 1300);
  assert.equal(attributes(log, 2).rank, 1);
  assert.equal(attributes(log, 2).max, CREW[2].hull + 5);
  for (const cost of COST) {
    const bank = balance(log);
    log = refit(log, 2);
    assert.equal(balance(log), bank - cost);
  }
  assert.equal(refit(log, 2), null);
  assert.equal(refit(log, 1), null);
  assert.equal(attributes(log, 2).power, CREW[2].power + 4);
});

test('crew store rejects stale, malformed, sparse, oversized, overdrawn or executable data', () => {
  const good = newLog();
  for (const raw of ['?', '{}', ' '.repeat(4096), '{"version":2}', 'null', JSON.stringify({...good, parts:[3,3,3,3]})]) {
    let writes = 0;
    const db = openLog({getItem() { return raw; }, setItem() { writes++; }});
    assert.equal(db.status, 'invalid');
    assert.deepEqual(db.read(), good);
    db.change(x => recordReturn(x, 0, 15, true, 501));
    assert.equal(writes, 0);
    assert.equal(balance(db.read()), 4);
  }
  assert.throws(() => checkLog({...good, parts: new Array(4)}));
  assert.throws(() => checkLog({...good, version: 2}));
  assert.throws(() => checkLog({...good, unknown: true}));
  const accepted = recordReturn(good, 1, 10, true, 1024);
  for (const bad of [{intact:true}, {cargo:1}, {crew:17}, {best:Infinity}, {best:0}, {best:1000000}]) {
    const invalid = structuredClone(accepted);
    Object.assign(invalid.sorties[1], bad);
    assert.throws(() => checkLog(invalid));
  }
  let touches = 0;
  assert.throws(() => checkLog({...good, get parts() { touches++; }}));
  assert.equal(touches, 0);
});

test('session fallback, detached records and fresh reads preserve prior progress', () => {
  let raw = null;
  const storage = {getItem() { return raw; }, setItem(key, data) { raw = data; }};
  const one = openLog(storage), two = openLog(storage);
  one.change(old => recordReturn(old, 0, 15, true, 650));
  two.change(old => refit(old, 0));
  assert.equal(balance(two.read()), 2);
  assert.equal(one.change(old => refit(old, 0)), false);
  one.read().parts[0] = 99;
  assert.equal(one.read().parts[0], 1);
  storage.setItem = () => { throw Error('quota'); };
  one.change(old => recordReturn(old, 1, 15, false, 1030));
  assert.equal(one.status, 'session');
  assert.equal(balance(one.read()), 5);
  assert.equal(balance(openLog(storage).read()), 2);
});

test('bounded stereo music and calls render non-empty and deterministic PCM', () => {
  const keys = [0, 1, 2, 3, 4, 5, ...Object.keys(cues)];
  for (const key of keys) {
    const tune = score(key), pcm = tune.renderAll();
    assert.ok(tune.eventCount <= 52);
    assert.equal(pcm.length, tune.frames * 2);
    assert.ok(pcm.some(Boolean));
    assert.deepEqual(tune.renderRange(7, 500), pcm.slice(14, 1014));
  }
  assert.throws(() => score('invalid'));
});

function career(cadence) {
  let book = newLog();
  const games = [];
  for (const [stage, spec] of MISSIONS.entries()) {
    const s = newRun(stage, book), replay = newRun(stage, book);
    const {legs, log, peak} = drive(s, {step, order}, cadence, now => {
      assert.ok(now.tick <= now.limit);
      assert.ok(now.packs >= 0 && now.packs <= 3);
      assert.ok(now.events.length <= 48);
      assert.ok(now.incoming.length <= 12);
      for (const b of [...now.bots, ...now.rogues, ...(now.ferry ? [now.ferry] : [])]) {
        assert.ok(Number.isSafeInteger(b.x) && Number.isSafeInteger(b.y));
        assert.ok(!'~#'.includes(tile(CHARTS[stage], b)));
        assert.ok(b.path.length <= COLS * ROWS);
        if ('hp' in b) assert.ok(b.hp >= 0 && b.hp <= b.max);
      }
    });
    assert.equal(s.phase, 'won', spec.name);
    assert.equal(legs.length, spec.steps.length);
    assert.equal(s.chicks.length, spec.steps.filter(x => x.kind === 'rescue').length);
    assert.ok(s.chicks.every(c => s.bots[c.rider].hp > 0));
    assert.ok(s.disabled > 0 && peak < 80);
    let cursor = 0;
    while (replay.phase === 'playing') {
      while (log[cursor]?.at === replay.tick) {
        const {at, ...input} = log[cursor++];
        assert.ok(order(replay, input));
      }
      step(replay);
    }
    assert.equal(cursor, log.length);
    assert.deepEqual(replay, s);
    step(s);
    assert.deepEqual(replay, s);
    book = recordReturn(book, stage, liveMask(s), s.cargo, s.tick);
    for (;;) {
      const upgraded = refit(book, nextRefit(book));
      if (!upgraded) break;
      book = upgraded;
    }
    games.push(s);
  }
  assert.equal(book.sorties.filter(Boolean).length, 10);
  assert.ok(games[9].disabled > games[0].disabled);
  assert.ok(games.some(s => s.cargo) && games.some(s => s.absorbed > 0) && games.some(s => s.used > 0));
  return games;
}

test('earned career clears all ten missions at 30-tick decisions and replays exactly', () => {
  const games = career(HZ);
  assert.deepEqual(games.map(s => s.tick), [707, 971, 1329, 939, 1433, 1859, 2099, 2651, 3101, 3940]);
  assert.ok(games.every(s => liveMask(s) === 15));
});

test('a different command rhythm also completes and replays the campaign', () => {
  assert.equal(career(45).at(-1).reason, 'All ten beacons alight');
});
