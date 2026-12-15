import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,firstCover,LIMIT} from '../urban-vigilante/src/world.js';
function route(s){
 const room=STAGES[s.stage].rooms[s.room],p=s.body;
 const e=s.foes.filter(e=>e.hp).sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)-Math.abs(b.x-p.x)-Math.abs(b.y-p.y))[0];
 if(!e){if(s.rescued)return {right:true};const t=room.rescue;return {right:t.x-p.x>10,left:t.x-p.x< -10,up:t.y-p.y< -7,down:t.y-p.y>7,rescue:true};}
 const dx=e.x-p.x,dy=e.y-p.y,d=Math.abs(dx),lane=Math.abs(dy),facing=(dx>=0?1:-1)===s.face;
 const danger=s.foes.some(f=>f.hp&&f.windup>0&&f.windup<=4&&Math.abs(f.x-p.x)<=f.range&&Math.abs(f.y-p.y)<=18);
 const rangedDanger=s.foes.some(f=>f.hp&&['B','C'].includes(f.type)&&f.windup>0&&f.windup<=4&&Math.abs(f.y-p.y)<=18&&Math.abs(f.x-p.x)<=f.range);
 const usePulse=s.charge>0&&d<=190&&lane<=18&&facing,guard=danger&&!rangedDanger&&!usePulse;
 return {right:!guard&&(dx>45||(!facing&&dx>=0)),left:!guard&&(dx< -45||(!facing&&dx<0)),up:!guard&&dy< -8,down:!guard&&(dy>8||rangedDanger),strike:!guard&&d<=56&&lane<=18,pulse:!guard&&usePulse,guard,dodge:rangedDanger&&!usePulse};
}
test('all ten missions clear from inputs only and replay exactly',()=>{for(let i=0;i<STAGES.length;i++){const a=newRun(i),b=newRun(i);while(a.phase==='playing'&&a.tick<LIMIT){const input=route(a);step(a,input);step(b,input);}assert.equal(a.phase,'won',STAGES[i].name);assert.deepEqual(a,b);assert.equal(a.cleared,STAGES[i].rooms.length);assert.equal(a.rescues,STAGES[i].rooms.filter(r=>r.rescue).length);assert.equal(a.defeated,STAGES[i].rooms.reduce((n,r)=>n+r.pattern.length,0));const frozen=structuredClone(a);step(a,{right:true});assert.deepEqual(a,frozen);}});
test('input and stage rejection before mutation',()=>{for(const i of [-1,10,1.2,'0',null,NaN])assert.throws(()=>newRun(i),RangeError);const s=newRun(),a=structuredClone(s);assert.throws(()=>step(s,{pulse:1}),TypeError);assert.deepEqual(s,a);});
test('shelter requires all foes defeated and proximity; rescue settles once',()=>{const s=newRun(),r=STAGES[0].rooms[0];s.body={...s.body,x:r.rescue.x,y:r.rescue.y};step(s,{rescue:true});assert.equal(s.rescues,0);s.foes=[];step(s,{rescue:true});assert.equal(s.rescues,1);const score=s.score;step(s,{rescue:true});assert.equal(s.score,score);assert.equal(s.rescues,1);});
test('cover chooses nearest live obstruction and pulse spends one charge',()=>{const s=newRun();s.cover=[{x:60,y:266,hp:2},{x:80,y:266,hp:2}];assert.equal(firstCover(s.cover,36,266,200).x,60);assert.equal(firstCover(s.cover,200,266,36).x,80);const charge=s.charge;step(s,{pulse:true});assert.equal(s.charge,charge-1);assert.equal(s.cover[0].hp,1);assert.equal(s.shots,1);});
test('gate stays closed without rescue even after combat',()=>{const s=newRun(),r=STAGES[0].rooms[0];s.foes=[];for(let i=0;i<500;i++)step(s,{right:true});assert.equal(s.room,0);assert.equal(s.body.x,r.gate);assert.equal(s.rescues,0);});
test('supplies settle once and cap resources',()=>{const s=newRun(),r=STAGES[0].rooms[0];s.body={...s.body,...r.supply};s.charge=11;s.hp=12;step(s,{});assert.equal(s.charge,12);assert.equal(s.hp,12);s.charge=4;step(s,{});assert.equal(s.charge,4);});
test('terminal loss freezes state',()=>{const s=newRun();s.hp=1;const e=s.foes[0];e.x=s.body.x+20;e.y=s.body.y;e.windup=1;e.face=-1;step(s,{});assert.equal(s.phase,'lost');const frozen=structuredClone(s);step(s,{pulse:true});assert.deepEqual(s,frozen);});
test('empty pulse does not spend or attack, and held dodge cannot repeat',()=>{const s=newRun();s.charge=0;step(s,{pulse:true});assert.equal(s.shots,0);assert.equal(s.attackAge,0);for(let i=0;i<90;i++)step(s,{dodge:true});assert.equal(s.dodge,0);assert.equal(s.dodgeCooldown,0);});
