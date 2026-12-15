// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../star-command-rts/src/maps.js';
import {CAPS, BUILDINGS, RESEARCH, UNITS} from '../star-command-rts/src/rules.js';
import {placement} from '../star-command-rts/src/spatial.js';
import {base, canQueue, createGame, order, population, step} from '../star-command-rts/src/game.js';
import {think} from '../star-command-rts/src/ai.js';

const skirmish = (doctrine = 'tide') => createGame(0, {mode:'skirmish', stock:520, doctrine});
const train = (producer, type) => ({kind:'train', producer:producer.id, type});
const cancel = producer => ({kind:'cancel', producer:producer.id});
const command = (s, cmd) => assert.equal(order(s, 0, cmd), true, JSON.stringify(cmd));
const miner = s => s.units.find(u => !u.side && u.kind === 'harvester');
const reserves = s => s.ore.reduce((n,v) => n + v.left, 0);

function build(s, type, x, y) {
  command(s, {kind:'build', type, cell:cell(x,y)});
  return s.buildings.at(-1);
}
function reject(s, cmd, side = 0) {
  const previous = structuredClone(s);
  assert.equal(order(s, side, cmd), false);
  assert.deepEqual(s, previous);
}

// Ore in the hold is no longer in the vein, but cannot be spent yet. Check
// both sides even in tests whose commands apply only to the human economy.
function ledger(s) {
  const initial = reserves(s);
  return ticks => {
    for (let i = 0; i < ticks; i++) {
      step(s);
      let total = reserves(s);
      for (const u of s.units) total += u.cargo;
      for (const f of s.sides) {
        assert.ok(Number.isSafeInteger(f.bank) && f.bank >= 0);
        assert.equal(f.bank, f.initial + f.delivered + f.refunded - f.spent);
        total += f.delivered + f.discarded;
      }
      assert.equal(total, initial);
    }
  };
}

test('campaign stock is fixed, skirmish budgets are shared equally and invalid options are rejected', () => {
  for (const stock of [200, 320, 520]) {
    const s = createGame(0, {mode:'skirmish', stock, foes:3});
    assert.equal(s.sides.length, 4);
    for (const f of s.sides) {
      assert.equal(f.bank, stock);
      assert.equal(f.initial, stock);
      assert.equal(f.spent + f.refunded + f.delivered + f.discarded, 0);
    }
  }
  for (const options of [null, [], {stock:520}, {foes:2}, {level:'ace'}, {doctrine:'constructor'},
    {mode:'skirmish', stock:'520'}, {mode:'skirmish', stock:Infinity}, {mode:'skirmish', foes:4}])
    assert.throws(() => createGame(0, options), RangeError);
});

test('Tide builds faster and carries more, Lumen recruits tougher units at the same price', () => {
  for (const doctrine of ['tide', 'lumen']) {
    const s = skirmish(doctrine), advance = ledger(s), f = s.sides[0];
    const tide = doctrine === 'tide', load = tide ? 32 : 24;
    const factory = build(s, 'foundry', 2, 9);
    assert.equal(factory.build, BUILDINGS.foundry.time - (tide ? 30 : 0));
    assert.equal(f.spent, 110);
    reject(s, train(factory, 'crawler'));
    const worker = miner(s);
    for (let i = 0; i < 70 && !worker.cargo; i++) advance(1);
    assert.equal(worker.cargo, load);
    assert.equal(f.delivered, 0);
    assert.equal(f.bank, 410);
    advance(factory.build);
    assert.equal(f.delivered, load);
    command(s, train(factory, 'crawler'));
    assert.equal(f.spent, 110 + UNITS.crawler.cost);
    advance(UNITS.crawler.time);
    const crawler = s.units.find(u => !u.side && u.kind === 'crawler');
    assert.equal(crawler.hp, Math.ceil(UNITS.crawler.hp * (tide ? 1 : 1.25)));
  }
});

test('the final partial load empties a vein and reaches the bank only on return', () => {
  const s = skirmish(), worker = miner(s), f = s.sides[0];
  // Shorten the starting deposit before establishing the conservation total.
  const vein = s.ore.find(v => v.cell === cell(5,14));
  vein.left = 11;
  const advance = ledger(s);
  command(s, {kind:'harvest', ids:[worker.id], cell:vein.cell});
  for (let i = 0; i < 100 && !worker.cargo; i++) advance(1);
  assert.equal(vein.left, 0);
  assert.equal(worker.cargo, 11);
  assert.equal(f.bank, f.initial);
  reject(s, {kind:'harvest', ids:[worker.id], cell:vein.cell});
  for (let i = 0; i < 100 && !f.delivered; i++) advance(1);
  assert.equal(worker.cargo, 0);
  assert.equal(f.delivered, 11);
  assert.equal(f.bank, f.initial + 11);
});

