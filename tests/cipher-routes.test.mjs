// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {CASES,SITES} from '../future-detective/src/cases.js';
import {createGame,cost,step,audit,fieldOrders} from '../future-detective/src/game.js';
import {center,hit} from '../future-detective/src/render.js';
import {plan} from './cipher-plan.mjs';

// Independent itinerary calculation. Compute every pairwise fare first,
// then evaluate all orders of station searches. The local tip can always
// be checked immediately after searching that station for one extra hour.
function prices(m) {
  const d=SITES.map((_,i)=>SITES.map((_,j)=>i===j?0:Infinity));
  for(const [a,b,n] of m.edges){
    assert.ok(a<b&&b<6&&a>=0);
    assert.ok([1,2,3].includes(n));
    assert.equal(d[a][b],Infinity);
    d[a][b]=d[b][a]=n;
  }
  for(const i of d.keys())for(const j of d.keys())
    assert.equal(cost(m,i,j),Number.isFinite(d[i][j])?d[i][j]:0);
  for(const k of d.keys())for(const i of d.keys())for(const j of d.keys())
    d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
  assert.ok(d.flat().every(Number.isFinite));
  return d;
}
function minimum(m,d,at,remaining) {
  if(!remaining.length)return 1;
  let best=Infinity;
  for(const c of remaining){
    if(remaining.some(r=>r.id===c.requires))continue;
    const rest=remaining.filter(other=>other!==c);
    best=Math.min(best,d[at][c.id]+1+minimum(m,d,c.id,rest));
  }
  return best;
}

test('Cipher Atlas draws six disjoint station targets and ten distinct networks',()=>{
  assert.equal(CASES.length,10);
  assert.equal(SITES.length,6);
  assert.equal(new Set(CASES.map(m=>JSON.stringify(m.edges))).size,10);
  for(let id=0;id<6;id++){
    const {x,y}=center(id);
    for(const dx of [-105,0,105])for(const dy of [-90,0,80])
      assert.equal(hit(x+dx,y+dy),id);
  }
  for(const [x,y] of [[0,0],[960,540],[146,270],[313,133],[647,403],[-200,32]])
    assert.equal(hit(x,y),-1);
});

for(const [stage,m] of CASES.entries())test('Cipher Atlas fare and replay · '+m.name,()=>{
  const fares=prices(m);
  const best=minimum(m,fares,m.start,m.cards);
  const s=createGame(stage),copy=createGame(stage);
  assert.ok(best<m.limit);
  let spent=0;
  for(const c of plan(stage)){
    if(c.type==='go'){
      const edge=m.edges.find(([a,b])=>a===s.at&&b===c.to||b===s.at&&a===c.to);
      assert.ok(edge);
      spent+=edge[2];
    }else if(c.type!=='file')spent++;
    if(c.type!=='file')assert.ok(fieldOrders(s).some(x=>x.type===c.type&&x.to===c.to));
    assert.ok(step(s,c));
    assert.ok(step(copy,JSON.parse(JSON.stringify(c))));
    assert.deepEqual(copy,s);
    assert.equal(s.time,m.limit-spent);
    assert.ok(audit(s));
  }
  assert.equal(s.phase,'won');
  assert.equal(s.time,m.limit-best);
  assert.equal(s.tick,plan(stage).length);
  assert.equal(s.checked,true);
  assert.equal(s.found.length,m.cards.length);
  assert.deepEqual(fieldOrders(s),[]);
});
