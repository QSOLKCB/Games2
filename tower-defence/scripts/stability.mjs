// SPDX-License-Identifier: Apache-2.0
// Run directly with Node or Bun. The only simulation inputs here are ordinary
// build, priority, upgrade, sale, pause, resume and wave orders.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CAPS, RATE, TOWERS, createGame, order, step} from '../src/game.js';
import {invest} from '../../tests/bastion-endless.mjs';
import {MAPS} from '../src/maps.js';

const kinds = Object.keys(TOWERS);
const peaks = () => ({towers:0, enemies:0, wave:0, shots:0, effects:0});
const send = (s, kind, cell, tower) => assert.ok(order(s, {kind, cell, tower}), kind + ' at ' + cell);

function check(s, high) {
  const {initial, earned, spent, refunded} = s.funds;
  assert.equal(s.money, initial + earned + refunded - spent);
  assert.ok(Number.isSafeInteger(s.money) && s.money >= 0);
  assert.ok(Number.isInteger(s.hp) && s.hp >= 0 && s.hp <= 100);
  assert.equal(s.serial, s.kills + s.leaks + s.enemies.length);
  assert.ok(s.sent >= 0 && s.sent <= s.queue.length);
  high.towers = Math.max(high.towers, s.towers.length);
  high.enemies = Math.max(high.enemies, s.enemies.length);
  high.wave = Math.max(high.wave, s.queue.length);
  high.shots = Math.max(high.shots, s.shots.length);
  high.effects = Math.max(high.effects, s.effects.length);
  for (const key in high) assert.ok(high[key] <= CAPS[key], key);
  for (const e of s.enemies) {
    assert.ok(e.hp > 0 && e.hp <= e.max && e.remaining > 0);
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
    if (e.kind !== 'wing') assert.ok(s.route.dist[e.next] >= 0);
  }
  for (const shot of s.shots) assert.ok(shot.life > 0 && shot.life <= shot.duration);
}

function terminal(s) {
  assert.equal(s.phase, s.hp ? 'won' : 'lost');
  const settled = JSON.stringify(s);
  for (let i = 0; i < RATE; i++) step(s);
  assert.equal(order(s, {kind:'wave'}), false);
  assert.equal(JSON.stringify(s), settled, 'terminal state must settle once');
  return settled;
}

const memory = () => {
  const {rss, heapUsed} = process.memoryUsage();
  return {rss, heapUsed};
};

function endless() {
  const before = memory(), sampledPeak = {...before};
  const s = createGame(0, 'calm', 'endless'), high = peaks(), timings = [];
  const start = performance.now();
  for (let i = 0; i < 200000 && s.phase === 'playing'; i++) {
    if (s.planning) {
      invest(s);
      send(s, 'wave');
    }
    // Time only step(), after reaching the tower limit, on ticks that
    // start with at least 24 active enemies. No rendering or audio device.
    if (s.towers.length === CAPS.towers && s.enemies.length >= 24) {
      const t = performance.now();
      step(s);
      timings.push(performance.now() - t);
    } else step(s);
    check(s, high);
    if (i % 128 === 0) {
      const sample = memory();
      for (const key in sample) sampledPeak[key] = Math.max(sampledPeak[key], sample[key]);
    }
  }
  const wallMs = performance.now() - start, after = memory();
  terminal(s);
  assert.equal(s.phase, 'lost');
  assert.ok(timings.length >= 1000, 'insufficient large-battle samples');
  timings.sort((a,b) => a-b);
  const percentile = p => timings[Math.ceil(timings.length * p) - 1];
  return {map:MAPS[s.stage].name, difficulty:s.difficulty, mode:s.mode, phase:s.phase,
    wave:s.wave, ticks:s.tick, kills:s.kills, leaks:s.leaks, peaks:high, wallMs,
    fullBoardStepMs:{minEnemies:24, samples:timings.length, median:percentile(.5),
      p95:percentile(.95), p99:percentile(.99), max:timings.at(-1)},
    processBytes:{before, sampledPeak, after, samplePeriodTicks:128}};
}

