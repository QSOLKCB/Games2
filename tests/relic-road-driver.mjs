// SPDX-License-Identifier: Apache-2.0
// Test-only route controller: observes snapshots and supplies ordinary inputs.
import {STAGES,HEROES} from '../fantasy-brawler/src/world.js';
function drive(s,p){
 if(!p.hp)return {};
 const room=STAGES[s.stage].rooms[s.room],e=s.foes.filter(e=>e.hp).sort((a,b)=>Math.abs(a.x-p.body.x)+Math.abs(a.y-p.body.y)-Math.abs(b.x-p.body.x)-Math.abs(b.y-p.body.y)||a.id-b.id)[0];
 if(!e){const t=s.sealed?room.altar:{x:room.gate,y:268};
  return {right:s.sealed?t.x-p.body.x>11:p.body.x<room.gate,left:t.x-p.body.x< -11,up:t.y-p.body.y< -8,down:t.y-p.body.y>8};}
 const dx=e.x-p.body.x,dy=e.y-p.body.y,d=Math.abs(dx),lane=Math.abs(dy),face=dx*p.face>=-8;
 const danger=s.foes.some(f=>f.hp&&f.windup>0&&f.windup<=5&&(f.windKind==='hex'&&f.aim?Math.abs(f.aim.x-p.body.x)<34&&Math.abs(f.aim.y-p.body.y)<25:Math.abs(f.x-p.body.x)<=f.range+12&&Math.abs(f.y-p.body.y)<32));
 const magic=p.runes>=2&&!p.magicHeld&&!p.cooldown&&d<115&&lane<40&&(e.type==='C'&&!e.open||s.foes.filter(f=>f.hp&&Math.abs(f.x-p.body.x)<118&&Math.abs(f.y-p.body.y)<42).length>=2);
 return {right:dx>45||!face&&dx>0,left:dx< -45||!face&&dx<0,up:dy< -12,down:dy>12,heavy:d<=HEROES[p.id].reach&&lane<=23,guard:danger&&!magic,magic};
}
export const route=s=>({p1:drive(s,s.heroes[0]),...(s.mode==='coop'?{p2:drive(s,s.heroes[1])}:{})});
