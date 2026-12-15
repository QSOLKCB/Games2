// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
export const HZ=60,TOP=218,BOTTOM=314,MAX_HP=12,MAX_CHARGE=12,LIMIT=48000;
// Each street code authors a formation; ! marks a locked civilian shelter.
const plans=[
 ['Harbour Alarm','#65c9d5','SS! BR SRS! G SB! C!'],
 ['Neon Underpass','#b79ae2','SR! BG! RR SBG! BC! C'],
 ['Freight Quarter','#e8ad67','BS! SGR BR! GRS! RG BC! C!'],
 ['Market Blackout','#e78b86','RBS! GGR BS! SBR! GR BC! C'],
 ['Metro Lockdown','#78b7e0','RS! GBS! RRG BSR! GGB! CR BC! C'],
 ['Glass District','#92d7b8','BGR! RS BG! RRB! GBS C! RGC C!'],
 ['Flood Channel','#9cbee9','SRB! GRB BRG! SGR! GGB C! RGC! C'],
 ['Signal Towers','#ddb574','GBR! RBS! GRB RRG! BGB CR! RGC! C'],
 ['Iron Exchange','#d89179','RBG! GBS RRG! BGB! CR GRC! RBG! C'],
 ['The Last Broadcast','#e4c3a6','GBR! RBR GGB! CR! BRG! RGC GBC! CR! C']
];
const types={S:{hp:2,speed:2,range:30,wind:24,rest:54,damage:1},R:{hp:3,speed:3,range:34,wind:20,rest:48,damage:1},B:{hp:3,speed:1,range:150,wind:36,rest:75,damage:1},G:{hp:5,speed:1,range:36,wind:30,rest:64,damage:2},C:{hp:10,speed:1,range:104,wind:35,rest:76,damage:2}};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(plans.map(([name,color,plan],stage)=>{
 let start=0;
 const rooms=plan.split(' ').map((code,i)=>{
  const pattern=code.replace('!',''),gate=start+660+(i+stage)%3*70;
  const lane=i%2?TOP+10:BOTTOM-10;
  const room={start,gate,pattern,rescue:code.endsWith('!')?{x:gate-65,y:lane}:null,
   cover:[{x:start+165,y:i%2?300:232,hp:2},{x:start+460,y:i%2?232:300,hp:2}],supply:{x:start+88,y:266},
   posts:[...pattern].map((type,j)=>({type,x:start+250+j*95,y:[266,246,286][j%3]}))};
  start=gate;return room;
 });
 return {name,color,rooms,width:start+100};
}));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),toward=(n,t,m)=>n+clamp(t-n,-m,m);
const near=(a,b,x=24,y=18)=>Math.abs(a.x-b.x)<=x&&Math.abs(a.y-b.y)<=y;
const live=s=>s.foes.some(e=>e.hp),locked=s=>live(s)||!s.rescued;
function spawn(s,index){
 const room=STAGES[s.stage].rooms[index];s.room=index;s.foes=room.posts.map((p,i)=>({...p,...types[p.type],maxHP:types[p.type].hp,windup:0,wait:25+i*20,face:-1,stun:0,flash:0}));
 s.cover=room.cover.map(c=>({...c}));s.rescued=!room.rescue;s.supplyTaken=false;s.trace=null;
}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 const s={stage,phase:'playing',tick:0,body:createBody2D({x:36,y:266}),face:1,hp:MAX_HP,charge:8,score:0,defeated:0,cleared:0,rescues:0,broken:0,shots:0,blocks:0,cooldown:0,attackAge:0,attackKind:'strike',guardAge:0,dodge:0,dodgeCooldown:0,dodgeHeld:false,dodgeFace:1,inv:0,event:'',notice:'',noticeTime:0,trace:null};
 spawn(s,0);return s;
}
function signal(s,event,notice){s.event=event;s.notice=notice;s.noticeTime=55;}
export function firstCover(cover,x,y,end){
 const d=Math.sign(end-x);if(!d)return null;
 return cover.filter(c=>c.hp&&Math.abs(c.y-y)<=14&&(c.x-x)*d>=0&&(end-c.x)*d>=0).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]??null;
}
function damageCover(s,c,n){c.hp=Math.max(0,c.hp-n);if(!c.hp){s.broken++;s.charge=Math.min(MAX_CHARGE,s.charge+2);s.score+=50;signal(s,'break','Supply barrier broken · +2 charge');}else signal(s,'block','Barrier absorbed impact');}
function hit(s,e,n,kind){e.hp=Math.max(0,e.hp-n);e.windup=0;e.stun=kind==='strike'?20:13;e.flash=8;s.score+=e.hp?20:120;if(!e.hp)s.defeated++;signal(s,'hit','Contact');}
function attack(s,pulse){
 const p=s.body,range=pulse?190:56;
 if(pulse&&!s.charge)return;
 s.attackAge=pulse?12:10;s.attackKind=pulse?'pulse':'strike';s.cooldown=pulse?22:15;
 if(pulse){s.charge--;s.shots++;}signal(s,pulse?'pulse':'strike',pulse?'Arc pulse':'Close strike');
 const candidates=s.foes.filter(e=>e.hp&&Math.abs(e.y-p.y)<=18&&(e.x-p.x)*s.face>=-5&&(e.x-p.x)*s.face<=range).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
 const e=candidates[0],end=e?e.x:p.x+s.face*range,c=firstCover(s.cover,p.x,p.y,end);
 if(pulse)s.trace={x:p.x,y:p.y,end:c?c.x:end,age:6,enemy:false};
 if(c){damageCover(s,c,pulse?1:2);return;}
 if(e)hit(s,e,2,pulse?'pulse':'strike');
}
function hurt(s,e){s.hp=Math.max(0,s.hp-e.damage);s.inv=42;signal(s,'hurt','Hit · evade the amber warning');if(!s.hp)s.phase='lost';}
function enemy(s,e,active){
 if(!e.hp)return;
 if(e.flash)e.flash--;if(e.stun){e.stun--;return;}
 const p=s.body,dx=p.x-e.x,dy=p.y-e.y,d=Math.abs(dx),lane=Math.abs(dy),ranged=e.type==='B'||e.type==='C';
 if(e.windup){if(--e.windup)return;e.wait=e.rest;
  if(d>e.range||lane>18||dx*e.face< -8)return;
  if(ranged){const c=firstCover(s.cover,e.x,e.y,p.x);s.trace={x:e.x,y:e.y,end:c?c.x:p.x,age:6,enemy:true};if(c){s.blocks++;damageCover(s,c,1);return;}}
  if(s.inv||s.dodge)return;
  if(s.guardAge&&!ranged){s.blocks++;e.stun=18;signal(s,'block','Guard held');return;}
  hurt(s,e);return;
 }
 if(e.wait)e.wait--;if(!active)return;
 e.face=Math.sign(dx)||e.face;
 if(d>(ranged?82:25))e.x=toward(e.x,p.x,e.speed);
 if(lane>8)e.y=toward(e.y,p.y,e.speed);
 if(d<=e.range&&lane<=18&&!e.wait)e.windup=e.wind;
}
export function step(s,input={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['left','right','up','down','strike','pulse','guard','dodge','rescue'].includes(k)||typeof input[k]!=='boolean'))throw TypeError('invalid input');
 if(s.phase!=='playing')return s;
 s.tick++;s.event='';if(s.tick>=LIMIT){s.phase='lost';signal(s,'hurt','Time limit');return s;}
 for(const k of ['cooldown','attackAge','dodgeCooldown','inv','noticeTime'])if(s[k])s[k]--;
 if(s.trace&&!--s.trace.age)s.trace=null;
 const stage=STAGES[s.stage],room=stage.rooms[s.room],x=Number(!!input.right)-Number(!!input.left),y=Number(!!input.down)-Number(!!input.up);
 if(x&&!s.dodge)s.face=x;
 if(input.dodge&&!s.dodgeHeld&&!s.dodgeCooldown){s.dodge=8;s.dodgeFace=s.face;s.dodgeCooldown=70;signal(s,'dodge','Quick evade');}
 s.dodgeHeld=!!input.dodge;s.guardAge=input.guard&&!s.dodge?Math.min(99,s.guardAge+1):0;
 const speed=s.dodge?8:s.guardAge?1:s.attackAge?2:3,gate=locked(s)?room.gate:stage.width;
 s.body=stepBody2D(s.body,{x:s.dodge?s.dodgeFace:x,y:s.dodge?0:y},{profile:'shmup',bounds:{minX:room.start,maxX:gate,minY:TOP,maxY:BOTTOM},motor:{speed}});
 if(!s.cooldown&&!s.dodge&&!s.guardAge&&(input.strike||(input.pulse&&s.charge)))attack(s,!!input.pulse&&s.charge>0);
 const active=new Set(s.foes.filter(e=>e.hp).sort((a,b)=>Math.abs(a.x-s.body.x)+Math.abs(a.y-s.body.y)-Math.abs(b.x-s.body.x)-Math.abs(b.y-s.body.y)).slice(0,2));
 for(const e of s.foes){enemy(s,e,active.has(e));if(s.phase==='lost')return s;}if(s.dodge)s.dodge--;
 if(!s.supplyTaken&&near(s.body,room.supply)){s.supplyTaken=true;s.charge=Math.min(MAX_CHARGE,s.charge+4);s.hp=Math.min(MAX_HP,s.hp+1);signal(s,'supply','Supply recovered');}
 if(!live(s)&&!s.rescued&&input.rescue&&near(s.body,room.rescue,28,20)){s.rescued=true;s.rescues++;s.score+=300;signal(s,'rescue','Civilian escorted to safety');}
 if(!locked(s)&&s.body.x>=room.gate){
  if(s.room<stage.rooms.length-1){s.cleared++;s.hp=Math.min(MAX_HP,s.hp+3);s.charge=Math.min(MAX_CHARGE,s.charge+3);s.body=createBody2D({x:room.gate,y:s.body.y});spawn(s,s.room+1);signal(s,'gate','Street clear · supplies replenished');}
  else if(s.body.x>=stage.width){s.cleared++;s.phase='won';s.score+=500+s.hp*30;signal(s,'win','District secured');}
 }
 return s;
}
