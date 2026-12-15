// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../tower-defence/src/maps.js';
import {field} from '../tower-defence/src/routes.js';
import {createGame, order, step, TOWERS} from '../tower-defence/src/game.js';

const cells = Array.from({length: 160}, (_, i) => i);
const adjacent = cells.map(i => cells.filter(j =>
  Math.abs(i % 16 - j % 16) + Math.abs((i >> 4) - (j >> 4)) === 1));
const pad = (map, i) => map.tiles[i] === '.' || map.tiles[i] === '+';
const build = cell => ({kind: 'build', tower: 'pulse', cell});
const sell = cell => ({kind: 'sell', cell});

// Independent oracle. Repeatedly relax the edges of the board without using
// the engine grid, its queue, its order of neighbours or the game's helpers.
function distances(map, occupied) {
  const open = cells.filter(i => '.+AG'.includes(map.tiles[i]) && !occupied.includes(i));
  const cost = cells.map(i => i === map.goal ? 0 : Infinity);
  for (let pass = 0; pass < cells.length; pass++) {
    let changed = false;
    for (const i of open) {
      for (const j of adjacent[i]) {
        if (cost[i] > cost[j] + 1) {
          cost[i] = cost[j] + 1;
          changed = true;
        }
      }
    }
    if (!changed) return cost.map(n => Number.isFinite(n) ? n : -1);
  }
  assert.fail('Board distances did not converge');
}

function checkField(route, cost) {
  assert.deepEqual(Array.from(route.dist), cost);
  assert.equal(route.next.length, cells.length);
  for (const i of cells) {
    const j = route.next[i];
    if (cost[i] <= 0) assert.equal(j, -1);
    else {
      assert.ok(adjacent[i].includes(j), 'non-cardinal step at ' + i);
      assert.equal(cost[j], cost[i] - 1, 'route must descend at ' + i);
    }
  }
}

function refuse(s, command) {
  const accepted = structuredClone(s);
  assert.equal(order(s, command), false);
  assert.deepEqual(s, accepted);
}

