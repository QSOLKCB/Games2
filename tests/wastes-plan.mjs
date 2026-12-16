// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,step} from '../futureshock/src/game.js';

// Survey coordinates in tens of metres. These are controller holds,
// independent of the simulation. Capital axes boost, + holds Fire.
const routes=[
  'scan +z9 ring Z18',
  'X4 scan +z7 ring z10 X11 x19 scan +z12 ring Z20',
  'Z6 scan +z12 ring z17 L scan +x4 ring Z10 z3',
  'X17 x20 scan +z6 ring z11 scan +z16 ring L X12 scan +x6 ring z20 x10 z21 x12',
  'X5 scan +z9 ring z15 scan +z20 ring R X13 x16 scan +x21 ring z12 Z4 z3 x22',
  'scan +z8 ring z13 guard scan +z19 volley ring R x18 scan +x22 ring x25 z23',
  'X4 scan +z8 ring R scan +x14 volley ring x20 x23 L scan +z18 ring L scan +x12 ring x5 z21 Z25',
  'scan +z10 volley ring R X18 scan +x24 ring L z17 guard scan +z24 volley ring L X16 scan +x8 ring z17 z14 x15',
  'X4 scan +z7 ring z13 scan +z19 ring R scan +x15 ring z7 x26 L guard scan volley ring z14 scan +z21 volley ring z26 x20 x15',
  'scan +z8 volley ring R x16 scan +x23 ring L z13 guard scan +z18 volley ring L x15 scan +x6 volley ring R z22 scan +z26 ring R X14 x19 guard scan +x24 volley ring x15 z29',
];
function plan(stage){
  let x=10,z=2,dir=0;
  const result=[];
  for(const word of routes[stage].split(' ')){
    const fire=word.startsWith('+'),order=fire?word.slice(1):word;
    const cmd={fire};
    let ticks=5;
    if(order==='ring')ticks=45;
    else if(order==='volley'){ticks=110;cmd.fire=true;}
    else if(order==='R'||order==='L'){
      cmd.turn=order==='R'?1:-1;
      dir=(dir+cmd.turn+4)%4;ticks=15;
    }else if(['guard','scan'].includes(order))cmd[order]=true;
    else{
      const n=Number(order.slice(1)),dx=/^x/i.test(order)?n-x:0,dz=/^z/i.test(order)?n-z:0;
      if(!dx&&!dz)continue;
      const side=(dx>0?1:dx<0?3:dz<0?2:0)+4-dir;
      const [axis,v]=[['drive',1],['strafe',1],['drive',-1],['strafe',-1]][side%4];
      cmd[axis]=v;cmd.boost=/^[XZ]/.test(order);
      ticks=(cmd.boost?10:20)*Math.abs(dx+dz);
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
      const sample=i?{...cmd,scan:false,guard:false}:cmd;
      step(s,sample);inputs.push(sample);
    }
    if(s.phase==='won')break;
    const label=[stage,order,s.phase,s.tick,s.x/10,s.z/10,'hp',s.hp,'charge',s.energy,'online',s.restored,'scan',s.scan,s.note,
      s.enemies.filter(e=>e.site!==-1).map(e=>e.site+e.kind+e.hp)].join(' ');
    assert.equal(s.phase,'playing',label);
    assert.ok(Math.hypot(s.x-x*10,s.z-z*10)<.01,label);
    if(order==='ring')assert.ok(s.sites.some(a=>a.x===x*10&&a.z===z*10&&a.online),label);
  }
  assert.equal(s.phase,'won',[stage,s.tick,s.hp,s.restored,s.kills,s.enemies.map(e=>e.kind)].join(' '));
  return {s,inputs,holds};
}
