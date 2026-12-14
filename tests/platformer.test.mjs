import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,sweep,U,W,LIMIT} from '../platformer/src/world.js';
function route(s){
 const l=STAGES[s.stage],p=s.player,x=p.x/U,edge=x+W/U;
 const missing=s.coils.indexOf(false),target=missing<0?l.width-22:l.coils[missing].x/U,delta=target-x;
 const right=delta>5,left=delta< -5;
 const gap=l.gaps.some(([lo,hi])=>right?lo-edge>=-3&&lo-edge<42:left?x-hi>=-3&&x-hi<42:false);
 const enemy=s.enemies.some(e=>e.alive&&(right?e.x/U-edge>=-3&&e.x/U-edge<44:left?x-(e.x+e.w)/U>=-3&&x-(e.x+e.w)/U<44:false));
 return {right,left,jump:p.grounded?(!p.held&&(gap||enemy)):p.held};
}
test('all ten routes clear from input only and replay exactly',()=>{for(let i=0;i<10;i++){const a=newRun(i),b=newRun(i);while(a.phase==='playing'&&a.tick<LIMIT){const input=route(a);step(a,input);step(b,input);}assert.equal(a.phase,'won',STAGES[i].name);assert.deepEqual(a,b);assert.ok(a.checkpoint);assert.ok(a.coils.every(Boolean));const frozen=structuredClone(a);step(a,{right:true});assert.deepEqual(a,frozen);}});
test('invalid stage/input and thin-wall sweep',()=>{for(const n of [-1,10,1.5,'0',NaN,null])assert.throws(()=>newRun(n),RangeError);const s=newRun(),before=structuredClone(s);assert.throws(()=>step(s,{right:1}),TypeError);assert.deepEqual(s,before);assert.equal(sweep({x:0,y:0,w:10,h:10},100,'x',[{x:30,y:0,w:1,h:10}]),20);});
test('hold does not auto-repeat; release shortens jump',()=>{const a=newRun(),b=newRun();let ay=a.player.y,by=b.player.y;for(let i=0;i<180;i++){step(a,{jump:true});step(b,{jump:i<5});ay=Math.min(ay,a.player.y);by=Math.min(by,b.player.y);}assert.equal(a.jumps,1);assert.equal(b.jumps,1);assert.ok(ay<by);});
test('checkpoint preserves coils and fall consumes life',()=>{const s=newRun();while(!s.checkpoint&&s.phase==='playing')step(s,route(s));assert.ok(s.checkpoint&&s.coils[0]);const lives=s.lives;s.player.y=381*U;step(s);assert.equal(s.lives,lives-1);assert.equal(s.player.x,STAGES[0].checkpoint*U);assert.ok(s.coils[0]);});
