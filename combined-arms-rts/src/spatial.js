// SPDX-License-Identifier: Apache-2.0
import {NavigationGrid,formationSlots,FlowFieldSearch} from '../vendor/vanillajs/modules/navigation/index.js';
import {MAPS,WIDTH,HEIGHT,SIZE,cell,col,row,xy,pad,valid,d2,solid} from './maps.js';
import {DATA,BUILDINGS,own} from './rules.js';

const grids=new WeakMap(), views=new WeakMap();
const roads=t=>t==='road' || t==='bridge';
const neighbors=Array.from({length:SIZE},(_,i)=>
  [i-WIDTH,i-1,i+1,i+WIDTH].filter(j=>valid(j) && d2(i,j)===1));
export function movementCost(map,at) {
  const t=map.tiles[at];
  if (!valid(at) || solid(t)) return Infinity;
  return roads(t)?8:t==='mud'?24:t==='wood'||t==='ruin'?17:12;
}

// The snapshot and derived routes belong to this exact structure revision.
// A zero travel cost in the snapshot means an impassable cell.
function gridFor(s) {
  let cache=grids.get(s);
  if (!cache || cache.revision!==s.revision) {
    const map=MAPS[s.stage];
    const cost=Uint8Array.from(map.tiles,(t,i)=>solid(t)?0:movementCost(map,i));
    for (const b of s.buildings) for (const i of pad(b.cell)) cost[i]=0;
    const blocked=[];
    for (let i=0;i<SIZE;i++) if (!cost[i]) blocked.push(xy(i));
    const grid=new NavigationGrid({width:WIDTH,height:HEIGHT,blocked});
    cache={grid,cost,count:SIZE-blocked.length,revision:s.revision,paths:new Map()};
    grids.set(s,cache);
  }
  return cache;
}
export function open(s,i) { return valid(i) && !!gridFor(s).cost[i]; }
export function landing(s,i) {
  if (!valid(i)) return -1;
  if (open(s,i)) return i;
  for (let r=1;r<=3;r++) {
    for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++) {
      const x=col(i)+dx,y=row(i)+dy;
      if (Math.abs(dx)+Math.abs(dy)===r && x>=0 && x<WIDTH && y>=0 && y<HEIGHT && open(s,cell(x,y)))
        return cell(x,y);
    }
  }
  return -1;
}
export function slots(s,anchor,n,exclude=[]) {
  if (!open(s,anchor) || !Number.isInteger(n) || n<1 || n>256 || !Array.isArray(exclude) ||
      !exclude.every(valid)) return null;
  const search=formationSlots(gridFor(s).grid,xy(anchor),n,{exclude:exclude.map(xy),maxExpanded:SIZE});
  return search.status==='found' ? search.slots.map(p=>cell(...p)) : null;
}

// A* charges the destination tile of each edge. Even a bridge costs eight,
// so eight times Manhattan distance is consistent. Each cell settles once.
// For these 792-cell districts, scan a compact frontier with row-major ties.
export function route(s,from,to) {
  if (!open(s,from)||!open(s,to)) return null;
  if (from===to) return [];
  const {cost,paths}=gridFor(s), key=from*SIZE+to;
  if (paths.has(key)) return paths.get(key).slice();
  const prev=new Uint16Array(SIZE), distance=new Uint16Array(SIZE).fill(65535);
  const score=new Uint16Array(SIZE), frontier=[from], x=col(to), y=row(to);
  distance[from]=0;
  for (let expanded=0;frontier.length && expanded<SIZE;expanded++) {
    let best=0;
    for (let k=1;k<frontier.length;k++) {
      const a=frontier[k],b=frontier[best];
      if (score[a]<score[b] || (score[a]===score[b] && a<b)) best=k;
    }
    const at=frontier[best];
    frontier[best]=frontier[frontier.length-1];
    frontier.pop();
    if (at===to) {
      const path=[];
      for (let i=to;i!==from;i=prev[i]) path.push(i);
      path.reverse();
      if (paths.size>=256) paths.clear();
      paths.set(key,path);
      return path.slice();
    }
    for (const next of neighbors[at]) {
      const d=distance[at]+cost[next];
      if (!cost[next] || d>=distance[next]) continue;
      if (distance[next]===65535) frontier.push(next);
      distance[next]=d;
      prev[next]=at;
      score[next]=d+8*(Math.abs(col(next)-x)+Math.abs(row(next)-y));
    }
  }
  return null;
}

