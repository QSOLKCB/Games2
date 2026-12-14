import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,LIMIT} from '../shadow-raiders/src/world.js';
function route(s){
 const l=STAGES[s.stage],e=s.foes.filter(x=>x.hp).sort((a,b)=>Math.abs(a.x-s.body.x)+Math.abs(a.y-s.body.y)-Math.abs(b.x-s.body.x)-Math.abs(b.y-s.body.y))[0];
 if(!e)return {right:true};
 const dx=e.x-s.body.x,dy=e.y-s.body.y,dist=Math.abs(dx);
 const guard=s.foes.some(f=>f.hp&&f.windup>0&&f.windup<=3&&Math.abs(f.x-s.body.x)<=f.range+4&&Math.abs(f.y-s.body.y)<=22);
 return {right:!guard&&(dx>47||(s.face<0&&dx>=0)),left:!guard&&(dx< -47||(s.face>0&&dx<0)),up:!guard&&dy< -9,down:!guard&&dy>9,heavy:!guard&&dist<=76&&Math.abs(dy)<=22,guard};
}
test('ten raids clear from inputs only and replay exactly',()=>{for(let i=0;i<STAGES.length;i++){const a=newRun(i),b=newRun(i);while(a.phase==='playing'&&a.tick<LIMIT){const input=route(a);step(a,input);step(b,input);}assert.equal(a.phase,'won',STAGES[i].name);assert.deepEqual(a,b);assert.equal(a.cleared,STAGES[i].rooms.length);assert.equal(a.defeated,STAGES[i].rooms.reduce((n,r)=>n+r.pattern.length,0));const frozen=structuredClone(a);step(a,{right:true});assert.deepEqual(a,frozen);}});
test('invalid input and stage rejected before mutation',()=>{for(const i of [-1,10,1.2,'0',null,NaN])assert.throws(()=>newRun(i),RangeError);const s=newRun(),a=structuredClone(s);assert.throws(()=>step(s,{light:1}),TypeError);assert.deepEqual(s,a);});
test('combat gates block travel until all enemies defeated',()=>{const s=newRun();for(let i=0;i<500&&s.phase==='playing';i++)step(s,{right:true,guard:true});assert.ok(s.body.x<=STAGES[0].rooms[0].gate);assert.equal(s.room,0);assert.equal(s.defeated,0);});
test('dodge held does not retrigger and neutral movement stops',()=>{const s=newRun();for(let i=0;i<90;i++)step(s,{dodge:true});assert.equal(s.dodge,0);assert.equal(s.dodgeCooldown,0);const x=s.body.x;step(s,{});assert.equal(s.body.x,x);step(s,{dodge:true});assert.ok(s.dodgeCooldown>0);});
test('heavy kick breaks shield and timed guard prevents damage',()=>{const s=newRun();const e=s.foes[0];e.type='G';e.hp=4;e.x=s.body.x+30;e.y=s.body.y;e.wait=100;step(s,{light:true});assert.equal(e.hp,4);s.cooldown=0;step(s,{heavy:true});assert.equal(e.hp,1);e.stun=0;e.windup=1;e.face=-1;const hp=s.hp;step(s,{guard:true});assert.equal(s.hp,hp);assert.equal(e.stun,35);});
test('unprotected enemy hit can end the run; terminal state cannot change',()=>{
 const s=newRun(),e=s.foes[0];s.hp=1;e.x=s.body.x+24;e.y=s.body.y;e.windup=1;e.face=-1;step(s,{});
 assert.equal(s.phase,'lost');assert.equal(s.hp,0);const before=structuredClone(s);step(s,{heavy:true});assert.deepEqual(s,before);
});
test('optional relic is collected once and healing stays bounded',()=>{
 const s=newRun();const room=STAGES[0].rooms[1];s.room=1;s.foes=[];s.body={...s.body,x:room.cache.x,y:room.cache.y};s.hp=11;
 step(s,{});assert.equal(s.relics,1);assert.equal(s.hp,12);const score=s.score;step(s,{});assert.equal(s.relics,1);assert.equal(s.score,score);
});
