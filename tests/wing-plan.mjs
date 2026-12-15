// SPDX-License-Identifier: Apache-2.0
// One decision every six ticks (200 ms). Same telemetry and commands as
// a keyboard pilot. No access to obstacle or trajectory internals.
import {createGame,selected,screened,step} from '../wing-squadron/src/game.js';

export function choose(d,route=0){
  const fork=d.leg==='fork';
  return {track:true,boost:fork,next:fork?Number(d.target)!==20+route:!!d.screen,
    wing:d.wing==='Cover',flare:!d.flare&&d.bolts>=3,
    fire:!fork&&!!d.lock&&d.heat<=75};
}
export function playRoute(stage,route=0){
  const s=createGame(stage),inputs=[];
  let input={};
  while(s.phase==='playing'&&inputs.length<s.limit){
    if(s.tick%6===0){
      input=choose({leg:s.leg,target:s.target,screen:screened(s,selected(s)),wing:s.wing,
        flare:s.ship.flare,bolts:s.bolts.length,lock:s.lock,heat:s.ship.heat},route);
    }else if(input.next||input.wing||input.flare)input={...input,next:false,wing:false,flare:false};
    inputs.push(input);
    if(!step(s,input))throw new Error('Rejected pilot command');
  }
  return {s,inputs};
}
