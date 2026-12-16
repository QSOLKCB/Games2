// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,preview,sight} from '../boomer/src/game.js';
import {scores,MISSIONS} from '../boomer/src/missions.js';
import {tile} from '../boomer/src/world.js';
import {playRoute} from './rift-plan.mjs';

function hold(s,n,cmd={}){
  for(let i=0;i<n;i++)step(s,cmd);
}

test('Rift Blast clears every keep with the vaults sealed or after a quarter second break before each hold',()=>{
  const points=[6545,8751,11040,12825,13742,16450,17807,20171,22342,25512];
  for(const [i,m] of MISSIONS.entries()){
    const direct=playRoute(i,false).s;
    assert.equal(direct.keys,m.quota);
    assert.equal(direct.secrets,0);
    assert.equal(direct.grid.join('').split('R').length,3);
    const {s:fast,holds}=playRoute(i);
    assert.equal(fast.score,points[i]);
    assert.ok(fast.score>direct.score);
    const s=createGame(i);
    for(const {cmd,ticks} of holds){
      hold(s,5);
      step(s,cmd);
      hold(s,ticks-1,{...cmd,dash:false,swap:false});
    }
    assert.equal(s.phase,'won',m.name);
    assert.equal(s.keys,m.quota);
    assert.equal(s.secrets,2);
    assert.equal(s.tick,fast.tick+5*holds.length);
  }
});

test('Rift Blast a dropped key must be picked up, restores health and mana only once and opens no vault',()=>{
  const s=createGame();
  hold(s,20,{fire:true});
  assert.equal(s.enemies[0].hp,2);
  assert.deepEqual([s.shots,s.kills,s.keys],[4,0,0]);
  step(s,{fire:true});
  assert.deepEqual([s.shots,s.kills,s.keys],[5,1,0]);
  assert.equal(s.items.filter(p=>p.kind==='key').length,1);
  s.hp=25;s.mana=15;
  step(s,{drive:1,dash:true});hold(s,4,{drive:1});
  assert.deepEqual([s.hp,s.mana,s.keys,s.secrets],[50,56,1,0]);
  assert.equal(s.items.filter(p=>p.kind==='key').length,0);
  assert.equal(tile(s,3,8),'R');
  hold(s,10);
  assert.deepEqual([s.hp,s.mana,s.keys],[50,60,1]);
});

test('Rift Blast low mana previews the actual fallback, including recharge on the casting tick',()=>{
  const s=createGame();
  step(s,{turn:-1,swap:true});
  hold(s,6,{turn:-1});
  hold(s,41,{fire:true});
  hold(s,3,{turn:1});hold(s,7);
  assert.deepEqual([s.tick,s.spell,s.mana,s.fireWait],[58,1,17,0]);
  assert.equal(preview(s),0);
  assert.equal(sight(s).target,null);
  step(s,{fire:true});
  assert.equal(s.shot.spell,0);
  assert.equal(s.shot.hit,false);
  assert.equal(s.enemies[0].hp,10);
  const fresh=createGame();
  fresh.tick=2;fresh.spell=1;fresh.mana=19;
  assert.equal(preview(fresh),1);
  step(fresh,{fire:true});
  assert.equal(fresh.mana,0);
  assert.equal(fresh.shot.spell,1);
  assert.equal(fresh.enemies[0].hp,4);
});

test('Rift Blast Shard pierces, Briar fans out and Winter freezes secondary survivors',()=>{
  for(const spell of [0,1,2]){
    const s=createGame(),h=s.enemies[1];
    Object.assign(h,{x:8.5,z:7.5});
    const side={...h,id:21,x:9.9,z:8.5};
    s.enemies=[s.enemies[0],h,side];
    s.spell=spell;
    step(s,{fire:true});
    assert.equal(s.hits,1);
    assert.deepEqual(s.enemies.map(e=>e.hp),[[8,2,4],[4],[7,1]][spell]);
    if(spell===2){
      assert.equal(side.frost,39);
      hold(s,39);
      assert.deepEqual([side.frost,side.x,side.z],[0,9.9,8.5]);
    }
  }
});

test('Rift Blast both Titan shell changes emit one ring and yield a single key',()=>{
  const s=createGame(4);
  const boss=s.enemies.find(e=>e.kind==='titan');
  s.enemies=[boss];s.x=boss.x;s.z=boss.z-4;
  boss.cool=200;
  const sizes=[];
  while(s.kills===0&&s.tick<150){
    step(s,{fire:true});
    if(s.event==='titan')sizes.push([boss.hp,s.bolts.length]);
    s.bolts=[];
  }
  assert.deepEqual(sizes,[[28,8],[14,12]]);
  assert.equal(s.kills,1);
  assert.equal(s.shots,21);
  hold(s,10,{fire:true});
  assert.equal(s.items.filter(i=>i.kind==='key').length,1);
});

