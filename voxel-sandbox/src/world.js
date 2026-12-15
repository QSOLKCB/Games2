// SPDX-License-Identifier: Apache-2.0
import {seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {Heightfield} from '../vendor/vanillajs/modules/terrain/index.js';

export const index=(x,y,z)=>x+16*z+256*y;
export function point(i){
  return {x:i%16,y:i>>8,z:(i>>4)%16};
}
export const within=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
export function island(seed,biome){
  if(!within(seed,1,999999)||!within(biome,0,9))throw new RangeError('island');
  const rnd=seededRandom(seed);
  const heights=Array.from({length:36},()=>2+rnd()*(4+biome%4));
  const field=new Heightfield({cellsX:5,cellsZ:5,cellSize:3,heights});
  const cells=new Array(3072).fill(0);
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){
    const height=field.sample(x,z).height;
    const rim=Math.max(0,Math.hypot(x-7.5,z-7.5)-6);
    const top=Math.max(1,Math.round(height+1-rim));
    cells[index(x,0,z)]=1;
    for(let y=1;y<=top;y++){
      const ore=rnd();
      const stone=ore<.11?4:ore<.19?5:ore<.24?6:3;
      cells[index(x,y,z)]=y===top?(ore<.15?stone:2):y<top-1&&rnd()<.09?0:stone;
    }
  }
  // Prospecting terraces remain well away from the central construction sites.
  for(let z=4;z<=11;z++){
    const x=z%2?13:2;
    for(let y=1;y<=11;y++)cells[index(x,y,z)]=y<4?3:y===4?4+(z-4)%3:0;
  }
  return cells;
}

export function prepare(cells,m){
  for(const [x,y,z] of [m.core,...m.ends]){
    for(let h=1;h<y;h++)cells[index(x,h,z)]=3;
    for(let h=y+1;h<=11;h++)cells[index(x,h,z)]=0;
    cells[index(x,y,z)]=m.core[0]===x&&m.core[1]===y&&m.core[2]===z?11:12;
  }
  for(const {x,y,z,id,cover} of m.plan){
    cells[index(x,y,z)]=cover;
    if(id===7&&y>1&&!cells[index(x,y-1,z)])cells[index(x,y-1,z)]=3;
  }
}

// Each conducting voxel enters the queue at most once. Row boundaries,
// edges of a layer and opposite sides of the volume are never neighbours.
export function circuit(cells,core){
  const seen=new Uint8Array(3072),queue=[index(...core)];
  seen[queue[0]]=1;
  const visit=i=>{
    if(!seen[i]&&cells[i]>=7){seen[i]=1;queue.push(i);}
  };
  for(let j=0;j<queue.length;j++){
    const i=queue[j],{x,y,z}=point(i);
    if(x)visit(i-1);
    if(x<15)visit(i+1);
    if(z)visit(i-16);
    if(z<15)visit(i+16);
    if(y>1)visit(i-256);
    if(y<11)visit(i+256);
  }
  return queue;
}

// Canonical text with an accidental-corruption check. No authentication
// claim. Only creative geometry and camera controls cross this boundary.
function check(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return h>>>0;
}
function valid(w){
  return within(w.seed,1,999999)&&within(w.rotation,0,3)&&typeof w.full==='boolean'&&
    within(w.id,2,10)&&within(w.x,0,15)&&within(w.y,1,11)&&within(w.z,0,15)&&
    Array.isArray(w.cells)&&w.cells.length===3072&&
    Object.keys(w.cells).length===3072&&Object.keys(w.cells).every((key,i)=>{
      if(key!==String(i))return false;
      const v=Object.getOwnPropertyDescriptor(w.cells,key).value;
      return i<256?v===1:v===0||within(v,2,10);
    });
}
export function encode(s){
  if(s.free!==true||!valid(s))throw new RangeError('Only valid creative worlds can be saved');
  const {seed,x,y,z,id,rotation,full}=s;
  const data={forge:1,seed,x,y,z,id,rotation,full,map:s.cells.map(v=>v.toString(11)).join('')};
  return JSON.stringify({...data,check:check(JSON.stringify(data))});
}
export function unpack(raw){
  if(typeof raw!=='string'||raw.length>3600)throw new RangeError('World size');
  const {seed,x,y,z,id,rotation,full,map}=JSON.parse(raw);
  if(typeof map!=='string'||!/^[0-9a]{3072}$/.test(map))throw new RangeError('World cells');
  const world={free:true,seed,x,y,z,id,rotation,full,cells:[...map].map(v=>parseInt(v,11))};
  if(encode(world)!==raw)throw new RangeError('Damaged or unsupported world');
  return world;
}
