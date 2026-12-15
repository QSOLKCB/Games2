// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,cell,pad} from '../combined-arms-rts/src/maps.js';
import {BUILDINGS,UNITS,RATE,TRAIN} from '../combined-arms-rts/src/rules.js';
import {army,createGame,home,order,step} from '../combined-arms-rts/src/game.js';
import {clearRay,open,sight,visibleTo} from '../combined-arms-rts/src/spatial.js';

const unit = (s,kind,side=0) => s.units.find(u => u.kind===kind && u.side===side);
const site = (s,kind,side=0) => s.buildings.find(b => b.kind===kind && b.side===side);
const send = (s,cmd,side=0) => assert.equal(order(s,side,cmd),true,JSON.stringify(cmd));
const move = (s,u,cell) => send(s,{kind:'move',ids:[u.id],cell},u.side);
const switchLoad = (s,b) => send(s,{kind:'power',producer:b.id},b.side);
const shot = (s,from,to) => s.shots.find(p => p.from===from.cell && p.target===to.id);
function advance(s,n) {
  for (let i=0; i<n; i++) step(s);
}
function reject(s,cmd,side=0) {
  const before = structuredClone(s);
  assert.equal(order(s,side,cmd),false);
  assert.deepEqual(s,before);
}

// Isolate field interactions by positioning existing units on walkable
// tiles. Detection, firing, travel, dispatch and settlement use real ticks.
function place(s,u,at) {
  assert.ok(open(s,at));
  Object.assign(u,{cell:at,origin:at,destination:at,order:'guard',path:[],next:null,progress:0});
  sight(s);
}

test('crew movement respects road, grass, woodland, ruins and mud costs', () => {
  for (const [type,x,y,ticks] of [['road',7,9,8],['grass',10,8,11],['wood',10,3,15],
    ['ruin',12,9,15],['mud',20,12,22]]) {
    const s = createGame(), u = unit(s,'crew'), at = cell(x,y);
    assert.equal(MAPS[0].tiles[at],type);
    place(s,u,at-1);
    move(s,u,at);
    advance(s,ticks-1);
    assert.equal(u.cell,at-1,type);
    assert.equal(u.next,at);
    step(s);
    assert.equal(u.cell,at);
    assert.equal(u.order,'guard');
  }
});

test('Move holds fire and arrival restores Guard even when a rival is in range', () => {
  const s = createGame(), u = unit(s,'crew'), rival = unit(s,'crew',1);
  place(s,rival,cell(9,9));
  move(s,u,cell(7,9));
  advance(s,8);
  assert.equal(u.order,'guard');
  assert.equal(u.ammo,UNITS.crew.ammo);
  step(s);
  assert.equal(shot(s,u,rival).damage,UNITS.crew.damage);
  assert.equal(u.ammo,UNITS.crew.ammo-1);
});

test('direct hits respect range and cover, and damage waits for the impact tick', () => {
  for (const [x,y,range,damage] of [[13,8,3,10],[12,9,2,7],[10,3,2,7],[14,8,4,0]]) {
    const s = createGame(), u = unit(s,'crew'), rival = unit(s,'crew',1);
    place(s,u,cell(x-range,y));
    place(s,rival,cell(x,y));
    step(s);
    assert.equal(shot(s,u,rival)?.damage??0,damage);
    advance(s,5);
    assert.equal(rival.hp,rival.max);
    step(s);
    assert.equal(rival.hp,rival.max-damage);
  }
});

test('a Lobber needs a sighting, respects both range limits and can use a Scout beyond a ridge', () => {
  for (const [x,spotted,hit] of [[19,false,false],[19,true,true],[20,true,false],[13,true,false],[14,true,true]]) {
    const s = createGame(0,{mode:'skirmish',opening:'motor'});
    send(s,{kind:'train',producer:site(s,'garage').id,type:'gun'});
    advance(s,UNITS.gun.time);
    const gun = unit(s,'gun'), rival = unit(s,'crew',1);
    place(s,gun,cell(11,10));
    place(s,rival,cell(x,10));
    if (spotted) place(s,unit(s,'scout'),cell(x-1,10));
    assert.equal(visibleTo(s,0,rival),spotted);
    step(s);
    assert.equal(!!shot(s,gun,rival),hit);
    assert.equal(gun.ammo,UNITS.gun.ammo-Number(hit));
  }
  const s = createGame(1,{mode:'skirmish',opening:'motor'});
  send(s,{kind:'train',producer:site(s,'garage').id,type:'gun'});
  advance(s,UNITS.gun.time);
  const gun = unit(s,'gun'), armor = unit(s,'armor'), rival = unit(s,'crew',1);
  place(s,gun,cell(11,6));
  place(s,armor,cell(12,6));
  place(s,rival,cell(12,10));
  place(s,unit(s,'scout'),cell(13,10));
  assert.ok(visibleTo(s,0,rival));
  for (const u of [gun,armor]) assert.equal(clearRay(MAPS[1],u.cell,rival.cell),false);
  step(s);
  assert.ok(shot(s,gun,rival));
  assert.ok(!shot(s,armor,rival));
});

