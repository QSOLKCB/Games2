// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
export const HZ=60,LIMIT=36000,TOP=218,BOTTOM=314,MAX_HP=12;
const rows=[
 ['Rain Gate','#68c5c3','SS SR G SRS W'],
 ['Lantern Quay','#ecb568','RS GS L SS GRS W'],
 ['Silent Foundry','#d98b79','SG RL SS GL RRS W'],
 ['Glass Market','#a8a4ef','RS GSL RR GL SRG W'],
 ['Copper Monastery','#e9a66a','LR SG GSL RRS LG SW W'],
 ['The Floodwall','#6caddd','RRL GS LGR GG RS W SL W'],
 ['Ash Gardens','#d58188','GL SRR LGS RR GGL RW LS W'],
 ['Moonlit Arsenal','#91cfa5','SRG LLR GGS RGL SGW RRS GL W'],
 ['Cinder Citadel','#f3a26f','RRG GLL SRG W GLR LGS RR W'],
 ['The Obsidian Regent','#e0b5ec','GLR RRS GGL W LRG RGL SGR W GW']
];
const types={S:{name:'Scout',hp:2,speed:2,wind:25,range:36,damage:1,rest:48},
 R:{name:'Runner',hp:3,speed:3,wind:18,range:35,damage:1,rest:45},
 G:{name:'Shield',hp:4,speed:1,wind:30,range:40,damage:1,rest:55},
 L:{name:'Lancer',hp:3,speed:2,wind:34,range:68,damage:2,rest:66},
 W:{name:'Warden',hp:9,speed:1,wind:32,range:60,damage:2,rest:65}};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(rows.map(([name,color,plan],stage)=>{
 let start=0;
 const rooms=plan.split(' ').map((pattern,i)=>{
  const length=580+((i+stage)%3)*60,gate=start+length;
  const room={start,gate,pattern,cache:i%3===1?{x:start+105,y:i%2?TOP+12:BOTTOM-12}:null,
   posts:[...pattern].map((type,j)=>({type,x:start+260+j*100,y:[244,290,260][(i+j)%3]}))};
  start=gate;return room;
 });
 return {name,color,rooms,width:start+100};
}));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const toward=(n,target,max)=>n+clamp(target-n,-max,max);
function spawn(room){return room.posts.map((p,i)=>({...p,...types[p.type],maxHP:types[p.type].hp,face:-1,wait:18+i*20,windup:0,stun:0,flash:0}));}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 return {stage,phase:'playing',tick:0,room:0,body:createBody2D({x:36,y:266}),face:1,hp:MAX_HP,foes:spawn(STAGES[stage].rooms[0]),score:0,defeated:0,cleared:0,relics:0,cacheTaken:false,
  cooldown:0,attackAge:0,attackKind:'light',guardAge:0,dodge:0,dodgeCooldown:0,dodgeHeld:false,dodgeFace:1,inv:0,combo:0,comboTime:0,event:'',notice:'',noticeTime:0};
}
function signal(s,event,notice){s.event=event;s.notice=notice;s.noticeTime=55;}
function strike(s,heavy){
 const reach=heavy?76:52;
 s.attackAge=heavy?15:9;s.attackKind=heavy?'heavy':'light';s.cooldown=heavy?28:15;
 s.combo=s.comboTime?Math.min(9,s.combo+1):1;s.comboTime=70;
 signal(s,heavy?'heavy':'light',heavy?'Crescent kick':'Quick strike');
 const targets=s.foes.filter(e=>e.hp&&Math.abs(e.y-s.body.y)<=22&&(e.x-s.body.x)*s.face>=-9&&(e.x-s.body.x)*s.face<=reach).sort((a,b)=>Math.abs(a.x-s.body.x)-Math.abs(b.x-s.body.x));
 for(const e of targets.slice(0,heavy?2:1)){
  if(e.type==='G'&&!heavy&&!e.stun&&!e.windup){signal(s,'block','Shield held · use heavy');continue;}
  e.hp=Math.max(0,e.hp-(heavy?3:1));e.flash=8;e.stun=heavy?22:9;e.windup=0;
  s.score+=e.hp?20:150;if(!e.hp)s.defeated++;
  signal(s,'hit',heavy?'Crescent impact':'Contact');
 }
}
function enemy(s,e,active){
 if(!e.hp)return;
 if(e.flash)e.flash--;
 if(e.stun){e.stun--;return;}
 const dx=s.body.x-e.x,dy=s.body.y-e.y,d=Math.abs(dx),lane=Math.abs(dy);
 if(e.windup){
  if(--e.windup)return;
  e.wait=e.rest;
  if(d>e.range||lane>19||dx*e.face< -8||s.inv||s.dodge)return;
  if(s.guardAge){
   if(s.guardAge<=9){e.stun=35;s.cooldown=0;s.score+=45;signal(s,'parry','Timed guard · counter now');}
   else signal(s,'block','Guard held');
   return;
  }
  s.hp=Math.max(0,s.hp-e.damage);s.inv=42;s.combo=s.comboTime=0;signal(s,'hurt','Hit · watch the warning ring');
  if(!s.hp)s.phase='lost';return;
 }
 if(e.wait)e.wait--;
 if(!active)return; // at most two attackers advance; other foes hold their posts
 e.face=Math.sign(dx)||e.face;
 if(d>e.range-12)e.x=toward(e.x,s.body.x,e.speed);
 if(lane>9)e.y=toward(e.y,s.body.y,e.speed);
 if(d<=e.range&&lane<=19&&!e.wait)e.windup=e.wind;
}
export function step(s,input={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['left','right','up','down','light','heavy','guard','dodge'].includes(k)||typeof input[k]!=='boolean'))throw TypeError('invalid input');
 if(s.phase!=='playing')return s;
 s.tick++;s.event='';
 if(s.tick>=LIMIT){s.phase='lost';signal(s,'hurt','Time limit reached');return s;}
 for(const k of ['cooldown','attackAge','dodgeCooldown','inv','comboTime','noticeTime'])if(s[k])s[k]--;
 const stage=STAGES[s.stage],room=stage.rooms[s.room];
 const axis=Number(!!input.right)-Number(!!input.left),vertical=Number(!!input.down)-Number(!!input.up);
 if(axis&&!s.dodge)s.face=axis;
 if(input.dodge&&!s.dodgeHeld&&!s.dodgeCooldown){s.dodge=8;s.dodgeFace=s.face;s.dodgeCooldown=65;signal(s,'dodge','Shadow step');}
 s.dodgeHeld=!!input.dodge;s.guardAge=input.guard&&!s.dodge?Math.min(99,s.guardAge+1):0;
 const gate=s.foes.some(e=>e.hp)?room.gate:stage.width;
 const speed=s.dodge?9:s.guardAge?1:s.attackAge?2:3;
 s.body=stepBody2D(s.body,{x:s.dodge?s.dodgeFace:axis,y:s.dodge?0:vertical},{profile:'shmup',bounds:{minX:room.start,maxX:gate,minY:TOP,maxY:BOTTOM},motor:{speed}});
 if(!s.cooldown&&!s.guardAge&&!s.dodge&&(input.heavy||input.light))strike(s,!!input.heavy);
 const active=new Set(s.foes.filter(e=>e.hp).sort((a,b)=>Math.abs(a.x-s.body.x)+Math.abs(a.y-s.body.y)-Math.abs(b.x-s.body.x)-Math.abs(b.y-s.body.y)).slice(0,2));
 for(const e of s.foes){enemy(s,e,active.has(e));if(s.phase==='lost')return s;}
 if(s.dodge)s.dodge--;
 if(room.cache&&!s.cacheTaken&&Math.abs(s.body.x-room.cache.x)<20&&Math.abs(s.body.y-room.cache.y)<18){s.cacheTaken=true;s.relics++;s.score+=100;s.hp=Math.min(MAX_HP,s.hp+2);signal(s,'relic','Recovered relic · +100');}
 if(!s.foes.some(e=>e.hp)&&s.body.x>=room.gate){
  if(s.room<stage.rooms.length-1){
   s.cleared++;s.room++;s.foes=spawn(stage.rooms[s.room]);s.cacheTaken=false;s.hp=Math.min(MAX_HP,s.hp+(room.pattern.includes('W')?4:2));
   s.body=createBody2D({x:room.gate,y:s.body.y});signal(s,'gate','District clear · health restored');
  }else if(s.body.x>=stage.width){s.cleared++;s.phase='won';s.score+=500+s.hp*30;signal(s,'win','Raid complete');}
 }
 return s;
}
