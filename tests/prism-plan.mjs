// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,step} from '../cyber-fps/src/game.js';
import {MISSIONS} from '../cyber-fps/src/missions.js';

// Authored routes on the architect's grid. X and Z are waypoints on the
// paper plan, never simulation state writes. Clock samples are held for
// multiples of 250 ms, exactly as in the packaged input runs.
const routes=[
  'z3 p shift z7 x9 z9 p z13',
  'x3 z4 p z7 shift lure x11 z5 p z9 x7 shift z13 p z15 x3',
  'shift z9 p slow z12 shift z15 x7 p x11 shift R R z8 p z1',
  'shift x3 z4 p x6 shift x13 p lure shift z12 p x10 shift x3 p z15 x8',
  'z4 p shift z6 x13 p z7 x3 shift slow z11 p shift z14 x14 z15 p z17',
  'shift z5 p z10 shift x3 p x7 shift x13 p shift z13 x8 slow z15 hold z18',
  'z6 p shift z12 x5 z15 p x9 shift R R z9 p z15 x14 shift p z12 shift x15 z5 p z1',
  'shift z4 x15 p x9 shift x3 z5 p slow z9 x6 z11 x15 shift z12 p z11 shift x9 p x3 z12 shift slow z16 hold x2 z19',
  'x3 z6 p shift z16 p z18 shift x10 p shift x17 z15 p R R z10 shift z4 p shift x10 p z10',
  'shift x4 z5 p x10 shift x16 p x10 shift slow z10 hold z11 x7 z13 shift x3 z15 p z13 x10 shift x17 z15 p lure x19 z14 x17 z13 x10 shift slow z18 hold z21',
];

function plan(stage){
  const {start}=MISSIONS[stage];
  let x=start.x/2.5,z=start.z/2.5,dir=0;
  const result=[];
  for(const order of routes[stage].split(' ')){
    const cmd={fire:true};
    let ticks=5;
    if(order==='p'||order==='hold')ticks=order==='p'?20:65;
    else if(order==='R'||order==='L'){
      cmd.turn=order==='R'?1:-1;
      dir=(dir+cmd.turn+4)%4;ticks=15;
    }else if(['shift','lure','slow'].includes(order))cmd[order]=true;
    else{
      const n=Number(order.slice(1)),dx=order[0]==='x'?n-x:0,dz=order[0]==='z'?n-z:0;
      if(!dx&&!dz)continue;
      const side=(dx>0?1:dx<0?3:dz<0?2:0)+4-dir;
      const [axis,v]=[['drive',1],['strafe',1],['drive',-1],['strafe',-1]][side%4];
      cmd[axis]=v;ticks=10*Math.abs(dx+dz);
      x+=dx;z+=dz;
    }
    result.push({order,cmd,ticks,x,z});
  }
  return result;
}
export function playRoute(stage){
  const inputs=[],holds=[],s=createGame(stage);
  for(const {order,cmd,ticks,x,z} of plan(stage)){
    holds.push({cmd,ticks});
    for(let i=0;i<ticks&&s.phase==='playing';i++){
      const sample=i?{...cmd,shift:false,lure:false,slow:false}:cmd;
      step(s,sample);inputs.push(sample);
    }
    if(s.phase==='won')break;
    const label=[stage,order,s.phase,s.tick,s.x/2.5,s.z/2.5,s.channel,s.hp,s.collected,s.kills,s.note].join(' ');
    assert.equal(s.phase,'playing',label);
    assert.ok(Math.hypot(s.x-x*2.5,s.z-z*2.5)<.01,label);
    if(order==='p'||order==='hold')assert.ok(!s.nodes.some(n=>n.x===x*2.5&&n.z===z*2.5),label);
  }
  assert.equal(s.phase,'won',[stage,s.tick,s.hp,s.collected,s.kills,s.channel,s.enemies.map(e=>e.kind)].join(' '));
  return {s,inputs,holds};
}
