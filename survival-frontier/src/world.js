// SPDX-License-Identifier: Apache-2.0
import {seededRandom} from '../vendor/vanillajs/modules/math/index.js';
import {NavigationGrid,findPath} from '../vendor/vanillajs/modules/navigation/index.js';
import {MISSIONS,WIDTH,HEIGHT} from './missions.js';
export const index=(x,z)=>x+WIDTH*z;
export const inside=(x,z)=>x>=0&&x<WIDTH&&z>=0&&z<HEIGHT;
export const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const solid=c=>c==='water'||c==='rock';
export const vegetation=['tree','reed','fruit','herb'];
const biomes=['grass','mud','grass','snow','grass','mud','snow','grass','snow','snow'];

// Use the same watershed for the long expedition, with different glades,
// foraging sites and patrol origins for each seed.
export function landscape(stage,seed,free){
  const m=MISSIONS[stage],rng=seededRandom(seed);
  const land=biomes[stage],cells=[],floor=[];
  const channels=m.waters;
  function set(x,z,type){cells[index(x,z)]=type;}
  for(let z=0;z<HEIGHT;z++)for(let x=0;x<WIDTH;x++){
    const base=rng()<.55?'grass':land;
    floor.push(base);
    const r=rng();
    const item=r<.14?'tree':r<.24?'reed':r<.31?'fruit':r<.37?'herb':r<.41?'spring':base;
    cells.push(x===0||x===19||z===0||z===10?'water':r>.85?'rock':item);
  }
  // Each leg has a guaranteed trail through the crags, with a foraging
  // patch at its western end. Unmarked alternatives vary by island.
  let x=2,z=5;
  for(const [tx,tz] of m.trail){
    while(x<tx){
      x++;
      if(cells[index(x,z)]==='rock')set(x,z,floor[index(x,z)]);
    }
    while(z!==tz){
      z+=Math.sign(tz-z);
      if(cells[index(x,z)]==='rock')set(x,z,floor[index(x,z)]);
    }
    const garden=tx-(channels.includes(tx-1)?2:1);
    for(let k=0;k<5;k++)set(garden,Math.min(5,Math.max(1,tz-2))+k,
      ['tree','reed','spring','fruit','herb'][k]);
  }
  for(const [dx,dz,type] of [[0,0,'tree'],[1,0,'reed'],[2,0,'fruit'],[3,0,'spring'],
    [0,-1,'herb'],[1,-1,'reed'],[2,-1,'tree'],[3,-1,'fruit'],[0,1,'spring'],[1,1,'fruit'],[2,1,'herb']])
    set(2+dx,5+dz,type);
  for(const wx of channels)for(let j=1;j<10;j++)set(wx,j,'water');
  if(!free)for(const [tx,tz,type] of m.trail)set(tx,tz,type);
  const beasts=[];
  for(let i=0;i<m.beasts;i++){
    const slots=[];
    for(let j=0;j<cells.length;j++){
      const x=j%20,z=Math.floor(j/20);
      if(x>6&&!solid(cells[j])&&!beasts.some(b=>b.x===x&&b.z===z))slots.push({x,z});
    }
    beasts.push(slots[Math.floor(rng()*slots.length)]);
  }
  return {cells,floor,beasts};
}

export function route(s,x,z){
  if(!inside(x,z)||!s.seen[index(x,z)]||solid(s.cells[index(x,z)]))return [];
  const blocked=[];
  for(let i=0;i<s.cells.length;i++)if(!s.seen[i]||solid(s.cells[i]))blocked.push([i%WIDTH,Math.floor(i/WIDTH)]);
  const grid=new NavigationGrid({width:WIDTH,height:HEIGHT,blocked});
  return findPath(grid,[s.x,s.z],[x,z],{maxExpanded:WIDTH*HEIGHT}).path.slice(1);
}
export function reveal(s){
  for(let z=0;z<HEIGHT;z++)for(let x=0;x<WIDTH;x++){
    if((x-s.x)**2+(z-s.z)**2<=(s.night?6:16))s.seen[index(x,z)]=true;
  }
}
export function safe(s){
  return s.cells[index(s.x,s.z)]==='shelter'||s.fires.some(f=>distance(s,f)<=2);
}
export function prowl(s){
  if(!s.night||s.hour%3!==0)return 0;
  let hit=0;
  for(const b of s.beasts){
    const next=[[0,0],[-1,0],[0,-1],[1,0],[0,1]].map(([x,z])=>({x:b.x+x,z:b.z+z}))
      .filter(p=>inside(p.x,p.z)&&!solid(s.cells[index(p.x,p.z)])&&
        s.cells[index(p.x,p.z)]!=='shelter'&&!s.fires.some(f=>distance(f,p)<=2)&&
        !s.beasts.some(a=>a!==b&&a.x===p.x&&a.z===p.z))
      .sort((a,b)=>distance(a,s)-distance(b,s));
    if(next.length&&distance(b,s)<=7)Object.assign(b,next[0]);
    if(!safe(s)&&distance(b,s)<=1)hit+=4;
  }
  return Math.min(hit,12);
}
