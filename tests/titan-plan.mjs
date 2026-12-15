// SPDX-License-Identifier: Apache-2.0
import {createGame,inside,blocked,step} from '../mech-sim/src/game.js';

// One command per quarter second from ordinary cockpit telemetry.
export function choose(d){
  const linking=d.near&&!d.blocked;
  return {drive:d.near?0:1,nav:true,track:true,link:linking,
    pulse:!linking&&d.lock&&d.heat<78&&d.energy>=12,
    ward:d.bolts>0&&d.energy>24,
    vent:!d.vent&&d.heat>65&&d.energy>=25,
    sprint:!d.near&&!d.lock&&d.energy>65&&d.heat<50};
}
export function playRoute(stage,kit=0){
  const s=createGame(stage,kit),inputs=[];
  let cmd={};
  while(s.phase==='playing'&&s.tick<s.limit){
    if(s.tick%5===0){
      const {vent,energy,heat}=s.p;
      cmd=choose({near:inside(s),blocked:blocked(s),lock:s.lock,bolts:s.bolts.length,vent,energy,heat});
    }else if(cmd.vent)cmd={...cmd,vent:false};
    inputs.push(cmd);
    if(!step(s,cmd))throw Error('Rejected walk command');
  }
  return {s,inputs};
}
