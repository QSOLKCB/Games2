// SPDX-License-Identifier: Apache-2.0
import {gates, target, visible} from '../star-rail/src/game.js';

// Only the projected sight and the two flight buttons are operated.
// No shots, hits or progression changes come from the pilot itself.
export function pilot(s, right=false) {
  if (s.fork) return {...gates[Number(right)],fire:true,guard:false};
  const craft=s.ships.filter(e=>visible(e)&&!e.lock).sort((a,b)=>
    Number(b.kind==='pod')-Number(a.kind==='pod') || a.fire-a.age-(b.fire-b.age))[0];
  const guard=s.incoming.some(b=>b.left<=13) && !s.wait;
  if (!craft || s.energy<130 || s.vent) return {x:s.aim.x,y:s.aim.y,fire:false,guard};
  const {x,y}=target(craft);
  return {x,y,fire:true,guard};
}
