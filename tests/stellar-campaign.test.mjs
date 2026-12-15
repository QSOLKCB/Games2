// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS, cell} from '../star-command-rts/src/maps.js';
import {RATE, DATA} from '../star-command-rts/src/rules.js';
import {createGame, order, step, base, army} from '../star-command-rts/src/game.js';
import {sight} from '../star-command-rts/src/spatial.js';
import {plan, PERIOD} from './stellar-plan.mjs';

const limit = 300 * RATE;

function assertSettled(s) {
  const result = structuredClone(s);
  const side = s.winner, ids = army(s,side).map(u => u.id);
  assert.equal(order(s,0,{kind:'pause'}), false);
  assert.equal(order(s,0,{kind:'resume'}), false);
  if (ids.length) assert.equal(order(s,side,{kind:'guard',ids}), false);
  for (let i=0; i<3*RATE; i++) step(s, () => assert.fail('sound after settlement'));
  assert.deepEqual(s,result);
}

function assertObjective(s, mission, goal) {
  assert.equal(s.phase,'won');
  assert.equal(s.winner,0);
  const [player,...rivals] = s.sides;
  assert.ok(player.alive && base(s,0));
  if (mission==='siege') {
    assert.equal(s.reason,'Last Nexus standing');
    assert.ok(rivals.every((r,i) => !r.alive && !base(s,i+1)));
    assert.ok([...s.buildings,...s.units].every(e => e.side===0));
  } else if (mission==='freight') {
    assert.equal(s.reason,'Freight delivered');
    assert.ok(player.delivered>=goal);
  } else {
    assert.ok(mission==='link' || mission==='science');
    assert.equal(s.reason,'Signal complete');
    assert.ok(player.signal>=goal);
    if (mission==='science') assert.equal(player.tier,2);
  }
  assertSettled(s);
}

// Only player commands cross to the second game. It must reproduce the
// opponent decisions, fog, queues, flights, impacts and outcome on its own.
function play(s, replay) {
  let orders = 0;
  for (let i=0; i<limit && s.phase==='playing'; i++) {
    if (i%PERIOD===0) {
      assert.equal(s.tick,i);
      assert.deepEqual(replay,s);
      const commands = JSON.parse(JSON.stringify(plan(s)));
      for (const cmd of commands) assert.equal(order(replay,0,cmd),true);
      orders += commands.length;
      assert.deepEqual(replay,s);
    }
    step(s);
    step(replay);
    if (s.mission==='science') {
      for (const side of s.sides) if (side.tier<2) assert.equal(side.signal,0);
    }
  }
  assert.ok(orders>0);
  assert.deepEqual(replay,s);
}

for (const doctrine of ['tide','lumen']) {
  for (const [stage,map] of MAPS.entries()) {
    test(`${doctrine} wins ${map.name} by ${map.mission} with exact command replay`, () => {
      const s = createGame(stage,{doctrine});
      assert.equal(s.mode,'campaign');
      assert.equal(s.sides[0].doctrine,doctrine);
      assert.equal(s.mission,map.mission);
      assert.equal(s.goal,map.goal);
      assert.equal(s.level,map.level);
      assert.equal(s.sides.length,map.foes+1);
      play(s,createGame(stage,{doctrine}));
      assertObjective(s,map.mission,map.goal);
    });
  }
}

for (const [level,foes,stock] of [['cadet',1,200],['line',2,320],['ace',3,520]]) {
  test(`${level} skirmish with ${foes} opponent${foes===1?'':'s'} and ${stock} crystal ends by elimination`, () => {
    const options = {mode:'skirmish',level,foes,stock};
    const s = createGame(0,options);
    assert.equal(s.mode,'skirmish');
    assert.equal(s.level,level);
    assert.equal(s.mission,'siege');
    assert.equal(s.goal,0);
    assert.equal(s.sides.length,foes+1);
    for (const [i,f] of s.sides.entries()) {
      assert.equal(f.initial,stock);
      assert.equal(f.bank,stock);
      assert.equal(base(s,i).cell,MAPS[0].starts[i]);
    }
    play(s,createGame(0,options));
    assert.ok(s.sides.slice(1).every(f => f.spent>0 && f.delivered>0));
    assertObjective(s,'siege',0);
  });
}

