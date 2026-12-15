// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,SIZE} from '../combined-arms-rts/src/maps.js';
import {CAPS,BUILDINGS,UNITS,STYLES,CAPACITY,RATE,STORE} from '../combined-arms-rts/src/rules.js';
import {createGame,step,order,home,people,canQueue} from '../combined-arms-rts/src/game.js';
import {think} from '../combined-arms-rts/src/ai.js';

const unit = (s,kind,side=0) => s.units.find(u => u.side===side && u.kind===kind);
const site = (s,kind,side=0) => s.buildings.find(b => b.side===side && b.kind===kind);
const train = (b,type) => ({kind:'train',producer:b.id,type});
const cancel = b => ({kind:'cancel',producer:b.id});
const power = b => ({kind:'power',producer:b.id});
const build = (type,x,y) => ({kind:'build',type,cell:cell(x,y)});
const skirmish = (opening='standard',stock=420) => createGame(0,{mode:'skirmish',opening,stock});
const send = (s,cmd,side=0) => assert.equal(order(s,side,cmd),true,JSON.stringify(cmd));
function reject(s,cmd,side=0) {
  const before = structuredClone(s);
  assert.equal(order(s,side,cmd),false);
  assert.deepEqual(s,before);
}

// Follow raw material across all seams, drill stores, trucks, warehouses,
// mill inputs and losses. Independently reconcile each side's steel and
// ensure a full cancellation would still fit the warehouse at every tick.
function audit(s) {
  const raw = s.seams.reduce((n,v) => n+v.left,0)+
    s.buildings.reduce((n,b) => n+b.ore,0)+s.units.reduce((n,u) => n+u.cargo,0)+
    s.sides.reduce((n,f) => n+f.ore+f.spilled+f.forged,0);
  function check() {
    let mass = 0;
    for (const v of s.seams) {
      assert.ok(Number.isSafeInteger(v.left) && v.left>=0);
      mass += v.left;
    }
    for (const u of s.units) {
      assert.ok(Number.isSafeInteger(u.cargo) && u.cargo>=0 && u.cargo<=CAPACITY);
      mass += u.cargo;
    }
    for (const [side,f] of s.sides.entries()) {
      assert.ok(Number.isSafeInteger(f.ore) && f.ore>=0 && f.ore<=CAPS.ore);
      assert.ok(Number.isSafeInteger(f.steel) && f.steel>=0);
      assert.equal(f.steel+f.paid,f.initial+f.forged+f.refunds+f.salvaged);
      assert.ok(people(s,side)<=CAPS.units);
      mass += f.ore+f.spilled+f.forged;
      let reserve = 0;
      for (const b of s.buildings) {
        if (b.side!==side) continue;
        assert.ok(Number.isSafeInteger(b.ore) && b.ore>=0 && b.ore<=STORE);
        assert.ok(b.queue.length<=CAPS.queue);
        mass += b.ore;
        for (const job of b.queue) {
          assert.ok(job.left>0 && job.left<=job.total);
          reserve += Math.floor(job.left*job.cost/job.total);
        }
      }
      assert.ok(f.steel+reserve<=CAPS.steel);
    }
    assert.equal(mass,raw);
  }
  check();
  return ticks => {
    for (let i=0; i<ticks; i++) {step(s);check();}
  };
}

// Lethal impacts are injected in isolation. All transfers, removals,
// accounting, salvage and subsequent construction use the ordinary rules.
function impact(s,e) {
  s.shots.push({side:1-e.side,at:e.cell,from:home(s,1-e.side).cell,target:e.id,damage:e.hp,life:1});
}

test('mined material enters a truck before delivery, and only a mill converts it to steel', () => {
  const s = createGame(), advance = audit(s), f = s.sides[0];
  const drill = site(s,'drill'), truck = unit(s,'hauler'), left = s.seams[0].left;
  advance(RATE);
  assert.equal(drill.ore,4);
  assert.equal(s.seams[0].left,left-4);
  assert.equal(f.steel,f.initial);
  advance(18-RATE);
  assert.equal(f.forged,5);
  assert.equal(f.ore,15);
  advance(60-18);
  assert.equal(truck.cargo,CAPACITY);
  assert.equal(drill.ore,0);
  assert.equal(f.delivered,0);
  advance(12);
  assert.equal(f.ore,0);
  assert.equal(f.forged,20);
  const from = truck.cell;
  advance(3);
  assert.notEqual(truck.cell,from);
  assert.equal(truck.cargo,0);
  assert.equal(f.ore,CAPACITY);
  assert.equal(f.delivered,CAPACITY);
  assert.equal(f.steel,f.initial+20);
});

