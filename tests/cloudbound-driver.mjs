// SPDX-License-Identifier: Apache-2.0
import {STAGES} from '../bubble-rescue/src/world.js';
// Read-only controller; every observed outcome originates in ordinary input.
export function drive(s){
 if(s.roomClear)return {};
 const r=STAGES[s.stage].rooms[s.room],p=s.p,i={};
 const go=(x,tolerance=4)=>{if(x>p.x+tolerance)i.right=true;if(x<p.x-tolerance)i.left=true;};
 const e=s.creatures.filter(e=>e.mode==='free'||e.mode==='bubble').sort((a,b)=>a.deck-b.deck||(a.mode==='bubble'?-1:0)-(b.mode==='bubble'?-1:0)||Math.abs(a.x-p.x)-Math.abs(b.x-p.x)||a.id-b.id)[0];
 const deck=s.carry!==null?0:e?.deck;
 if(deck===undefined)return i;
 if(p.deck===null)return i;
 if(p.deck!==deck){
  const next=p.deck+(p.deck<deck?1:-1),a=r.decks[p.deck],b=r.decks[next];
  const lo=Math.max(a.lo,b.lo)+25,hi=Math.min(a.hi,b.hi)-25;
  if(p.x<lo||p.x>hi)go(Math.round((lo+hi)/2));
  else if(p.deck<deck)i.jump=!p.jumpHeld;
  else i.drop=!p.dropHeld;
  return i;
 }
 if(s.carry!==null){go(r.dock,12);i.release=true;return i;}
 if(!e)return i;
 const dx=e.x-p.x,d=Math.abs(dx),sign=dx<0?-1:1;
 if(e.mode==='bubble'){go(e.x,2);return i;}
 // Keep a useful casting distance if possible. Face a nearby target before
 // casting; the finite pulse cadence is respected by the driver.
 if(d>160||p.face!==sign||d<30)go(e.x,2);
 if(d<=170&&p.face===sign&&!p.castHeld&&!p.castCD&&p.charges)i.cast=true;
 return i;
}