test('all ten boards have distinct terrain and finite ground routes from each entry', () => {
  assert.equal(MAPS.length, 10);
  assert.equal(new Set(MAPS.map(m => m.tiles)).size, 10);
  assert.equal(new Set(MAPS.map(m => m.name)).size, 10);
  for (const map of MAPS) {
    assert.match(map.tiles, /^[AGW.+~#T]{160}$/);
    const find = tile => cells.filter(i => map.tiles[i] === tile);
    assert.deepEqual(find('A'), [...map.starts].sort((a,b) => a-b));
    assert.ok(map.starts.length >= 2, map.name);
    assert.deepEqual(find('G'), [map.goal]);
    assert.deepEqual(find('W'), [map.air]);
    const cost = distances(map, []);
    assert.ok(map.starts.every(i => cost[i] > 0));
    checkField(field(map, []), cost);
  }
});

test('a thousand seeded tower layouts agree with shortest distances, including disconnected entries', () => {
  let seed = 0x51b4, denied = 0, accepted = 0;
  for (const map of MAPS) {
    for (let trial = 0; trial < 100; trial++) {
      const occupied = cells.filter(i => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return pad(map, i) && (seed >>> 24) < trial;
      });
      const towers = occupied.map(cell => ({cell}));
      const cost = distances(map, occupied);
      const route = field(map, towers);
      if (map.starts.some(i => cost[i] < 0)) {
        assert.equal(route, null);
        denied++;
      } else {
        checkField(route, cost);
        accepted++;
      }
      if (trial % 10 === 0) assert.deepEqual(field(map, towers.reverse()), route);
    }
  }
  assert.ok(denied > 0 && accepted > 0);
});

test('all 1,600 initial placements respect the terrain, price and route to the lighthouse', () => {
  for (const [stage, map] of MAPS.entries()) {
    const baseline = createGame(stage);
    const price = TOWERS.pulse.cost, returned = Math.floor(7 * price / 10);
    for (const cell of cells) {
      const s = createGame(stage);
      const cost = distances(map, [cell]);
      if (!pad(map, cell) || map.starts.some(i => cost[i] < 0)) {
        refuse(s, build(cell));
        continue;
      }
      assert.equal(order(s, build(cell)), true, map.name + ' pad ' + cell);
      assert.deepEqual(s.towers.map(t => t.cell), [cell]);
      assert.equal(s.money, baseline.money - price);
      assert.equal(s.funds.spent, price);
      checkField(s.route, cost);
      refuse(s, build(cell));
      assert.equal(order(s, sell(cell)), true);
      assert.equal(s.towers.length, 0);
      assert.equal(s.money, baseline.money - price + returned);
      assert.equal(s.funds.refunded, returned);
      assert.deepEqual(s.route, baseline.route);
      refuse(s, sell(cell));
    }
  }
});

test('cutting off even one gate is atomic and selling reopens a different path', () => {
  // Sunwake Bay's north-west inlet has only two neighbours.
  const s = createGame(), map = MAPS[0];
  const a = 33, b = 48;
  assert.equal(s.route.next[32], a);
  assert.equal(order(s, build(a)), true);
  assert.equal(s.route.next[32], b);
  const cut = distances(map, [a, b]);
  assert.equal(cut[32], -1);
  assert.ok(cut[112] > 0);
  refuse(s, build(b));
  assert.equal(order(s, sell(a)), true);
  assert.equal(order(s, build(b)), true);
  assert.equal(s.route.next[32], a);
  refuse(s, build(a));
  for (const i of [-1, 160, NaN, Infinity, 1.5, '33', null]) {
    refuse(s, build(i));
    refuse(s, sell(i));
  }
});

test('construction cannot cover a moving raider or isolate its edge even if every gate still has a route', () => {
  // Pineglass has a two-cell crossing (53 -> 54) hemmed in by water and
  // trees. Cells 52 and 55 can isolate it without cutting off any gate.
  const map = MAPS[2], s = createGame(2);
  const isolated = distances(map, [52, 55]);
  assert.ok(map.starts.every(start => isolated[start] > 0));
  assert.equal(isolated[53], -1);
  assert.equal(isolated[54], -1);
  const empty = createGame(2);
  assert.equal(order(empty, build(52)), true);
  assert.equal(order(empty, build(55)), true);
  checkField(empty.route, isolated);
  assert.equal(order(s, {kind: 'wave'}), true);
  const crossing = () => s.enemies.find(e => e.kind !== 'wing' && e.cell === 53 && e.next === 54);
  for (let tick = 0; tick < 1800 && !crossing(); tick++) step(s);
  assert.ok(crossing());
  const id = crossing().id;
  const raider = () => s.enemies.find(e => e.id === id);
  refuse(s, build(53));
  refuse(s, build(54));
  assert.equal(order(s, build(52)), true);
  checkField(s.route, distances(map, [52]));
  refuse(s, build(55));
  assert.equal(order(s, sell(52)), true);
  assert.equal(order(s, build(55)), true);
  assert.ok(crossing(), 'a reroute cannot teleport a moving raider');
  checkField(s.route, distances(map, [55]));
  assert.equal(s.route.next[54], 53);
  refuse(s, build(52));
  function follow(from, to, onward) {
    for (let i = 0; i < 120 && raider()?.cell === from; i++) step(s);
    assert.equal(raider()?.cell, to);
    assert.equal(raider().next, onward);
  }
  follow(53, 54, 53);
  assert.equal(order(s, sell(55)), true);
  assert.equal(s.route.next[54], 55);
  // The new path applies once the current segment finishes, even on sale.
  assert.equal(raider().next, 53);
  follow(54, 53, 54);
  follow(53, 54, 55);
  follow(54, 55, s.route.next[55]);
});