test('a depleted seam releases its final partial load once', () => {
  const s = createGame(), truck = unit(s,'hauler');
  s.seams[0].left = 7;
  const advance = audit(s);
  advance(2*RATE);
  assert.equal(s.seams[0].left,0);
  assert.equal(truck.cargo,7);
  advance(100);
  assert.equal(truck.cargo,0);
  assert.equal(s.sides[0].delivered,7);
  assert.equal(site(s,'drill').ore,0);
});

test('full warehouses leave excess cargo onboard and a full drill stops extracting', () => {
  const s = createGame(), truck = unit(s,'hauler'), f = s.sides[0];
  const mill = site(s,'mill'), drill = site(s,'drill'), left = s.seams[0].left;
  f.ore = CAPS.ore-3;
  const advance = audit(s);
  send(s,power(mill));
  advance(300);
  assert.equal(f.ore,CAPS.ore);
  assert.equal(f.delivered,3);
  assert.equal(truck.cargo,CAPACITY-3);
  assert.equal(drill.ore,STORE);
  assert.equal(s.seams[0].left,left-STORE-CAPACITY);
  assert.equal(f.forged,0);
  send(s,power(mill));
  advance(18);
  assert.equal(f.forged,5);
  assert.equal(f.ore,CAPS.ore);
  assert.equal(truck.cargo,CAPACITY-8);
});

test('a mobile rig extends construction range and an unfinished drill produces nothing', () => {
  const s = createGame(), advance = audit(s), f = s.sides[0], rig = unit(s,'engineer');
  const target = build('drill',9,16), seam = s.seams.find(v => v.cell===target.cell);
  const start = seam.left, at = cell(8,15);
  reject(s,target);
  send(s,{kind:'move',ids:[rig.id],cell:at});
  for (let i=0; i<120 && rig.cell!==at; i++) advance(1);
  assert.equal(rig.cell,at);
  assert.equal(rig.order,'guard');
  send(s,target);
  const drill = s.buildings.at(-1);
  assert.equal(drill.cell,target.cell);
  assert.equal(f.paid,BUILDINGS.drill.cost);
  reject(s,target);
  reject(s,power(drill));
  advance(BUILDINGS.drill.time);
  assert.equal(seam.left,start);
  assert.ok(!drill.build && drill.powered);
  advance(RATE);
  assert.equal(seam.left,start-4);
});

test('loss of generation stalls paid jobs, then shedding loads resumes work in priority order', () => {
  const s = skirmish('motor'), advance = audit(s), f = s.sides[0];
  const turbine = site(s,'turbine'), drill = site(s,'drill'), mill = site(s,'mill'), garage = site(s,'garage');
  assert.deepEqual([f.supply,f.demand],[12,8]);
  send(s,train(garage,'armor'));
  advance(7);
  const job = garage.queue[0], left = job.left;
  impact(s,turbine);
  advance(8);
  assert.deepEqual([f.supply,f.demand],[4,8]);
  assert.ok(drill.powered && !mill.powered && !garage.powered);
  assert.equal(job.left,left);
  reject(s,train(garage,'scout'));
  send(s,power(drill));
  assert.ok(mill.powered && !garage.powered);
  send(s,power(mill));
  assert.equal(f.demand,3);
  assert.ok(garage.powered);
  advance(4);
  assert.equal(job.left,left-4);
  send(s,power(drill));
  assert.ok(!garage.powered);
  send(s,cancel(garage));
  assert.equal(f.refunds,Math.floor(job.cost*(left-4)/job.total));
  assert.equal(garage.queue.length,0);
});

test('steel capacity preserves unfinished refunds during both smelting and wreck recovery', () => {
  const s = skirmish('motor'), f = s.sides[0], garage = site(s,'garage');
  f.initial = f.steel = CAPS.steel;
  s.wrecks.push({cell:unit(s,'engineer').cell,steel:10});
  const advance = audit(s);
  send(s,train(garage,'armor'));
  send(s,train(garage,'gun'));
  send(s,power(garage));
  advance(36);
  assert.equal(f.forged,0);
  assert.equal(f.salvaged,0);
  assert.equal(s.wrecks.length,1);
  send(s,cancel(garage));
  assert.equal(f.refunds,UNITS.gun.cost);
  assert.equal(garage.queue[0].kind,'armor');
  send(s,power(garage));
  advance(RATE);
  assert.equal(f.salvaged,10);
  assert.equal(s.wrecks.length,0);
  advance(RATE);
  assert.equal(f.forged,5);
  send(s,cancel(garage));
  const {cost,time} = UNITS.armor;
  const refund = Math.floor(cost*(time-2*RATE)/time);
  assert.equal(f.refunds,UNITS.gun.cost+refund);
  assert.equal(f.steel,CAPS.steel-cost+refund+15);
  assert.ok(f.steel<=CAPS.steel);
  reject(s,cancel(garage));
});