test('Rift Blast dash covers exactly five ticks and cannot be chained during cooldown',()=>{
  const s=createGame();
  for(let k=0;k<5;k++)step(s,{drive:1,dash:true});
  assert.deepEqual([s.z,s.dash,s.cool,s.dashes],[8.5,1,36,1]);
  step(s,{drive:1,dash:true});
  assert.deepEqual([s.z,s.dash,s.cool],[8.9,0,35]);
  hold(s,34,{dash:true});assert.equal(s.dashes,1);
  step(s,{dash:true});assert.equal(s.dashes,2);
});

test('Rift Blast lava and red orbs share recovery time and dashes phase through both',()=>{
  for(const dash of [false,true]){
    const s=createGame(4),r=MISSIONS[4].rooms[2];
    s.enemies=[];s.x=r.x;s.z=r.z-3;
    assert.equal(tile(s,s.x,s.z),'~');
    s.bolts=Array.from({length:4},()=>({x:s.x,z:s.z-.3,vx:0,vz:.235,life:12}));
    step(s,{dash});
    assert.equal(s.hp,dash?100:93);
    assert.equal(s.bolts.length,0);
    hold(s,dash?4:7);
    assert.equal(s.hp,dash?100:93);
    step(s);
    assert.equal(s.hp,dash?95:88);
  }
});

test('Rift Blast orbs stop at a wall, expire in open floor and clip a crossing player',()=>{
  const s=createGame();
  s.enemies=[];
  s.bolts=[
    {x:4.1,z:8.5,vx:-.235,vz:0,life:5},
    {x:8.5,z:8.5,vx:0,vz:.235,life:1},
    {x:8.89,z:4.5,vx:-.235,vz:0,life:2},
  ];
  step(s,{strafe:1});
  assert.equal(s.bolts.length,0);
  assert.equal(s.hp,93);
  assert.equal(tile(s,3,8),'R');
});

test('Rift Blast last tick arrival awards once and arriving after time expires gives no score',()=>{
  const {inputs}=playRoute(0),s=createGame();
  for(const cmd of inputs.slice(0,-1))step(s,cmd);
  assert.equal(s.phase,'playing');
  assert.equal(s.keys,s.quota);
  hold(s,s.limit-s.tick-1);
  const late=structuredClone(s);
  step(s,inputs.at(-1));
  assert.equal(s.tick,s.limit);
  assert.equal(s.phase,'won');
  assert.ok(s.score>0);
  const snapshot=structuredClone(s);
  step(s,inputs.at(-1));
  assert.deepEqual(s,snapshot);
  step(late);step(late,inputs.at(-1));
  assert.equal(late.phase,'lost');
  assert.equal(late.score,0);
});

test('Rift Blast high scores survive retries and denied storage',()=>{
  const {s}=playRoute(0),db=new Map();
  const key='games2.boomer.best.v1.0';
  const storage=()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)});
  const log=scores(storage);
  for(const bad of ['-1','1.2','010','1e4','999999',' 100',5000,null]){
    db.set(key,bad);
    assert.equal(log.read(0),0);
  }
  for(const score of [-1,1.3,NaN,Infinity,0,100000,'1']){
    log.save({...s,score});
    assert.equal(log.read(0),0);
  }
  log.save(s);
  log.save({...s,score:9});
  log.save({...s,phase:'lost',score:55555});
  assert.equal(scores(storage).read(0),s.score);
  assert.equal(log.read(1),0);
  const denied=scores(()=>{throw Error('Unavailable');});
  denied.save(s);
  assert.equal(denied.temporary,true);
  assert.equal(denied.read(0),s.score);
});

test('Rift Blast counts orb contact before the wall even if closest approach would be beyond it',()=>{
  for(const analogue of [true,false]){
    const s=createGame();
    hold(s,11,{strafe:-1});
    hold(s,10,{drive:1});
    hold(s,9);
    if(analogue){
      hold(s,2,{drive:-.95});hold(s,16);
    }else{
      hold(s,4,{drive:-1});hold(s,3,{strafe:-1,drive:1});hold(s,11);
    }
    step(s,{drive:1});
    const p=s.bolts[0];
    assert.equal(s.tick,49);
    assert.equal(s.hp,100);
    assert.ok(Math.hypot(p.x-s.x,p.z-s.z)>.37);
    const t=.135;
    assert.ok(p.x+p.vx*t>4);
    assert.ok(Math.hypot(p.x+p.vx*t-s.x,p.z-s.z-.4*t)<.37);
    step(s,{drive:1});
    assert.equal(s.hp,93);
    assert.equal(s.bolts.length,0);
  }
});

test('Rift Blast the wall still wins if contact would occur only on the far side',()=>{
  const s=createGame();
  s.x=4.200001;s.z=8.1;
  s.bolts.push({x:4.035,z:8.5,vx:-.235,vz:0,life:56});
  step(s,{drive:1});
  assert.equal(s.hp,100);
  assert.equal(s.bolts.length,0);
});