test('FIFO output and tail cancellation refund only unworked time rounded down', () => {
  const s = skirmish(), advance = ledger(s), home = base(s,0), f = s.sides[0];
  const initial = population(s,0);
  command(s, train(home, 'ranger'));
  command(s, train(home, 'scout'));
  advance(17);
  assert.deepEqual(home.queue.map(q => q.left), [33,45]);
  command(s, cancel(home));
  assert.equal(f.refunded, UNITS.scout.cost);
  assert.equal(population(s,0), initial + 1);
  command(s, cancel(home));
  assert.equal(f.refunded, UNITS.scout.cost + Math.floor(42 * 33 / 50));
  assert.equal(f.bank, f.initial - 42 + Math.floor(42 * 33 / 50));
  reject(s, cancel(home));
  command(s, train(home, 'ranger'));
  advance(49);
  const nearDone = f.bank;
  command(s, cancel(home));
  assert.equal(f.bank, nearDone);
  command(s, train(home, 'scout'));
  command(s, train(home, 'ranger'));
  advance(45);
  assert.deepEqual(home.queue.map(q => q.kind), ['ranger']);
  assert.equal(home.queue[0].left, 50);
  assert.equal(population(s,0), initial + 2);
  advance(50);
  assert.equal(home.queue.length, 0);
  assert.equal(s.units.filter(u => !u.side).length, initial + 2);
});

test('research is exclusive across archives, cancellable and required for advanced production', () => {
  const s = skirmish(), advance = ledger(s), f = s.sides[0];
  const a = build(s, 'archive', 2, 9), b = build(s, 'archive', 4, 9);
  const factory = build(s, 'foundry', 6, 10);
  advance(a.build);
  reject(s, train(a, 'phase'));
  reject(s, train(factory, 'kite'));
  command(s, train(a, 'lens'));
  advance(40);
  reject(s, train(b, 'lens'));
  command(s, cancel(a));
  assert.equal(f.refunded, Math.floor(100 * 104 / 144));
  assert.equal(f.research, null);
  command(s, train(b, 'lens'));
  advance(RESEARCH.lens.time - 1);
  assert.equal(f.tier, 0);
  reject(s, train(factory, 'kite'));
  advance(1);
  assert.equal(f.tier, 1);
  assert.equal(f.research, null);
  reject(s, train(a, 'lens'));
  command(s, train(factory, 'kite'));
  advance(UNITS.kite.time);
  assert.ok(s.units.some(u => !u.side && u.kind === 'kite'));
  reject(s, train(a, 'phase')); // Lens complete, but still short of crystal.
  for (let i = 0; i < 180 && f.bank < RESEARCH.phase.cost; i++) advance(1);
  command(s, train(a, 'phase'));
  advance(RESEARCH.phase.time);
  assert.equal(f.tier, 2);
  assert.equal(f.research, null);
  reject(s, train(b, 'phase'));
});

// Inject lethal impacts only. Production, payment, loading, destruction and
// removal all go through the regular simulation steps.
function impact(s, target) {
  s.shots.push({side:1, from:base(s,1).cell, at:target.cell, target:target.id, power:target.hp, life:1});
}

test('a destroyed producer cannot advertise an affordable job or accept an order', () => {
  const s = skirmish(), advance = ledger(s);
  const factory = build(s, 'foundry', 2, 9);
  advance(factory.build);
  assert.equal(canQueue(s, factory, 'crawler'), true);
  impact(s, factory);
  advance(1);
  assert.ok(!s.buildings.includes(factory) && s.sides[0].bank >= UNITS.crawler.cost);
  assert.equal(canQueue(s, factory, 'crawler'), false);
  reject(s, train(factory, 'crawler'));
});

test('losing loaded workers and busy structures discards cargo and releases commitments once', () => {
  const s = skirmish(), advance = ledger(s), f = s.sides[0], worker = miner(s);
  const lab = build(s, 'archive', 2, 9), factory = build(s, 'foundry', 4, 9);
  const spare = build(s, 'archive', 6, 10);
  advance(300);
  command(s, train(lab, 'lens'));
  command(s, train(factory, 'crawler'));
  command(s, {kind:'select', ids:[worker.id]});
  for (let i = 0; i < 65 && !worker.cargo; i++) advance(1);
  assert.equal(worker.cargo, 32);
  const before = f.bank, reserved = population(s,0);
  for (const target of [lab, factory, worker]) impact(s, target);
  advance(1);
  assert.equal(f.discarded, 32);
  assert.equal(f.bank, before);
  assert.equal(f.refunded, 0);
  assert.equal(f.research, null);
  assert.equal(population(s,0), reserved - 2);
  assert.deepEqual(s.selected, []);
  reject(s, cancel(factory));
  reject(s, train(lab, 'lens'));
  reject(s, {kind:'select', ids:[worker.id]});
  reject(s, {kind:'guard', ids:[worker.id]});
  command(s, train(spare, 'lens'));
  advance(RESEARCH.lens.time);
  assert.equal(f.tier, 1);
  assert.equal(f.discarded, 32);
  assert.ok(!s.units.some(u => !u.side && u.kind === 'crawler'));
});

