// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
export const HZ=60,MAX_HP=8,LIMIT=54000,DOWNLOAD=38;
// Each sector is an authored sequence of sentry types. * denotes a low trip beam.
const plans=[
 ['Copper Eaves','#80e3d4','P P* PS P* PS'],
 ['Rain Archive','#78b9ee','PS S* PP PS* SP'],
 ['Glass Foundry','#d7a2e7','SP* PP SH PS* PS H'],
 ['Moth Terminal','#dcbf83','PH S* PSH PP* SH P'],
 ['Orchid Exchange','#c5a2ed','PS* HH SPH SP* PS H'],
 ['Midnight Locks','#8bcdd9','SH* PSP H* SHP PS* PH S'],
 ['Ivory Antenna','#e9c58d','PSH* HSP PS* PH SH* PSP H'],
 ['Salt Meridian','#83dbb2','HSP* SH PP* HPS PSH* SH PH'],
 ['The Quiet Engine','#de9aa7','SPH* HPS SH* PSH HSP* PH S* H'],
 ['Moonline Array','#a9c8f7','HSP* SHP PSH* HPS HSH* PSP SHP* HSH']
];
const kinds={
 P:{label:'Patrol',hp:2,range:155,speed:2,wind:25,rest:48},
 S:{label:'Scanner',hp:2,range:224,speed:1,wind:30,rest:60},
 H:{label:'Warden',hp:4,range:172,speed:1,wind:35,rest:54}
};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(plans.map(([name,color,plan],stage)=>{
 let start=0;
 const sectors=plan.split(' ').map((code,i)=>{
  const formation=code.replace('*',''),length=790+formation.length*70+((stage+i)%3)*48,gate=start+length;
  const posts=[...formation].map((type,j)=>{
   const center=start+300+j*174+(stage+i)%3*16;
   return {type,center,lo:center-48,hi:center+48,x:center,face:(j+i+stage)%2?1:-1};
  });
  const shadows=[{lo:start+95,hi:start+180},...posts.map(p=>({lo:p.center-66,hi:p.center+66})),{lo:gate-140,hi:gate-52}];
  const sector={start,gate,posts,shadows,relay:gate-95,beam:code.endsWith('*')?start+205:null};
  start=gate;return sector;
 });
 return {name,color,sectors,width:start};
}));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ACTIONS=Object.freeze(['left','right','jump','crouch','strike','drone','link']);
export function hiddenAt(sector,body,crouch){
 return crouch&&body.y===0&&sector.shadows.some(r=>body.x>=r.lo&&body.x<=r.hi);
}
export function visible(sector,guard,body,crouch){
 if(!guard.hp||guard.distract||hiddenAt(sector,body,crouch)||body.y>43)return false;
 const dx=body.x-guard.x,range=crouch?Math.floor(guard.range*.6):guard.range;
 return dx*guard.face>=0&&Math.abs(dx)<=range;
}
function spawn(s,i){
 const sector=STAGES[s.stage].sectors[i];
 s.sector=i;s.guards=sector.posts.map(p=>({...p,...kinds[p.type],maxHP:kinds[p.type].hp,awareness:0,alert:0,distract:0,stun:0,windup:0,wait:0,flash:0}));
 s.download=0;s.linked=false;s.tripped=false;s.droneCooldown=0;s.droneTarget=null;
}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 const s={stage,phase:'playing',tick:0,body:createBody2D({x:38,grounded:true}),face:1,hp:MAX_HP,score:0,relays:0,
  alarms:0,sectorAlarms:0,spotted:0,quiet:0,defeated:0,droneUses:0,beamTrips:0,crouch:false,hidden:false,cooldown:0,attackAge:0,
  droneHeld:false,jumpHeld:false,droneCooldown:0,droneTarget:null,inv:0,event:'',notice:'',noticeTime:0};
 spawn(s,0);return s;
}
function signal(s,event,notice){s.event=event;s.notice=notice;s.noticeTime=70;}
function callDrone(s){
 const candidates=s.guards.filter(g=>g.hp&&Math.abs(g.x-s.body.x)<=228).sort((a,b)=>Math.abs(a.x-s.body.x)-Math.abs(b.x-s.body.x));
 const g=candidates[0];if(!g)return;
 g.distract=192;g.awareness=0;g.alert=0;g.windup=0;s.droneCooldown=222;s.droneTarget=g.center;s.droneUses++;
 signal(s,'drone','Mote decoy active · pass the sentry');
}
function strike(s){
 s.attackAge=10;s.cooldown=18;signal(s,'strike','Pulse baton');
 const g=s.guards.filter(g=>g.hp&&Math.abs(g.x-s.body.x)<=45&&(g.x-s.body.x)*s.face>=-8&&s.body.y<=40)
   .sort((a,b)=>Math.abs(a.x-s.body.x)-Math.abs(b.x-s.body.x))[0];
 if(!g)return;
 const quiet=!g.alert&&(g.distract||(s.body.x-g.x)*g.face<0);
 g.hp=Math.max(0,g.hp-(quiet?g.hp:2));g.stun=23;g.windup=0;g.flash=10;
 if(!g.hp){s.defeated++;s.score+=quiet?150:80;signal(s,'hit',quiet?'Silent disable':'Sentry disabled');}
}
function updateGuard(s,g,sector){
 if(!g.hp)return;
 if(g.flash)g.flash--;
 if(g.distract){g.distract--;g.face=1;return;}
 if(g.stun){g.stun--;return;}
 const dx=s.body.x-g.x,see=visible(sector,g,s.body,s.crouch);
 if(see){
  g.awareness=Math.min(24,g.awareness+1);
  if(g.awareness===24&&!g.alert){s.alarms++;s.spotted++;signal(s,'alarm','Sentry alerted · break sight or use Mote');}
  if(g.awareness===24)g.alert=156;
 }else{g.awareness=Math.max(0,g.awareness-2);if(g.alert)g.alert--;}
 if(g.windup){
  if(--g.windup)return;g.wait=g.rest;
  if(Math.abs(dx)<=30&&s.body.y<=24&&!s.inv){
   s.hp--;s.inv=55;s.download=0;signal(s,'hurt','Hit · jump away or break sight');if(!s.hp)s.phase='lost';
  }return;
 }
 if(g.wait)g.wait--;
 if(g.alert){
  g.face=Math.sign(dx)||g.face;
  if(Math.abs(dx)>20)g.x=clamp(g.x+g.face*g.speed,g.lo-22,g.hi+22);
  if(Math.abs(s.body.x-g.x)<=30&&s.body.y<=24&&!g.wait)g.windup=g.wind;
 }else{
  g.x=clamp(g.x+g.face*g.speed,g.lo,g.hi);
  if(g.x===g.lo||g.x===g.hi)g.face=-g.face;
 }
}
export function step(s,input={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!ACTIONS.includes(k)||typeof input[k]!=='boolean'))throw TypeError('invalid input');
 if(s.phase!=='playing')return s;
 s.event='';if(++s.tick>=LIMIT){s.phase='lost';signal(s,'hurt','Night window expired');return s;}
 for(const k of ['cooldown','attackAge','inv','droneCooldown','noticeTime'])if(s[k])s[k]--;
 if(!s.droneCooldown)s.droneTarget=null;
 const stage=STAGES[s.stage],sector=stage.sectors[s.sector],x=Number(!!input.right)-Number(!!input.left);
 if(x)s.face=x;
 const old=s.body;
 s.crouch=!!input.crouch&&old.grounded;
 const jump=!!input.jump&&!s.jumpHeld&&!s.crouch;s.jumpHeld=!!input.jump;
 s.body=stepBody2D(old,{x,jump},{profile:'platform',groundY:0,bounds:{minX:sector.start,maxX:s.linked?sector.gate:sector.gate-18,minY:0,maxY:100},motor:{speed:s.crouch?2:5,acceleration:2,drag:3,jumpSpeed:13,gravity:1,fallSpeed:15}});
 s.hidden=hiddenAt(sector,s.body,s.crouch);
 if(sector.beam!==null&&!s.tripped&&Math.min(old.x,s.body.x)<sector.beam&&Math.max(old.x,s.body.x)>=sector.beam&&Math.min(old.y,s.body.y)<28){
  s.tripped=true;s.beamTrips++;s.alarms++;signal(s,'alarm','Trip beam triggered · sentries searching');
  for(const g of s.guards)if(g.hp&&!g.distract){g.alert=156;g.awareness=24;}
 }
 if(input.drone&&!s.droneHeld&&!s.droneCooldown)callDrone(s);
 s.droneHeld=!!input.drone;
 if(input.strike&&!s.cooldown)strike(s);
 for(const g of s.guards){updateGuard(s,g,sector);if(s.phase==='lost')return s;}
 if(!s.linked){
  if(input.link&&s.body.grounded&&Math.abs(s.body.x-sector.relay)<=25&&Math.abs(s.body.vx)<=2){
   if(++s.download===DOWNLOAD){s.linked=true;s.relays++;s.score+=250;signal(s,'link','Relay downloaded · gate open');}
  }else s.download=0;
 }
 if(s.linked&&s.body.x===sector.gate){
  if(!s.tripped&&!s.guards.some(g=>g.alert)&&s.alarms===s.sectorAlarms){s.quiet++;s.score+=150;}
  if(s.sector===stage.sectors.length-1){s.phase='won';s.score+=500+s.hp*30;signal(s,'win','Transmission delivered');}
  else{
   s.hp=Math.min(MAX_HP,s.hp+2);s.body=createBody2D({x:sector.gate,grounded:true});spawn(s,s.sector+1);signal(s,'gate','Sector crossed · Mote recharged');
  }
  s.sectorAlarms=s.alarms;
 }
 return s;
}
