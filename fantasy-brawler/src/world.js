// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
export const HZ=60,TOP=214,BOTTOM=322,MAX_HP=12,MAX_RUNES=6,LIMIT=54000,REVIVE=42,TETHER=430;
export const ACTIONS=Object.freeze(['left','right','up','down','light','heavy','guard','magic','revive']);
export const HEROES=Object.freeze([
 Object.freeze({name:'Aster',color:'#e5bd72',light:2,heavy:4,reach:70,heavyTime:27}),
 Object.freeze({name:'Bracken',color:'#82cbb0',light:2,heavy:5,reach:76,heavyTime:32})
]);
// Each space-delimited formation defines a distinct arena on the pilgrimage.
// T thornling, R reaver, B bastion, H hexer, C colossus.
const plans=[
 ['Fern Causeway','woods','#a8c991','TT TR B THR C'],
 ['Amber Crossing','dunes','#e7be83','TR TB RH RRB TC'],
 ['Hollow Orchard','woods','#c7cf86','RT BH TTR RHB HB C'],
 ['Saltfire Gallery','cavern','#d49c82','HB TTR RH BRH TR HC'],
 ['Ivory Viaduct','ruins','#b8d8d7','RB HTR BRH TC RBH H C'],
 ['Frostmere Steps','frost','#a8c8ec','TH RRB HTB BRH C RH BC'],
 ['The Bell Vault','cavern','#d2ade7','BRH RHT TC BRB HHR TR HC'],
 ['Sunken Observatory','ruins','#a3c8e4','HTB RRB C TRH BBH RHC HT C'],
 ['Crimson Mesa','dunes','#efa789','RHB BRR HRC RTH HBH TC RB HC'],
 ['Crown of Echoes','frost','#f5d48b','BHR RHT HBC RRB HTB RC BRH HHC C']
];
const TYPES={
 T:{name:'Thornling',hp:2,speed:3,range:30,wind:20,rest:45,damage:1},
 R:{name:'Reaver',hp:4,speed:2,range:42,wind:26,rest:50,damage:1},
 B:{name:'Bastion',hp:5,speed:1,range:42,wind:30,rest:62,damage:2},
 H:{name:'Hexer',hp:3,speed:1,range:145,wind:38,rest:70,damage:2},
 C:{name:'Colossus',hp:16,speed:1,range:78,wind:36,rest:64,damage:3}
};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(plans.map(([name,biome,color,plan],stage)=>{
 let start=0;
 const rooms=plan.split(' ').map((formation,i)=>{
  const gate=start+630+((stage+i)%3)*65+(formation.includes('C')?80:0);
  const posts=[...formation].map((type,j)=>({type,x:start+275+j*96,y:[248,300,273][(i+j+stage)%3]}));
  const room={start,gate,formation,posts,altar:{x:gate-89,y:[TOP+24,BOTTOM-24,268][(stage+i)%3]},
   spring:i%3===1?{x:start+110,y:i%2?TOP+15:BOTTOM-15}:null};
  start=gate;return room;
 });
 return {name,biome,color,rooms,width:start};
}));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),toward=(x,t,m)=>x+clamp(t-x,-m,m);
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const near=(a,b,x=24,y=19)=>Math.abs(a.x-b.x)<=x&&Math.abs(a.y-b.y)<=y;
const living=s=>s.heroes.filter(p=>p.hp);
const liveFoes=s=>s.foes.filter(e=>e.hp);
function spawnHero(id,x,y){return {id,body:createBody2D({x,y}),hp:MAX_HP,runes:4,face:1,cooldown:0,attackAge:0,attackKind:'light',
 guardAge:0,magicHeld:false,inv:0,reviveProgress:0,casts:0,hits:0,parries:0};}