test('skirmish choices cannot override the campaign or exceed supported bounds', () => {
  for (const options of [{level:'ace'},{foes:2},{stock:520}])
    assert.throws(() => createGame(0,options),RangeError);
  for (const options of [{level:'elite'},{foes:0},{foes:4},{stock:999},{doctrine:'unknown'}])
    assert.throws(() => createGame(0,{mode:'skirmish',...options}),RangeError);
});

for (const [stage,reason] of [[0,'Nexus destroyed'],[1,'Freight delivered'],[8,'Signal complete']]) {
  test(`unopposed AI wins once by ${reason} and a fresh start restores ${MAPS[stage].name}`, () => {
    const s = createGame(stage), start = structuredClone(s);
    for (let i=0; i<limit && s.phase==='playing'; i++) step(s);
    assert.equal(s.phase,'lost');
    assert.ok(s.winner>0 && s.sides[s.winner].alive);
    assert.equal(s.reason,reason);
    const rival = s.sides[s.winner];
    if (stage===0) assert.ok(!s.sides[0].alive && !base(s,0));
    if (stage===1) assert.ok(rival.delivered>=s.goal);
    if (stage===8) assert.ok(rival.tier===2 && rival.signal>=s.goal);
    assertSettled(s);
    const fresh = createGame(stage);
    assert.deepEqual(fresh,start);
    assert.ok(plan(fresh).length>0);
    step(fresh);
    assert.equal(fresh.tick,1);
    assert.equal(fresh.phase,'playing');
  });
}

test('engage overrides nearest contact, guard fires, move holds fire and tier II boosts damage', () => {
  for (const tier of [0,2]) {
    const s = createGame(), [lead,guard,scout] = army(s,0), [near,far] = army(s,1);
    // Put the same two contacts in range before and after the Phase coil.
    // Two hits on the weaker contact should still count as a single kill.
    s.sides[0].tier = tier;
    near.cell = near.origin = near.destination = cell(6,13);
    far.cell = far.origin = far.destination = cell(7,12);
    near.hp = 1;
    sight(s);
    assert.ok(order(s,0,{kind:'engage',ids:[lead.id],target:far.id}));
    assert.ok(order(s,0,{kind:'move',ids:[scout.id],cell:cell(5,16)}));
    step(s);
    const shots = s.shots.filter(p => p.side===0);
    assert.equal(shots.find(p => p.from===lead.cell).target,far.id);
    assert.equal(shots.find(p => p.from===guard.cell).target,near.id);
    assert.equal(shots.filter(p => p.target===near.id).length,2);
    assert.ok(!shots.some(p => p.from===scout.cell));
    assert.equal(far.hp,far.max);
    assert.equal(s.sides[0].kills,0);
    for (let i=0; i<4; i++) step(s);
    assert.equal(far.max-far.hp,tier===2?13:10);
    assert.ok(!s.units.includes(near));
    assert.equal(s.sides[0].kills,1);
  }
});

test('a trained Mender repairs damaged allies on impact without healing itself or structures', () => {
  const s = createGame();
  assert.ok(order(s,0,{kind:'build',type:'foundry',cell:cell(6,10)}));
  const forge = s.buildings.find(b => b.side===0 && b.kind==='foundry');
  const advance = n => { for (let i=0; i<n; i++) step(s); };
  advance(forge.build);
  assert.ok(order(s,0,{kind:'train',producer:forge.id,type:'mender'}));
  advance(DATA.mender.time);
  const medic = army(s,0).find(u => u.kind==='mender');
  const ally = army(s,0).find(u => u.cell===cell(5,13));
  // This isolated support fixture injures three nearby entities. Only the
  // ranger qualifies, and two pulses must cap its health at the original max.
  const {repair,delay} = DATA.mender;
  for (const e of [forge,medic,ally]) e.hp -= repair+3;
  step(s);
  const shot = s.shots.find(p => p.from===medic.cell && p.power===-repair);
  assert.equal(shot.target,ally.id);
  advance(shot.life-1);
  assert.equal(ally.hp,ally.max-repair-3);
  step(s);
  assert.equal(ally.hp,ally.max-3);
  advance(delay);
  assert.equal(ally.hp,ally.max);
  advance(delay);
  assert.equal(forge.hp,forge.max-repair-3);
  assert.equal(medic.hp,medic.max-repair-3);
  assert.ok(!s.shots.some(p => p.from===medic.cell && p.power<0));
});
