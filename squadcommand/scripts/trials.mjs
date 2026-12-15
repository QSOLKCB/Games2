// SPDX-License-Identifier: Apache-2.0
// Reproducible additional mission trials. No DOM, debug controls or save seeding.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {MISSIONS, COLS, ROWS, UNIT} from '../src/charts.js';
import {CHARTS, cell} from '../src/routes.js';
import {newRun, order, step, liveMask} from '../src/mission.js';
import {newLog, recordReturn, refit} from '../src/crew.js';
import {drive, nextRefit} from '../../tests/section-driver.mjs';

const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');

export function playRoute(cadence) {
  let book = newLog();
  const results = MISSIONS.map(({name}, stage) => {
    const s = newRun(stage, book), replay = newRun(stage, book);
    const {log, peak, legs} = drive(s, {step, order}, cadence);
    let pointer = 0;
    while (replay.phase === 'playing') {
      while (log[pointer]?.at === replay.tick) {
        const {at, ...input} = log[pointer++];
        assert.ok(order(replay, input));
      }
      step(replay);
    }
    assert.deepEqual(s, replay);
    assert.equal(pointer, log.length);
    assert.equal(s.phase, 'won');
    book = recordReturn(book, stage, liveMask(s), s.cargo, s.tick);
    const refits = [];
    for (;;) {
      const id = nextRefit(book), next = refit(book, id);
      if (!next) break;
      book = next;
      refits.push(id);
    }
    return {name, ticks: s.tick, legs, peak, orders: s.orders, patches: s.used, salvaged: s.cargo,
      absorbed: s.absorbed, disabled: s.disabled, returned: liveMask(s), refits,
      inputsSHA256: digest(log), finalSHA256: digest(s)};
  });
  return {cadence, ticks: results.reduce((n, r) => n + r.ticks, 0), results, book};
}

export function stress() {
  let seed = 0x719eb03a;
  const random = n => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * n);
  };
  const totals = {runs: 0, ticks: 0, accepted: 0, declined: 0, peakEvents: 0, longestPath: 0, ends: {}};
  const finals = [];
  for (let trial = 0; trial < 200; trial++) {
    const s = newRun(trial % MISSIONS.length), chart = CHARTS[s.stage];
    const choose = () => {
      const kind = random(11);
      if (kind === 0) return {kind: 'select', mask: 1 + random(15)};
      if (kind === 1) return {kind: 'form', slot: random(3)};
      if (kind === 2) return {kind: 'focus', id: s.rogues[random(s.rogues.length)]?.id ?? 10};
      if (kind < 7) return {kind: ['boost', 'tow', 'patch', 'stop'][kind - 3]};
      if (kind === 7) {
        const [x, y] = cell(s.posts[random(s.posts.length)]);
        return {kind: 'move', x, y};
      }
      return {kind: 'move', x: random(COLS), y: random(ROWS)};
    };
    while (s.phase === 'playing') {
      const issue = s.tick % 19 === 0;
      if (issue) {
        const count = s.tick % 437 === 0 ? 28 : 1;
        for (let i = 0; i < count; i++) {
          if (order(s, choose())) totals.accepted++;
          else totals.declined++;
        }
        assert.ok(s.commands <= 24);
      }
      step(s);
      assert.ok(s.tick <= s.limit && s.packs >= 0 && s.packs <= 3 && s.events.length <= 48);
      totals.peakEvents = Math.max(totals.peakEvents, s.events.length);
      if (s.ferry) assert.ok(chart.grid.walkable(cell(s.ferry)));
      for (const b of [...s.bots, ...s.rogues]) {
        assert.ok(Number.isSafeInteger(b.x) && Number.isSafeInteger(b.y) && chart.grid.walkable(cell(b)));
        assert.ok(b.hp >= 0 && b.hp <= b.max && b.path.length <= COLS * ROWS);
        totals.longestPath = Math.max(totals.longestPath, b.path.length);
        if (b.path.length) {
          const p = b.path[0];
          assert.ok((p.x === b.x || p.y === b.y) && Math.abs(p.x - b.x) + Math.abs(p.y - b.y) <= UNIT);
        }
      }
    }
    totals.ends[s.reason] = (totals.ends[s.reason] ?? 0) + 1;
    totals.runs++;
    totals.ticks += s.tick;
    finals.push(digest(s));
  }
  return {...totals, statesSHA256: digest(finals)};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify({campaigns: [playRoute(30), playRoute(45)], stress: stress()}, null, 2));
}
