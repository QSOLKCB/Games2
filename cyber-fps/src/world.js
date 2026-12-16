// SPDX-License-Identifier: Apache-2.0
import {moveAndSlide,sweepBox,castSegment} from '../vendor/vanillajs/modules/collision/index.js';
import {HZ} from './missions.js';

// State crosses the replay boundary on a 10 nm grid. Keep the rounding
// interval well below the 1 µm contact skin used by the pinned solver.
export const snap=value=>Math.round(value*1e8)/1e8||0;
export const radius=.35;
export const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export const yawTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const other=c=>c==='mint'?'gold':'mint';
export const solid=(w,channel)=>w.kind!==channel;
export const inside=(p,w,r=0)=>p.x+r>=w.x&&p.x-r<=w.x+w.w&&p.z+r>=w.z&&p.z-r<=w.z+w.d;
export function canShift(s){
  // A permeable curtain must never materialise across the avatar.
  return !s.walls.some(w=>w.kind===s.channel&&inside(s,w,radius));
}
function box(w){
  return {min:[w.x,0,w.z],max:[w.x+w.w,w.h,w.z+w.d]};
}
export function move(s,drive,strafe){
  if(!drive&&!strafe)return;
  const cos=Math.cos(s.yaw),sin=Math.sin(s.yaw);
  const speed=5/Math.max(1,Math.hypot(drive,strafe));
  const velocity=[speed*(sin*drive+cos*strafe),0,speed*(cos*drive-sin*strafe)];
  const boxes=s.walls.filter(w=>solid(w,s.channel)).map(box);
  const W=s.width,D=s.depth;
  boxes.push({min:[-1,0,-1],max:[0,4,D+1]},{min:[W,0,-1],max:[W+1,4,D+1]},
    {min:[-1,0,-1],max:[W+1,4,0]},{min:[-1,0,D],max:[W+1,4,D+1]});
  const result=moveAndSlide([s.x,1.55,s.z],velocity,1/HZ,radius,boxes);
  if(result.truncated)return;
  const [x,,z]=result.position;
  if(x>=radius&&z>=radius&&x<=W-radius&&z<=D-radius){
    s.x=snap(x);s.z=snap(z);
  }
}

// All drone and tool rays cross the same eye-height plane. Include a
// zero-distance contact if a shift closed a curtain over a flying spark.
export function contact(s,a,b,r=0){
  let first=Infinity;
  for(const w of s.walls){
    if(!solid(w,s.channel)||Math.max(a.x,b.x)+r<w.x||Math.min(a.x,b.x)-r>w.x+w.w||
        Math.max(a.z,b.z)+r<w.z||Math.min(a.z,b.z)-r>w.z+w.d)continue;
    if(inside(a,w,r))return 0;
    const origin=[a.x,1.55,a.z],delta=[b.x-a.x,0,b.z-a.z];
    const hit=r?sweepBox(origin,delta,r,box(w)):castSegment(origin,delta,[{id:'wall',box:box(w)}]);
    if(hit)first=Math.min(first,hit.time);
  }
  return first;
}
export const visible=(s,a,b)=>contact(s,a,b)>1;
export function sight(s){
  const dx=Math.sin(s.yaw),dz=Math.cos(s.yaw);
  let target=null,best=Infinity;
  for(const e of s.enemies){
    const x=e.x-s.x,z=e.z-s.z;
    const dot=x*dx+z*dz;
    const gap=Math.hypot(x,z);
    const size=e.kind==='crown'?1.25:.76;
    if(gap>26||gap>=best||dot<0&&gap>size||
      Math.abs(x*dz-z*dx)>size+gap*.065||!visible(s,s,e))continue;
    target=e;best=gap;
  }
  if(target)return {x:target.x,z:target.z,target};
  const end={x:s.x+26*dx,z:s.z+26*dz};
  const k=Math.min(1,contact(s,s,end));
  return {x:s.x+26*dx*k,z:s.z+26*dz*k,target:null};
}

// Project the moving spark onto the player's centre. A tangent counts.
// The earliest wall hit wins a tie. Speeds are bounded by one step.
export function impact(a,b,p,r){
  const x=a.x-p.x,z=a.z-p.z,dx=b.x-a.x,dz=b.z-a.z;
  const c=x*x+z*z-r*r;
  if(c<=0)return 0;
  const d=dx*dx+dz*dz,u=x*dx+z*dz,disc=u*u-d*c;
  if(d===0||u>=0||disc<0)return Infinity;
  return (-u-Math.sqrt(disc))/d;
}
