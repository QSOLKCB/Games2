// SPDX-License-Identifier: Apache-2.0
import {Heightfield} from '../vendor/vanillajs/modules/terrain/index.js';
import {castSegment,moveAndSlide} from '../vendor/vanillajs/modules/collision/index.js';
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ} from './missions.js';

const fields=new Map();
export const snap=n=>Math.round(n*1e8)/1e8||0;
export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export function terrain(stage){
  if(fields.has(stage))return fields.get(stage);
  const {width,depth,hills}=MISSIONS[stage];
  const cellsX=width/10,cellsZ=depth/10,heights=[];
  for(let z=0;z<=cellsZ;z++)for(let x=0;x<=cellsX;x++){
    let h=1.45*Math.sin(x*.53+stage)*Math.cos(z*.61-stage)+.65*Math.sin(z*.83+x*.34+stage);
    for(const [cx,cz,rise,hump] of hills){
      const f=Math.max(0,1-((x-cx)**2+(z-cz)**2)/(rise*rise));
      h+=hump*f*f;
    }
    // Centimetre pins for the surveyed surface, not screen pixels.
    heights.push(Math.round(h*100)/100);
  }
  const field=new Heightfield({cellsX,cellsZ,cellSize:10,heights});
  fields.set(stage,field);
  return field;
}
export const ground=(stage,x,z)=>snap(terrain(stage).sample(x,z).height);
const shell=(r,y)=>({min:[r.x,-100,r.z],max:[r.x+r.w,y,r.z+r.d]});

// Crop the far end to the basin before calling the finite terrain API.
// Both endpoints must be in the same surveyed field.
export function contact(s,a,b){
  const from=[a.x,a.y,a.z],delta=[b.x-a.x,b.y-a.y,b.z-a.z];
  const blocks=[];
  for(const r of s.ruins){
    if(Math.min(a.x,b.x)>r.x+r.w||Math.max(a.x,b.x)<r.x||
       Math.min(a.z,b.z)>r.z+r.d||Math.max(a.z,b.z)<r.z)continue;
    const top=ground(s.stage,r.x+r.w/2,r.z+r.d/2)+r.h;
    blocks.push({id:String(blocks.length),box:shell(r,top)});
  }
  const first=blocks.length?castSegment(from,delta,blocks):null;
  const earth=terrain(s.stage).castSegment(from,delta);
  return Math.min(first?.time??Infinity,earth?.time??Infinity);
}
export const visible=(s,a,b)=>contact(s,a,b)>1;
export function horizon(s,dx,dz,range){
  const bound=(x,d,n)=>d>0?(n-x)/d:d<0?-x/d:Infinity;
  const k=Math.min(range,bound(s.x,dx,s.width),bound(s.z,dz,s.depth));
  const end={x:clamp(s.x+k*dx,0,s.width),z:clamp(s.z+k*dz,0,s.depth),y:s.y};
  const t=Math.min(1,contact(s,s,end));
  return {x:s.x+t*(end.x-s.x),z:s.z+t*(end.z-s.z),y:s.y,target:null};
}

export const radius=1;
export function move(s,drive,strafe){
  if(!drive&&!strafe)return;
  const c=Math.cos(s.yaw),a=Math.sin(s.yaw);
  const v=(s.boosted?20:10)/Math.max(1,Math.hypot(drive,strafe));
  const velocity=[v*(drive*a+strafe*c),0,v*(drive*c-strafe*a)];
  const blocks=s.ruins.map(r=>shell(r,100));
  const {position,truncated}=moveAndSlide([s.x,0,s.z],velocity,1/HZ,radius,blocks);
  if(truncated)return;
  s.x=snap(clamp(position[0],radius,s.width-radius));
  s.z=snap(clamp(position[2],radius,s.depth-radius));
  s.y=snap(ground(s.stage,s.x,s.z)+2.5);
}

// First time a point along a segment touches the skimmer's spherical hull.
export function impact(a,b,p,r){
  const x=a.x-p.x,y=a.y-p.y,z=a.z-p.z,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const c=x*x+y*y+z*z-r*r;
  if(c<=0)return 0;
  const d=dx*dx+dy*dy+dz*dz,u=x*dx+y*dy+z*dz,disc=u*u-d*c;
  if(d===0||u>=0||disc<0)return Infinity;
  return (-u-Math.sqrt(disc))/d;
}