test('production is FIFO and each paid slot counts against queue and population limits', () => {
  const s = skirmish(), hq = home(s,0), advance = audit(s), initial = people(s,0);
  send(s,train(hq,'crew'));
  for (let i=1; i<CAPS.queue; i++) send(s,train(hq,'engineer'));
  reject(s,train(hq,'scout'));
  advance(UNITS.crew.time);
  assert.equal(s.units.filter(u => !u.side).length,initial+1);
  assert.equal(hq.queue[0].left,UNITS.engineer.time);
  assert.equal(people(s,0),initial+CAPS.queue);
  // Put the roster at its last open slot without waiting for a battle.
  while (people(s,0)<CAPS.units-1) {
    const at = cell(people(s,0)%10,Math.floor(people(s,0)/10));
    s.units.push({...unit(s,'crew'),id:s.serial++,cell:at,origin:at,destination:at,path:[]});
  }
  send(s,train(hq,'scout'));
  assert.equal(people(s,0),CAPS.units);
  send(s,cancel(hq));
  send(s,train(hq,'crew'));
  advance(UNITS.engineer.time);
  assert.ok(hq.queue.length<CAPS.queue);
  reject(s,train(hq,'crew'));
});

test('a truck drops its assigned drill ID on removal and can serve a replacement', () => {
  const s = createGame(), advance = audit(s);
  const truck = unit(s,'hauler'), drill = site(s,'drill');
  advance(1);
  assert.equal(truck.job,drill.id);
  assert.notEqual(truck.next,null);
  impact(s,drill);
  advance(1);
  assert.ok(!s.buildings.includes(drill));
  assert.equal(truck.job,null);
  assert.equal(truck.order,'haul');
  send(s,{kind:'move',ids:[unit(s,'engineer').id],cell:cell(5,8)});
  advance(24);
  assert.equal(truck.job,null);
  send(s,build('drill',3,5));
  const replacement = site(s,'drill');
  assert.notEqual(replacement.id,drill.id);
  advance(BUILDINGS.drill.time+5*RATE);
  assert.equal(truck.cargo,CAPACITY);
  advance(18);
  assert.equal(s.sides[0].delivered,CAPACITY);
});

test('a loaded truck and drill spill once on destruction, and the rig recovers the wreck once', () => {
  const s = skirmish('motor'), f = s.sides[0], advance = audit(s);
  const truck = unit(s,'hauler'), drill = site(s,'drill'), garage = site(s,'garage');
  advance(72);
  assert.equal(truck.cargo,CAPACITY);
  assert.equal(drill.ore,4);
  send(s,train(garage,'armor'));
  send(s,{kind:'select',ids:[truck.id]});
  for (const target of [truck,truck,drill,garage]) impact(s,target);
  advance(1);
  assert.equal(f.spilled,CAPACITY+4);
  assert.equal(s.sides[1].kills,3);
  assert.equal(s.wrecks.length,1);
  assert.equal(f.refunds,0);
  assert.equal(f.paid,UNITS.armor.cost);
  assert.deepEqual(s.selected,[]);
  assert.equal(canQueue(s,garage,'gun'),false);
  reject(s,{kind:'haul',ids:[truck.id]});
  reject(s,{kind:'select',ids:[truck.id]});
  reject(s,cancel(garage));
  send(s,{kind:'move',ids:[unit(s,'engineer').id],cell:cell(5,8)});
  advance(60);
  assert.equal(s.wrecks.length,0);
  assert.equal(f.salvaged,Math.floor(UNITS.hauler.cost/3));
  assert.equal(f.spilled,CAPACITY+4);
});

