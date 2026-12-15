// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../tower-defence/src/maps.js';
import {CAPS, FLEET, RATE, TOWERS, convoy, createGame, order, step} from '../tower-defence/src/game.js';
import {prepare} from './bastion-plan.mjs';

function rejected(s, commands) {
  const before = structuredClone(s);
  for (const command of commands) {
    assert.equal(order(s, command), false);
    assert.deepEqual(s, before);
  }
}

function settled(s, fresh) {
  const result = structuredClone(s);
  rejected(s, [{kind:'wave'}, {kind:'pause'}, {kind:'resume'}, {kind:'build', cell:88, tower:'pulse'},
    {kind:'sell', cell:s.towers[0]?.cell}]);
  for (let i = 0; i < RATE * 2; i++) step(s, () => assert.fail('cue after settlement'));
  assert.deepEqual(s, result);
  assert.deepEqual(createGame(s.stage, s.difficulty, s.mode), fresh);
}

function play(stage, difficulty, mode) {
  const s = createGame(stage, difficulty, mode);
  const fresh = structuredClone(s), replay = createGame(stage, difficulty, mode);
  const map = MAPS[stage];
  let earned = 0, kills = 0, leaks = 0, hp = fresh.hp;
  for (let wave = 1; wave <= 100 && s.phase === 'playing'; wave++) {
    assert.ok(s.planning);
    // Only the first run sees the planner. Reissue its actual orders against
    // a fresh state, with no copying of routes, purchases or combat outcomes.
    for (const command of prepare(s)) assert.ok(order(replay, command));
    assert.deepEqual(replay, s);
    const spent = s.towers.reduce((sum, t) => {
      const price = TOWERS[t.kind].cost;
      return sum + price + (t.level >= 2 ? Math.ceil(price * 80 / 100) : 0)
        + (t.level === 3 ? Math.ceil(price * 135 / 100) : 0);
    }, 0);
    assert.deepEqual(s.funds, {initial:fresh.money, spent, earned, refunded:0});
    assert.ok(order(s, {kind:'wave'}));
    assert.ok(order(replay, {kind:'wave'}));
    assert.equal(s.wave, wave);
    assert.equal(s.queue.length, Math.min(CAPS.wave, 8 + 2*wave + stage));
    const boss = wave % 5 === 0 || (mode === 'campaign' && wave === map.waves);
    assert.equal(s.queue.filter(kind => kind === 'boss').length, Number(boss));

    for (let i = 0; i < 10000 && s.phase === 'playing' && !s.planning; i++) {
      const previous = s.enemies;
      step(s);
      step(replay);
      // Reconcile removed raiders against the fleet prices independently of
      // the game's counters. Escapes still have health and pay no bounty.
      if (previous.length !== s.enemies.length) {
        for (const e of previous) {
          if (s.enemies.includes(e)) continue;
          if (e.hp <= 0) {
            kills++;
            earned += FLEET[e.kind].bounty;
          } else {
            leaks++;
            hp = Math.max(0, hp - FLEET[e.kind].damage);
          }
        }
      }
      if (s.planning || s.phase === 'won') earned += 30 + 2*wave;
      assert.equal(s.funds.earned, earned);
      assert.equal(s.money, fresh.money + earned - spent);
      assert.ok(Number.isSafeInteger(s.money) && s.money >= 0);
      if (i % 300 === 0) assert.deepEqual(replay, s);
    }
    assert.ok(s.planning || s.phase !== 'playing', 'wave did not settle');
    assert.deepEqual(replay, s);
    assert.equal(s.kills, kills);
    assert.equal(s.leaks, leaks);
    assert.equal(s.hp, hp);
    assert.equal(s.serial, kills + leaks + s.enemies.length);
    if (s.phase === 'lost') break;
    assert.equal(s.sent, s.queue.length);
    assert.equal(s.enemies.length + s.shots.length + s.effects.length, 0);
    assert.equal(s.phase, mode === 'campaign' && wave === map.waves ? 'won' : 'playing');
  }
  assert.equal(s.phase, mode === 'campaign' ? 'won' : 'lost');
  settled(s, fresh);
  return s;
}

for (const [stage, map] of MAPS.entries()) {
  for (const difficulty of ['calm', 'normal', 'storm']) {
    test('Signal Bastion clears and replays ' + map.name + ' on ' + difficulty, () => {
      const result = play(stage, difficulty, 'campaign');
      assert.equal(result.wave, map.waves);
      assert.ok(result.hp > 0);
    });
  }
}

test('endless survives the campaign horizon, continues bosses and ends on a natural defeat', () => {
  const s = play(0, 'storm', 'endless');
  assert.ok(s.wave > MAPS[0].waves && s.wave > 10);
  assert.equal(s.hp, 0);
  assert.equal(convoy(s, 1000).length, CAPS.wave);
});

test('an undefended lighthouse pays no completion bonus on loss and restarts cleanly', () => {
  const s = createGame(9, 'storm'), fresh = structuredClone(s);
  assert.ok(order(s, {kind:'wave'}));
  for (let i = 0; i < 3000 && s.phase === 'playing'; i++) step(s);
  assert.equal(s.phase, 'lost');
  assert.ok(s.leaks > 0);
  assert.equal(s.hp, 0);
  assert.deepEqual(s.funds, fresh.funds);
  settled(s, fresh);
});

test('invalid settings and malformed, duplicate or paused orders leave accepted play intact', () => {
  for (const stage of [-1, 10, .5, '0', NaN, Infinity, null]) assert.throws(() => createGame(stage), RangeError);
  for (const invalid of [null, 0, [], 'constructor', '__proto__', 'unknown']) {
    assert.throws(() => createGame(0, invalid), RangeError);
    assert.throws(() => createGame(0, 'calm', invalid), RangeError);
  }
  const s = createGame();
  const build = {kind:'build', tower:'pulse', cell:88};
  rejected(s, [null, 12, [], 'wave', {}, {kind:'resume'}, {kind:'build'}, {kind:'sell', cell:88},
    ...['constructor', '__proto__', null, 1, []].map(tower => ({...build, tower}))]);
  assert.ok(order(s, build));
  assert.ok(order(s, {kind:'wave'}));
  for (let i = 0; i < RATE; i++) step(s);
  rejected(s, [{kind:'wave'}, {kind:'refund', cell:88}, {kind:'upgrade', cell:'88'}]);
  assert.ok(order(s, {kind:'pause'}));
  rejected(s, [{kind:'pause'}, {kind:'wave'}, {kind:'sell', cell:88}, {kind:'priority', cell:88}]);
  const parked = structuredClone(s);
  for (let i = 0; i < RATE; i++) step(s);
  assert.deepEqual(s, parked);
  assert.ok(order(s, {kind:'resume'}));
  step(s);
  assert.equal(s.tick, parked.tick + 1);
});
