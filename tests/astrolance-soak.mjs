// SPDX-License-Identifier: Apache-2.0
// Opt in with node tests/astrolance-soak.mjs or bun tests/astrolance-soak.mjs.
// No browser, renderer or audio device participates in these measurements.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MISSIONS} from '../star-rail/src/missions.js';
import {newRun, step, HZ} from '../star-rail/src/game.js';
import {pilot} from './astrolance-pilot.mjs';

const cycles = 1000, interval = 12, routes = 2 * MISSIONS.length;
const hash = createHash('sha256');
const reference = [], events = {};
const peak = {ships:0, incoming:0, effects:0, cues:0};
let ticks = 0, decisions = 0, rescues = 0, kills = 0, longest = 0;
let minHull = 100, minEnergy = 1000;

function check(s) {
  assert.ok(Number.isSafeInteger(s.hp) && s.hp > 0 && s.hp <= 100);
  assert.ok(Number.isSafeInteger(s.energy) && s.energy >= 0 && s.energy <= 1000);
  assert.ok(s.rank >= 1 && s.rank <= (s.route === 1 ? 4 : 3));
  assert.ok(s.ships.length <= 18 && s.incoming.length <= 24 && s.effects.length <= 40);
  assert.ok(s.aim.x >= 10 && s.aim.x <= 950 && s.aim.y >= 10 && s.aim.y <= 530);
  for (const e of s.ships) {
    assert.ok(e.hp > 0 && e.hp <= e.max && e.z > 0 && e.r > 0);
    assert.ok(Number.isSafeInteger(e.x) && Number.isSafeInteger(e.y));
  }
  for (const b of s.incoming) assert.ok(b.left > 0 && b.left <= b.flight);
  for (const e of s.effects) assert.ok(s.tick - e.start < e.life);
  for (const key of Object.keys(peak)) peak[key] = Math.max(peak[key], s[key].length);
  minHull = Math.min(minHull, s.hp);
  minEnergy = Math.min(minEnergy, s.energy);
}

function run(cycle) {
  const stage = cycle % MISSIONS.length;
  const right = cycle % routes >= MISSIONS.length;
  const s = newRun(stage), replay = newRun(stage);
  const counts = {};
  // One clean pass per route, then 49 reproducible variations in aim.
  // The pilot still has to hit every gate, pod and weak point normally.
  let seed = cycle + 1;
  function jitter() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 16) % 7 - 3;
  }
  let orders = 0;
  while (s.phase === 'playing') {
    const command = pilot(s, right);
    if (cycle >= routes && command.fire && !s.fork) {
      command.x += jitter();
      command.y += jitter();
    }
    Object.freeze(command);
    orders++;
    for (let i = 0; i < interval && s.phase === 'playing'; i++) {
      const expected = s.tick + 1;
      step(s, command);
      assert.equal(s.tick, expected);
      assert.ok(s.tick <= HZ * 180);
      check(s);
      for (const cue of s.cues) {
        counts[cue] = (counts[cue] ?? 0) + 1;
        events[cue] = (events[cue] ?? 0) + 1;
      }
    }
    for (let i = 0; i < interval; i++) step(replay, command);
    assert.deepEqual(s, replay, 'cycle ' + cycle + ', tick ' + s.tick);
    hash.update(JSON.stringify([cycle, command, s]) + '\n');
  }
  assert.equal(s.phase, 'won', s.reason);
  assert.equal(counts.won, 1);
  assert.equal(s.route, right ? 1 : -1);
  assert.equal(s.pods, 3);
  assert.ok(s.kills >= MISSIONS[stage].goal);
  assert.equal(counts.burst, s.kills + s.pods + (MISSIONS[stage].boss ? 3 : 0));
  step(replay, {guard:true, fire:true});
  assert.deepEqual(s, replay);
  ticks += s.tick;
  longest = Math.max(longest, s.tick);
  decisions += orders;
  rescues += s.pods;
  kills += s.kills;
  if (cycle < routes) reference.push({
    stage, route:s.route, ticks:s.tick, orders, hp:s.hp, score:s.score, kills:s.kills,
    pods:s.pods, events:counts
  });
}

const initial = process.memoryUsage();
let maxHeap = initial.heapUsed, maxRSS = initial.rss;
const start = performance.now();
for (let i = 0; i < cycles; i++) {
  run(i);
  const sample = process.memoryUsage();
  maxHeap = Math.max(maxHeap, sample.heapUsed);
  maxRSS = Math.max(maxRSS, sample.rss);
}
const elapsedMs = Math.round(performance.now() - start);
const final = process.memoryUsage();
console.log(JSON.stringify({
  results: {
    cycles, routes, interval, ticks, longest, decisions, rescues, kills, minHull, minEnergy,
    peak, events, traceSHA256:hash.digest('hex'), reference
  },
  measurements: {
    runtime:process.versions.bun ? 'Bun ' + process.versions.bun : 'Node ' + process.versions.node,
    platform:process.platform, architecture:process.arch, elapsedMs,
    heapBytes:{initial:initial.heapUsed, sampledPeak:maxHeap, final:final.heapUsed},
    rssBytes:{initial:initial.rss, sampledPeak:maxRSS, final:final.rss},
    processMaxRSSKiB:process.resourceUsage().maxRSS
  }
}, null, 2));
