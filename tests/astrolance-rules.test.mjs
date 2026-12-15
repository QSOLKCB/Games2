// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS, SCENES, track} from '../star-rail/src/missions.js';
import {newRun, step, camera, project, target, lockOn, visible, gates, FORK, JUMP} from '../star-rail/src/game.js';

function advance(s, ticks, command) {
  for (let i = 0; i < ticks; i++) step(s, command);
}

// Isolate encounter boundaries. Complete campaign play uses fresh starts elsewhere.
function endOfLeg(stage, leg = 2) {
  const s = newRun(stage);
  s.leg = leg;
  s.wave = track(s).waves.length;
  s.elapsed = s.wave * MISSIONS[stage].period;
  s.kills = MISSIONS[stage].goal;
  return s;
}

function flagship(stage = 9) {
  const s = endOfLeg(stage);
  step(s);
  assert.equal(s.ships[0].kind, 'boss');
  return s;
}

const shot = e => ({x:e.weakX, y:e.weakY, fire:true});
const bolt = (left = 1) => ({x:310, y:225, flight:39, left, damage:8});

test('each branch has legal formations, three rescues and enough hostiles before the boss', () => {
  assert.equal(MISSIONS.length, 10);
  assert.equal(new Set(MISSIONS.map(m => m.name)).size, 10);
  assert.equal(new Set(MISSIONS.map(m => m.boss).filter(Boolean)).size, 4);
  for (const m of MISSIONS) {
    assert.notDeepEqual(m.port.waves, m.starboard.waves);
    for (const branch of [m.port, m.starboard]) {
      let count = 0;
      for (const leg of [m.entry, branch, m.exit]) {
        assert.ok(Object.hasOwn(SCENES, leg.scene));
        for (const wave of leg.waves) assert.match(wave, /^[DFTC*]{1,5}$/);
        assert.equal(leg.waves.join('').split('*').length, 2);
        count += leg.waves.join('').length - 1;
      }
      assert.ok(m.goal > 0 && count >= m.goal, m.name);
    }
  }
});

test('bad sortie and command data cannot consume a tick, charge, or pending effects', () => {
  for (const i of [-1, MISSIONS.length, NaN, 0.5, '1', null]) assert.throws(() => newRun(i), RangeError);
  const s = newRun();
  step(s, {fire:true, x:-5, y:820});
  assert.deepEqual(s.aim, {x:10, y:530});
  const saved = structuredClone(s);
  for (const bad of [false, 1, null, 'move', [], {x:Infinity}, {y:NaN}, {x:'20'},
    {x:15, guard:1}, {fire:'false'}, {fire:true, guard:null}]) {
    assert.throws(() => step(s, bad), TypeError);
    assert.deepEqual(s, saved);
  }
  step(s, Object.freeze({x:949.9, y:9.6}));
  assert.deepEqual(s.aim, {x:950, y:10});
});

test('perspective widens and enlarges approaching craft and yaw has depth-dependent parallax', () => {
  const straight = {x:480, y:270, yaw:0};
  assert.deepEqual(project(straight, 100, -40, 1240), {x:530, y:250});
  assert.deepEqual(project(straight, 100, -40, 620), {x:580, y:230});
  const bank = {x:520, y:270, yaw:40};
  assert.equal(project(bank, 0, 0, 165).x, 480);
  assert.equal(project(bank, 0, 0, 660).x, 510);
  const s = newRun();
  step(s);
  const [ship] = s.ships, initial = {...ship};
  advance(s, 75);
  assert.ok(ship.z < initial.z && ship.r > initial.r);
  assert.deepEqual(project(camera(s), ship.wx, ship.wy, ship.z), {x:ship.x, y:ship.y});
});

