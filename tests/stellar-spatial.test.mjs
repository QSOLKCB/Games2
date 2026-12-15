// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS, SIZE, WIDTH, HEIGHT, cell, col, row, pad} from '../star-command-rts/src/maps.js';
import {createGame, order, step, army, base} from '../star-command-rts/src/game.js';
import {MAX_SELECTION} from '../star-command-rts/src/rules.js';
import {clearRay, sight, visibleTo, placement, route, slots, rim, landing} from '../star-command-rts/src/spatial.js';

const all = Array.from({length: SIZE}, (_, i) => i);
const distance = (a,b) => Math.abs(col(a)-col(b)) + Math.abs(row(a)-row(b));
const neighbors = all.map(i => all.filter(j => distance(i,j) === 1));

// A separate queue computes shortest distances from the destination without
// using any engine grid, routing helper or cached occupancy.
function distances(s, destination) {
  const blocked = new Set(MAPS[s.stage].walls);
  for (const {cell:i} of s.buildings) {
    for (const j of [i, i+1, i+WIDTH, i+WIDTH+1]) blocked.add(j);
  }
  const cost = Array(SIZE).fill(-1), queue = [destination];
  cost[destination] = 0;
  for (const i of queue) {
    for (const j of neighbors[i]) {
      if (cost[j] >= 0 || blocked.has(j)) continue;
      cost[j] = cost[i] + 1;
      queue.push(j);
    }
  }
  return cost;
}

test('every sector connects its deposits, beacons and docks with four bases in play', () => {
  assert.equal(MAPS.length, 10);
  for (const [stage,map] of MAPS.entries()) {
    const s = {stage, revision:0, buildings:map.starts.map(cell => ({cell}))};
    const goal = map.beacons[0], cost = distances(s,goal);
    assert.equal(cost.filter(d => d < 0).length, map.walls.length + 4 * map.starts.length);
    assert.ok([...map.ore,...map.beacons].every(i => cost[i] >= 0));
    assert.ok(map.starts.every(i => rim(i).some(j => cost[j] >= 0)));
    for (const from of [...map.ore, ...map.beacons, ...map.starts.flatMap(rim)]) {
      if (cost[from] < 0) continue;
      const path = route(s,from,goal);
      assert.equal(path.length, cost[from], map.name);
      let previous = from;
      for (const i of path) {
        assert.equal(distance(i,previous), 1);
        assert.equal(cost[i], cost[previous] - 1);
        previous = i;
      }
      assert.equal(previous, goal);
      path.push(-1);
      assert.equal(route(s,from,goal).length, cost[from], 'cache returned a shared path');
    }
    const excluded = [goal, ...map.ore];
    const formation = slots(s,goal,MAX_SELECTION,excluded);
    assert.equal(new Set(formation).size, MAX_SELECTION);
    assert.ok(formation.every(i => !excluded.includes(i)));
    const nearest = all.filter(i => cost[i] >= 0 && !excluded.includes(i))
      .map(i => cost[i]).sort((a,b) => a-b);
    assert.deepEqual(formation.map(i => cost[i]), nearest.slice(0, MAX_SELECTION));
    assert.equal(route(s,goal,map.walls[0]), null);
    assert.equal(slots(s,map.walls[0],2), null);
    assert.equal(landing(s,-1), -1);
    assert.ok(cost[landing(s,map.starts[0])] >= 0);
  }
});

function faction(doctrine = 'tide') {
  return {doctrine, tier:0, visible:new Uint8Array(SIZE), explored:new Uint8Array(SIZE)};
}

test('a final obstruction cannot seal an ore pocket and partial formations fail closed', () => {
  // This fixture surrounds the ore at (2,2) on three sides, leaving a
  // two-cell western opening. The tempting last site covers neither the
  // deposit nor a unit and still has room for deployment outside the ring.
  const s = {stage:0, revision:0, units:[], sides:[faction()],
    buildings:[cell(2,0),cell(3,2),cell(1,3)].map(cell => ({cell, side:0, build:0}))};
  s.sides[0].visible.fill(1);
  const ore = cell(2,2), exit = cell(8,8), last = cell(0,1);
  assert.ok(MAPS[0].ore.includes(ore));
  assert.ok(placement(s,0,cell(0,0)));
  const before = structuredClone(s);
  assert.equal(placement(s,0,last), false);
  assert.deepEqual(s,before);
  const path = route(s,ore,exit);
  assert.ok(path.some(i => pad(last).includes(i)));

  // Force a disconnected fixture only to exercise navigation failure paths.
  s.buildings.push({cell:last, side:0, build:0});
  s.revision++;
  assert.equal(distances(s,exit)[ore], -1);
  assert.equal(route(s,ore,exit), null);
  assert.equal(slots(s,ore,2), null);
  assert.equal(route(s,ore,exit,true).length, distance(ore,exit));
  assert.equal(route(s,ore,exit), null, 'air path leaked into ground cache');
  s.buildings.pop();
  s.revision++;
  assert.deepEqual(route(s,ore,exit), path);
});