// Vary opening layout, upgrades and targeting across all maps, modes and
// difficulties. Rebuild under traffic in some runs, and include successful
// campaign runs using the opening of the endless strategy.
function cycle(index, high) {
  const stage = index % MAPS.length, map = MAPS[stage];
  const difficulty = ['calm','normal','storm'][Math.floor(index / MAPS.length) % 3];
  const mode = Math.floor(index / (3 * MAPS.length)) % 2 ? 'endless' : 'campaign';
  const s = createGame(stage, difficulty, mode);
  const initial = JSON.stringify(s);
  const full = createHash('sha256'), simulation = createHash('sha256');
  function checkpoint(snapshot = JSON.stringify(s)) {
    // Twin runs must reproduce everything. For comparison across runtimes
    // also report a digest without the renderer's Math.atan2 sprite angles.
    full.update(snapshot);
    simulation.update(JSON.stringify(s, (key, value) => key === 'angle' ? undefined : value));
  }
  checkpoint(initial);
  const planned = stage === 0 && difficulty === 'calm' && mode === 'campaign';
  let seed = index + 1;
  function build() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const tower = kinds[(seed >>> 16) % kinds.length];
    for (let i = 0; i < map.tiles.length; i++) {
      const cell = (seed + i) % map.tiles.length;
      if (order(s, {kind:'build', tower, cell})) {
        for (let j = 0; j < index % 5; j++) send(s, 'priority', cell);
        return;
      }
    }
    assert.fail('no legal build in cycle ' + index);
  }
  if (!planned) {
    build();
    if (index % 4) send(s, 'upgrade', s.towers[0].cell);
  }
  for (let i = 0; i < 30000 && s.phase === 'playing'; i++) {
    if (s.planning) {
      if (planned) invest(s);
      send(s, 'wave');
      checkpoint();
    }
    if (i === RATE) {
      send(s, 'pause');
      const parked = JSON.stringify(s);
      step(s);
      assert.equal(JSON.stringify(s), parked);
      send(s, 'resume');
      if (!planned && index % 4 === 0) {
        send(s, 'sell', s.towers[0].cell);
        build();
      }
    }
    step(s);
    check(s, high);
    if (s.tick % 240 === 0) checkpoint();
  }
  checkpoint(terminal(s));
  assert.equal(JSON.stringify(createGame(stage, difficulty, mode)), initial, 'dirty restart');
  return {phase:s.phase, ticks:s.tick, full:full.digest('hex'), simulation:simulation.digest('hex')};
}

function stability() {
  const high = peaks(), full = createHash('sha256'), simulation = createHash('sha256');
  const start = performance.now(), before = memory();
  let won = 0, lost = 0, ticks = 0;
  for (let index = 0; index < 1000; index++) {
    const first = cycle(index, high);
    const replay = cycle(index, high);
    assert.deepEqual(replay, first, 'replay mismatch at cycle ' + index);
    full.update(first.full);
    simulation.update(first.simulation);
    if (first.phase === 'won') won++;
    else lost++;
    ticks += first.ticks;
  }
  assert.ok(won > 0 && lost > 0);
  return {cycles:won + lost, matchedReplays:won + lost, won, lost, ticksPerPass:ticks,
    peaks:high, fullTraceSHA256:full.digest('hex'), simulationTraceSHA256:simulation.digest('hex'),
    wallMs:performance.now() - start,
    processBytes:{before, after:memory()}};
}

console.log(JSON.stringify({
  runtime:process.versions.bun ? 'Bun ' + process.versions.bun : 'Node ' + process.versions.node,
  ticksPerSecond:RATE, caps:CAPS, battle:endless(), stability:stability(),
  processMaxRSSKiB:process.resourceUsage().maxRSS,
}, null, 2));
