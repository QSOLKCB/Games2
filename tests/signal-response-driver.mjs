// SPDX-License-Identifier: Apache-2.0
import {attackIn,exposed,contactAt,targetBox} from '../rail-enforcers/src/world.js';
// Read-only pointer/keyboard policy; never changes any simulation state.
function point(s,e){
 const b=targetBox(e);
 for(const x of [e.x,b.minX+7,b.maxX-7])for(const y of [e.y,b.minY+7,b.maxY-7]){
  if(contactAt(s,x,y)?.id===e.id)return {x,y};
 }
 return null;
}
export function drive(s){
 if(s.travel||s.depart)return {};
 const active=s.targets.filter(e=>e.mode==='active'),hostiles=active.filter(e=>e.role==='hostile');
 if(hostiles.some(e=>attackIn(e)<=4))return {cover:true,reload:s.mag<6&&!s.reload};
 const enemies=hostiles.filter(exposed).sort((a,b)=>attackIn(a)-attackIn(b)||a.id-b.id);
 const rescue=active.filter(e=>e.role==='rescue').sort((a,b)=>Number(b.id===s.scanId)-Number(a.id===s.scanId)||a.id-b.id);
 if(s.scanId!==null){const r=rescue.find(e=>e.id===s.scanId),aim=r&&point(s,r);if(aim)return {aim,scan:true,reload:!s.mag};}
 if(s.mag&&!s.reload){
  for(const e of enemies){const aim=point(s,e);if(aim)return {aim,fire:true};}
 }
 for(const e of rescue){const aim=point(s,e);if(aim)return {aim,scan:true,reload:s.mag<6&&!s.reload};}
 return {reload:s.mag<6&&!s.reload};
}