test('field service repairs and resupplies only with steel, up to the unit and structure limits', () => {
  const s = skirmish('convoy'), f = s.sides[0], tender = unit(s,'tender'), crew = unit(s,'crew');
  // Isolate the mobile workshop beyond the Works and rig service radii.
  tender.cell = tender.destination = cell(12,11);
  crew.cell = crew.destination = cell(13,11);
  crew.hp -= 17;
  crew.ammo -= 8;
  const advance = audit(s);
  advance(RATE);
  assert.deepEqual([crew.hp,crew.ammo],[crew.max-1,UNITS.crew.ammo-1]);
  advance(RATE);
  assert.deepEqual([crew.hp,crew.ammo],[crew.max,UNITS.crew.ammo]);
  assert.equal(f.spentService,2);
  const works = home(s,0);
  works.hp -= 4;
  advance(RATE*2);
  assert.equal(works.hp,works.max);
  assert.equal(f.spentService,3);
  assert.equal(f.paid,3);

  const dry = createGame(), ally = unit(dry,'crew');
  dry.sides[0].initial = dry.sides[0].steel = 0;
  ally.hp -= 10;
  ally.ammo = 0;
  audit(dry)(RATE);
  assert.equal(ally.hp,ally.max-10);
  assert.equal(ally.ammo,0);
  assert.equal(dry.sides[0].spentService,0);
});

test('invalid, unaffordable, foreign and paused orders leave accepted state untouched', () => {
  const s = skirmish('standard',170), hq = home(s,0), enemy = home(s,1);
  const truck = unit(s,'hauler'), crew = unit(s,'crew');
  send(s,{kind:'select',ids:[crew.id,truck.id]});
  for (const side of [-1,2,'0',null,NaN]) reject(s,train(hq,'crew'),side);
  for (const cmd of [null,[],1,'build',{},Object.create({kind:'pause'}),
    train(enemy,'crew'),train(hq,'armor'),train(hq,'constructor'),cancel(enemy),
    power(hq),power(site(s,'turbine')),power(site(s,'mill',1)),build('__proto__',8,8),
    build('works',8,8),build('fort',SIZE,1),build('garage',3,5),
    {kind:'haul',ids:[crew.id,truck.id]},{kind:'engage',ids:[crew.id],target:enemy.id}]) reject(s,cmd);
  for (const ids of [[crew.id,crew.id],[truck.id,hq.id],[truck.id,unit(s,'crew',1).id],[999],new Array(1)]) {
    reject(s,{kind:'select',ids});
    reject(s,{kind:'move',ids,cell:cell(9,9)});
  }
  for (const cmd of [{kind:'pause'},{kind:'select',ids:[unit(s,'crew',1).id]},train(hq,'crew'),
    {kind:'guard',ids:[truck.id]},power(site(s,'mill'))]) reject(s,cmd,1);
  send(s,build('garage',8,8));
  const garage = site(s,'garage');
  reject(s,power(garage));
  reject(s,train(garage,'scout'));
  send(s,train(hq,'engineer'));
  assert.ok(s.sides[0].steel<UNITS.engineer.cost);
  reject(s,train(hq,'engineer'));
  send(s,{kind:'pause'});
  reject(s,cancel(hq));
  reject(s,{kind:'resume'},1);
  const paused = structuredClone(s);
  step(s);
  assert.deepEqual(s,paused);
  send(s,{kind:'resume'});
  send(s,{kind:'haul',ids:[truck.id]});
});

test('every AI policy uses admitted orders and pays the same construction and recruitment costs', () => {
  for (const [style,interval] of [['builder',69],['raider',42],['column',56]]) {
    assert.ok(Object.hasOwn(STYLES,style));
    const s = createGame(0,{mode:'skirmish',style,stock:420});
    s.tick = interval*40;
    const replay = structuredClone(s), accepted = [];
    think(s,1,() => false);
    assert.deepEqual(s,replay);
    think(s,1,(state,side,cmd) => {
      assert.equal(state,s);
      assert.equal(side,1);
      const ok = order(state,side,cmd);
      assert.equal(order(replay,side,structuredClone(cmd)),ok);
      if (ok) accepted.push(cmd.kind);
      return ok;
    });
    assert.deepEqual(s,replay);
    assert.ok(['train','build','attack'].every(kind => accepted.includes(kind)));
    assert.equal(s.sides[1].paid,UNITS.hauler.cost+BUILDINGS.garage.cost);
    assert.equal(home(s,1).queue[0].left,UNITS.hauler.time);
    assert.equal(site(s,'garage',1).build,BUILDINGS.garage.time);
    assert.equal(people(s,1),6);
    assert.equal(s.units.filter(u => u.side===1).length,5);
  }
});