function roomEnemies(room,mode,stage){
 return room.posts.map((p,i)=>{
  const t=TYPES[p.type],hp=t.hp+(p.type==='C'?(mode==='coop'?8:0)+Math.floor(stage/3)*2:mode==='coop'&&p.type!=='T'?1:0);
  return {...p,...t,hp,maxHP:hp,id:i,face:-1,wait:20+i*12,windup:0,windKind:'slash',stun:0,flash:0,open:0,cycle:0,aim:null};
 });
}
function enter(s,index){
 const room=STAGES[s.stage].rooms[index];s.room=index;s.foes=roomEnemies(room,s.mode,s.stage);
 s.sealed=true;s.springTaken=false;s.reviveUsed=false;s.effects=[];
}
export function newRun(stage=0,mode='solo'){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 if(mode!=='solo'&&mode!=='coop')throw RangeError('invalid mode');
 const s={stage,mode,phase:'playing',tick:0,room:0,heroes:[spawnHero(0,36,268)],foes:[],score:0,defeated:0,cleared:0,seals:0,bosses:0,revives:0,spells:0,blocks:0,springs:0,wardBreaks:0,event:'',notice:'',noticeTime:0};
 if(mode==='coop'){s.heroes[0].body=createBody2D({x:36,y:251});s.heroes.push(spawnHero(1,36,286));}
 enter(s,0);return s;
}
function signal(s,event,notice){s.event=event;s.notice=notice;s.noticeTime=62;}
function damage(s,e,p,n,kind){
 const dx=p.body.x-e.x;
 if(e.type==='B'&&kind==='light'&&!e.stun&&!e.windup&&dx*e.face>=-6){signal(s,'block','Bastion shield · heavy strike or flank');return;}
 if(e.type==='C'&&!e.open){
  if(kind!=='magic'){signal(s,'block','Colossus ward · wait for recovery or cast');return;}
  e.open=83;s.wardBreaks++;e.windup=0;e.wait=50;e.aim=null;
  signal(s,'break','Ward shattered');
 }
 e.hp=Math.max(0,e.hp-n);e.flash=8;
 if(e.type!=='C'){e.stun=kind==='heavy'?23:kind==='magic'?30:10;e.windup=0;e.aim=null;}
 p.hits++;s.score+=e.hp?25:140;
 if(!e.hp){s.defeated++;if(e.type==='C'){s.bosses++;s.score+=300;}}
 if(s.event!=='break')signal(s,'hit',kind==='magic'?'Runic burst':'Contact');
}
function strike(s,p,heavy){
 const hero=HEROES[p.id],reach=heavy?hero.reach:49;
 p.attackAge=heavy?16:10;p.attackKind=heavy?'heavy':'light';p.cooldown=heavy?hero.heavyTime:15;
 signal(s,heavy?'heavy':'light',heavy?'Charged cut':'Quick cut');
 const targets=liveFoes(s).filter(e=>Math.abs(e.y-p.body.y)<=(heavy?25:20)&&(e.x-p.body.x)*p.face>=-8&&(e.x-p.body.x)*p.face<=reach)
  .sort((a,b)=>Math.abs(a.x-p.body.x)-Math.abs(b.x-p.body.x)||a.id-b.id);
 for(const e of targets.slice(0,heavy?2:1))damage(s,e,p,heavy?hero.heavy:hero.light,heavy?'heavy':'light');
}
function cast(s,p){
 if(p.runes<2){signal(s,'empty','Need two runes to cast');return;}
 p.runes-=2;p.casts++;s.spells++;p.cooldown=41;p.attackAge=24;p.attackKind='magic';
 s.effects.push({x:p.body.x,y:p.body.y,age:24});signal(s,'magic','Runic burst');
 for(const e of liveFoes(s))if(near(e,p.body,126,47))damage(s,e,p,4,'magic');
}
function updateHero(s,p,input,room){
 if(!p.hp){p.guardAge=p.reviveProgress=0;p.magicHeld=!!input.magic;return;}
 for(const k of ['cooldown','attackAge','inv'])if(p[k])p[k]--;
 const x=Number(!!input.right)-Number(!!input.left),y=Number(!!input.down)-Number(!!input.up);
 if(x)p.face=x;
 p.guardAge=input.guard?Math.min(99,p.guardAge+1):0;
 const other=living(s).find(h=>h!==p);
 const minX=other?Math.max(room.start,other.body.x-TETHER):room.start;
 const limit=s.sealed?room.gate-22:room.gate;
 const maxX=other?Math.min(limit,other.body.x+TETHER):limit;
 const speed=p.guardAge?1:p.attackAge?2:4;
 p.body=stepBody2D(p.body,{x,y},{profile:'shmup',bounds:{minX,maxX,minY:TOP,maxY:BOTTOM},motor:{speed}});
 if(input.magic&&!p.magicHeld&&!p.guardAge&&!p.cooldown)cast(s,p);
 else if(!p.cooldown&&!p.guardAge&&(input.heavy||input.light))strike(s,p,!!input.heavy);
 p.magicHeld=!!input.magic;
}
function hurt(s,p,e,kind){
 if(p.inv||!p.hp)return;
 const frontal=(e.x-p.body.x)*p.face>=-8;
 if(p.guardAge&&kind==='slash'&&frontal){
  s.blocks++;if(p.guardAge<=9){p.parries++;p.cooldown=0;if(e.type!=='C')e.stun=30;s.score+=40;signal(s,'parry','Parry · counter!');}
  else signal(s,'block','Guard held');
  return;
 }
 // A held guard softens but cannot fully absorb area magic.
 const n=p.guardAge&&kind!=='slash'?1:e.damage;
 p.hp=Math.max(0,p.hp-n);p.inv=48;p.reviveProgress=0;signal(s,'hurt',p.hp?'Hit · leave the amber warning':'Companion down');
 if(!p.hp){p.attackAge=p.guardAge=0;}
}
function chooseTarget(s,e){return living(s).sort((a,b)=>distance(a.body,e)-distance(b.body,e)||a.id-b.id)[0];}
function enemy(s,e,active){
 if(!e.hp)return;
 if(e.flash)e.flash--;if(e.open)e.open--;
 if(e.stun){e.stun--;return;}
 if(e.windup){
  if(--e.windup)return;
  e.wait=e.rest;
  const kind=e.windKind;
  if(e.type==='C'){e.open=82;e.cycle++;}
  for(const p of living(s)){
   const b=p.body;
   const hit=kind==='hex'?near(b,e.aim,29,21):kind==='quake'?near(b,e,88,36):
    Math.abs(b.x-e.x)<=e.range&&Math.abs(b.y-e.y)<=22&&(b.x-e.x)*e.face>=-8;
   if(hit)hurt(s,p,e,kind);
  }
  e.aim=null;return;
 }
 if(e.wait)e.wait--;if(!active)return;
 const target=chooseTarget(s,e);if(!target)return;
 const b=target.body,dx=b.x-e.x,dy=b.y-e.y;
 e.face=Math.sign(dx)||e.face;
 const range=e.type==='H'?102:e.type==='C'?53:e.range-12;
 if(Math.abs(dx)>range)e.x=toward(e.x,b.x,e.speed);
 if(Math.abs(dy)>9)e.y=toward(e.y,b.y,e.speed);
 if(!e.wait&&Math.abs(b.x-e.x)<=e.range&&Math.abs(b.y-e.y)<=22){
  e.windKind=e.type==='H'?'hex':e.type==='C'&&e.cycle%2===1?'quake':'slash';
  e.windup=e.type==='C'&&e.windKind==='quake'?43:e.wind;
  e.aim=e.windKind==='hex'?{x:b.x,y:b.y}:null;
  // The ward drops only after the telegraphed attack resolves (or by magic).
  if(e.type==='C')e.open=0;
 }
}
function revival(s,inputs){
 if(s.mode!=='coop')return;
 const [a,b]=s.heroes;
 for(const [p,q] of [[a,b],[b,a]]){
  if(!s.reviveUsed&&p.hp&&!q.hp&&inputs[p.id].revive&&!p.guardAge&&near(p.body,q.body,38,27)){
   if(++p.reviveProgress===REVIVE){q.hp=5;q.inv=80;q.cooldown=q.attackAge=0;q.body=createBody2D({x:p.body.x,y:clamp(p.body.y+(q.id?15:-15),TOP,BOTTOM)});p.reviveProgress=0;s.reviveUsed=true;s.revives++;signal(s,'revive','Companion revived');}
  }else p.reviveProgress=0;
 }
}
function dataRecord(value,keys,booleans=false){
 if(!value||![Object.prototype,null].includes(Object.getPrototypeOf(value)))return false;
 const descriptors=Object.getOwnPropertyDescriptors(value);
 return Reflect.ownKeys(value).every(k=>keys.includes(k)&&Object.hasOwn(descriptors[k],'value')&&(!booleans||typeof descriptors[k].value==='boolean'));
}
function validateInput(input,mode){
 if(!dataRecord(input,['p1','p2']))throw TypeError('invalid input');
 const inputs=['p1','p2'].map(k=>Object.hasOwn(input,k)?input[k]:{});
 for(const p of inputs)if(!dataRecord(p,ACTIONS,true))throw TypeError('invalid player input');
 if(mode==='solo'&&Object.values(inputs[1]).some(Boolean))throw RangeError('second player unavailable in solo');
 return inputs;
}
export function step(s,input={}){
 const inputs=validateInput(input,s.mode);
 if(s.phase!=='playing')return s;
 s.event='';if(++s.tick>=LIMIT){s.phase='lost';signal(s,'hurt','Trial timed out');return s;}
 if(s.noticeTime)s.noticeTime--;
 s.effects=s.effects.filter(e=>--e.age>0);
 const stage=STAGES[s.stage],room=stage.rooms[s.room];
 for(const p of s.heroes)updateHero(s,p,inputs[p.id],room);
 const ranks=liveFoes(s).sort((a,b)=>Math.min(...living(s).map(p=>distance(a,p.body)))-Math.min(...living(s).map(p=>distance(b,p.body)))||a.id-b.id);
 const active=new Set(ranks.slice(0,s.mode==='coop'?3:2));
 for(const e of s.foes){enemy(s,e,active.has(e));if(!living(s).length){s.phase='lost';return s;}}
 revival(s,inputs);
 if(room.spring&&!s.springTaken&&living(s).some(p=>near(p.body,room.spring))){
  s.springTaken=true;s.springs++;for(const p of living(s)){p.hp=Math.min(MAX_HP,p.hp+2);p.runes=Math.min(MAX_RUNES,p.runes+2);}signal(s,'spring','Wellspring · vitality and runes restored');
 }
 if(s.sealed&&!liveFoes(s).length&&living(s).some(p=>near(p.body,room.altar,28,21))){
  s.sealed=false;s.seals++;s.score+=220;for(const p of living(s))p.runes=Math.min(MAX_RUNES,p.runes+1);
  signal(s,'seal','Seal recovered · gate open');
 }
 const party=living(s);
 if(!s.sealed&&party.some(p=>p.body.x===room.gate)&&party.every(p=>p.body.x>=room.gate-40)){
  s.cleared++;
  if(s.room===stage.rooms.length-1){s.phase='won';s.score+=500+s.heroes.reduce((n,p)=>n+p.hp*25,0);signal(s,'win','Trial complete');}
  else{
   for(const p of s.heroes){
    if(!p.hp){p.hp=5;s.revives++;}else p.hp=Math.min(MAX_HP,p.hp+3);
    p.runes=Math.min(MAX_RUNES,p.runes+1);p.body=createBody2D({x:room.gate+36,y:s.mode==='solo'?268:p.id?286:251});
    p.attackAge=p.guardAge=p.cooldown=p.reviveProgress=0;p.inv=36;
   }
   enter(s,s.room+1);signal(s,'gate','Trail cleared · party restored');
  }
 }
 return s;
}
