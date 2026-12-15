// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../tower-defence/src/maps.js';
import {createGame, order, step, FLEET, TOWERS, TILE, PRIORITIES, range} from '../tower-defence/src/game.js';

// Controlled encounters isolate the rules. Campaign tests use ordinary waves.
function encounter(tower, cell = 23, stage = 0) {
  const s = createGame(stage);
  if (tower) assert.ok(order(s, {kind: 'build', cell, tower}));
  assert.ok(order(s, {kind: 'wave'}));
  s.queue = [];
  return s;
}

function raider(s, kind, cell = MAPS[s.stage].air) {
  const hp = FLEET[kind].hp;
  const e = {kind, id: ++s.serial, hp, max: hp, cell, next: s.route.next[cell], along: 0, hit: 0, chill: 0};
  assert.ok(kind === 'wing' || e.next >= 0);
  s.enemies.push(e);
  return e;
}

function advance(s, ticks) {
  for (let n = 0; n < ticks; n++) step(s);
}

test('each priority picks a different eligible raider and cycling returns to First', () => {
  const s = encounter('pulse', 24);
  const strong = raider(s, 'boss', 22);
  const near = raider(s, 'scout', 8);
  const weak = raider(s, 'swarm', 38);
  const air = raider(s, 'wing');
  const first = raider(s, 'scout', 57);
  for (const [rule, target] of Object.entries({First:first, Strong:strong, Near:near, Weak:weak, Air:air})) {
    assert.equal(PRIORITIES[s.towers[0].priority], rule);
    const copy = structuredClone(s);
    step(copy);
    assert.equal(copy.shots[0].id, target.id, rule);
    assert.ok(order(s, {kind: 'priority', cell: 24}));
  }
  assert.equal(s.towers[0].priority, 0);
});

test('Arc links three distinct neighbors through armor and stops before a fourth', () => {
  const s = encounter('arc');
  const line = [34, 35, 36, 37, 38].map(i => raider(s, 'armor', i));
  step(s);
  assert.equal(s.shots[0].id, line[4].id);
  step(s);
  const {hit} = TOWERS.arc;
  assert.deepEqual(line.map(e => e.max - e.hp), [0, 0, hit, hit, hit]);
});

test('Prism ramps on a single armored target, caps at triple and resets on a new lock', () => {
  const s = encounter('prism');
  const first = raider(s, 'armor', 38), second = raider(s, 'armor', 37);
  const {hit, delay} = TOWERS.prism;
  first.hp = first.max = 12 * hit;
  for (const factor of [1, 1.5, 2, 2.5, 3, 3, 1]) {
    const target = s.kills ? second : first;
    const before = target.hp;
    step(s);
    const power = Math.round(hit * factor);
    assert.equal(s.shots[0].power, power);
    assert.equal(s.shots[0].id, target.id);
    advance(s, delay - 1);
    assert.equal(target.hp, before - power);
  }
  assert.equal(s.kills, 1);
  assert.equal(s.funds.earned, FLEET.armor.bounty);
});

test('Mortar and Flak exclude the wrong altitude from targeting and splash', () => {
  for (const kind of ['mortar', 'flak']) {
    const s = encounter(kind);
    const ground = raider(s, 'boss', 25), air = raider(s, 'wing');
    const armored = raider(s, 'armor', 25);
    step(s);
    const shot = s.shots[0];
    assert.equal(shot.id, kind === 'mortar' ? armored.id : air.id);
    advance(s, shot.duration - 1);
    assert.equal(ground.hp, ground.max);
    assert.equal(air.hp, air.max);
    step(s);
    // The opposite altitude really is inside the blast radius here.
    assert.ok(Math.hypot(ground.x - air.x, ground.y - air.y) <= TILE * (kind === 'mortar' ? 1.3 : 1));
    assert.equal(ground.max - ground.hp, kind === 'mortar' ? TOWERS.mortar.hit : 0);
    assert.equal(armored.max - armored.hp, kind === 'mortar' ? Math.round(TOWERS.mortar.hit / 2) : 0);
    assert.equal(air.max - air.hp, kind === 'flak' ? TOWERS.flak.hit : 0);
  }
  const close = encounter('mortar');
  const scout = raider(close, 'scout', 24);
  scout.along = TILE / 2 - FLEET.scout.speed - 1;
  raider(close, 'wing');
  step(close);
  assert.equal(close.shots.length, 0); // one subunit inside the blind spot
  step(close);
  assert.equal(close.shots[0].id, scout.id);
  const land = encounter('flak');
  raider(land, 'scout', 25);
  step(land);
  assert.equal(land.shots.length, 0);
});

test('Frost slows the whole cluster, bosses resist, and the effect expires', () => {
  const s = encounter('frost');
  const cluster = [raider(s, 'armor', 25), raider(s, 'wing'), raider(s, 'boss', 25)];
  const far = raider(s, 'scout', 32);
  advance(s, 5);
  assert.equal(far.chill, 0);
  assert.ok(cluster.every(e => e.chill === 45));
  const start = cluster.map(e => e.along);
  assert.ok(order(s, {kind:'sell', cell:23}));
  step(s);
  assert.deepEqual(cluster.map((e,i) => e.along - start[i]), [
    Math.round(FLEET.armor.speed * 0.55), Math.round(FLEET.wing.speed * 0.55), Math.round(FLEET.boss.speed * 0.8),
  ]);
  advance(s, 44);
  assert.ok(cluster.every(e => e.chill === 0));
  const air = cluster[1], before = air.along;
  step(s);
  assert.equal(air.along - before, FLEET.wing.speed);
});

