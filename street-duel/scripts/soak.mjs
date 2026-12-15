// SPDX-License-Identifier: Apache-2.0
// Optional whole-roster deterministic stress run using public input masks only.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {COURTS,CREW,MAX,MAX_RINGS,PARTNERS,SESSION,LIMIT,TRACK,UNIT as U,WIDTH,kit} from '../src/league.js';
import {KEY as K,newDuel,pause,step} from '../src/duel.js';
import {pilot} from '../../tests/rival-driver.mjs';

const digest=createHash('sha256'),results={won:0,lost:0,draw:0};
const summary={ticks:0,pauses:0,peakRings:0,longest:0,maxChain:0};
const training={sessions:0,ticks:0,resets:0};
const actions=[K.palm,K.kick,K.cast,K.palm,0,K.kick,K.counter,K.burst,0];
const vertical=[K.up,0,K.down,0,0,0];
let seed=0xf21c4;
function rand(n) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return (seed>>>8)%n;
}
function keys(f) {
  const direction=rand(6);
  const go=f.face===1?K.right:K.left,back=f.face===1?K.left:K.right;
  return (direction?direction===1?back:go:0)|actions[rand(actions.length)]|vertical[rand(vertical.length)];
}
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
function check(s) {
  const [a,b]=s.players;
  assert.ok(s.fx.length<=16 && s.rings.length<=MAX_RINGS && int(s.freeze,0,7));
  assert.ok(Math.abs(a.y-b.y)>=48*U || Math.abs(a.x-b.x)>=28*U);
  for(const f of s.players) {
    if(!(int(f.x,TRACK.minX,TRACK.maxX)&&int(f.y,0,TRACK.maxY)&&int(f.vx,-65,65)&&
       int(f.vy,-92,98)&&int(f.meter,0,MAX)&&int(f.hp,0,kit(f).hp)&&int(f.chain,0,5)&&
       int(f.castWait,0,kit(f).recharge)&&Math.abs(f.face)===1)) {
      assert.fail(JSON.stringify({stage:s.stage,tick:s.tick,f}));
    }
    summary.maxChain=Math.max(summary.maxChain,f.chain);
  }
  summary.peakRings=Math.max(summary.peakRings,s.rings.length);
  for(const r of s.rings) {
    if(!(int(r.x,-24*U,(WIDTH+24)*U)&&int(r.y,r.radius,184*U)&&int(r.age,1,158)&&
       int(r.turns,0,2)&&int(r.vx,-84,84)&&int(r.vy,-84,84))) {
      assert.fail(JSON.stringify({stage:s.stage,tick:s.tick,r}));
    }
  }
}
for(const stage of COURTS.keys())for(const p1 of CREW.keys())for(const p2 of CREW.keys()) {
  const s=newDuel({stage,p1,p2,mode:'versus',seed:rand(400000)});
  let a=0,b=0;
  while(s.phase==='playing'&&s.tick<14000) {
    if(s.tick%5===0)a=keys(s.players[0]);
    if(s.tick%6===0)b=keys(s.players[1]);
    if(s.tick&&s.tick%733===0) {
      pause(s,true);
      const before=JSON.stringify(s);
      step(s,511,511);
      assert.equal(JSON.stringify(s),before);
      pause(s,false);summary.pauses++;
    }
    step(s,a,b);
    check(s);
    assert.ok(int(s.round,1,3)&&int(s.time,0,LIMIT));
    summary.ticks++;
  }
  assert.ok(Object.hasOwn(results,s.phase));
  assert.equal(Math.max(...s.score),2);
  results[s.phase]++;
  summary.longest=Math.max(summary.longest,s.tick);
  digest.update(JSON.stringify(s));
}
for(const stage of COURTS.keys())for(const drill of PARTNERS.keys()) {
  const p1=(stage+drill)%10,p2=(stage*3+drill*2)%10;
  const s=newDuel({stage,p1,p2,drill,mode:'practice'});
  let mask=0;
  while(s.phase==='playing'&&s.tick<SESSION) {
    if(s.tick%7===0)mask=pilot(s);
    step(s,mask);
    check(s);
    assert.equal(s.time,LIMIT);
  }
  assert.equal(s.phase,'drilled');
  assert.equal(s.tick,SESSION);
  training.sessions++;training.ticks+=s.tick;training.resets+=s.round-1;
  digest.update(JSON.stringify(s));
}
console.log(JSON.stringify({results,summary,training,sha256:digest.digest('hex')}));
