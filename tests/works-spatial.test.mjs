// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,SIZE,WIDTH,HEIGHT,cell,col,row,flank,pad} from '../combined-arms-rts/src/maps.js';
import {CAPS,SEAM} from '../combined-arms-rts/src/rules.js';
import {open,landing,slots,route,dock,placement,sight,visibleTo,clearRay,movementCost}
  from '../combined-arms-rts/src/spatial.js';

const all = Array.from({length:SIZE},(_,i) => i);
const adjacent = all.map(i => all.filter(j => Math.abs(col(i)-col(j))+Math.abs(row(i)-row(j))===1));
const weights = {grass:12,wood:17,ruin:17,mud:24,bridge:8,road:8,water:Infinity,ridge:Infinity};
const structure = (cell,kind='mill',side=0) => ({cell,kind,side,build:0,powered:true,queue:[]});
function district(stage=0) {
  return {stage,revision:0,units:[],buildings:[],seams:MAPS[stage].seams.map(cell => ({cell,left:SEAM})),
    sides:[0,1].map(() => ({visible:new Uint8Array(SIZE).fill(1),explored:new Uint8Array(SIZE)}))};
}

// Independent FIFO relaxation over every traversable neighbor. The oracle
// uses neither the game's A* priority nor the engine occupancy grid.
function survey(s,start,uniform=false) {
  const blocked = new Set(s.buildings.flatMap(b => [b.cell,b.cell+1,b.cell+WIDTH,b.cell+WIDTH+1]));
  const cost = MAPS[s.stage].tiles.map((t,i) => blocked.has(i)?Infinity:weights[t]);
  const distance = Array(SIZE).fill(Infinity), queue = [start];
  assert.ok(Number.isFinite(cost[start]));
  distance[start] = 0;
  for (const i of queue) {
    for (const j of adjacent[i]) {
      const d = distance[i]+(uniform ? 1 : cost[j]);
      if (Number.isFinite(cost[j]) && d<distance[j]) {
        distance[j] = d;
        queue.push(j);
      }
    }
  }
  return {cost,distance};
}

test('all ten districts connect every open tile, dock and rail stop with both starting bases', () => {
  assert.equal(MAPS.length,10);
  for (const [stage,map] of MAPS.entries()) {
    const s = district(stage);
    for (const side of [0,1]) {
      for (const [kind,x,y] of [['works',2,10],['drill',3,5],['turbine',1,14],['mill',5,13]]) {
        const at = flank(cell(x,y),side,2);
        if (kind==='drill') assert.ok(map.seams.includes(at));
        assert.ok(pad(at).every(i => map.tiles[i]==='grass'));
        s.buildings.push(structure(at,kind,side));
      }
    }
    assert.equal(new Set(s.buildings.flatMap(b => pad(b.cell))).size,32);
    const from = map.stops[0], {cost,distance} = survey(s,from);
    for (const i of all) {
      assert.equal(movementCost(map,i),weights[map.tiles[i]]);
      assert.equal(open(s,i),Number.isFinite(cost[i]));
      assert.equal(open(s,i),Number.isFinite(distance[i]),map.name+' at '+i);
    }
    for (const stop of map.stops) assert.ok(open(s,stop));
    for (const b of s.buildings) {
      const contact = dock(s,b,from);
      assert.ok(pad(b.cell).some(i => adjacent[i].includes(contact)));
      assert.ok(open(s,contact) && open(s,landing(s,b.cell)));
      assert.ok(route(s,from,contact));
    }
    const excluded = [...map.stops,...map.seams];
    const group = slots(s,from,CAPS.units,excluded);
    assert.equal(new Set(group).size,CAPS.units);
    assert.ok(group.every(i => open(s,i) && !excluded.includes(i)));
    const steps = survey(s,from,true).distance;
    const nearest = all.filter(i => !excluded.includes(i)).map(i => steps[i]).sort((a,b) => a-b);
    assert.deepEqual(group.map(i => steps[i]),nearest.slice(0,CAPS.units));
  }
});

test('1,000 weighted routes match independently computed minimum travel times', () => {
  for (const [stage,map] of MAPS.entries()) {
    const s = district(stage);
    for (const side of [0,1]) s.buildings.push(structure(flank(cell(2,10),side,2),'works',side));
    const targets = all.filter(i => open(s,i));
    for (let k=0;k<100;k++) {
      const start = targets[(k*37+stage)%targets.length], goal = targets[(k*83+13)%targets.length];
      const {distance,cost} = survey(s,start), path = route(s,start,goal);
      assert.ok(path.length<SIZE);
      let at = start, elapsed = 0;
      for (const i of path) {
        assert.ok(adjacent[at].includes(i),'jump or wrapped map edge');
        elapsed += cost[i];
        assert.equal(elapsed,distance[i],map.name);
        at = i;
      }
      assert.equal(at,goal);
      assert.equal(elapsed,distance[goal]);
    }
  }
});

test('road detours save time and callers cannot corrupt cached paths across construction edits', () => {
  const s = district(), before = structuredClone(s);
  const detour = route(s,cell(9,11),cell(15,11));
  assert.equal(detour.length,8,'the six-step direct path crosses ruins');
  assert.equal(detour.reduce((n,i) => n+weights[MAPS[0].tiles[i]],0),68);
  const a = cell(0,0), b = cell(6,0), at = cell(3,0);
  const direct = route(s,a,b);
  assert.equal(direct.length,6);
  route(s,a,b).splice(0);
  assert.deepEqual(route(s,a,b),direct);
  assert.ok(placement(s,0,'turbine',at));
  assert.deepEqual(s,before);
  s.buildings.push(structure(at,'turbine'));
  s.revision++;
  const revised = route(s,a,b);
  assert.ok(revised.length>direct.length && revised.every(i => !pad(at).includes(i)));
  assert.equal(route(s,a,at),null);
  s.buildings.pop();
  s.revision++;
  assert.deepEqual(route(s,a,b),direct);
  assert.deepEqual(route(s,a,a),[]);
});

