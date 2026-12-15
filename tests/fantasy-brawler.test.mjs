// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {newRun,step,STAGES,MAX_HP,MAX_RUNES,LIMIT,REVIVE,TETHER} from '../fantasy-brawler/src/world.js';
import {createBody2D} from '../fantasy-brawler/vendor/vanillajs/modules/motion2d/index.js';
import {route} from './relic-road-driver.mjs';
function atRoom(stage,index,mode='solo'){
 const s=newRun(stage,mode);
 while(s.room<index&&s.phase==='playing'&&s.tick<8000)step(s,route(s));
 assert.equal(s.room,index);return s;
}
// Arrange local combat situations for exact edge cases, separately from input-only campaign runs.
const pose=(p,x,y)=>{p.body=createBody2D({x,y});};
test('all ten trials finish solo and local co-op, every seal, foe and boss; lockstep replay',()=>{
 assert.equal(STAGES.length,10);
 assert.equal(STAGES.reduce((n,l)=>n+l.rooms.length,0),68);
 assert.equal(STAGES.reduce((n,l)=>n+l.rooms.reduce((m,r)=>m+r.posts.length,0),0),160);
 assert.equal(STAGES.reduce((n,l)=>n+l.rooms.reduce((m,r)=>m+r.posts.filter(p=>p.type==='C').length,0),0),20);
 for(const [i,l] of STAGES.entries())for(const mode of ['solo','coop']){
  const a=newRun(i,mode),b=newRun(i,mode);
  while(a.phase==='playing'&&a.tick<8000){const input=route(a);step(a,input);step(b,input);}
  assert.deepEqual(a,b,l.name+' '+mode);assert.equal(a.phase,'won',l.name);
  assert.equal(a.seals,l.rooms.length);assert.equal(a.cleared,l.rooms.length);
  assert.equal(a.defeated,l.rooms.reduce((m,r)=>m+r.posts.length,0));
  assert.equal(a.bosses,l.rooms.reduce((m,r)=>m+r.posts.filter(p=>p.type==='C').length,0));
  assert.ok(a.spells>0&&a.wardBreaks>0&&a.heroes.every(p=>p.runes<=MAX_RUNES&&p.hp<=MAX_HP));
  if(mode==='coop')assert.ok(a.heroes.every(p=>p.hits>0),l.name+' both heroes contribute');
  const won=structuredClone(a);step(a,{p1:{right:true,heavy:true}});assert.deepEqual(a,won);
 }
});
test('live guardians lock the altar; every seal and gate settle once',()=>{
 const s=newRun(),room=STAGES[0].rooms[0],p=s.heroes[0];
 pose(p,room.altar.x,room.altar.y);for(let i=0;i<20;i++)step(s,{p1:{right:true}});
 assert.equal(p.body.x,room.gate-22);assert.equal(s.room,0);assert.equal(s.seals,0);
 s.foes.forEach(e=>e.hp=0);pose(p,room.altar.x,room.altar.y);
 step(s);assert.equal(s.seals,1);assert.equal(s.sealed,false);const score=s.score;
 for(let i=0;i<10;i++)step(s);assert.equal(s.seals,1);assert.equal(s.score,score);
 while(s.room===0)step(s,{p1:{right:true}});
 assert.equal(s.cleared,1);assert.equal(s.sealed,true);
});
test('Bastion blocks frontal light, charged cut opens it; no friendly fire',()=>{
 const s=atRoom(0,2,'coop'),[p,q]=s.heroes,e=s.foes[0];assert.equal(e.type,'B');
 pose(p,e.x-32,e.y);pose(q,e.x-10,e.y);e.face=-1;e.wait=100;
 const hp=e.hp,qhp=q.hp,hits=p.hits;
 step(s,{p1:{light:true}});assert.equal(e.hp,hp);assert.equal(q.hp,qhp);assert.equal(p.hits,hits);
 p.cooldown=0;step(s,{p1:{heavy:true}});assert.ok(e.hp<hp);assert.ok(e.stun>0);assert.equal(q.hp,qhp);
});
test('a timed frontal guard parries; an unguarded or rear strike hurts',()=>{
 const s=newRun(),p=s.heroes[0],e=s.foes[0];
 s.foes.slice(1).forEach(f=>f.hp=0);pose(p,e.x-20,e.y);p.face=1;e.face=-1;e.windup=1;
 step(s,{p1:{guard:true}});assert.equal(p.hp,MAX_HP);assert.equal(p.parries,1);assert.ok(e.stun>0);
 e.stun=0;e.windup=1;p.face=-1;step(s,{p1:{guard:true}});assert.equal(p.hp,MAX_HP-1);assert.ok(p.inv>0);
});
test('Colossus ward blocks ordinary attacks; cast costs two and opens a recovery window',()=>{
 const s=atRoom(0,4),p=s.heroes[0],e=s.foes.find(e=>e.type==='C');
 pose(p,e.x-40,e.y);e.wait=90;const hp=e.hp,runes=p.runes;
 step(s,{p1:{heavy:true}});assert.equal(e.hp,hp);assert.equal(e.open,0);
 p.cooldown=0;step(s,{p1:{magic:true}});assert.equal(p.runes,runes-2);assert.equal(e.hp,hp-4);assert.ok(e.open>0);
 assert.equal(s.wardBreaks,1);assert.equal(s.spells,1);
 p.cooldown=0;step(s,{p1:{magic:true}});assert.equal(s.spells,1,'held rune does not repeat');
 step(s);p.runes=1;p.cooldown=0;step(s,{p1:{magic:true}});assert.equal(p.runes,1);assert.equal(s.spells,1,'empty rune reserve cannot cast');
});
test('Colossus alternates telegraphed slash and quake; ordinary attacks can exploit natural recovery',()=>{
 const s=atRoom(0,4),p=s.heroes[0],e=s.foes.find(e=>e.type==='C');
 pose(p,e.x-45,e.y);p.face=1;e.wait=0;
 step(s,{p1:{guard:true}});assert.equal(e.windKind,'slash');assert.ok(e.windup>0);assert.equal(e.open,0);
 while(e.windup)step(s,{p1:{guard:true}});
 assert.equal(e.cycle,1);assert.ok(e.open>0);assert.equal(p.hp,MAX_HP);
 const hp=e.hp;step(s,{p1:{heavy:true}});assert.ok(e.hp<hp);
 while(!e.windup&&s.phase==='playing')step(s,{p1:{guard:true}});
 assert.equal(e.windKind,'quake');assert.ok(e.windup>0);assert.equal(e.open,0);
 const before=p.hp;while(e.windup)step(s,{p1:{guard:true,up:true}});
 assert.equal(e.cycle,2);assert.ok(e.open>0);assert.ok(p.hp>=before-1);
});
test('Hexer locks the indicated point, not the moving player; a sidestep avoids it',()=>{
 const s=atRoom(0,3),p=s.heroes[0],e=s.foes.find(e=>e.type==='H');
 s.foes.filter(f=>f!==e).forEach(f=>f.hp=0);
 pose(p,e.x-100,268);e.y=268;e.wait=0;e.face=-1;
 step(s);assert.equal(e.windKind,'hex');assert.ok(e.windup>0);const aim={...e.aim},hp=p.hp;
 for(let i=0;i<10;i++)step(s,{p1:{up:true}});
 assert.deepEqual(e.aim,aim);while(e.windup)step(s);
 assert.equal(p.hp,hp);assert.equal(e.aim,null);
});
test('co-op movement is independent, tether bounded, and both living heroes must reach open gate',()=>{
 const s=newRun(0,'coop'),[a,b]=s.heroes,room=STAGES[0].rooms[0];
 s.foes.forEach(e=>e.hp=0);s.sealed=false;
 const bx=b.body.x;for(let i=0;i<200;i++)step(s,{p1:{right:true}});
 assert.equal(b.body.x,bx);assert.equal(a.body.x-b.body.x,TETHER);assert.equal(s.room,0);
 for(let i=0;i<200&&s.room===0;i++)step(s,{p1:{right:true},p2:{right:true}});
 assert.equal(s.room,1);assert.equal(s.cleared,1);assert.equal(s.heroes.length,2);
});
test('interrupted revive resets, only one revive per arena; gate restores a downed partner',()=>{
 const s=newRun(0,'coop'),[a,b]=s.heroes,room=STAGES[0].rooms[0];
 s.foes.forEach(e=>e.hp=0);pose(b,a.body.x,a.body.y+15);b.hp=0;
 for(let i=0;i<REVIVE-1;i++)step(s,{p1:{revive:true}});
 assert.equal(b.hp,0);assert.equal(a.reviveProgress,REVIVE-1);
 step(s);assert.equal(a.reviveProgress,0);
 for(let i=0;i<REVIVE;i++)step(s,{p1:{revive:true}});
 assert.equal(b.hp,5);assert.equal(s.revives,1);assert.ok(b.inv>0);
 b.hp=0;for(let i=0;i<REVIVE+3;i++)step(s,{p1:{revive:true}});assert.equal(b.hp,0);assert.equal(s.revives,1);
 pose(a,room.altar.x,room.altar.y);step(s);assert.equal(s.seals,1);
 while(s.room===0)step(s,{p1:{right:true}});
 assert.equal(b.hp,5);assert.equal(s.revives,2);assert.equal(s.reviveUsed,false);
});
test('actual co-op input can lose a companion, clear the arena and revive them',()=>{
 const s=newRun(0,'coop'),[a,b]=s.heroes;
 while(b.body.x<240)step(s,{p2:{right:true}});
 while(b.hp&&s.phase==='playing'&&s.tick<4000)step(s);
 assert.equal(b.hp,0);assert.equal(a.hp,MAX_HP);assert.equal(s.phase,'playing');
 while(s.foes.some(f=>f.hp)&&s.phase==='playing'&&s.tick<6000){
  const e=s.foes.filter(f=>f.hp).sort((a,b)=>a.x-b.x)[0],dx=e.x-a.body.x,dy=e.y-a.body.y;
  step(s,{p1:{right:dx>40,left:dx<-40,down:dy>10,up:dy<-10,heavy:Math.abs(dx)<70}});
 }
 assert.equal(s.defeated,2);
 while((Math.abs(a.body.x-b.body.x)>8||Math.abs(a.body.y-b.body.y)>8)&&s.tick<6500){
  const dx=b.body.x-a.body.x,dy=b.body.y-a.body.y;
  step(s,{p1:{right:dx>8,left:dx<-8,up:dy<-8,down:dy>8}});
 }
 for(let i=0;i<REVIVE;i++)step(s,{p1:{revive:true}});
 assert.equal(s.revives,1);assert.equal(b.hp,5);assert.equal(s.phase,'playing');
 const lost=newRun(0,'coop');
 while(lost.heroes[0].body.x<240)step(lost,{p1:{right:true},p2:{right:true}});
 while(lost.phase==='playing'&&lost.tick<5000)step(lost);
 assert.equal(lost.phase,'lost');assert.ok(lost.heroes.every(p=>p.hp===0));
});
test('spring restores bounded party resources once; sealed gate cannot be forced',()=>{
 const s=atRoom(0,1,'coop'),room=STAGES[0].rooms[1],[a,b]=s.heroes;
 assert.ok(room.spring);a.hp=MAX_HP-1;a.runes=MAX_RUNES-1;b.hp=6;b.runes=0;
 pose(a,room.spring.x,room.spring.y);pose(b,room.spring.x,room.spring.y);
 step(s);assert.equal(a.hp,MAX_HP);assert.equal(a.runes,MAX_RUNES);assert.equal(b.hp,8);assert.equal(b.runes,2);
 assert.equal(s.springs,1);step(s);assert.equal(b.hp,8);assert.equal(s.springs,1);
});
test('invalid modes/stages/actions reject atomically, all-down and tick limit freeze the terminal run',()=>{
 for(const id of [-1,10,1.5,'1',NaN,null])assert.throws(()=>newRun(id),RangeError);
 assert.throws(()=>newRun(0,'network'),RangeError);
 const s=newRun(),before=structuredClone(s);
 for(const input of [null,[],{x:1},{p1:{right:1}},{p1:{warp:true}},{p1:null},{p2:{left:true}}])assert.throws(()=>step(s,input));
 assert.deepEqual(s,before);
 // Real input-only loss: walk into range, then let enemies attack.
 while(s.heroes[0].body.x<240)step(s,{p1:{right:true}});
 while(s.phase==='playing'&&s.tick<5000)step(s);
 assert.equal(s.phase,'lost');assert.equal(s.heroes[0].hp,0);
 const dead=structuredClone(s);step(s,{p1:{heavy:true}});assert.deepEqual(s,dead);
 const timed=newRun();timed.tick=LIMIT-1;step(timed);assert.equal(timed.phase,'lost');
 assert.deepEqual(newRun(),newRun(0,'solo'));
});