test('ridges block both directions, including a diagonal between touching corners', () => {
  const a = cell(8,5), b = cell(10,5);
  assert.ok(clearRay(MAPS[0],a,cell(9,5)), 'the ridge itself is visible');
  assert.equal(clearRay(MAPS[0],a,b), false);
  assert.equal(clearRay(MAPS[0],b,a), false);
  assert.equal(clearRay({walls:[cell(3,4),cell(4,3)]},cell(3,3),cell(4,4)), false);
  assert.ok(clearRay({walls:[cell(3,4)]},cell(3,3),cell(4,4)));
  assert.equal(clearRay(MAPS[0],a,SIZE), false);
  for (const map of MAPS) {
    for (const from of [...map.starts,...map.beacons]) {
      for (const to of all) assert.equal(clearRay(map,from,to), clearRay(map,to,from));
    }
  }
});

test('fog remembers explored ground without retaining live contacts or sharing team sight', () => {
  const scout = {cell:cell(8,5), side:0, kind:'scout'};
  const target = {cell:cell(10,5), side:1, kind:'ranger'};
  const s = {stage:0, sides:[faction(),faction()], units:[scout], buildings:[], beacons:[]};
  sight(s);
  assert.equal(visibleTo(s,0,target), false);
  assert.equal(s.sides[0].explored[target.cell], 0);
  assert.equal(s.sides[1].explored.some(Boolean), false);
  scout.kind = 'kite';
  sight(s);
  assert.ok(visibleTo(s,0,target));
  assert.equal(s.sides[0].explored[target.cell], 1);
  s.units = [];
  sight(s);
  assert.equal(visibleTo(s,0,target), false);
  assert.equal(s.sides[0].explored[target.cell], 1);
  assert.equal(s.sides[0].visible.some(Boolean), false);
  s.beacons = [{cell:target.cell,owner:1}];
  sight(s);
  assert.equal(s.sides[1].visible[target.cell], 1);
  assert.equal(s.sides[0].visible[target.cell], 0);
});

test('Lumen doctrine and the lens each extend ground sight by one tile', () => {
  const s = {stage:0, sides:[faction()], units:[{cell:cell(2,11), side:0, kind:'ranger'}],
    buildings:[], beacons:[]};
  for (const [doctrine,tier,radius] of [['tide',0,5],['lumen',0,6],['lumen',1,7]]) {
    Object.assign(s.sides[0], {doctrine,tier});
    sight(s);
    assert.equal(s.sides[0].visible[cell(2+radius,11)], 1);
    assert.equal(s.sides[0].visible[cell(3+radius,11)], 0);
  }
});

test('a construction site has limited sight and contacts include the whole building footprint', () => {
  const site = {cell:cell(4,11), side:0, kind:'foundry', build:1, queue:[]};
  const contact = {cell:cell(1,11), side:1, kind:'spire', build:0, queue:[]};
  const s = {stage:0, sides:[faction(),faction()], units:[], buildings:[site], beacons:[]};
  sight(s);
  assert.equal(s.sides[0].visible[contact.cell], 0);
  assert.ok(visibleTo(s,0,contact), 'east edge is within two tiles');
  contact.cell = cell(0,11);
  assert.equal(visibleTo(s,0,contact), false);
  site.build = 0;
  sight(s);
  assert.ok(visibleTo(s,0,contact));
  assert.equal(s.sides[0].visible[contact.cell], 1);
});

test('no footprint may wrap a map edge, overlap a vein, occupy a beacon or cross unseen ground', () => {
  const s = {stage:0, revision:0, units:[], sides:[faction()], buildings:[]};
  s.sides[0].visible.fill(1);
  for (const [base,target] of [
    [cell(28,4), cell(WIDTH-1,4)],
    [cell(0,15), cell(0,HEIGHT-1)],
    [cell(2,13), cell(4,13)], // ore at (5,14)
    [cell(9,11), cell(11,10)], // beacon at (12,11)
    [cell(6,4), cell(8,4)], // ridge at (9,4)
    [cell(2,13), cell(3,14)], // corner overlap with home
  ]) {
    s.buildings = [{cell:base,side:0,build:0}];
    s.revision++;
    assert.equal(placement(s,0,target), false);
  }
  assert.ok(placement(s,0,cell(4,11)));
  s.sides[0].visible[cell(5,12)] = 0;
  assert.equal(placement(s,0,cell(4,11)), false);
  assert.deepEqual(rim(0), [2, WIDTH+2, 2*WIDTH, 2*WIDTH+1]);
});

