// SPDX-License-Identifier: Apache-2.0
// Reads present poses and visible ring paths. No seed, CPU queue, future state,
// time edits or fixture writes. The returned nine bits are normal player inputs.
import {KEY as K, free, low, move, phase} from '../street-duel/src/duel.js';
import {MAX, UNIT as U, kit} from '../street-duel/src/league.js';

export function pilot(s) {
  if (s.rest || s.freeze) return 0;
  const [a,b]=s.players, k=kit(a), other=move(b);
  const far=Math.abs(a.x-b.x)/U;
  const go=a.x<b.x?K.right:K.left;
  const back=go===K.right?K.left:K.right;
  if (a.action==='stun' && a.chain>=2 && a.meter>=60) return K.burst;
  if (a.link===1) return K.kick;
  if (a.link===2 && !a.castWait) return K.cast;
  if (!free(a)) return 0;
  for (const r of s.rings) {
    if (r.side===0 || (a.x-r.x)*r.vx<0) continue;
    const eta=(Math.abs(a.x-r.x)-r.radius-12*U)/Math.abs(r.vx)+r.wait;
    if (eta<6 && !a.y) return K.counter;
    if (eta<15 && !a.y && r.y-r.radius>35*U && !r.vy) return back|K.down;
    if (eta<13 && !a.y) return go|K.up;
  }
  if (a.y) {
    if (a.vy<0 && far<56 && a.y<58*U) return K.down|K.kick;
    if (far<49 && a.y<34*U) return K.palm;
    return go;
  }
  if (other && !b.connected && phase(b)!=='recover' && far<other.spec.reach/U+21) {
    const when=other.spec.windup-b.age;
    if (when>=1 && when<=5 && a.meter<60) return K.counter;
    if (when<6) return back|(other.level==='low'?K.down:0);
    if (far<k.moves.palm.spec.reach/U+11 && when>k.moves.palm.spec.windup) return K.palm;
  }
  if (b.y>14*U && far<48) return K.up|K.palm;
  if (a.meter===MAX && far>64) return K.burst;
  if (b.cover && far<58) return K.kick|(low(b)?go:K.down);
  if (far<k.moves.palm.spec.reach/U+11) return K.palm;
  if (far<k.moves.step.spec.reach/U+29) return go|K.palm;
  if (far<128 && b.action==='cast') return go|K.up;
  if (!a.castWait) return K.cast|(low(b)&&a.meter>=30?K.down:0);
  return go;
}

export function route(s, step, cadence=4, delay=0) {
  const tape=[];
  let mask=0;
  while (s.phase==='playing' && s.tick<14000) {
    if (s.tick>=delay && (s.tick-delay)%cadence===0) mask=pilot(s);
    tape.push(mask);
    step(s,mask);
  }
  return tape;
}