test('the nearest vulnerable craft intercepts a shot even if the farther one is first', () => {
  const s = newRun();
  step(s);
  const [near] = s.ships;
  const far = {...near, id:++s.serial, delay:100, z:near.z + 100};
  s.ships.unshift(far);
  const p = target(near);
  s.aim = {x:p.x + p.r, y:p.y};
  assert.equal(lockOn(s), near);
  s.aim.x++;
  assert.equal(lockOn(s), undefined);
  s.aim.x = p.x;
  for (const excluded of [{lock:2}, {hp:0}, {x:0}]) {
    s.ships[1] = {...near, ...excluded};
    assert.equal(lockOn(s), far);
  }
  s.ships[1] = near;
  step(s, shot(near));
  assert.equal(near.hp, near.max - 1);
  assert.equal(far.hp, far.max);
  assert.ok(s.cues.includes('hit'));
  assert.equal(s.energy, 1000 - 39 + 18);
});

test('a miss breaks the chain, firing respects reload and dry fire vents until recovered', () => {
  const s = newRun();
  s.streak = 5;
  const miss = {x:20, y:20, fire:true};
  step(s, miss);
  assert.equal(s.streak, 0);
  assert.equal(s.energy, 961);
  assert.ok(s.reload > 1);
  advance(s, s.reload - 1, miss);
  assert.ok(!s.cues.includes('fire') && s.reload === 1);
  s.energy = 35;
  step(s, miss);
  assert.ok(s.vent > 0 && s.energy === 38 && !s.reload);
  for (let i = s.vent - 1; i > 0; i--) {
    step(s, miss);
    assert.ok(!s.cues.includes('fire') && s.energy >= 0 && s.energy <= 1000);
  }
  step(s, miss);
  assert.ok(!s.vent && s.cues.includes('fire'));
  advance(s, 110);
  assert.equal(s.energy, 1000);
});

test('guard has priority on shared energy, intercepts overlapping bolts and has a cooldown', () => {
  const s = newRun();
  s.energy = 197;
  s.incoming.push(bolt(), bolt());
  step(s, {fire:true, guard:true});
  assert.ok(!s.energy && s.guard && s.vent);
  assert.equal(s.hp, 100);
  assert.equal(s.score, 80);
  assert.equal(s.incoming.length, 0);
  advance(s, s.guard - 1);
  s.incoming.push(bolt());
  step(s, {guard:true});
  assert.ok(s.wait > 0 && !s.guard);
  assert.equal(s.hp, 92);
  advance(s, s.wait - 1);
  step(s, {guard:true});
  assert.ok(s.guard > 0 && s.cues.includes('shield'));
});

test('one burst damages once and a bolt on the first vulnerable tick hits again', () => {
  const s = newRun();
  s.incoming.push(bolt(), bolt(), bolt(2));
  s.streak = 3;
  step(s);
  assert.ok(s.damage > 1 && !s.streak);
  assert.equal(s.hp, 92);
  assert.equal(s.incoming.length, 1);
  s.incoming.push(bolt(s.damage));
  advance(s, s.damage - 1);
  assert.equal(s.hp, 92);
  step(s);
  assert.equal(s.hp, 84);
});

test('capital volleys are staggered, bounded and cancelled if the hull falls before launch', () => {
  const s = newRun(7); // Emberworks opens with a capital ship.
  step(s);
  const [ship] = s.ships;
  assert.equal(ship.kind, 'capital');
  ship.fire = 1;
  ship.hp = 1;
  const saved = structuredClone(s);
  step(s);
  assert.equal(s.incoming.length, 2);
  const [first, second] = s.incoming;
  assert.ok(first.flight > 1 && first.flight < second.flight);
  assert.ok(first.left > 0 && first.left < second.left);
  const full = structuredClone(saved);
  full.incoming = Array.from({length:23}, () => bolt(3));
  step(full);
  assert.equal(full.incoming.length, 24);
  step(saved, shot(ship));
  assert.equal(saved.kills, 1);
  assert.ok(!saved.ships.some(e => e.id === ship.id) && !saved.incoming.length);
});

