// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS, track} from '../star-rail/src/missions.js';
import {newRun, step, HZ} from '../star-rail/src/game.js';
import {pilot} from './astrolance-pilot.mjs';

const interval = 12;
const deadline = HZ * 180;

for (const [stage, mission] of MISSIONS.entries()) {
  for (const branch of ['port', 'starboard']) {
    test(mission.name + ' · clear ' + branch + ' and replay every decision', () => {
      const right = branch === 'starboard';
      const s = newRun(stage), replay = newRun(stage);
      const events = {}, phases = new Set(), legs = new Set(), rescues = [];
      while (s.phase === 'playing' && s.tick < deadline) {
        // Only the first simulation informs the pilot. The other receives
        // the same four controls and must independently reach the same state.
        const cmd = Object.freeze(pilot(s, right));
        const start = s.tick;
        for (let i = 0; i < interval && s.phase === 'playing'; i++) {
          const pods = s.pods;
          step(s, cmd);
          if (s.pods > pods) rescues.push(s.leg);
          for (const cue of s.cues) events[cue] = (events[cue] ?? 0) + 1;
          legs.add(track(s));
          const boss = s.ships.find(e => e.kind === 'boss');
          if (boss && !boss.lock) phases.add(boss.part);
        }
        assert.ok(s.tick > start);
        for (let i = 0; i < interval; i++) step(replay, cmd);
        assert.deepEqual(replay, s, 'state after tick ' + s.tick);
      }
      assert.equal(s.phase, 'won', s.reason);
      assert.deepEqual([...legs], [mission.entry, mission[branch], mission.exit]);
      assert.equal(s.route, right ? 1 : -1);
      assert.deepEqual(rescues, [0, 1, 2]);
      assert.equal(s.pods, 3);
      assert.ok(s.hp > 0 && s.kills >= mission.goal && s.score > 0);
      assert.equal(s.rank, right ? 4 : 3);
      assert.equal(events.upgrade, s.rank - 1);
      assert.equal(events.gate, 3);
      assert.deepEqual([...phases], mission.boss ? [0, 1, 2] : []);
      assert.equal(events.boss ?? 0, mission.boss ? 1 : 0);
      assert.equal(events.burst, s.kills + s.pods + phases.size);
      assert.ok(events.hit > 0 && events.fire >= events.burst + events.hit);
      assert.equal(events.won, 1);
      assert.equal(events.lost, undefined);
      assert.ok(!s.ships.length && !s.incoming.length);
    });
  }
}

test('neither idling nor holding either or both triggers at the centre can clear a mission', () => {
  for (const [stage, m] of MISSIONS.entries()) {
    for (const fire of [false, true]) for (const guard of [false, true]) {
      const s = newRun(stage), cmd = Object.freeze({fire, guard});
      for (let t = 0; t < deadline && s.phase === 'playing'; t++) step(s, cmd);
      assert.equal(s.phase, 'lost', m.name);
      assert.ok(s.reason && s.cues.includes('lost') && !s.cues.includes('won'));
      assert.deepEqual(s.aim, {x:480, y:270});
      if (!fire) assert.equal(s.kills, 0);
      const result = structuredClone(s);
      step(s, {x:180, y:35, fire:true, guard:true});
      assert.deepEqual(s, result);
    }
  }
});