export function rim(at) {
  const footprint=pad(at);
  return footprint.flatMap(i=>neighbors[i]).filter(i=>!footprint.includes(i));
}
export function dock(s,b,from) {
  let best=-1, distance=Infinity;
  for (const i of rim(b.cell)) {
    if (!open(s,i)) continue;
    const d=d2(from,i);
    if (d<distance || (d===distance && i<best)) {best=i;distance=d;}
  }
  return best;
}
export function placement(s,side,kind,at) {
  if (!valid(at) || col(at)>=WIDTH-1 || row(at)>=HEIGHT-1 ||
      !Number.isInteger(side) || !s.sides[side] || !own(BUILDINGS,kind) || kind==='works') return false;
  const footprint=pad(at), map=MAPS[s.stage], f=s.sides[side];
  if (footprint.some(i=>!open(s,i)||!f.visible[i]||roads(map.tiles[i])||map.stops.includes(i))) return false;
  if (s.units.some(u=>footprint.includes(u.cell)||footprint.includes(u.next))) return false;
  if (kind==='drill' && !s.seams.some(v=>v.cell===at && v.left>0)) return false;
  for (const seam of map.seams) {
    if (kind==='drill' && at===seam) continue;
    if (pad(seam).some(i=>footprint.includes(i))) return false;
  }
  // Every remaining open tile must be connected to the first station.
  // Keep at least one contact cell on each old and new building too.
  const {grid,count}=gridFor(s);
  const trial=grid.withBlocked(footprint.map(xy));
  const flood=new FlowFieldSearch(trial,[xy(map.stops[0])]);
  if (flood.step(SIZE).status!=='ready' || flood.expanded!==count-4) return false;
  return [...s.buildings.map(b=>b.cell),at].every(site=>rim(site).some(i=>trial.walkable(xy(i))));
}

// The same interior samples are tested in both directions. A single tree
// belt allows sight, two wooded tiles or a ridge block it. Endpoints are
// observable and touching ridge corners cannot be seen through.
export function clearRay(map,a,b) {
  if (!valid(a)||!valid(b)) return false;
  const x=col(a), y=row(a), dx=col(b)-x, dy=row(b)-y;
  const length=Math.max(Math.abs(dx),Math.abs(dy));
  let px=x,py=y,wood=0;
  for (let n=1;n<=length;n++) {
    const nx=Math.round((x*length+n*dx)/length), ny=Math.round((y*length+n*dy)/length);
    if (nx!==px && ny!==py && map.tiles[cell(px,ny)]==='ridge' && map.tiles[cell(nx,py)]==='ridge') return false;
    const t=map.tiles[cell(nx,ny)];
    if (n<length && (t==='ridge' || (t==='wood' && ++wood>=2))) return false;
    px=nx;py=ny;
  }
  return true;
}
function disk(map,at,radius) {
  if (!views.has(map)) views.set(map,new Map());
  const disks=views.get(map), key=at+SIZE*radius;
  if (disks.has(key)) return disks.get(key);
  const out=[];
  for (let y=Math.max(0,row(at)-radius);y<=Math.min(HEIGHT-1,row(at)+radius);y++) {
    for (let x=Math.max(0,col(at)-radius);x<=Math.min(WIDTH-1,col(at)+radius);x++) {
      const i=cell(x,y);
      if (d2(at,i)<=radius*radius && clearRay(map,at,i)) out.push(i);
    }
  }
  if (disks.size>=2048) disks.clear();
  disks.set(key,out);
  return out;
}
export function sight(s) {
  const map=MAPS[s.stage];
  for (const f of s.sides) f.visible.fill(0);
  function illuminate(e,radius) {
    const f=s.sides[e.side];
    for (const i of disk(map,e.cell,radius)) f.visible[i]=f.explored[i]=1;
  }
  for (const u of s.units) illuminate(u,DATA[u.kind].sight);
  for (const b of s.buildings) illuminate(b,b.build || !b.powered?2:DATA[b.kind].sight);
}
export function visibleTo(s,side,e) {
  const seen=s.sides[side].visible;
  return e.side===side || !!seen[e.cell] || (!!e.queue && pad(e.cell).some(i=>seen[i]));
}
