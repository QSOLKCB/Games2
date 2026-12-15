// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {ARENAS, goals, aceStatus} from '../space-arena/src/arenas.js';
import {newRun, step, HZ, U, WIDTH, HEIGHT, IDLE, COOLDOWN} from '../space-arena/src/game.js';
import {cues, score} from '../space-arena/src/sound.js';
import {FixedClock} from '../space-arena/vendor/vanillajs/modules/time/index.js';

// Focused fixtures isolate mechanics. The stress test below uses untouched starts.
function quiet(stage = 0) {
  const s = newRun(stage);
  s.enemies = [];
  s.nextSpawn = ARENAS[stage].seconds * HZ;
  return s;
}
const at = (x, y) => ({x:x * U, y:y * U});
const event = (s, kind) => s.events.some(e => e.kind === kind);
function advance(s, n, input = {}) {
  for (let i = 0; i < n; i++) step(s, {...IDLE, ...input});
}
function rival(s, x, y) {
  const enemy = {...newRun(s.stage).enemies[0], ...at(x, y), id:++s.launched};
  s.enemies.push(enemy);
  return enemy;
}
function pulse(s, {x, y}, vx, vy, hostile = false) {
  const q = {x, y, vx:vx * U, vy:vy * U, r:hostile ? 6 : 4,
    hostile, reflected:false, life:80, bank:!hostile};
  s.shots.push(q);
  return q;
}
function finishRival(s) {
  const e = rival(s, 720, 300);
  e.hp = 1;
  pulse(s, e, 1, 0);
  step(s);
}

test('ten unique charts start clear of scenery with clear relay centres and defined goals', () => {
  assert.equal(ARENAS.length, 10);
  assert.equal(new Set(ARENAS.map(a => a.name)).size, ARENAS.length);
  assert.equal(new Set(ARENAS.map(a => JSON.stringify(a.rocks))).size, ARENAS.length);
  for (const [stage, a] of ARENAS.entries()) {
    assert.ok(goals(a).length > 0 && a.seconds > 0);
    const s = newRun(stage);
    assert.equal(s.enemies.length, a.count);
    assert.equal(s.target, a.relays.length ? 0 : -1);
    for (const b of [s.player, ...s.enemies]) checkShip(a, b);
    for (const gate of a.relays) checkShip(a, {...s.player, ...at(gate.x, gate.y)});
  }
});

function checkShip(a, b) {
  const r = b.r * U;
  assert.ok([b.x,b.y,b.vx,b.vy].every(Number.isSafeInteger));
  assert.ok(b.x >= r && b.y >= r && b.x <= WIDTH * U - r && b.y <= HEIGHT * U - r);
  for (const w of a.rocks) {
    assert.ok(b.x + r <= w.x * U || b.x - r >= (w.x + w.w) * U ||
      b.y + r <= w.y * U || b.y - r >= (w.y + w.h) * U, a.name);
  }
}

test('invalid arena, axes, switches and aim reject before any tick mutation', () => {
  for (const stage of [null, '0', -1, 1.5, NaN, ARENAS.length]) assert.throws(() => newRun(stage), RangeError);
  const s = newRun();
  step(s, {...IDLE, aim:{x:WIDTH, y:0}, fire:true});
  const before = structuredClone(s);
  for (const changes of [{x:2}, {x:NaN}, {y:-0.1}, {fire:1}, {brake:null}, {guard:'false'},
    {aim:{}}, {aim:{x:-1, y:0}}, {aim:{x:0, y:HEIGHT+1}}, {aim:{x:1.5, y:2}}]) {
    assert.throws(() => step(s, {...IDLE, ...changes}), RangeError);
    assert.deepEqual(s, before);
  }
});

test('eight directions give distinct thrust, coast retains momentum and brake overrides thrust', () => {
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
    if (!x && !y) continue;
    const s = quiet(), p = s.player;
    advance(s, 8, {x, y});
    assert.equal(Math.sign(p.vx), x);
    assert.equal(Math.sign(p.vy), y);
    const before = Math.hypot(p.vx, p.vy);
    step(s);
    const coast = Math.hypot(p.vx, p.vy);
    assert.ok(coast > 0 && coast < before && !p.thrust);
    advance(s, 16, {x, y, brake:true});
    assert.ok(!p.thrust && p.vx === 0 && p.vy === 0);
  }
});