test('a completed Redoubt requires power to defend its area', () => {
  const s = createGame();
  send(s,{kind:'build',type:'fort',cell:cell(8,8)});
  const fort = site(s,'fort'), rival = unit(s,'crew',1);
  advance(s,BUILDINGS.fort.time);
  place(s,rival,cell(10,8));
  switchLoad(s,fort);
  step(s);
  assert.ok(!shot(s,fort,rival));
  switchLoad(s,fort);
  step(s);
  assert.equal(shot(s,fort,rival).damage,BUILDINGS.fort.damage);
});

test('losing a contact in fog clears tracking even under incidental fire', () => {
  const s = createGame(), lead = unit(s,'crew'), near = unit(s,'crew',1), target = unit(s,'scout',1);
  place(s,lead,cell(11,10));
  place(s,near,cell(13,10));
  place(s,target,cell(16,10));
  const cmd = {kind:'engage',ids:[lead.id],target:target.id};
  send(s,cmd);
  const last = lead.destination;
  move(s,target,cell(24,10));
  step(s);
  assert.ok(shot(s,lead,near));
  assert.notEqual(lead.next,null);
  advance(s,3);
  assert.equal(visibleTo(s,0,target),false);
  assert.equal(lead.follow,null);
  assert.equal(lead.lastSeen,null);
  assert.equal(lead.order,'attack');
  reject(s,cmd);
  advance(s,8);
  assert.equal(lead.destination,last);
});

test('a casualty loses selection and cannot issue or receive orders', () => {
  const s = createGame(), [lead,other] = army(s,0), rival = unit(s,'crew',1);
  place(s,rival,cell(8,9));
  lead.hp = 1;
  const selection = {kind:'select',ids:[lead.id,other.id]};
  const engage = {kind:'engage',ids:[rival.id],target:lead.id};
  send(s,selection);
  send(s,engage,1);
  advance(s,7);
  assert.ok(!s.units.includes(lead));
  assert.deepEqual(s.selected,[other.id]);
  assert.equal(rival.follow,null);
  assert.equal(rival.lastSeen,null);
  assert.equal(rival.order,'attack');
  assert.ok(s.shots.every(p => p.target!==lead.id));
  reject(s,selection);
  reject(s,{kind:'move',ids:[other.id,lead.id],cell:cell(8,8)});
  reject(s,engage,1);
});

test('two engagement orders retain separate formation slots against a moving Scout', () => {
  const s = createGame(), target = unit(s,'scout',1);
  for (let i=0; i<5; i++) send(s,{kind:'train',producer:home(s,0).id,type:'scout'});
  advance(s,200);
  move(s,target,cell(13,10));
  advance(s,70);
  assert.equal(target.cell,cell(13,10));
  const group = army(s,0), destinations = () => group.map(u => u.destination);
  assert.equal(group.length,8);
  for (const squad of [group.slice(0,4),group.slice(4)]) {
    send(s,{kind:'engage',target:target.id,ids:squad.map(u => u.id)});
  }
  const original = destinations();
  assert.equal(new Set(original).size,group.length);
  advance(s,10);
  assert.deepEqual(destinations(),original);
  move(s,target,cell(24,10));
  for (let i=0; i<30; i++) {
    step(s);
    assert.equal(new Set(destinations()).size,group.length);
    assert.ok(destinations().every(at => open(s,at)));
    if (s.tick%10===0) {
      assert.ok(destinations().includes(target.cell));
      assert.ok(group.every(u => u.follow===target.id && u.lastSeen===target.cell));
    }
  }
  assert.notDeepEqual(destinations(),original);
});

