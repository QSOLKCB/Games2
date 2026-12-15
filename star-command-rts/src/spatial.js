// SPDX-License-Identifier: Apache-2.0
import {NavigationGrid,findPath,formationSlots,FlowFieldSearch} from '../vendor/vanillajs/modules/navigation/index.js';
import {MAPS,WIDTH,HEIGHT,SIZE,cell,col,row,xy,pad,valid,d2} from './maps.js';
import {DATA} from './rules.js';

// Caches are derived from immutable terrain and the accepted structure revision.
// No private grid, memo or pending search is part of the replay state.
const grids=new WeakMap(), terrain=new WeakMap();
const air=new NavigationGrid({width:WIDTH,height:HEIGHT});
export function gridFor(s) {
  let cache=grids.get(s);
  if (!cache || s.revision!==cache.revision) {
    const blocked=[...MAPS[s.stage].walls,...s.buildings.flatMap(b=>pad(b.cell))];
    const grid=new NavigationGrid({width:WIDTH,height:HEIGHT,blocked:blocked.map(xy)});
    cache={revision:s.revision,grid,solid:new Set(blocked),paths:new Map()};
    grids.set(s,cache);
  }
  return cache;
}
export function open(s,i) { return valid(i) && !gridFor(s).solid.has(i); }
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
  if (!open(s,anchor) || !Number.isInteger(n) || n<1 || n>256) return null;
  const search=formationSlots(gridFor(s).grid,xy(anchor),n,{exclude:exclude.map(xy),maxExpanded:SIZE});
  return search.status==='found' ? search.slots.map(p=>cell(...p)) : null;
}
export function route(s,from,to,flying=false) {
  if (!valid(from)||!valid(to)) return null;
  const {grid,paths}=gridFor(s);
  const key=((flying?SIZE:0)+from)*SIZE+to;
  if (paths.has(key)) return paths.get(key).slice();
  const result=findPath(flying?air:grid,xy(from),xy(to),{maxExpanded:SIZE});
  if (result.status!=='found') return null;
  const path=result.path.slice(1).map(p=>cell(...p));
  if (paths.size>=256) paths.clear();
  paths.set(key,path);
  return path.slice();
}

export function placement(s,side,at) {
  if (!valid(at) || col(at)>=WIDTH-1 || row(at)>=HEIGHT-1) return false;
  const footprint=pad(at), map=MAPS[s.stage], f=s.sides[side];
  if (!f || !s.buildings.some(b=>b.side===side && !b.build && d2(b.cell,at)<=36)) return false;
  if (footprint.some(i=>!open(s,i)||!f.visible[i]||map.ore.includes(i)||map.beacons.includes(i))) return false;
  if (s.units.some(u=>footprint.includes(u.cell)||footprint.includes(u.next))) return false;

  // Protect every traversable cell. Even a narrow pocket can contain a rally
  // point, a mobile unit, a crystal seam or a future deployment destination.
  const {grid,solid}=gridFor(s);
  const trial=grid.withBlocked(footprint.map(xy));
  const flood=new FlowFieldSearch(trial,[xy(map.beacons[0])]);
  if (flood.step(SIZE).status!=='ready' || flood.expanded!==SIZE-solid.size-4) return false;
  return [...s.buildings.map(b=>b.cell),at].every(location=>
    rim(location).some(i=>trial.walkable(xy(i))));
}
export function rim(at) {
  const cells=[];
  for(let dy=-1;dy<=2;dy++) for(let dx=-1;dx<=2;dx++) {
    const x=col(at)+dx,y=row(at)+dy;
    if (x<0||x>=WIDTH||y<0||y>=HEIGHT) continue;
    if ((dy===0||dy===1)!==(dx===0||dx===1)) cells.push(cell(x,y));
  }
  return cells;
}
export function dock(s,b,from) {
  return rim(b.cell).filter(i=>open(s,i)).sort((a,c)=>d2(from,a)-d2(from,c)||a-c)[0];
}

function visibility(map) {
  if (!terrain.has(map)) terrain.set(map,{walls:new Set(map.walls),disks:new Map()});
  return terrain.get(map);
}
// Sample along the dominant axis. Block an exact corner crossing between
// touching ridges. Both directions of a sight line visit the same cells.
export function clearRay(map,a,b) {
  if (!valid(a)||!valid(b)) return false;
  const {walls}=visibility(map);
  const x=col(a), y=row(a), dx=col(b)-x, dy=row(b)-y;
  const length=Math.max(Math.abs(dx),Math.abs(dy));
  let px=x,py=y;
  for(let n=1;n<=length;n++) {
    const nx=Math.round((x*length+n*dx)/length), ny=Math.round((y*length+n*dy)/length);
    if (nx!==px && ny!==py && walls.has(cell(px,ny)) && walls.has(cell(nx,py))) return false;
    if (n<length && walls.has(cell(nx,ny))) return false;
    px=nx;py=ny;
  }
  return true;
}
function disk(map,at,radius,flying) {
  const {disks}=visibility(map);
  const key=at+SIZE*(radius+(flying?16:0));
  if (disks.has(key)) return disks.get(key);
  const out=[];
  for (let y=Math.max(0,row(at)-radius); y<=Math.min(HEIGHT-1,row(at)+radius); y++) {
    for (let x=Math.max(0,col(at)-radius); x<=Math.min(WIDTH-1,col(at)+radius); x++) {
      const i=cell(x,y);
      if (d2(at,i)<=radius*radius && (flying || clearRay(map,at,i))) out.push(i);
    }
  }
  if (disks.size>=2048) disks.clear();
  disks.set(key,out);
  return out;
}
export function sight(s) {
  const map=MAPS[s.stage];
  for(const f of s.sides) f.visible.fill(0);
  function illuminate(side,at,radius,airborne=false) {
    const f=s.sides[side];
    for(const i of disk(map,at,radius,airborne)) f.visible[i]=f.explored[i]=1;
  }
  for(const u of s.units) {
    const f=s.sides[u.side];
    illuminate(u.side,u.cell,DATA[u.kind].sight+Number(f.doctrine==='lumen')+Number(f.tier>=1),u.kind==='kite');
  }
  for(const b of s.buildings) illuminate(b.side,b.cell,b.build?2:DATA[b.kind].sight);
  for(const p of s.beacons) if(p.owner>=0) illuminate(p.owner,p.cell,5);
}
export function visibleTo(s,side,e) {
  const seen=s.sides[side].visible;
  return e.side===side || !!seen[e.cell] || (!!e.queue && pad(e.cell).some(i=>seen[i]));
}