test('rescuing the pod restores both meters without adding a hostile kill or taking fire', () => {
  const s = newRun();
  s.wave = 2;
  s.elapsed = s.wave * MISSIONS[0].period;
  step(s);
  const pod = s.ships.find(e => e.kind === 'pod');
  assert.ok(visible(pod));
  s.hp = 97;
  s.energy = 150;
  pod.fire = 1;
  step(s);
  assert.equal(s.incoming.length, 0);
  step(s, shot(pod));
  assert.equal(s.pods, 1);
  assert.equal(s.kills, 0);
  assert.equal(s.hp, 100);
  assert.equal(s.energy, 1000);
  assert.ok(!s.incoming.length && s.effects.some(e => e.type === 'rescue'));
});

test('kill upgrades and streaks cap, with excess upgrades converted to score', () => {
  for (const [kills, rank] of [[5,1], [15,2], [15,3]]) {
    const s = newRun();
    step(s);
    Object.assign(s, {kills, rank, streak:8});
    const [e] = s.ships;
    e.hp = 1;
    step(s, shot(e));
    assert.equal(s.rank, Math.min(3, rank + 1));
    assert.equal(s.streak, 8);
    assert.equal(s.score, e.points + 7 * 15 + (rank === 3 ? 250 : 0));
    assert.equal(s.cues.includes('upgrade'), rank < 3);
  }
});

test('fork waits for the last bolt, accepts either gate and defaults to the repair route', () => {
  for (const gate of [null, 0, 1]) {
    const s = endOfLeg(0, 0);
    Object.assign(s, {hp:40, energy:250, kills:0});
    s.incoming.push(bolt(2));
    step(s);
    assert.equal(s.fork, 0);
    step(s);
    assert.equal(s.fork, FORK);
    if (gate === null) advance(s, FORK);
    else step(s, {...gates[gate], fire:true});
    const right = gate === 1;
    assert.equal(s.route, right ? 1 : -1);
    assert.equal(s.rank, right ? 2 : 1);
    assert.equal(s.hp, right ? 32 : 64);
    assert.equal(s.jump, JUMP);
    const distance = s.distance;
    advance(s, JUMP, {fire:true, guard:true});
    assert.ok(s.distance - distance > 10 * JUMP && !s.ships.length && !s.guard && !s.reload);
    assert.equal(s.leg, 1);
    assert.equal(track(s), right ? MISSIONS[0].starboard : MISSIONS[0].port);
    assert.equal(Math.sign(s.turn), s.route);
  }
});

test('meeting the quota is mandatory even with all three pods, and a live boss can escape', () => {
  for (const stage of [0, 9]) {
    const s = endOfLeg(stage);
    s.kills--;
    s.pods = 3;
    step(s);
    assert.equal(s.phase, 'lost');
    assert.match(s.reason, /Lane blocked/);
    assert.ok(!s.jump && !s.finale && !s.ships.length);
  }
  const s = flagship();
  s.finale = 1;
  step(s);
  assert.equal(s.phase, 'lost');
  assert.match(s.reason, /escaped/);
});

test('boss arrival lock blocks damage and each phase shifts the weak spot and calls escorts', () => {
  const s = flagship(8);
  const [boss] = s.ships;
  step(s, shot(boss));
  assert.ok(s.cues.includes('fire') && boss.lock && boss.hp === boss.max);
  advance(s, boss.lock - 1);
  assert.equal(boss.lock, 1);
  assert.ok(boss.weakX < boss.x && boss.weakY < boss.y);
  s.hp = 80;
  s.pods = 3;
  for (const [i, kind] of ['drone', 'fighter'].entries()) {
    boss.hp = 1;
    s.energy = 100;
    step(s, shot(boss));
    assert.equal(boss.part, i + 1);
    assert.equal(boss.hp, boss.max);
    assert.equal(s.hp, i === 0 ? 95 : 100);
    assert.equal(s.energy, 1000);
    assert.equal(s.score, (i + 1) * 600);
    assert.deepEqual(s.ships.slice(-2).map(e => e.kind), [kind, kind]);
    assert.ok(boss.lock > 1 && boss.age + boss.lock < boss.fire);
    step(s);
    assert.notEqual(lockOn(s), boss);
    if (i === 0) assert.ok(boss.weakX > boss.x && boss.weakY > boss.y);
    else assert.deepEqual([boss.weakX, boss.weakY], [boss.x, boss.y]);
    advance(s, boss.lock - 1);
  }
});