test('upgrades increase reach, charge once per level and refund 70% of the total rounded down', () => {
  for (const [tower, {cost}] of Object.entries(TOWERS)) {
    const s = createGame(9, 'calm'), initial = s.money, cell = 3;
    assert.ok(order(s, {kind:'build', cell, tower}));
    const t = s.towers[0];
    let spent = cost;
    for (const percent of [80, 135]) {
      const before = range(s,t);
      assert.ok(order(s, {kind:'upgrade', cell}));
      assert.ok(range(s,t) > before);
      spent += Math.ceil(cost * percent / 100);
      assert.equal(t.spent, spent);
      assert.equal(s.money, initial - spent);
    }
    const max = structuredClone(s);
    assert.equal(order(s, {kind:'upgrade', cell}), false);
    assert.deepEqual(s, max);
    assert.ok(order(s, {kind:'sell', cell}));
    const refunded = Math.floor(7 * spent / 10);
    assert.equal(s.money, initial - spent + refunded);
    assert.deepEqual(s.funds, {initial, earned:0, spent, refunded});
  }
});

test('an upgrade and a sale preserve in-flight pulse power and simultaneous shots pay one bounty', () => {
  const s = encounter('pulse', 23);
  assert.ok(order(s, {kind:'build', cell:24, tower:'pulse'}));
  const e = raider(s, 'scout', 25);
  e.hp = 1;
  raider(s, 'boss', 32); // keep the wave open
  step(s);
  assert.deepEqual(s.shots.map(v => v.id), [e.id, e.id]);
  assert.ok(order(s, {kind:'sell', cell:23}));
  assert.ok(order(s, {kind:'upgrade', cell:24}));
  assert.deepEqual(s.shots.map(v => v.power), [TOWERS.pulse.hit, TOWERS.pulse.hit]);
  const balance = s.money;
  advance(s, 3);
  assert.equal(s.kills, 0);
  step(s);
  assert.equal(s.kills, 1);
  assert.equal(s.money, balance + FLEET.scout.bounty);
  assert.equal(s.shots.length, 0);
  assert.ok(!s.enemies.includes(e));
});

test('a Medic heals nearby raiders every thirty ticks and caps recovery at full health', () => {
  const s = encounter();
  raider(s, 'medic', 36);
  const hurt = raider(s, 'armor', 37), nearFull = raider(s, 'scout', 35);
  const far = raider(s, 'scout', 112);
  hurt.hp = far.hp = 1;
  nearFull.hp--;
  advance(s, 29);
  assert.equal(hurt.hp, 1);
  assert.equal(nearFull.hp, nearFull.max - 1);
  step(s);
  assert.equal(hurt.hp, 1 + Math.ceil(hurt.max * 0.07));
  assert.equal(nearFull.hp, nearFull.max);
  assert.equal(far.hp, 1);
});

test('Night Ferry relays resist blackout, but a nearby Jammer slows even a relay', () => {
  function secondShot(cell, dark, jam) {
    const s = encounter('pulse', cell, 4);
    raider(s, 'boss', 38);
    if (jam) raider(s, 'jammer', 20);
    s.elapsed = dark ? 119 : 0;
    const t = s.towers[0];
    step(s);
    assert.equal(t.fired, 1);
    assert.equal(t.jammed, jam);
    while (t.fired === 1 && s.tick < 40) step(s);
    return t.fired - 1;
  }
  // Cell 36 is bare ground. Adjacent cell 37 has an amplifier.
  const {delay} = TOWERS.pulse, boosted = Math.ceil(delay * 4 / 5);
  assert.equal(secondShot(36, false, false), delay);
  assert.equal(secondShot(36, true, false), delay * 2);
  assert.equal(secondShot(37, false, false), boosted);
  assert.equal(secondShot(37, true, false), boosted);
  assert.equal(secondShot(37, false, true), delay * 2);
});

test('Ochre Steps dust removes a marginal ground target from range on even waves only', () => {
  for (const wave of [1, 2, 3]) {
    const s = encounter('pulse', 22, 1);
    s.wave = wave;
    raider(s, 'scout', 24).along = TILE / 2;
    step(s);
    assert.equal(s.shots.length, wave % 2);
    const flak = encounter('flak', 22, 1);
    flak.wave = wave;
    assert.equal(range(flak, flak.towers[0]), TOWERS.flak.range);
  }
});

test('high tide, tailwinds and forest recovery depend on terrain and movement type', () => {
  const lagoon = encounter(), alpine = encounter(null, 0, 3), glade = encounter(null, 0, 2);
  const shore = raider(lagoon, 'scout', 32), inland = raider(lagoon, 'scout', 34);
  const wing = raider(lagoon, 'wing'), fast = raider(alpine, 'wing');
  step(lagoon);
  step(alpine);
  assert.equal(inland.along, FLEET.scout.speed);
  assert.equal(shore.along, Math.round(inland.along * 1.25));
  assert.equal(wing.along, FLEET.wing.speed);
  assert.equal(fast.along, Math.round(wing.along * 1.3));
  const woods = raider(glade, 'scout', 53), open = raider(glade, 'scout', 32);
  woods.hp = open.hp = 1;
  advance(glade, 14);
  assert.equal(woods.hp, 1);
  step(glade);
  assert.equal(woods.hp, 1 + Math.ceil(woods.max * 0.025));
  assert.equal(open.hp, 1);
});
