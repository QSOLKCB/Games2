// SPDX-License-Identifier: Apache-2.0
// Test pilot. Pick a steering direction every third of a second using
// the visible chart, drops and rivals. Never write simulation state.
import {ARENAS} from '../space-arena/src/arenas.js';
import {U, IDLE} from '../space-arena/src/game.js';

const pixel = p => ({x:p.x/U, y:p.y/U});
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);

// Shortest grid path, skipping ahead to the last visible waypoint.
function waypoint(a,from,to) {
  const free=(x,y)=>!a.rocks.some(r=>x>=r.x-18 && y>=r.y-18 && x<=r.x+r.w+18 && y<=r.y+r.h+18);
  function clear(t) {
    const n=Math.ceil(dist(from,t)/8);
    for(let i=2;i<n;i++) {
      if(!free(from.x+(t.x-from.x)*i/n,from.y+(t.y-from.y)*i/n)) return false;
    }
    return true;
  }
  if (dist(from,to)<72 || clear(to)) return to;
  const nodes=[{x:Math.round(from.x/20)*20,y:Math.round(from.y/20)*20}];
  const visited=new Set();
  let best=nodes[0];
  for (const p of nodes) {
    if (dist(p,to)<dist(best,to)) best=p;
    if (dist(best,to)<22) break;
    for (const [dx,dy] of [[20,0],[-20,0],[0,20],[0,-20]]) {
      const x=p.x+dx, y=p.y+dy, key=x+y*1000;
      if(x<20||y<20||x>940||y>520||visited.has(key)||!free(x,y)) continue;
      visited.add(key);
      nodes.push({x,y,prev:p});
    }
  }
  while(best.prev && best.prev.prev && !clear(best)) best=best.prev;
  return best;
}

export function pilot(s) {
  const a=ARENAS[s.stage], p=pixel(s.player);
  const nearest=list=>list.map(pixel).sort((u,v)=>dist(u,p)-dist(v,p))[0];
  const shard=nearest(s.pickups.filter(i=>i.kind==='shard'));
  const relay=a.relays[s.target];
  const rival=nearest(s.enemies);
  const guard=!s.player.cooldown && s.shots.some(q=>q.hostile && dist(pixel(q),p)<138);
  const input={...IDLE, fire:true, guard};
  if (relay && dist(p,relay)<52) return {...input,brake:true};
  let goal=relay || shard || rival;
  if(!goal || (!relay && !shard && dist(goal,p)<136)) {
    goal=[{x:120,y:78},{x:838,y:460},{x:824,y:74},{x:118,y:452}][Math.floor(s.tick/80)%4];
  }
  const w=waypoint(a,p,goal);
  const steer=(d,v)=>Math.abs(d-v*8/U)<11?0:Math.sign(d-v*8/U);
  input.x=steer(w.x-p.x,s.player.vx);
  input.y=steer(w.y-p.y,s.player.vy);
  return input;
}
