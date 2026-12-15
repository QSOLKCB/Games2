// SPDX-License-Identifier: Apache-2.0
import {attackIn,contactAt,exposed,shelter} from '../coverfire/src/world.js';
// Read-only state -> normal game inputs. No state injection, direct damage or
// stage skip. Used both by pure deterministic replay and real DOM input tests.
export function drive(s){
 if(s.entry||s.exit)return {};
 const input={};
 const threat=s.targets.filter(e=>e.mode==='active'&&e.lock!==null&&Math.abs(s.body.x-e.lock)<=e.radius+6)
  .sort((a,b)=>attackIn(a)-attackIn(b)||a.id-b.id)[0];
 const current=shelter(s),safe=[...s.walls].filter(w=>w.hp>0).sort((a,b)=>Math.abs(a.x-s.body.x)-Math.abs(b.x-s.body.x)||a.id-b.id)[0];
 if(!current&&safe&&Math.abs(safe.x-s.body.x)>7)input[safe.x>s.body.x?'right':'left']=true;
 if(threat&&attackIn(threat)<=9){
  if(current){input.cover=true;delete input.left;delete input.right;}
  else if(!safe||Math.abs(safe.x-s.body.x)>attackIn(threat)*7){
   delete input.left;delete input.right;const direction=s.body.x===threat.lock?(s.body.x<360?1:-1):Math.sign(s.body.x-threat.lock);
   input[direction>0?'right':'left']=true;
  }
 }
 if(s.mag===0||input.cover&&s.mag<=3)input.reload=true;
 if(!input.cover&&!s.reload&&s.mag&&!input.reload){
  const e=s.targets.filter(e=>e.mode==='active'&&exposed(e)&&contactAt(s,e.x,e.y)===e)
   .sort((a,b)=>attackIn(a)-attackIn(b)||a.hp-b.hp||a.id-b.id)[0];
  if(e){input.aim={x:e.x,y:e.y};input.fire=true;}
 }
 return input;
}
