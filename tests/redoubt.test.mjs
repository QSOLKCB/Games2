// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,contactAt,targetBox,shelter,attackIn,exposed,MAX_HP,MAG,RELOAD,ENTRY,EXIT,FRONT_LIMIT,LIMIT} from '../coverfire/src/world.js';
import {drive} from './redoubt-driver.mjs';
const run=(stage=0)=>Object.assign(newRun(stage),{phase:'playing'});
const advance=(s,n,i={})=>{for(let t=0;t<n;t++)step(s,i);};
const active=()=>{const s=run();s.entry=0;s.targets.forEach(e=>Object.assign(e,{mode:'active',age:1,span:0,bx:e.x,by:e.y}));return s;};
const at=e=>({x:e.x,y:e.y});
const body=(s,x)=>s.body={...s.body,x};
function striking(e,x){e.age=e.first-1;e.lock=x;e.warning=1;}
test('ten distinct authored missions, 63 fronts, 233 machines; input-only clears and exact replay',()=>{
 const fronts=STAGES.flatMap(s=>s.fronts),targets=fronts.flatMap(r=>r.targets);
 assert.equal(STAGES.length,10);assert.equal(new Set(STAGES.map(s=>s.name)).size,10);assert.equal(fronts.length,63);assert.equal(targets.length,233);
 assert.equal(targets.filter(t=>t.type==='H').length,9);assert.equal(targets.filter(t=>t.type==='W').length,73);
 let blocks=0,broken=0,evades=0;
 for(let stage=0;stage<10;stage++){
  const a=run(stage),b=run(stage),tape=[];
  while(a.phase==='playing'){const i=drive(a);tape.push(i);step(a,i);}
  assert.equal(a.phase,'won',STAGES[stage].name);assert.equal(a.frontsCleared,STAGES[stage].fronts.length);
  assert.equal(a.disabled,STAGES[stage].fronts.flatMap(f=>f.targets).length);assert.equal(a.hits,a.shots);
  assert.ok(a.hp>0&&a.hp<=MAX_HP&&a.tick<5000);
  blocks+=a.blocks;broken+=a.broken;evades+=a.evades;
  for(const i of tape)step(b,i);assert.deepEqual(a,b);
 }
 assert.ok(blocks>0&&broken>0&&evades>0,'script uses cover, wears barriers and evades');
});
test('contact resolves closest active target, stable ID ties and inclusive boundary',()=>{
 const s=active(),[a,b]=s.targets;Object.assign(a,{x:200,y:150,depth:2});Object.assign(b,{x:200,y:150,depth:1});
 assert.equal(contactAt(s,200,150),b);b.depth=2;s.targets.reverse();assert.equal(contactAt(s,200,150),a);
 a.mode='disabled';assert.equal(contactAt(s,200,150),b);const box=targetBox(b);
 assert.equal(contactAt(s,box.maxX,box.maxY),b);assert.equal(contactAt(s,box.maxX+1,box.maxY),null);
});
test('warning locks player position, leaving strike zone prevents damage even without cover',()=>{
 const s=active(),e=s.targets[0],x=s.body.x;e.age=e.first-e.lead-1;step(s);
 assert.equal(e.lock,x);assert.equal(e.warning,e.lead);body(s,x+e.radius+7);
 assert.equal(attackIn(e),e.lead);advance(s,e.lead);assert.equal(e.lock,null);assert.equal(s.evades,1);assert.equal(s.hp,MAX_HP);
});
test('stand or crouch in the gap is exposed; only full shelter and cover input absorb a strike',()=>{
 const s=active(),e=s.targets[0],w=s.walls[1];assert.equal(shelter(s),w);striking(e,s.body.x);step(s);
 assert.equal(s.hp,MAX_HP-1);assert.equal(w.hp,w.maxHP);s.inv=0;body(s,w.x+w.half-5);assert.equal(shelter(s),null);
 striking(e,s.body.x);step(s,{cover:true});assert.equal(s.hp,MAX_HP-2);
 s.inv=0;body(s,w.x+w.half-6);assert.equal(shelter(s),w);striking(e,s.body.x);step(s,{cover:true});
 assert.equal(s.hp,MAX_HP-2);assert.equal(w.hp,w.maxHP-1);assert.equal(s.blocks,1);
});
test('breaker wears barricades, destruction blocks final impact only; no cover next attack',()=>{
 const s=active(),e=s.targets[0],w=s.walls[1];e.wall=2;w.hp=3;
 striking(e,s.body.x);step(s,{cover:true});assert.equal(w.hp,1);assert.equal(s.hp,MAX_HP);
 striking(e,s.body.x);step(s,{cover:true});assert.equal(w.hp,0);assert.equal(s.broken,1);assert.equal(s.blocks,2);assert.equal(shelter(s),null);
 striking(e,s.body.x);step(s,{cover:true});assert.equal(s.hp,MAX_HP-1);assert.equal(s.blocks,2);
});
test('intact armor rejects closed shots, opens in late warning and cooldown; no shot after disable',()=>{
 const s=active(),e=s.targets[0];Object.assign(e,{type:'W',hp:3,maxHP:3});
 assert.equal(exposed(e),false);step(s,{aim:at(e),fire:true});assert.equal(e.hp,3);assert.equal(s.shieldHits,1);
 e.age=e.first-13;s.fireCD=0;assert.equal(exposed(e),true);step(s,{aim:at(e),fire:true});assert.equal(e.hp,2);
 e.age=e.first+10;s.fireCD=0;assert.equal(exposed(e),true);step(s,{aim:at(e),fire:true});assert.equal(e.hp,1);
 s.fireCD=0;step(s,{aim:at(e),fire:true});assert.equal(e.mode,'disabled');assert.equal(e.lock,null);
 s.fireCD=0;step(s,{aim:at(e),fire:true});assert.equal(s.misses,1);assert.equal(s.shots,s.hits+s.shieldHits+s.misses);
});
test('reload, cover and magazine cadence: reload works in cover, no pulse until standing',()=>{
 const s=active(),i={aim:{x:12,y:63},fire:true};step(s,i);advance(s,11,i);assert.equal(s.shots,1);step(s,i);assert.equal(s.shots,2);
 s.mag=0;s.fireCD=0;step(s,i);assert.equal(s.shots,2);assert.equal(s.event,'empty');
 step(s,{reload:true,cover:true,fire:true});assert.equal(s.reload,RELOAD);assert.equal(s.shots,2);
 advance(s,RELOAD-1,{cover:true,fire:true});assert.equal(s.mag,0);step(s,{cover:true,fire:true});
 assert.equal(s.mag,MAG);assert.equal(s.shots,2);assert.equal(s.reloads,1);step(s,i);assert.equal(s.shots,3);
});
test('movement has bounded independent body/aim axes, slows under cover and never teleports',()=>{
 const s=run(),x=s.body.x;step(s,{right:true,aimLeft:true});
 assert.equal(s.body.x,x+7);assert.equal(s.aim.x,353);step(s,{right:true,cover:true,aim:{x:111,y:99}});
 assert.equal(s.body.x,x+11);assert.equal(s.aim.x,111);assert.equal(s.aim.y,99);
 advance(s,200,{left:true,aimLeft:true,aimUp:true});assert.equal(s.body.x,24);assert.equal(s.aim.x,12);assert.equal(s.aim.y,63);
 advance(s,200,{right:true,aimRight:true,aimDown:true});assert.equal(s.body.x,696);assert.equal(s.aim.x,708);assert.equal(s.aim.y,276);
});
test('entry/exit disallow shots, waiting enemy prevents clear, next front restores one hp and fresh cover',()=>{
 const s=run();advance(s,ENTRY,{fire:true});assert.equal(s.shots,0);assert.equal(s.entry,0);
 const [a,b]=s.targets;a.mode='disabled';b.mode='waiting';b.age=-20;step(s);assert.equal(s.exit,0);
 b.mode='disabled';step(s);assert.equal(s.exit,EXIT);s.hp=2;s.walls[1].hp=0;advance(s,EXIT,{fire:true});
 assert.equal(s.front,1);assert.equal(s.frontsCleared,1);assert.equal(s.hp,3);assert.equal(s.shots,0);assert.equal(s.mag,MAG);assert.ok(s.walls.every(w=>w.hp===w.maxHP));
});
test('malformed input refusal is atomic; pause and loss freeze; bounds on stage and run duration',()=>{
 const s=run(),before=structuredClone(s);
 for(const bad of [null,[],{fire:1},{unknown:true},{aim:null},{aim:{x:2,y:70}},{aim:{x:100.5,y:100}},{aim:{x:100,y:100,z:0}},{get fire(){throw Error('accessed');}}]){
  assert.throws(()=>step(s,bad),TypeError);assert.deepEqual(s,before);
 }
 s.phase='paused';const paused=structuredClone(s);step(s,{fire:true});assert.deepEqual(s,paused);
 s.phase='playing';s.tick=LIMIT-1;step(s);assert.equal(s.phase,'lost');const lost=structuredClone(s);step(s,{fire:true});assert.deepEqual(s,lost);
 const t=active();t.frontTick=FRONT_LIMIT-1;step(t);assert.equal(t.phase,'lost');
 const u=active();u.hp=1;striking(u.targets[0],u.body.x);step(u);assert.equal(u.phase,'lost');
 assert.throws(()=>newRun(-1),RangeError);assert.throws(()=>newRun(10),RangeError);assert.equal(newRun().hp,MAX_HP);
});