test('a glancing impact reverses the normal velocity, preserves slide and leaves the hull clear', () => {
  const s = quiet(), p = s.player, w = ARENAS[0].rocks[0];
  Object.assign(p, at(w.x - p.r - 1, w.y + 10), {vx:80, vy:15});
  step(s);
  assert.equal(p.x, (w.x - p.r) * U);
  assert.ok(p.vx < 0 && p.vy > 0 && event(s, 'spark'));
  Object.assign(p, at(p.r + 1, p.r + 1), {vx:-60, vy:-60});
  step(s);
  assert.ok(p.vx > 0 && p.vy > 0);
  checkShip(ARENAS[0], p);
});

test('assisted fire ignores a nearer occluded rival and manual aim overrides the lock', () => {
  const s = quiet(), w = ARENAS[0].rocks[0];
  Object.assign(s.player, at(w.x - 40, w.y + 20));
  rival(s, w.x + w.w + 40, w.y + 20);
  rival(s, w.x - 40, HEIGHT - 60);
  advance(s, 1, {fire:true});
  assert.ok(s.shots[0].vy > 0 && s.shots[0].vx === 0);
  advance(s, s.player.reload);
  advance(s, 1, {fire:true, aim:{x:0, y:w.y+20}});
  assert.ok(s.shots.at(-1).vx < 0 && s.shots.at(-1).vy === 0);
});

test('swept contact hits the nearest hull even when farther hull is first in the roster', () => {
  const s = quiet();
  const far = rival(s, 656, 300), near = rival(s, 586, 300);
  pulse(s, at(520, 300), 200, 0);
  step(s);
  assert.ok(near.hp < near.maxHp);
  assert.equal(far.hp, far.maxHp);
  assert.equal(s.shots.length, 0);
});

test('a wall before the hull wins the sweep and a pulse can bank only once', () => {
  const s = quiet(), w = ARENAS[0].rocks[0];
  const enemy = rival(s, w.x + w.w + 40, w.y + 16);
  const shot = pulse(s, at(w.x - 20, w.y + 16), 200, 0);
  step(s);
  assert.equal(enemy.hp, enemy.maxHp);
  assert.ok(shot.x < w.x * U && shot.vx < 0 && !shot.bank);
  advance(s, 2);
  assert.equal(s.shots.length, 0);
  assert.ok(event(s, 'spark'));
});

test('hostile fire is telegraphed and retains its announced bearing as the player moves', () => {
  const s = quiet(), e = rival(s, 540, 270);
  e.reload = 0;
  step(s);
  assert.ok(e.windup > 0 && !s.shots.length);
  advance(s, e.windup, {y:1});
  assert.ok(s.shots.length && s.shots.every(q => q.hostile && q.vx < 0 && !q.vy));
  assert.ok(s.player.y > e.y);
});

test('guard turns incoming fire into a stronger friendly pulse and cannot be retriggered immediately', () => {
  const s = quiet(), p = s.player, e = rival(s, 340, 270);
  const q = pulse(s, at(280, 270), -6, 0, true);
  advance(s, 1, {guard:true});
  assert.ok(event(s, 'guard') && event(s, 'reflect') && s.score > 0);
  assert.ok(q.reflected && !q.hostile && q.vx > 0 && q.bank);
  assert.equal(p.shield, 100);
  const duration = p.guard;
  assert.ok(duration > 0 && duration < COOLDOWN);
  advance(s, duration, {guard:true});
  assert.ok(!p.guard && p.cooldown > 0);
  assert.ok(e.hp < e.maxHp - 1);
  advance(s, p.cooldown, {guard:true});
  assert.ok(p.guard > 0 && event(s, 'guard'));
});

test('shield absorbs a volley once, blocks immediate repeat damage, then regenerates after delay', () => {
  const s = quiet(), p = s.player;
  s.chain = 3;
  s.chainTime = 60;
  pulse(s, p, 0, 4, true);
  pulse(s, p, 4, 0, true);
  const single = structuredClone(s);
  single.shots.pop();
  step(s);
  step(single);
  assert.ok(event(s, 'hit') && !s.shots.length && !s.chain);
  assert.ok(p.hull === 100 && p.shield < 100 && p.recharge > 0 && p.flash > 0);
  assert.equal(p.shield, single.player.shield);
  const depleted = p.shield;
  advance(s, p.recharge - 1);
  assert.equal(p.shield, depleted);
  advance(s, HZ);
  assert.ok(p.shield > depleted && p.shield <= 100);
});

