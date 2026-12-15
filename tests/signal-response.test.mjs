// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,contactAt,targetBox,attackIn,exposed,MAX_HP,MAG,RELOAD,SCAN,APPROACH,DEPART,STOP_LIMIT,LIMIT} from '../rail-enforcers/src/world.js';
import {drive} from './signal-response-driver.mjs';
const run=(stage=0)=>Object.assign(newRun(stage),{phase:'playing'});
const advance=(s,n,i={})=>{for(let t=0;t<n;t++)step(s,i);};
const active=(s)=>{s.travel=0;s.targets.forEach(e=>Object.assign(e,{mode:'active',age:1,span:0,bx:e.x,by:e.y}));return s;};
const at=(e)=>({x:e.x,y:e.y});
test('ten authored missions, 74 stops, 204 threats, 93 rescues, 77 neutrals: input-only clear and exact replay',()=>{
 const stops=STAGES.flatMap(s=>s.stops),targets=stops.flatMap(r=>r.targets);
 assert.equal(STAGES.length,10);assert.equal(stops.length,74);assert.equal(targets.filter(e=>!['R','N'].includes(e.type)).length,204);assert.equal(targets.filter(e=>e.type==='R').length,93);assert.equal(targets.filter(e=>e.type==='N').length,77);
 let cover=0;
 for(let n=0;n<10;n++){
  const a=run(n),b=run(n),tape=[];
  while(a.phase==='playing'){const i=drive(a);tape.push(i);step(a,i);}
  const ts=STAGES[n].stops.flatMap(r=>r.targets);
  assert.equal(a.phase,'won',STAGES[n].name);assert.equal(a.stopsCleared,STAGES[n].stops.length);
  assert.equal(a.disabled,ts.filter(e=>!['R','N'].includes(e.type)).length);assert.equal(a.rescued,ts.filter(e=>e.type==='R').length);
  assert.equal(a.faults,0);assert.equal(a.hits,a.shots);assert.ok(a.tick<5000);assert.ok(a.score>0&&a.hp<=MAX_HP&&a.mag<=MAG);cover+=a.covers;
  for(const i of tape)step(b,i);assert.deepEqual(a,b);
 }
 assert.ok(cover>0,'later routes use actual cover');
});
test('point contact chooses closest visible target, stable id ties, inactive targets ignored',()=>{
 const s=active(run()),[a,b,c]=s.targets;
 for(const e of [a,b,c])Object.assign(e,{x:200,y:180,depth:2});c.depth=1;
 assert.equal(contactAt(s,200,180),c);c.mode='rescued';s.targets.reverse();assert.equal(contactAt(s,200,180),a);
 a.mode='disabled';assert.equal(contactAt(s,200,180),b);
 const box=targetBox(b);assert.equal(contactAt(s,box.maxX,box.maxY),b);assert.equal(contactAt(s,box.maxX+1,box.maxY),null);
});
test('pulse disables rogue, miss consumes charge, neutral and rescue faults cost score but stay safe',()=>{
 const s=active(run()),[a,b,c]=s.targets;
 step(s,{aim:at(a),fire:true});assert.equal(a.mode,'disabled');assert.equal(s.disabled,1);assert.equal(s.hits,1);
 s.fireCD=0;step(s,{aim:{x:15,y:55},fire:true});assert.equal(s.misses,1);
 const score=s.score;s.fireCD=0;s.inv=0;step(s,{aim:at(c),fire:true});assert.equal(s.faults,1);assert.equal(c.mode,'active');assert.equal(s.score,Math.max(0,score-100));assert.equal(s.hp,MAX_HP-1);
 s.fireCD=0;s.inv=0;step(s,{aim:at(b),fire:true});assert.equal(s.faults,2);assert.equal(b.mode,'active');assert.equal(s.hp,MAX_HP-2);
 assert.equal(s.shots,s.hits+s.misses+s.faults+s.shieldHits);assert.equal(s.mag,MAG-4);
});
test('closed shield rejects a pulse; later open window takes real damage',()=>{
 const s=active(run()),e=s.targets[0];Object.assign(e,{type:'W',maxHP:3,hp:3,role:'hostile',cycle:195,phaseOffset:50,age:10,points:300});
 assert.equal(exposed(e),false);step(s,{aim:at(e),fire:true});assert.equal(e.hp,3);assert.equal(s.shieldHits,1);
 e.age=195-1-e.phaseOffset-24;s.fireCD=0;assert.equal(exposed(e),true);step(s,{aim:at(e),fire:true});assert.equal(e.hp,2);assert.equal(s.hits,1);
});
test('scan requires continuous visible aim; intervening neutral occludes and prevents pulse during scan',()=>{
 const s=active(run()),[a,b,c]=s.targets;a.mode='disabled';Object.assign(b,{x:250,y:170,bx:250,by:170,depth:3});Object.assign(c,{x:540,y:230,bx:540,by:230,depth:1});
 const scan={aim:at(b),scan:true,fire:true};advance(s,SCAN-1,scan);assert.equal(s.scanHold,SCAN-1);assert.equal(s.shots,0);assert.equal(s.rescued,0);
 Object.assign(c,{x:b.x,y:b.y,bx:b.x,by:b.y});step(s,scan);assert.equal(s.scanHold,0);assert.equal(s.rescued,0);
 Object.assign(c,{x:540,y:230,bx:540,by:230});advance(s,SCAN,scan);
 assert.equal(b.mode,'rescued');assert.equal(s.rescued,1);assert.equal(s.stopsCleared,1);assert.equal(s.score,250);
 advance(s,DEPART,scan);assert.equal(s.stop,1);assert.equal(s.rescued,1);
});
test('magazine cadence, empty trigger, reload completes in bounded ticks; cover prevents firing',()=>{
 const s=active(run()),i={aim:{x:15,y:55},fire:true};
 step(s,i);advance(s,10,i);assert.equal(s.shots,1);step(s,i);assert.equal(s.shots,2);
 s.mag=0;s.fireCD=0;step(s,i);assert.equal(s.shots,2);assert.equal(s.event,'empty');
 step(s,{reload:true,fire:true});assert.equal(s.reload,RELOAD);assert.equal(s.shots,2);
 advance(s,RELOAD-1);assert.equal(s.mag,0);step(s);assert.equal(s.mag,MAG);assert.equal(s.reloads,1);
 step(s,{fire:true,cover:true});assert.equal(s.shots,2);assert.equal(s.mag,MAG);
});
test('telegraph timing, cover blocks actual incoming pulse, exposure damages once during invulnerability',()=>{
 const s=active(run()),e=s.targets[0];e.age=e.cycle-2-e.phaseOffset;assert.equal(attackIn(e),1);
 step(s,{cover:true});assert.equal(s.covers,1);assert.equal(s.hp,MAX_HP);
 e.age=e.cycle-2-e.phaseOffset;step(s);assert.equal(s.hp,MAX_HP-1);assert.equal(s.damage,1);
 e.age=e.cycle-2-e.phaseOffset;step(s);assert.equal(s.hp,MAX_HP-1);
});
test('rail approach and departure protect input; future required targets prevent premature completion',()=>{
 const s=run();advance(s,APPROACH,{fire:true,scan:true});assert.equal(s.shots,0);assert.equal(s.rescued,0);assert.equal(s.travel,0);
 const [a,b,c]=s.targets;a.mode='disabled';b.mode='waiting';b.age=-20;c.mode='active';
 step(s);assert.equal(s.depart,0);
 b.mode='rescued';step(s);assert.equal(s.depart,DEPART);const hp=s.hp;s.hp=hp-2;advance(s,DEPART,{fire:true});
 assert.equal(s.stop,1);assert.equal(s.hp,hp-1);assert.equal(s.shots,0);assert.equal(s.mag,MAG);
});
test('reticle integer movement bounded; explicit point wins over digital motion',()=>{
 const s=run();step(s,{aim:{x:100,y:100},right:true});assert.equal(s.aim.x,100);
 advance(s,120,{left:true,up:true});assert.equal(s.aim.x,12);assert.equal(s.aim.y,52);
 advance(s,120,{right:true,down:true});assert.equal(s.aim.x,628);assert.equal(s.aim.y,318);
});
test('bad input rejects atomically; pause/terminal freeze; stop timeout, mission timeout and damage loss',()=>{
 const s=run(),before=structuredClone(s);
 for(const bad of [null,[],{fire:1},{unknown:true},{aim:null},{aim:{x:10,y:50}},{aim:{x:100.5,y:100}},{aim:{x:100,y:100,z:0}}]){
  assert.throws(()=>step(s,bad),TypeError);assert.deepEqual(s,before);
 }
 s.phase='paused';const paused=structuredClone(s);step(s,{fire:true});assert.deepEqual(s,paused);
 s.phase='playing';s.tick=LIMIT-1;step(s);assert.equal(s.phase,'lost');const lost=structuredClone(s);step(s,{fire:true});assert.deepEqual(s,lost);
 const t=active(run());t.stopTick=STOP_LIMIT-1;step(t);assert.equal(t.phase,'lost');
 const u=active(run());u.hp=1;const e=u.targets[0];e.age=e.cycle-2-e.phaseOffset;step(u);assert.equal(u.phase,'lost');
 assert.equal(newRun().hp,MAX_HP);assert.throws(()=>newRun(-1),RangeError);assert.throws(()=>newRun(10),RangeError);
});