function refuse(s,cmd,side=0) {
  const before = structuredClone(s);
  assert.equal(order(s,side,cmd), false);
  assert.deepEqual(s,before);
}
const build = cell => ({kind:'build', type:'foundry', cell});

test('selection owns its IDs and mixed, duplicate and foreign orders preserve accepted paths', () => {
  const s = createGame(), group = army(s,0);
  const ids = group.map(u => u.id), rival = army(s,1)[0].id;
  const home = s.buildings[0].id;
  assert.ok(order(s,0,{kind:'select',ids:[home]}));
  assert.deepEqual(s.selected,[home]);
  const input = [...ids];
  assert.ok(order(s,0,{kind:'select',ids:input}));
  input.pop();
  assert.deepEqual(s.selected,ids);
  assert.ok(order(s,0,{kind:'attack',ids,cell:cell(10,11)}));
  assert.equal(new Set(group.map(u => u.destination)).size, group.length);
  for (const list of [[ids[0],rival],[ids[0],home],[ids[0],ids[0]],[ids[0],9999]]) {
    refuse(s,{kind:'select',ids:list});
    refuse(s,{kind:'patrol',ids:list,cell:cell(8,14)});
  }
  refuse(s,{kind:'select',ids:[rival]},1);
  for (const bad of [null,'12',-1,SIZE,0.5,NaN,MAPS[0].walls[0],s.buildings[0].cell]) {
    refuse(s,{kind:'move',ids,cell:bad});
    refuse(s,build(bad));
  }
  assert.ok(order(s,0,{kind:'select',ids:[]}));
  assert.deepEqual(s.selected,[]);
});

test('a mid-move build protects both endpoints, reroutes the tail, and still reaches the goal', () => {
  const s = createGame(), u = army(s,0)[0], initial = s.revision;
  const at = cell(6,10), goal = cell(10,11), footprint = pad(at);
  assert.ok(order(s,0,{kind:'move',ids:[u.id],cell:goal}));
  step(s);
  assert.deepEqual([u.cell,u.next],[cell(4,12),cell(4,11)]);
  assert.ok(u.path.some(i => footprint.includes(i)));
  refuse(s,build(cell(4,12)));
  refuse(s,build(cell(3,10)));
  assert.ok(order(s,0,build(at)));
  assert.equal(s.revision, initial+1);
  refuse(s,build(at));
  step(s);
  assert.equal(u.revision,s.revision);
  assert.equal(u.path.length,distances(s,goal)[u.next]);
  for (let i = 0; i < 180 && u.cell !== goal; i++) {
    assert.ok(![u.cell,u.next,...u.path].some(j => footprint.includes(j)));
    step(s);
  }
  assert.equal(u.cell,goal);
  assert.equal(u.next,null);
});

test('destruction invalidates blocked paths and removes defeated units from selection and orders', () => {
  const s = createGame(), group = army(s,0);
  const left = cell(4,11), right = cell(10,11), at = cell(6,10);
  const direct = route(s,left,right);
  assert.ok(order(s,0,build(at)));
  assert.ok(route(s,left,right).length > direct.length);
  const revision = s.revision, victim = group[0];
  assert.ok(order(s,0,{kind:'select',ids:group.map(u => u.id)}));
  // Only impact setup is synthetic. The next tick resolves both casualties.
  for (const e of [victim,s.buildings.find(b => b.cell === at)]) {
    s.shots.push({side:1,from:e.cell,at:e.cell,target:e.id,power:e.hp,life:1});
  }
  step(s);
  assert.equal(s.revision,revision+1);
  assert.deepEqual(route(s,left,right),direct);
  assert.ok(!s.units.some(u => u.id === victim.id));
  assert.deepEqual(s.selected,group.slice(1).map(u => u.id));
  refuse(s,{kind:'select',ids:[victim.id]});
  refuse(s,{kind:'attack',ids:[victim.id],cell:right});
});

test('patrol returns, and a guard order during a crossing stops at the next cell', () => {
  const s = createGame(), u = army(s,0)[0];
  const origin = u.cell, other = cell(4,10), ids = [u.id];
  assert.ok(order(s,0,{kind:'patrol',cell:other,ids}));
  for (let i = 0; i < 50 && u.cell !== other; i++) step(s);
  assert.equal(u.cell,other);
  step(s);
  assert.equal(u.destination,origin);
  const next = u.next;
  assert.ok(next !== null && next !== origin);
  const progress = u.progress;
  assert.ok(order(s,0,{kind:'guard',ids}));
  assert.equal(u.next,next);
  assert.equal(u.progress,progress);
  for (let i = 0; i < 30; i++) step(s);
  assert.equal(u.cell,next);
  assert.equal(u.next,null);
  assert.deepEqual(u.path,[]);
});