test('each Regent phase adds one staggered bolt and shortens the next volley interval', () => {
  let interval = Infinity;
  for (const part of [0, 1, 2]) {
    const s = flagship();
    const [boss] = s.ships;
    Object.assign(boss, {part, lock:0, age:71, fire:72});
    step(s);
    assert.equal(s.incoming.length, part + 1);
    assert.ok(s.incoming.every((b, i, all) => b.left > 0 && (!i || all[i - 1].left < b.left)));
    assert.ok(boss.fire - boss.age < interval);
    interval = boss.fire - boss.age;
  }
});

test('a last-tick boss kill clears pending threats, but simultaneous lethal damage wins priority', () => {
  for (const lethal of [false, true]) {
    const s = flagship();
    const [boss] = s.ships;
    Object.assign(boss, {part:2, hp:1, lock:0, age:50});
    step(s);
    s.finale = 1;
    s.hp = 8;
    s.incoming.push(bolt(lethal ? 1 : 2));
    step(s, shot(boss));
    assert.ok(!s.ships.length && !s.incoming.length);
    assert.equal(s.hp, lethal ? 0 : 8);
    if (lethal) {
      assert.equal(s.phase, 'lost');
      assert.match(s.reason, /depleted/);
      assert.equal(s.jump, 0);
    } else {
      assert.equal(s.phase, 'playing');
      assert.equal(s.jump, JUMP);
      advance(s, JUMP);
      assert.equal(s.phase, 'won');
    }
  }
});

test('final rescue bonus is paid once, and paused, won and lost states remain unchanged', () => {
  const scores = [];
  for (const pods of [2, 3]) {
    const s = endOfLeg(0);
    s.pods = pods;
    step(s);
    advance(s, JUMP - 1);
    assert.equal(s.phase, 'playing');
    assert.equal(s.score, 0);
    step(s);
    assert.equal(s.phase, 'won');
    scores.push(s.score);
  }
  assert.deepEqual(scores, [1000, 2500]);
  for (const phase of ['won', 'lost', 'paused']) {
    const s = endOfLeg(0);
    s.phase = phase;
    const saved = structuredClone(s);
    advance(s, JUMP + 1, {x:10, y:20, fire:true, guard:true});
    assert.deepEqual(s, saved);
  }
});

test('a bypassed craft can no longer fire and frees its slot without awarding a kill', () => {
  const s = newRun();
  step(s);
  const [e] = s.ships;
  Object.assign(e, {age:142, fire:143});
  step(s);
  assert.equal(s.ships.length, 0);
  assert.equal(s.incoming.length, 0);
  assert.equal(s.score, 0);
  assert.equal(s.kills, 0);
});

test('near-capacity reinforcement and parry bursts stay bounded and effects expire', () => {
  const s = newRun();
  step(s);
  const [e] = s.ships;
  while (s.ships.length < 17) s.ships.push({...e, id:++s.serial});
  s.elapsed = MISSIONS[0].period;
  s.incoming = Array.from({length:24}, () => bolt());
  step(s, {guard:true});
  assert.equal(s.ships.length, 18);
  assert.equal(new Set(s.ships.map(ship => ship.id)).size, 18);
  assert.equal(s.effects.length, 24);
  s.incoming = Array.from({length:24}, () => bolt());
  step(s);
  assert.equal(s.effects.length, 40);
  assert.equal(s.score, 48 * 40);
  advance(s, 12);
  assert.equal(s.effects.length, 0);
});
