// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,visible,hiddenAt,DOWNLOAD,MAX_HP,LIMIT} from '../stealth-dancer/src/world.js';

function drive(s,stealth){
 const sector=STAGES[s.stage].sectors[s.sector],p=s.body,target=s.linked?sector.gate:sector.relay;
 const g=s.guards.filter(g=>g.hp).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 const gap=g?g.x-p.x:Infinity,trip=sector.beam!==null&&!s.tripped&&sector.beam-p.x>0&&sector.beam-p.x<52;
 return {right:s.linked||target-p.x>8,left:!s.linked&&target-p.x< -8,link:Math.abs(target-p.x)<9,
  jump:trip&&p.grounded&&!s.jumpHeld,crouch:stealth&&!trip&&!s.linked&&!!g&&Math.abs(gap)<100,
  drone:stealth&&!s.droneCooldown&&!!g&&gap>=-15&&gap<140&&!g.distract,strike:!stealth&&Math.abs(gap)<45};
}
test('all ten missions clear by combat and pacifist stealth with deterministic input replays',()=>{
 assert.equal(STAGES.length,10);
 assert.equal(STAGES.reduce((n,l)=>n+l.sectors.length,0),65);
 assert.equal(STAGES.reduce((n,l)=>n+l.sectors.reduce((m,s)=>m+s.posts.length,0),0),139);
 assert.equal(STAGES.reduce((n,l)=>n+l.sectors.filter(s=>s.beam!==null).length,0),27);
 for(const [i,l] of STAGES.entries())for(const stealth of [false,true]){
  const a=newRun(i),b=newRun(i);
  while(a.phase==='playing'&&a.tick<6000){const input=drive(a,stealth);step(a,input);step(b,input);}
  assert.deepEqual(a,b,l.name);assert.equal(a.phase,'won',l.name);
  assert.equal(a.relays,l.sectors.length);assert.equal(a.body.x,l.width);assert.equal(a.beamTrips,0);
  assert.ok(a.hp>0&&a.hp<=MAX_HP);
  if(stealth){assert.equal(a.defeated,0);assert.ok(a.droneUses>0);assert.ok(a.quiet>0);if(i===0)assert.equal(a.alarms,0);}
  else assert.ok(a.defeated>0);
  const won=structuredClone(a);step(a,{left:true,strike:true});assert.deepEqual(a,won);
 }
});
test('visibility respects facing, crouch in marked shadows, elevation and decoy',()=>{
 const s=newRun(),sector=STAGES[0].sectors[0],g=s.guards[0],p={x:g.x-30,y:0};
 assert.ok(visible(sector,g,p,false));assert.ok(hiddenAt(sector,p,true));assert.equal(visible(sector,g,p,true),false);
 assert.equal(visible(sector,g,{x:g.x+30,y:0},false),false);
 assert.equal(visible(sector,g,{...p,y:55},false),false);
 assert.equal(visible(sector,g,{x:g.x-100,y:0},true),false);
 assert.equal(visible(sector,{...g,distract:1},p,false),false);
});
test('Mote needs a reachable sentry, interrupts awareness and cannot repeat while held',()=>{
 let s=newRun();step(s,{drone:true});assert.equal(s.droneUses,0);
 for(let i=0;i<26;i++)step(s,{right:true});
 step(s,{drone:true});assert.equal(s.droneUses,1);assert.ok(s.guards[0].distract>0);
 assert.equal(s.guards[0].awareness,0);assert.equal(s.guards[0].windup,0);
 for(let i=0;i<230;i++)step(s,{drone:true,crouch:true});
 assert.equal(s.droneUses,1);assert.equal(s.droneCooldown,0);
 step(s,{crouch:true});step(s,{drone:true,crouch:true});assert.equal(s.droneUses,2);
});
test('relays require uninterrupted grounded interaction; sealed gate cannot be crossed',()=>{
 const s=newRun(),sector=STAGES[0].sectors[0];
 while(s.body.x<sector.gate-18)step(s,{right:true,strike:true});
 assert.equal(s.sector,0);assert.equal(s.body.x,sector.gate-18);assert.equal(s.relays,0);
 while(s.body.x>sector.relay+4)step(s,{left:true});
 for(let i=0;i<12;i++)step(s,{link:true});
 assert.ok(s.download>0&&s.download<DOWNLOAD);
 step(s,{});assert.equal(s.download,0);
 for(let i=0;i<DOWNLOAD;i++)step(s,{link:true});
 assert.equal(s.relays,1);assert.equal(s.linked,true);
 for(let i=0;i<DOWNLOAD;i++)step(s,{link:true});assert.equal(s.relays,1);
 while(s.sector===0)step(s,{right:true});assert.equal(s.sector,1);assert.equal(s.linked,false);
});
test('beam triggers once on a low crossing, but clears via a physical jump',()=>{
 const s=newRun();while(s.sector===0)step(s,drive(s,false));
 const beam=STAGES[0].sectors[1].beam;
 const a=structuredClone(s),b=structuredClone(s);
 while(a.body.x<=beam+5)step(a,{right:true});assert.equal(a.beamTrips,1);assert.equal(a.tripped,true);
 while(a.body.x>=beam-5)step(a,{left:true});while(a.body.x<=beam+5)step(a,{right:true});assert.equal(a.beamTrips,1);
 while(b.body.x<=beam+5)step(b,drive(b,false));assert.equal(b.beamTrips,0);assert.equal(b.tripped,false);
});
test('stationary exposure can lose; terminal runs freeze and restart is fresh',()=>{
 const s=newRun();while(s.body.x<290)step(s,{right:true});
 while(s.phase==='playing'&&s.tick<4000)step(s,{});
 assert.equal(s.phase,'lost');assert.equal(s.hp,0);assert.ok(s.spotted>0);
 const dead=structuredClone(s);step(s,{jump:true,drone:true,strike:true});assert.deepEqual(s,dead);
 assert.deepEqual(newRun(),newRun(0));assert.equal(newRun().hp,MAX_HP);
});
test('invalid input rejects before mutation; stage and fixed tick limit are bounded',()=>{
 const s=newRun(),before=structuredClone(s);
 for(const input of [null,[],{right:1},{warp:true},'right'])assert.throws(()=>step(s,input),TypeError);
 assert.deepEqual(s,before);
 for(const id of [-1,10,1.5,'1',NaN,null])assert.throws(()=>newRun(id),RangeError);
 s.tick=LIMIT-1;step(s,{});assert.equal(s.phase,'lost');
});