test('engage requires current sight and losing the contact ends tracking', () => {
  const s = createGame(), u = army(s,0)[0], rival = army(s,1)[0];
  const cmd = {kind:'engage',ids:[u.id],target:rival.id};
  refuse(s,cmd);
  rival.cell = cell(7,13);
  sight(s);
  assert.ok(order(s,0,cmd));
  assert.equal(u.follow,rival.id);
  const last = u.destination;
  rival.cell = cell(24,18);
  sight(s);
  step(s);
  assert.equal(u.follow,null);
  assert.equal(u.destination,last);
  refuse(s,cmd);
});

test('incidental fire cannot pin pursuit or preserve a contact that left sight', () => {
  const s = createGame(), [lead] = army(s,0), [near,,scout] = army(s,1);
  // The fleeing Scout can leave sight before the Ranger crosses a single
  // cell. A nearer contact stays in range throughout that crossing.
  for (const [u,x] of [[lead,11],[near,13],[scout,16]]) u.cell = u.origin = u.destination = cell(x,11);
  sight(s);
  const cmd = {kind:'engage',ids:[lead.id],target:scout.id};
  assert.ok(order(s,0,cmd));
  const last = lead.destination;
  assert.ok(order(s,1,{kind:'move',ids:[scout.id],cell:cell(24,11)}));
  step(s);
  assert.ok(s.shots.some(p => p.from===lead.cell && p.target===near.id));
  assert.notEqual(lead.next,null);
  for (let i=0; i<10 && visibleTo(s,0,scout); i++) step(s);
  assert.ok(!visibleTo(s,0,scout));
  assert.equal(lead.follow,null);
  assert.equal(lead.contact,null);
  assert.equal(lead.order,'attack');
  refuse(s,cmd);
  for (let i=0; i<8; i++) step(s);
  assert.equal(lead.follow,null);
  assert.equal(lead.destination,last);
});

test('separate engagement orders reserve unique slots and follow a moving contact in formation', () => {
  const s = createGame(0,{mode:'skirmish',stock:520});
  const scout = army(s,1).find(u => u.kind==='scout');
  for (let i=0; i<5; i++) assert.ok(order(s,0,{kind:'train',type:'scout',producer:base(s,0).id}));
  for (let i=0; i<225; i++) step(s);
  const at = cell(10,13);
  assert.ok(order(s,1,{kind:'move',ids:[scout.id],cell:at}));
  for (let i=0; i<180 && scout.cell!==at; i++) step(s);
  assert.equal(scout.cell,at);
  const group = army(s,0), destinations = () => group.map(u => u.destination);
  assert.equal(group.length,8);
  for (const squad of [group.slice(0,4),group.slice(4)])
    assert.ok(order(s,0,{kind:'engage',ids:squad.map(u => u.id),target:scout.id}));
  const start = destinations();
  assert.equal(new Set(start).size,group.length);
  for (let i=0; i<10; i++) step(s);
  assert.deepEqual(destinations(),start,'a stationary contact must preserve outer slots');
  assert.ok(order(s,1,{kind:'move',ids:[scout.id],cell:cell(18,13)}));
  for (let i=0; i<25; i++) {
    step(s);
    assert.equal(new Set(destinations()).size,group.length);
    if (s.tick%10===0) {
      assert.ok(group.every(u => u.follow===scout.id && u.contact===scout.cell));
      assert.ok(destinations().includes(scout.cell));
    }
  }
  assert.notEqual(scout.cell,at);
  assert.notDeepEqual(destinations(),start);
});

test('a new Foundry displaces two pending formation slots without stealing the third', () => {
  const s = createGame(), group = army(s,0), at = cell(6,10);
  assert.ok(order(s,0,{kind:'move',ids:group.map(u => u.id),cell:cell(6,11)}));
  step(s);
  const footprint = pad(at);
  assert.equal(group.filter(u => footprint.includes(u.destination)).length, 2);
  const third = group.find(u => !footprint.includes(u.destination));
  const reserved = third.destination;
  assert.ok(order(s,0,build(at)));
  step(s);
  const revised = group.map(u => u.destination);
  assert.equal(third.destination,reserved);
  assert.equal(new Set(revised).size,group.length);
  assert.ok(revised.every(i => !footprint.includes(i)));
  for (let tick = 0; tick < 150 && group.some(u => u.cell !== u.destination); tick++) step(s);
  assert.deepEqual(group.map(u => u.cell),revised);
});

test('a patrol redirected by a same-tick build still travels to a second endpoint', () => {
  const s=createGame(), u=army(s,0)[0], start=u.cell;
  assert.ok(order(s,0,{kind:'patrol',ids:[u.id],cell:cell(3,12)}));
  assert.ok(order(s,0,build(cell(2,11))));
  step(s);
  assert.notEqual(u.origin,u.destination);
  for(let n=0;n<80 && u.cell===start;n++) step(s);
  assert.notEqual(u.cell,start);
});
