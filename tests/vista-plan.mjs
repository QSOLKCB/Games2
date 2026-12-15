// SPDX-License-Identifier: Apache-2.0
import {TRACKS} from '../need4speed2/src/tracks.js';
import {cornerSpeed} from '../need4speed2/src/game.js';

// Follow the circuit with digital keys and a short braking lookahead.
export function drive(s){
  const t=TRACKS[s.stage],p=s.cars[0];
  const near=t.bend(p.distance+10),far=t.bend(p.distance+37);
  const safe=cornerSpeed(s.stage,p.id,Math.abs(far)>Math.abs(near)?far:near);
  const target=1.1;
  const force=near*p.speed*p.speed*.07;
  const error=(target-p.offset-p.lateralSpeed*.18)*.39+force/12;
  const brake=p.speed>safe+6;
  return {steer:Math.abs(error)>.26?Math.sign(error):0,throttle:!brake,brake};
}