test('Nexus loss closes all production, research and ore in transit without a refund', () => {
  const s = skirmish(), advance = ledger(s), f = s.sides[0], home = base(s,0);
  const lab = build(s, 'archive', 2, 9);
  advance(lab.build);
  command(s, train(lab, 'lens'));
  command(s, train(home, 'ranger'));
  command(s, {kind:'select', ids:[lab.id]});
  for (let i = 0; i < 40 && !miner(s).cargo; i++) advance(1);
  assert.equal(miner(s).cargo, 32);
  impact(s, home);
  advance(1);
  assert.equal(s.phase, 'lost');
  assert.equal(f.alive, false);
  assert.equal(f.discarded, 32);
  assert.equal(f.refunded, 0);
  assert.equal(f.research, null);
  assert.equal(population(s,0), 0);
  assert.ok(!s.buildings.some(b => !b.side));
  assert.equal(canQueue(s, lab, 'lens'), false);
  assert.deepEqual(s.selected, []);
  reject(s, cancel(home));
});

test('reserved units count across queues and construction is capped even with funds', () => {
  const s = skirmish(), advance = ledger(s), home = base(s,0), f = s.sides[0];
  for (let i = 0; i < CAPS.queue; i++) command(s, train(home, 'harvester'));
  reject(s, train(home, 'harvester'));
  advance(500);
  // These sites use only income delivered by the six harvesters.
  for (const [x,y] of [[2,9],[4,9],[6,10],[0,14],[6,13],[6,15],[4,16],[2,17],[0,16]])
    build(s, x === 6 ? 'spire' : 'foundry', x, y);
  assert.equal(s.buildings.filter(b => !b.side).length, CAPS.buildings);
  assert.ok(placement(s,0,cell(0,10)) && f.bank >= BUILDINGS.foundry.cost);
  reject(s, {kind:'build', type:'foundry', cell:cell(0,10)});
  advance(300);
  const producers = s.buildings.filter(b => !b.side && ['nexus','foundry'].includes(b.kind));
  for (const b of producers) {
    while (b.queue.length < CAPS.queue && population(s,0) < CAPS.units) command(s, train(b, 'ranger'));
  }
  const last = producers.at(-1);
  assert.equal(population(s,0), CAPS.units);
  assert.ok(f.bank >= UNITS.ranger.cost && last.queue.length < CAPS.queue);
  reject(s, train(last, 'ranger'));
  command(s, cancel(home));
  command(s, train(last, 'ranger'));
  assert.equal(population(s,0), CAPS.units);
});

test('foreign, unaffordable, malformed and paused commands fail without partial mutations', () => {
  const s = createGame(0, {mode:'skirmish', stock:200}), home = base(s,0), rival = base(s,1);
  const worker = miner(s), ranger = s.units.find(u => u.kind === 'ranger');
  command(s, {kind:'select', ids:[worker.id]});
  for (const actor of [-1, 2, NaN, '0']) reject(s, train(home, 'ranger'), actor);
  for (const cmd of [null, [], 1, 'build', {}, Object.create({kind:'pause'}),
    train(rival, 'ranger'), train(home, 'kite'), train(home, 'constructor'), cancel(rival),
    {kind:'build', cell:cell(2,9), type:'nexus'}, {kind:'build', cell:cell(2,9), type:'__proto__'},
    {kind:'harvest', ids:[worker.id, ranger.id], cell:cell(5,14)},
    {kind:'harvest', ids:[worker.id], cell:cell(26,5)}]) reject(s, cmd);
  for (const ids of [[worker.id,worker.id], [worker.id,rival.id], [worker.id,999], new Array(1)]) {
    reject(s, {kind:'select', ids});
    reject(s, {kind:'move', ids, cell:cell(6,10)});
  }
  build(s, 'archive', 2, 9);
  command(s, train(home, 'ranger'));
  reject(s, train(home, 'scout'));
  reject(s, {kind:'build', type:'spire', cell:cell(4,9)});
  reject(s, {kind:'pause'}, 1);
  command(s, {kind:'pause'});
  reject(s, cancel(home));
  reject(s, {kind:'resume'}, 1);
  const parked = structuredClone(s);
  step(s);
  assert.deepEqual(s, parked);
});

test('AI changes only through dispatch and its orders replay at the same costs', () => {
  for (const [level, interval] of [['cadet',73], ['line',48], ['ace',35]]) {
    const s = createGame(0, {mode:'skirmish', stock:520, level});
    // Force one late planning instant against an otherwise fresh board.
    s.tick = 25 * interval - 7;
    const replay = structuredClone(s), accepted = [];
    think(s, 1, () => false);
    assert.deepEqual(s, replay, 'AI changed state despite every order being refused');
    think(s, 1, (candidate, side, cmd) => {
      assert.equal(candidate, s);
      assert.equal(side, 1);
      const ok = order(candidate, side, cmd);
      assert.equal(order(replay, side, structuredClone(cmd)), ok);
      if (ok) accepted.push(cmd.kind);
      return ok;
    });
    assert.deepEqual(s, replay);
    assert.ok(['train','build','attack'].every(kind => accepted.includes(kind)));
    assert.equal(s.sides[1].spent, UNITS.harvester.cost + BUILDINGS.foundry.cost);
    assert.equal(s.sides[1].bank, 520 - s.sides[1].spent);
    assert.equal(population(s,1), 5);
    assert.equal(s.units.filter(u => u.side === 1).length, 4);
  }
});
