// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {sweepContact2D} from '../vendor/vanillajs/modules/combat2d/index.js';
export const HZ=60,TOP=216,BOTTOM=322,MAX_HP=12,MAX_CHARGES=8,LIMIT=54000,MAX_SHOTS=32;
export const ACTIONS=Object.freeze(['left','right','up','down','jump','slash','throw','guard','light']);
const plans=[
 ['Paper Lantern Wharf','wharf','#ffc479','RR GS K! SR RG W'],
 ['Cedar Stair','cedar','#b5dfaa','RK G!S RRS GK S!K RW'],
 ['Copper Roofs','roof','#ffac83','GRS K!R SS RGK G!R KW W'],
 ['Saltwind Bridge','wharf','#a3dfdf','SK R!GR GG KRS W S!K GW'],
 ['Moon Bell Court','cedar','#cfb8f2','GK RRS S!GK WR KK GR!S W KW'],
 ['The Glass Kiln','kiln','#f9aa7d','RSW G!K RRG SSK G!S W KGR SW'],
 ['Ivory Aqueduct','wharf','#b0dce5','GKS WR R!KK GSS WG K!R RGS KW W'],
 ['The Indigo Spire','roof','#b1b9ff','SWR K!GK RRK GS!S W GRK KSW GR W'],
 ['Ember Archive','kiln','#ffc18b','GWR K!SS RRK WG!S GK WR KS!G GKW W'],
 ['The Dawn Accord','cedar','#f7dc94','RGS W K!GK WRS GG!K SSW KR!G GW KSW W']
];
const types={
 R:{name:'Rushblade',hp:3,speed:2,reach:37,wind:22,rest:43,z:0,color:'#ca7867'},
 G:{name:'Wardbearer',hp:5,speed:1,reach:41,wind:28,rest:54,z:0,color:'#b5ab77'},
 S:{name:'Threadcaster',hp:3,speed:1,reach:170,wind:33,rest:75,z:0,color:'#b88bd4'},
 K:{name:'Kite sentinel',hp:3,speed:1,reach:145,wind:34,rest:65,z:44,color:'#96d7dc'},
 W:{name:'Lantern warden',hp:14,speed:1,reach:70,wind:36,rest:60,z:0,color:'#efac64'}
};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(plans.map(([name,biome,color,plan],stage)=>{
 let start=0;
 const rooms=plan.split(' ').map((code,i)=>{
  const gate=start+690+((i+stage)%3)*58+(code.includes('W')?64:0);
  const posts=[...code.replace('!','')].map((type,j)=>({type,x:start+290+j*107,y:[248,300,274][(i+j+stage)%3]}));
  const room={start,gate,posts,beam:code.includes('!')?start+185:null,lantern:{x:gate-86,y:[248,300,274][(i+stage)%3]}};
  start=gate;return room;
 });
 return {name,biome,color,rooms,width:start};
}));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),towards=(x,t,m)=>x+clamp(t-x,-m,m);
const near=(a,b,x,y)=>Math.abs(a.x-b.x)<=x&&Math.abs(a.y-b.y)<=y;
const height=e=>e.type==='W'?43:30;
const overlap=(lo,hi,e)=>lo<=e.z+height(e)&&hi>=e.z;
const front=(e,sourceX)=>(sourceX-e.x)*e.face>=0;
const active=s=>s.foes.filter(e=>e.hp>0);
function enter(s,i){
 const r=STAGES[s.stage].rooms[i];s.room=i;s.lit=false;s.beamCrossed=false;s.hold=0;s.shots=[];
 s.foes=r.posts.map((p,id)=>{const t=types[p.type],hp=t.hp+(p.type==='W'?Math.floor(s.stage/3)*2:0);
 return {...p,...t,id,hp,maxHP:hp,face:-1,wait:18+id*12,windup:0,aim:null,stun:0,flash:0,open:0,cycle:0};});
}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw new RangeError('invalid stage');
 const s={stage,phase:'ready',tick:0,room:0,p:{body:createBody2D({x:42,y:274}),z:0,vz:0,face:1,hp:MAX_HP,charges:6,
  slashCD:0,throwCD:0,guardAge:0,inv:0,attack:0,jumpHeld:false,throwHeld:false},
  shots:[],nextId:1,score:0,kills:0,slashes:0,throws:0,reflections:0,blocks:0,jumps:0,airHits:0,throwHits:0,beamTrips:0,beamAvoids:0,
  lanterns:0,event:null};
 enter(s,0);return s;
}
function cue(s,event){s.event=event;}
function hit(s,e,damage,kind,x){
 if(!e.hp)return false;
 if((e.type==='G'||e.type==='W')&&!e.open&&!e.stun&&kind!=='air'&&kind!=='reflect'&&front(e,x)){
  cue(s,'block');return false;
 }
 e.hp=Math.max(0,e.hp-damage);e.flash=7;
 if(kind==='air')s.airHits++;
 if(kind==='throw'||kind==='reflect')s.throwHits++;
 if(!e.hp){s.kills++;s.score+=e.type==='W'?500:100;cue(s,'defeat');}
 else{if(!e.windup)e.stun=kind==='air'?10:5;cue(s,'hit');}
 return true;
}
function hurt(s,damage,sourceX,blockable=true){
 const p=s.p;
 if(p.inv)return;
 if(blockable&&p.guardAge&&front({...p.body,face:p.face},sourceX)){s.blocks++;cue(s,'block');return;}
 p.hp=Math.max(0,p.hp-damage);p.inv=42;cue(s,'hurt');
}
function addShot(s,x,y,z,vx,team,kind,damage){
 if(s.shots.length>=MAX_SHOTS)return false;
 s.shots.push({id:s.nextId++,x,y,z,vx,team,kind,damage,ttl:32});return true;
}
function slash(s){
 const p=s.p,air=p.z>=17,b=p.body;
 p.slashCD=air?18:22;p.attack=13;s.slashes++;cue(s,'slash');
 const targets=active(s).filter(e=>near(b,e,air?72:54,25)&&(e.x-b.x)*p.face>=-8&&overlap(Math.max(0,p.z-(air?20:0)),p.z+(air?40:33),e))
 .sort((a,b2)=>Math.abs(a.x-b.x)-Math.abs(b2.x-b.x)||a.id-b2.id);
 for(const e of targets.slice(0,air?2:1))hit(s,e,air?3:2,air?'air':'slash',b.x);
}
function resolveShots(s,r){
 const keep=[],p=s.p,b=p.body;
 for(const q of s.shots){
  const targets=q.team==='hero'?active(s):[{...b,z:p.z,type:'player',id:-1}];
  let best=null;
  for(const e of targets){
   if(q.z<e.z||q.z>e.z+height(e))continue;
   const c=sweepContact2D({x:q.x,y:q.y,dx:q.vx,dy:0,radius:3},{minX:e.x-14,maxX:e.x+14,minY:e.y-11,maxY:e.y+11});
   if(c&&(!best||c.n*best.c.d<best.c.n*c.d||(c.n*best.c.d===best.c.n*c.d&&e.id<best.e.id)))best={e,c};
  }
  if(best){
   if(q.team==='hero')hit(s,best.e,q.damage,q.kind,q.x);
   else if(p.guardAge&&q.vx*p.face<0&&p.guardAge<=10){
    s.reflections++;s.score+=15;cue(s,'reflect');
    keep.push({...q,x:b.x+p.face*19,y:b.y,vx:-q.vx,team:'hero',kind:'reflect',damage:3,ttl:32});
   }else hurt(s,q.damage,q.x);
   continue;
  }
  q.x+=q.vx;q.ttl--;
  if(q.ttl>0&&q.x>=r.start&&q.x<=r.gate)keep.push(q);
 }
 s.shots=keep;
}
function enemies(s,r){
 const p=s.p,b=p.body;
 for(const e of active(s)){
  if(e.flash)e.flash--;if(e.open)e.open--;if(e.stun){e.stun--;continue;}
  if(e.windup){
   if(--e.windup===0){
    const a=e.aim;e.aim=null;e.wait=e.rest;e.open=e.type==='W'?34:e.type==='G'?24:0;
    if(a.kind==='bolt')addShot(s,e.x+a.face*18,a.y,a.z,a.face*10,'enemy','bolt',e.type==='W'?2:1);
    else if(p.z<24&&near(b,a,e.reach,23)&&(b.x-a.x)*a.face>=-8)hurt(s,e.type==='W'?2:1,a.x);
    cue(s,'strike');
   }
   continue;
  }
  if(e.wait)e.wait--;
  const dx=b.x-e.x,dy=b.y-e.y;
  if(Math.abs(dx)>380)continue;
  e.face=dx<0?-1:1;
  const ranged=e.type==='S'||e.type==='K'||(e.type==='W'&&e.cycle%2===1),reach=ranged?e.type==='W'?180:e.reach:e.reach;
  if(Math.abs(dx)<=reach&&Math.abs(dy)<=20&&!e.wait){
   e.windup=e.wind;e.cycle++;
   e.aim={x:e.x,y:e.y,z:e.z+18,face:e.face,kind:ranged?'bolt':'sweep'};
   continue;
  }
  if(Math.abs(dx)>reach-9)e.x=towards(e.x,b.x,e.speed);
  else if(ranged&&Math.abs(dx)<48)e.x=clamp(e.x-e.face*e.speed,r.start+30,r.gate-35);
  e.y=clamp(towards(e.y,b.y,e.speed),TOP+8,BOTTOM-8);
 }
}
export function step(s,input={}){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype||Reflect.ownKeys(input).some(k=>!ACTIONS.includes(k)||typeof input[k]!=='boolean'))throw TypeError('invalid input');
 if(s.phase!=='playing')return s;
 const r=STAGES[s.stage].rooms[s.room],p=s.p;
 s.tick++;s.event=null;
 if(p.inv)p.inv--;if(p.slashCD)p.slashCD--;if(p.throwCD)p.throwCD--;if(p.attack)p.attack--;
 if(input.jump&&!p.jumpHeld&&!p.z){p.vz=10;s.jumps++;cue(s,'jump');}
 p.jumpHeld=!!input.jump;
 if(p.vz||p.z){p.z=Math.max(0,p.z+p.vz);p.vz--;if(!p.z)p.vz=0;}
 p.guardAge=input.guard&&!p.z?Math.min(100,p.guardAge+1):0;
 const dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up);
 if(dx)p.face=Math.sign(dx);
 const oldX=p.body.x;
 p.body=stepBody2D(p.body,{x:dx,y:dy},{profile:'shmup',bounds:{minX:r.start+18,maxX:r.gate-18,minY:TOP+8,maxY:BOTTOM-8},motor:{speed:p.guardAge?2:p.z?5:4}});
 if(r.beam!==null&&!s.beamCrossed&&oldX<r.beam&&p.body.x>=r.beam){
  s.beamCrossed=true;
  if(p.z>=24){s.beamAvoids++;s.score+=30;cue(s,'clear');}
  else{s.beamTrips++;hurt(s,2,r.beam,false);}
 }
 if(input.slash&&!p.slashCD&&!p.guardAge)slash(s);
 if(input.throw&&!p.throwHeld&&!p.throwCD&&!p.guardAge){
  if(p.charges&&addShot(s,p.body.x+p.face*18,p.body.y,p.z+18,p.face*14,'hero','throw',2)){
   p.charges--;p.throwCD=20;s.throws++;cue(s,'throw');
  }else if(!p.charges)cue(s,'empty');
 }
 p.throwHeld=!!input.throw;
 enemies(s,r);resolveShots(s,r);
 if(!p.hp||s.tick>=LIMIT){s.phase='lost';cue(s,'lost');return s;}
 if(!s.lit&&!active(s).length&&!p.z&&near(p.body,r.lantern,25,20)&&input.light){
  if(++s.hold>=24){s.lit=true;s.lanterns++;s.score+=150;p.charges=Math.min(MAX_CHARGES,p.charges+2);p.hp=Math.min(MAX_HP,p.hp+3);cue(s,'light');}
 }else if(!s.lit)s.hold=0;
 if(s.lit&&p.body.x>=r.gate-18){
  if(s.room===STAGES[s.stage].rooms.length-1){s.phase='won';cue(s,'win');}
  else{enter(s,s.room+1);p.body=createBody2D({x:r.gate+22,y:p.body.y});p.z=0;p.vz=0;cue(s,'gate');}
 }
 return s;
}