test('ship impact separates velocities and drains shield unless protected', () => {
  for (const guard of [true, false]) {
    const s = quiet(), e = rival(s, 255, 270);
    advance(s, 1, {guard});
    assert.ok(s.player.vx < 0 && e.vx > 0);
    assert.equal(s.player.shield < 100, !guard);
  }
});

test('a quick chain multiplies score up to its cap and time without a hit resets it', () => {
  const s = quiet();
  finishRival(s);
  const base = s.score;
  assert.ok(base > 0 && s.kills === 1);
  for (let count = 2; count <= 6; count++) {
    const before = s.score;
    finishRival(s);
    assert.equal(s.score - before, base * Math.min(count, 5));
  }
  advance(s, s.chainTime);
  assert.equal(s.chain, 0);
  const before = s.score;
  finishRival(s);
  assert.equal(s.score - before, base);
});

test('relays charge in sequence, decay outside the ring and restore shields on capture', () => {
  const stage = ARENAS.findIndex(a => a.relays.length >= 2);
  const s = quiet(stage), [first, next] = ARENAS[stage].relays;
  Object.assign(s.player, at(next.x, next.y));
  advance(s, HZ);
  assert.equal(s.charge, 0);
  Object.assign(s.player, at(first.x, first.y));
  advance(s, HZ);
  const progress = s.charge;
  assert.ok(progress > 0);
  Object.assign(s.player, at(next.x, next.y));
  step(s);
  assert.ok(s.charge < progress);
  Object.assign(s.player, at(first.x, first.y), {shield:10});
  advance(s, 2 * HZ - s.charge);
  assert.ok(event(s, 'clear') && s.target === 1 && !s.charge);
  assert.equal(s.player.shield, 100);
});

test('shards drop only while needed, move toward the ship, expire or count on pickup', () => {
  const stage = ARENAS.findIndex(a => a.shards);
  const s = quiet(stage);
  finishRival(s);
  const shard = s.pickups.find(i => i.kind === 'shard');
  assert.ok(shard);
  const x = shard.x;
  Object.assign(s.player, {x:x - 80 * U, y:shard.y});
  step(s);
  assert.ok(shard.x < x && !s.shards);
  advance(s, HZ);
  assert.equal(s.shards, 1);
  finishRival(s);
  assert.equal(s.pickups.length, 1);
  s.pickups[0].life = 1;
  step(s);
  assert.ok(!s.pickups.length && s.shards === 1);
  s.shards = ARENAS[stage].shards;
  finishRival(s);
  assert.ok(!s.pickups.some(i => i.kind === 'shard'));
});

test('repair cells cap both meters, but cannot revive a fatal hit on the same tick', () => {
  for (const fatal of [false, true]) {
    const s = quiet(), p = s.player;
    p.hull = fatal ? 1 : 99;
    p.shield = fatal ? 1 : 99;
    s.pickups.push({x:p.x, y:p.y, r:10, kind:'cell', life:50});
    if (fatal) pulse(s, p, 1, 0, true);
    step(s);
    assert.equal(p.hull, fatal ? 0 : 100);
    assert.equal(p.shield, fatal ? 0 : 100);
    assert.equal(s.phase, fatal ? 'lost' : 'playing');
    assert.equal(event(s, 'collect'), !fatal);
  }
});

test('the final contract requires all objectives, clears the patrol, then requires the ace defeat', () => {
  const stage = ARENAS.length - 1, a = ARENAS[stage], s = newRun(stage);
  s.kills = a.kills;
  s.shards = a.shards;
  step(s);
  assert.ok(!s.duel && s.target !== -1);
  s.target = -1;
  pulse(s, at(100, 100), 0, 5, true);
  step(s);
  assert.equal(s.phase, 'playing');
  assert.ok(s.duel && !s.shots.length && s.enemies.length === 1);
  const ace = s.enemies[0];
  assert.equal(ace.kind, 'ace');
  function volley() {
    Object.assign(ace, {windup:1, tx:-1, ty:0});
    s.shots = [];
    step(s);
    return s.shots.length;
  }
  const opening = volley();
  ace.hp = 1;
  assert.ok(opening > 0 && volley() > opening);
  pulse(s, ace, 1, 0);
  step(s);
  assert.equal(s.phase, 'won');
  assert.equal(s.enemies.length, 0);
});

