// SPDX-License-Identifier: Apache-2.0
import {STAGES} from '../ninja-combat/src/world.js';
// Read-only policy; all progress uses public controls, including lantern hold.
export function drive(s,mixed=true){
 const p=s.p,b=p.body,r=STAGES[s.stage].rooms[s.room],i={};
 const move=(x,y,margin=3)=>{if(x>b.x+margin)i.right=true;if(x<b.x-margin)i.left=true;if(y>b.y+3)i.down=true;if(y<b.y-3)i.up=true;};
 const e=s.foes.filter(e=>e.hp).sort((a,c)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)-Math.abs(c.x-b.x)-Math.abs(c.y-b.y)||a.id-c.id)[0];
 if(r.beam!==null&&!s.beamCrossed&&b.x>=r.beam-58&&b.x<r.beam){i.right=true;i.jump=!p.jumpHeld&&!p.z;return i;}
 if(!e){if(s.lit){i.right=true;}else{move(r.lantern.x,r.lantern.y);i.light=true;}return i;}
 const dx=e.x-b.x,dy=e.y-b.y,d=Math.abs(dx);
 const sign=dx<0?-1:1;
 if(Math.abs(dy)>6)i[dy>0?'down':'up']=true;
 if(d>22||p.face!==sign)i[sign>0?'right':'left']=true;
 if(d<15&&p.face===sign)delete i[sign>0?'right':'left'];
 if(d<65&&['G','K','W'].includes(e.type)&&!p.z&&!p.jumpHeld&&!p.slashCD)i.jump=true;
 const z=i.jump?10:Math.max(0,p.z+p.vz),air=z>=17;
 if(d<(air?68:49)&&Math.abs(dy)<23&&z+(air?40:33)>=e.z&&z-(air?20:0)<=e.z+(e.type==='W'?43:30)&&(!['G','W'].includes(e.type)||air||e.open))i.slash=true;
 if(mixed&&p.charges&&d>55&&d<240&&Math.abs(dy)<9&&p.face===sign&&!p.throwHeld&&!p.throwCD&&(e.type!=='K'||p.z>=26))i.throw=true;
 return i;
}
