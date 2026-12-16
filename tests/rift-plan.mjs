// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,step} from '../boomer/src/game.js';
import {MISSIONS} from '../boomer/src/missions.js';

// Compile a fixed racing line from the floor plan before the game starts.
// A hold is a multiple of 250 ms. Impulses happen only on the first tick.
function plan(stage,includeVaults){
  const m=MISSIONS[stage],holds=[];
  let heading=0,spell=0,time=0,ready=0;
  const hold=(cmd,ticks)=>{
    if(!ticks)return;
    if(cmd.swap&&holds.at(-1)?.cmd.swap)hold({},5);
    holds.push({cmd,ticks});time+=ticks;
  };
  function equip(next){
    while(spell!==next){hold({swap:true},5);spell=(spell+1)%3;}
  }
  function face(p,q){
    const d=q.x>p.x?1:q.x<p.x?3:q.z>p.z?0:2;
    const diff=(d+4-heading)%4;
    if(diff)hold({turn:diff===3?-1:1},diff===2?30:15);
    heading=d;
  }
  function run(cells,fire=false){
    if(cells>=4&&time>=ready){
      ready=time+40;hold({drive:1,dash:true,fire},5);cells-=4;
    }
    hold({drive:1,fire},cells*2.5);
  }
  for(const [i,r] of m.rooms.entries()){
    const guard=m.enemies.find(e=>e.x===r.x&&e.z===r.z);
    const before=i?m.rooms[i-1]:m.start;
    face(before,r);
    if(!i){
      hold({fire:true},25);run(4);
    }else {
      equip(0);run(6,true);
      equip(1);hold({fire:true},10);
      if(guard?.kind==='titan'){
        equip(2);hold({fire:true},15);
        equip(0);hold({fire:true},70);
      }
      run(6,true);
    }
    for(const p of includeVaults?m.items:[]){
      if(p.kind!=='relic'||Math.hypot(p.x-r.x,p.z-r.z)!==6)continue;
      face(r,p);equip(0);hold({fire:true},10);
      run(6);hold({drive:-1},15);
    }
  }
  face(m.rooms.at(-1),m.exit);run(4);
  return holds;
}

export function playRoute(stage,includeVaults=true){
  const holds=plan(stage,includeVaults),inputs=[],s=createGame(stage);
  for(const {cmd,ticks} of holds){
    for(let i=0;i<ticks&&s.phase==='playing';i++){
      const sample=i?{...cmd,swap:false,dash:false}:cmd;
      step(s,sample);inputs.push(sample);
    }
  }
  assert.equal(s.phase,'won',JSON.stringify({stage,tick:s.tick,x:s.x,z:s.z,hp:s.hp,keys:s.keys,
    secrets:s.secrets,kills:s.kills,enemies:s.enemies.map(e=>[e.id,e.kind,e.hp])}));
  if(includeVaults)assert.equal(s.secrets,2);
  else assert.equal(s.secrets,0);
  return {s,inputs,holds};
}