test('simultaneous ace and pilot loss ends the flight with a readable zero-HP result',()=>{
  const s=newRun(9);
  assert.equal(aceStatus(s),'Locked');
  Object.assign(s,{kills:ARENAS[9].kills,shards:ARENAS[9].shards,target:-1});
  step(s);
  assert.ok(s.duel);
  Object.assign(s.player,{hull:1,shield:0});
  s.enemies[0].hp=1;
  pulse(s,s.enemies[0],1,0);
  pulse(s,s.player,1,0,true);
  step(s);
  assert.equal(s.phase,'lost');
  assert.equal(s.enemies.length,0);
  assert.equal(aceStatus(s),'0 HP');
});

test('full shot and pickup pools stay bounded, expired entries relinquish capacity', () => {
  const s = quiet();
  for (let i = 0; i < 96; i++) pulse(s, at(40, 40), 1, 0);
  advance(s, 1, {fire:true});
  assert.equal(s.shots.length, 96);
  assert.ok(s.shots.every(q => q.x === 41 * U));
  s.shots.forEach(q => { q.life = 1; });
  step(s);
  assert.equal(s.shots.length, 0);
  advance(s, HZ, {fire:true});
  assert.ok(s.shots.length > 0);
  s.shots = [];
  s.kills = 2;
  s.pickups = Array.from({length:32}, () => ({...at(40, 40), kind:'cell', life:2, r:10}));
  finishRival(s);
  assert.equal(s.pickups.length, 32);
  step(s);
  assert.equal(s.pickups.length, 0);
});

test('fixed clock bounds catch-up and drops partial time on pause', () => {
  const s = quiet(), clock = new FixedClock({step:1/HZ, maxSteps:3, maxFrame:0.1});
  const tick = () => step(s);
  const late = clock.advance(20, tick);
  assert.equal(s.tick, 3);
  assert.ok(late.dropped > 19);
  clock.advance(0.7/HZ, tick);
  clock.setPaused(true);
  clock.advance(1, tick);
  clock.setPaused(false);
  clock.advance(0.7/HZ, tick);
  assert.equal(s.tick, 3);
  assert.throws(() => clock.advance(NaN, tick), RangeError);
});

test('last-tick success beats timeout, and paused or concluded runs ignore further input', () => {
  for (const phase of ['won', 'lost', 'paused']) {
    const s = quiet();
    s.tick = HZ * ARENAS[0].seconds - 1;
    s.kills = ARENAS[0].kills - 1;
    s.shards = ARENAS[0].shards;
    if (phase === 'won') finishRival(s);
    else if (phase === 'paused') s.phase = phase;
    else step(s);
    assert.equal(s.phase, phase);
    const saved = structuredClone(s);
    advance(s, 5, {x:1, fire:true, guard:true});
    assert.deepEqual(s, saved);
  }
});

test('repeatable mixed input keeps every ship in bounds and respects fleet and effect budgets', () => {
  let seed = 271828;
  const next = n => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 8) % n;
  for (const [stage, a] of ARENAS.entries()) {
    const live = newRun(stage), replay = newRun(stage);
    const inputs = [];
    for (let i = 0; i < 600 && live.phase === 'playing'; i++) {
      const input = {...IDLE, x:next(3)-1, y:next(3)-1, fire:next(4)>0, guard:next(19)===0,
        brake:next(16)===0, aim:next(5) ? null : {x:next(WIDTH), y:next(HEIGHT)}};
      inputs.push(Object.freeze(input));
      step(live, input);
      const p = live.player;
      assert.ok(p.hull >= 0 && p.hull <= 100 && p.shield >= 0 && p.shield <= 100);
      assert.ok(live.enemies.length <= a.count && live.shots.length <= 96 && live.pickups.length <= 32);
      for (const b of [p, ...live.enemies]) checkShip(a, b);
    }
    for (const input of inputs) step(replay, input);
    assert.deepEqual(replay, live);
  }
});

test('each loop and effect produces distinct, bounded stereo PCM with stable partial rendering', () => {
  const hashes = new Set();
  const keys = [...ARENAS.keys(), ...Object.keys(cues)];
  for (const key of keys) {
    const audio = score(key), pcm = audio.renderAll();
    assert.ok(audio.frames > 0 && audio.frames <= 8 * 48000 && audio.eventCount <= 128);
    assert.equal(pcm.length, audio.frames * 2);
    assert.ok(pcm.some(n => n > 0) && pcm.some(n => n < 0));
    assert.deepEqual(audio.renderRange(100, 200), pcm.slice(200, 600));
    hashes.add(createHash('sha256').update(pcm).digest('hex'));
  }
  assert.equal(hashes.size, keys.length);
  for (const key of [-1, ARENAS.length, 'toString', 'missing']) assert.throws(() => score(key), RangeError);
});