test('construction reroutes only displaced Advance slots and preserves the active crossing', () => {
  const s = createGame(), group = army(s,0), garage = cell(8,8);
  send(s,{kind:'attack',ids:group.map(u => u.id),cell:cell(9,8)});
  step(s);
  const crossings = group.map(u => u.next), original = group.map(u => u.destination);
  assert.equal(original.filter(i => pad(garage).includes(i)).length,2);
  send(s,{kind:'build',cell:garage,type:'garage'});
  step(s);
  const revised = group.map(u => u.destination);
  assert.deepEqual(group.map(u => u.next),crossings);
  assert.equal(new Set(revised).size,group.length);
  for (const [i,at] of original.entries()) {
    if (!pad(garage).includes(at)) assert.equal(revised[i],at);
    assert.ok(group[i].path.every(id => open(s,id)));
  }
  advance(s,150);
  assert.deepEqual(group.map(u => u.cell),revised);
});

test('Patrol restores a complete return leg when a building replaces its starting cell', () => {
  const s = createGame(), u = unit(s,'crew'), at = cell(5,8), end = cell(9,9);
  assert.ok(pad(at).includes(u.cell));
  send(s,{kind:'patrol',ids:[u.id],cell:end});
  advance(s,8);
  send(s,{kind:'build',type:'garage',cell:at});
  const arrivals = [];
  for (let i=0; i<120 && arrivals.length<3; i++) {
    step(s);
    assert.ok(open(s,u.cell));
    if (u.cell===u.destination && u.next===null) arrivals.push(u.cell);
  }
  assert.equal(arrivals.length,3);
  assert.equal(arrivals[0],end);
  assert.notEqual(arrivals[1],end);
  assert.equal(arrivals[2],end);
  assert.equal(u.order,'patrol');
});

test('support units cannot hold a stop and a rival resets the dispatch countdown', () => {
  const s = createGame(0,{mode:'skirmish',opening:'convoy'}), stop = s.stops[0];
  for (const [i,kind] of ['engineer','hauler','tender'].entries()) place(s,unit(s,kind),stop.cell+i-1);
  step(s);
  assert.equal(stop.owner,-1);
  for (const kind of ['crew','scout']) {
    const u = unit(s,kind), start = u.cell;
    place(s,u,stop.cell+2);
    step(s);
    assert.equal(stop.owner,0);
    place(s,u,start);
    step(s);
    assert.equal(stop.owner,-1);
  }
  assert.equal(stop.charge,0);
  const rail = createGame(), station = rail.stops[0];
  place(rail,unit(rail,'crew'),station.cell+2);
  advance(rail,5);
  assert.equal(station.charge,5);
  place(rail,unit(rail,'crew',1),station.cell-2);
  step(rail);
  assert.ok(station.contested);
  assert.equal(station.owner,-1);
  assert.equal(station.charge,0);
});

test('a train costs ten steel and the stop waits for funds before dispatch', () => {
  const s = createGame(), stop = s.stops[0], f = s.sides[0];
  switchLoad(s,site(s,'mill'));
  f.initial = f.steel = 9;
  place(s,unit(s,'crew'),stop.cell);
  advance(s,TRAIN-1);
  assert.equal(stop.charge,TRAIN-1);
  advance(s,10);
  assert.equal(stop.charge,TRAIN);
  assert.equal(f.trains,0);
  assert.equal(f.paid,0);
  switchLoad(s,site(s,'mill'));
  advance(s,18);
  assert.equal(f.trains,1);
  assert.equal(f.paid,10);
  assert.equal(f.steel,4);
  assert.equal(stop.charge,0);
});

test('Depot power doubles dispatch rate and a full stop cannot overcharge while awaiting steel', () => {
  const s = createGame(), stop = s.stops[0], f = s.sides[0];
  place(s,unit(s,'engineer'),cell(10,10));
  send(s,{kind:'build',type:'depot',cell:cell(10,11)});
  advance(s,BUILDINGS.depot.time);
  const depot = site(s,'depot');
  switchLoad(s,depot);
  switchLoad(s,site(s,'mill'));
  f.steel = 0;
  place(s,unit(s,'crew'),stop.cell);
  step(s);
  assert.equal(stop.charge,1);
  switchLoad(s,depot);
  advance(s,TRAIN/2-1);
  assert.equal(stop.charge,TRAIN-1);
  advance(s,2);
  assert.equal(stop.charge,TRAIN);
  assert.equal(f.trains,0);
});