test('placement checks the full site, both ends of movement, terrain, stops and visible seams', () => {
  const s = district(), site = cell(5,6), seam = cell(3,5);
  assert.ok(placement(s,0,'drill',seam));
  assert.equal(placement(s,0,'drill',site),false);
  assert.equal(placement(s,0,'drill',seam+1),false);
  s.seams[0].left = 0;
  assert.equal(placement(s,0,'drill',seam),false);
  for (const i of pad(seam)) assert.equal(placement(s,0,'fort',i),false);
  assert.ok(placement(s,0,'garage',site));
  for (const i of pad(site)) {
    s.sides[0].visible[i] = 0;
    assert.equal(placement(s,0,'garage',site),false);
    s.sides[0].visible[i] = 1;
    for (const side of [0,1]) {
      s.units.push({side,cell:i,next:null});
      assert.equal(placement(s,0,'garage',site),false);
      s.units.pop();
      s.units.push({side,cell:adjacent[i].find(j => !pad(site).includes(j)),next:i});
      assert.equal(placement(s,0,'garage',site),false);
      s.units.pop();
    }
  }
  s.buildings.push(structure(site+1+WIDTH));
  s.revision++;
  assert.equal(placement(s,0,'garage',site),false);
  for (const at of [-1,WIDTH-1,cell(0,HEIGHT-1),SIZE,3.5,NaN,null]) {
    assert.equal(placement(s,0,'fort',at),false);
  }
  for (const [stage,map] of MAPS.entries()) {
    const world = district(stage);
    for (const at of all) {
      if (pad(at).some(i => map.stops.includes(i)||['road','bridge','water','ridge'].includes(map.tiles[i])))
        assert.equal(placement(world,0,'fort',at),false);
    }
  }
});

test('no site can close the last exit of a pocket or seal an existing building dock', () => {
  const s = district(), last = cell(0,2);
  s.buildings.push(structure(cell(1,0)));
  const before = structuredClone(s);
  assert.equal(placement(s,0,'fort',last),false);
  assert.deepEqual(s,before);
  // Force a disconnected layout solely to probe route and slot rejection.
  s.buildings.push(structure(last));
  s.revision++;
  assert.equal(route(s,0,cell(5,0)),null);
  assert.equal(slots(s,0,3),null);
  assert.deepEqual(slots(s,0,2),[0,WIDTH]);
  assert.equal(slots(s,0,0),null);
  assert.equal(route(s,0,SIZE),null);
  assert.equal(landing(s,-1),-1);
  const corner = district();
  corner.buildings.push(structure(0),structure(2));
  assert.ok(dock(corner,corner.buildings[0],cell(5,5))>=0);
  assert.equal(placement(corner,0,'fort',last),false);
  corner.buildings.push(structure(last));
  corner.revision++;
  assert.equal(dock(corner,corner.buildings[0],cell(5,5)),-1);
  const {cost,distance} = survey(corner,MAPS[0].stops[0]);
  assert.ok(all.every(i => Number.isFinite(cost[i])===Number.isFinite(distance[i])));
});

test('sight lines are symmetric through woodland, ridges and exact corner crossings', () => {
  assert.ok(clearRay(MAPS[0],cell(9,2),cell(11,2)));
  assert.equal(clearRay(MAPS[0],cell(9,2),cell(12,2)),false);
  assert.ok(clearRay(MAPS[1],cell(10,8),cell(11,8)));
  assert.equal(clearRay(MAPS[1],cell(10,8),cell(12,8)),false);
  const tiles = Array(SIZE).fill('grass');
  tiles[1] = tiles[WIDTH] = 'ridge';
  assert.equal(clearRay({tiles},0,WIDTH+1),false);
  assert.equal(clearRay(MAPS[0],0,SIZE),false);
  for (const map of MAPS) {
    for (const from of [...map.seams,...map.stops,...map.ford.map(y => cell(18,y))]) {
      for (const to of all) assert.equal(clearRay(map,from,to),clearRay(map,to,from));
    }
  }
});

test('scouting, power and construction change live sight without erasing exploration', () => {
  const s = district(), [home,rival] = s.sides;
  const unit = {kind:'crew',cell:cell(8,10),side:0};
  const contact = {side:1,cell:cell(17,10)};
  s.units.push(unit);
  for (const f of s.sides) f.visible.fill(0);
  sight(s);
  assert.equal(visibleTo(s,0,contact),false);
  unit.kind = 'scout';
  sight(s);
  assert.ok(visibleTo(s,0,contact));
  assert.ok(!rival.visible.some(Boolean) && !rival.explored.some(Boolean));
  unit.cell = cell(0,10);
  sight(s);
  assert.equal(visibleTo(s,0,contact),false);
  assert.equal(home.explored[contact.cell],1);
  s.units.length = 0;
  const b = structure(cell(2,10),'depot'), edge = cell(8,10);
  s.buildings.push(b);
  for (const [build,powered,expected] of [[1,true,0],[0,false,0],[0,true,1],[0,false,0]]) {
    Object.assign(b,{build,powered});
    sight(s);
    assert.equal(home.visible[edge],expected);
    assert.equal(home.visible[b.cell],1);
  }
  assert.equal(visibleTo(s,1,b),false);
  rival.visible[pad(b.cell)[3]] = 1;
  assert.ok(visibleTo(s,1,b));
});
