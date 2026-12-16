// SPDX-License-Identifier: Apache-2.0
import {NavigationGrid,findPath} from '../vendor/vanillajs/modules/navigation/index.js';
import {moveAndSlide} from '../vendor/vanillajs/modules/collision/index.js';
import {HZ} from './missions.js';

export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export const snap=value=>Math.round(value*1e8)/1e8||0;
export const tile=(s,x,z)=>s.grid[Math.floor(z)]?.[Math.floor(x)]??'#';
export const radius=.2;
const snapshots=new WeakMap();
export function gridFor(s){
  const saved=snapshots.get(s.grid);
  if(saved&&saved.rows.every((row,i)=>row===s.grid[i]))return saved.grid;
  const blocked=[];
  for(let z=0;z<s.depth;z++)for(let x=0;x<s.width;x++)if(s.grid[z][x]!=='.')blocked.push([x,z]);
  const grid=new NavigationGrid({width:s.width,height:s.depth,blocked});
  snapshots.set(s.grid,{grid,rows:s.grid.slice()});
  return grid;
}

const cell=p=>[Math.floor(p.x),Math.floor(p.z)];
const centre=([x,z])=>({x:x+.5,z:z+.5});
export function route(s,a,b){
  const grid=gridFor(s),from=cell(a),to=cell(b);
  if(!grid.walkable(from)||!grid.walkable(to))return null;
  const result=findPath(grid,from,to,{maxExpanded:s.width*s.depth});
  if(result.status!=='found')return null;
  const path=result.path.map(centre);
  if(!distance(a,path[0]))path.shift();
  if(distance(path.at(-1)??a,b)>0)path.push({x:b.x,z:b.z});
  return path;
}
export function move(s,drive,strafe){
  if(!drive&&!strafe)return;
  const speed=4/Math.max(1,Math.hypot(drive,strafe));
  const c=Math.cos(s.yaw),d=Math.sin(s.yaw);
  const v=[speed*(d*drive+c*strafe),0,speed*(c*drive-d*strafe)];
  const boxes=[];
  // Maximum displacement plus radius is 0.4 cells.
  const i=Math.floor(s.x),j=Math.floor(s.z);
  for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
    if(tile(s,x,z)!=='.')boxes.push({min:[x,0,z],max:[x+1,2,z+1]});
  }
  const {position,truncated}=moveAndSlide([s.x,.65,s.z],v,1/HZ,radius,boxes);
  if(!truncated){s.x=snap(position[0]);s.z=snap(position[2]);}
}

// Chime Deep's grid traversal, rotated to +Z and shared by optics and
// casting. A closed corner blocks light on either adjacent face.
export function ray(s,dx,dz,origin=s){
  let x=Math.floor(origin.x),z=Math.floor(origin.z);
  const sx=dx<0?-1:1,sz=dz<0?-1:1;
  const ix=Math.abs(1/dx),iz=Math.abs(1/dz);
  let tx=dx===0?Infinity:(x+(sx>0?1:0)-origin.x)/dx;
  let tz=dz===0?Infinity:(z+(sz>0?1:0)-origin.z)/dz;
  if(!dx&&!dz)return {x,z,t:Infinity,axis:'x',wall:null};
  for(let i=0;i<s.width+s.depth+2;i++){
    const t=Math.min(tx,tz);
    if(Math.abs(tx-tz)<1e-10){
      const wall=tile(s,x+sx,z);
      if(wall!=='.')return {x:x+sx,z,t,axis:'x',wall};
      const edge=tile(s,x,z+sz);
      if(edge!=='.')return {x,z:z+sz,t,axis:'z',wall:edge};
    }
    const axis=tx<=tz?'x':'z';
    if(axis==='x'){x+=sx;tx+=ix;}else{z+=sz;tz+=iz;}
    const wall=tile(s,x,z);
    if(wall!=='.')return {x,z,t,axis,wall};
  }
  throw new Error('Ray outside the theatre');
}
export const visible=(s,a,b)=>ray(s,b.x-a.x,b.z-a.z,a).t>1;
export function openCurtain(s,p){
  if(!p)return;
  const [x,z]=cell(p);
  const row=s.grid[z];
  s.grid=s.grid.slice();
  s.grid[z]=row.slice(0,x)+'.'+row.slice(x+1);
}

// Shared camera for the picture and the lantern. Never select an actor
// behind the near plane. Limit close assistance to the central third.
export const focal=516;
export function project(s,p){
  const x=p.x-s.x,z=p.z-s.z,dx=Math.sin(s.yaw),dz=Math.cos(s.yaw);
  const d=x*dx+z*dz;
  if(d<.09)return null;
  const k=focal/d,side=x*dz-z*dx;
  return {d,k,side,offset:side*k};
}