test('outpost credit requires simultaneous team presence and a nearby completed powered Depot', () => {
  const s = createGame(2), stop = s.stops[0], f = s.sides[0], crew = unit(s,'crew');
  const start = crew.cell;
  place(s,unit(s,'engineer'),cell(13,14));
  place(s,crew,stop.cell);
  send(s,{kind:'build',type:'depot',cell:cell(12,16)});
  advance(s,BUILDINGS.depot.time);
  assert.equal(f.seconds,0);
  const depot = site(s,'depot');
  // Construction finishes before dispatch on the completion tick.
  assert.equal(f.stationTicks,1);
  advance(s,RATE-2);
  assert.equal(f.seconds,0);
  step(s);
  assert.equal(f.seconds,1);
  switchLoad(s,depot);
  advance(s,RATE);
  assert.equal(f.seconds,1);
  switchLoad(s,depot);
  place(s,crew,start);
  advance(s,RATE);
  assert.equal(f.seconds,1);
  place(s,crew,stop.cell);
  advance(s,RATE);
  assert.equal(f.seconds,2);
});

test('simultaneous forge completion settles at the first lead and freezes either outcome', () => {
  for (const winner of [0,1]) {
    const s = createGame(1);
    for (const f of s.sides) f.forged = s.goal-5;
    advance(s,18);
    assert.deepEqual(s.sides.map(f => f.forged),[s.goal,s.goal]);
    assert.equal(s.phase,'playing');
    assert.equal(s.winner,null);
    switchLoad(s,site(s,'mill',1-winner));
    advance(s,18);
    assert.equal(s.sides[winner].forged,s.goal+5);
    assert.equal(s.winner,winner);
    assert.equal(s.phase,winner?'lost':'won');
    const result = structuredClone(s);
    advance(s,100);
    assert.deepEqual(s,result);
  }
});

test('a one-tick power pulse per second earns only one tick of outpost time', () => {
  const s=createGame(2), stop=s.stops[0], f=s.sides[0];
  place(s,unit(s,'engineer'),cell(13,14));
  place(s,unit(s,'crew'),stop.cell);
  send(s,{kind:'build',type:'depot',cell:cell(12,16)});
  const depot=site(s,'depot');
  let powered=0;
  for(let t=0;t<BUILDINGS.depot.time+RATE*RATE;t++){
    if(!depot.build&&depot.powered!==((s.tick+1)%RATE===0))switchLoad(s,depot);
    step(s);
    assert.equal(stop.owner,0);
    if(!depot.build&&depot.powered)powered++;
    assert.equal(f.seconds,Math.floor(powered/RATE),'credited an unpowered interval at tick '+s.tick);
  }
  assert.equal(f.seconds,1);
});

test('a rival moves a Rig into range and pays to restore an isolated Drill',()=>{
  const s=createGame(1,{mode:'skirmish',opening:'motor',stock:420,style:'builder'});
  const rig=unit(s,'engineer',1),initial=rig.cell,drill=site(s,'drill',1);
  const producer=site(s,'garage').id,ids=()=>army(s,0).map(u=>u.id);
  for(const type of ['gun','gun','tender','gun','gun'])send(s,{kind:'train',producer,type});
  advance(s,180);
  send(s,{kind:'move',ids:ids(),cell:cell(31,4)});
  advance(s,88);
  send(s,{kind:'engage',ids:ids(),target:drill.id});
  advance(s,155);
  send(s,{kind:'move',ids:ids(),cell:cell(11,4)});
  advance(s,59);
  assert.equal(site(s,'drill',1),undefined);
  const before=s.sides[1].paid;
  advance(s,208);
  assert.notEqual(rig.cell,initial,'rival rig never moved into range');
  const replacement=site(s,'drill',1);
  assert.ok(replacement && !replacement.build && replacement.powered);
  assert.notEqual(replacement.id,drill.id);
  assert.ok(s.sides[1].paid>=before+BUILDINGS.drill.cost);
  assert.ok(s.seams[1].left<760);
});
