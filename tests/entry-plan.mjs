// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,step} from '../tacticalresponse/src/game.js';
import {MISSIONS} from '../tacticalresponse/src/missions.js';

// Read the stage directions on paper. Compile all holds before starting
// the first scene. No feedback, simulation mutations or time extensions.
function plan(stage){
  const m=MISSIONS[stage];
  let {x,z}=m.start,heading=0,tone=0;
  const holds=[];
  const hold=(cmd,ticks,label='')=>holds.push({cmd,ticks,label});
  function face(d){
    const delta=(d+4-heading)%4;
    if(delta)hold({turn:delta===3?-1:1},delta===2?30:15);
    heading=d;
  }
  function walk(p){
    const dx=p.x-x,dz=p.z-z;
    assert.ok(!dx||!dz);
    if(dx||dz){
      const turn=dx>0?1:dx<0?3:dz<0?2:0;
      const side=(turn+4-heading)%4;
      hold([{drive:1},{strafe:1},{drive:-1},{strafe:-1}][side],5*Math.abs(dx+dz));
    }
    x=p.x;z=p.z;
  }
  for(const r of m.rooms){
    hold({pip:true,lune:true},5);
    walk(r);walk(r.seal);
    hold({},r.id?30:20,'marks');
    const actors=m.cast.filter(a=>a.room===r.id);
    const order=a=>a.x>x?1:a.x<x?3:a.z>z?0:2;
    // Start facing the first puppet ahead, then circle the seal.
    const cost=a=>(order(a)+4-heading)%4;
    actors.sort((a,b)=>cost(a)-cost(b));
    for(const a of actors){
      face(order(a));
      const notes={imp:1,whirl:2,duet:2,maestro:3}[a.kind];
      for(let i=0;i<notes;i++){
        const next=a.kind==='whirl'?a.tone:(a.tone+i)%2;
        if(next!==tone){hold({swap:true},5);tone=next;}
        hold({fire:true},5);
      }
    }
    hold({},20,'film');walk(r);
  }
  walk(m.exit);
  return holds;
}

export function playRoute(stage){
  const chart=plan(stage),inputs=[],holds=[],s=createGame(stage);
  let films=0;
  for(const {cmd,ticks,label} of chart){
    holds.push({cmd,ticks});
    for(let i=0;i<ticks&&s.phase==='playing';i++){
      const sample=i?{...cmd,pip:false,lune:false,swap:false}:cmd;
      step(s,sample);inputs.push(sample);
    }
    if(s.phase==='won')break;
    const detail=[stage,s.tick,s.phase,s.hp,s.films,s.x,s.z,s.orders,s.tone,s.misses,s.note,
      s.crew.map(c=>[c.x,c.z,c.path.length]),s.cast.filter(a=>a.room===s.films).map(a=>a.kind+a.tone+a.hp)].join(' ');
    assert.equal(s.phase,'playing',detail);
    assert.equal(s.misses,0,detail);
    if(label==='marks')assert.ok(s.crew.every(d=>d.posted),detail);
    if(label==='film')assert.equal(s.films,++films,detail);
  }
  assert.equal(s.phase,'won',[stage,s.tick,s.x,s.z,s.note].join(' '));
  return {s,inputs,holds};
}
