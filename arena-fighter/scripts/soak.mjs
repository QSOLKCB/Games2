// SPDX-License-Identifier: Apache-2.0
// Optional longer regression. Every ordered pair on every deck, including mirrors.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {FIGHTERS, GRIP, ROUND, SCALE, SLIP_TIME, STAGES} from '../src/league.js';
import {DRILLS, KEY, PRACTICE_LIMIT, chassis, floor, newMatch, pause, step} from '../src/world.js';
import {pilot} from '../../tests/friction-driver.mjs';

const actions = [KEY.light, KEY.heavy, 0, KEY.grab, KEY.dodge, KEY.guard, KEY.special, 0];
const digest = createHash('sha256');
const outcomes = {won:0, lost:0, draw:0};
let seed = 0x42f23, matches = 0, ticks = 0, pauses = 0, longest = 0;

function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed >>> 8;
}

function press(f) {
  const direction = random() % 6;
  const forward = f.face === 1 ? KEY.right : KEY.left;
  const back = f.face === 1 ? KEY.left : KEY.right;
  return (direction === 0 ? 0 : direction === 1 ? back : forward) | actions[random() % actions.length];
}

function play(p1, p2, stage) {
  const s = newMatch({mode:'versus', p1, p2, stage, seed:random()});
  let a = 0, b = 0;
  while (s.phase === 'playing' && s.tick < 16000) {
    if (s.tick % 4 === 0) a = press(s.fighters[0]);
    if (s.tick % 6 === 0) b = press(s.fighters[1]);
    if (s.tick && s.tick % 719 === 0) {
      pause(s, true);
      const parked = JSON.stringify(s);
      step(s, 255, 255);
      assert.equal(JSON.stringify(s), parked);
      pause(s, false);
      pauses++;
    }
    const before = floor(s);
    step(s, a, b);
    ticks++;
    const published = floor(s);
    const [x, y] = s.fighters;
    assert.ok(s.round >= 1 && s.round <= 3 && s.time >= 0 && s.time <= ROUND && s.fx.length <= 8);
    assert.equal(x.face, -y.face);
    assert.ok(Math.abs(x.x-y.x) >= chassis(x).radius + chassis(y).radius + 8*SCALE);
    for (const f of s.fighters) {
      if (!Number.isSafeInteger(f.x) || f.x < before.minX || f.x > before.maxX ||
          f.x < published.minX || f.x > published.maxX) {
        assert.fail(JSON.stringify({p1, p2, stage, tick:s.tick, before, published, fighter:f}));
      }
      assert.ok(Number.isSafeInteger(f.hp) && f.hp >= 0 && f.hp <= chassis(f).hull);
      assert.ok(f.heat >= 0 && f.heat < GRIP && f.charge >= 0 && f.charge <= chassis(f).recharge);
      assert.ok(f.slip >= 0 && f.slip <= SLIP_TIME && Math.abs(f.push) <= 78);
    }
  }
  assert.ok(Object.hasOwn(outcomes, s.phase));
  assert.equal(Math.max(...s.score), 2);
  outcomes[s.phase]++;
  matches++;
  longest = Math.max(longest, s.tick);
  digest.update(JSON.stringify(s));
}

for (const stage of STAGES.keys()) {
  for (const p1 of FIGHTERS.keys()) {
    for (const p2 of FIGHTERS.keys()) play(p1, p2, stage);
  }
}

// Practice has its own upper bound. Exercise it without editing either clock.
const practice = {sessions:0, ticks:0, resets:0};
for (const stage of STAGES.keys()) {
  for (const drill of DRILLS.keys()) {
    const p1 = (stage + drill) % FIGHTERS.length;
    const p2 = (stage*3 + drill*2) % FIGHTERS.length;
    const s = newMatch({mode:'training', p1, p2, stage, drill});
    let buttons = 0;
    while (s.phase === 'playing' && s.tick < PRACTICE_LIMIT) {
      if (s.tick % 7 === 0) buttons = pilot(s);
      const {practiceTime, stop, rest} = s;
      step(s, buttons);
      const ring = floor(s);
      assert.equal(s.time, ROUND);
      assert.ok(s.practiceTime >= 0 && s.practiceTime < ROUND);
      if (stop || rest > 1) assert.equal(s.practiceTime, practiceTime);
      if (rest === 1 && s.phase === 'playing') {
        assert.equal(s.practiceTime, 0);
        practice.resets++;
      }
      for (const f of s.fighters) {
        assert.ok(Number.isSafeInteger(f.x) && f.x >= ring.minX && f.x <= ring.maxX);
        assert.ok(f.hp >= 0 && f.hp <= chassis(f).hull);
      }
    }
    assert.equal(s.phase, 'drilled');
    assert.equal(s.tick, PRACTICE_LIMIT);
    assert.deepEqual(s.score, [0,0]);
    practice.sessions++;
    practice.ticks += s.tick;
  }
}

console.log(JSON.stringify({matches, ticks, pauses, longest, outcomes, finals:digest.digest('hex'), practice}));
