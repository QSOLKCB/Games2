// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {sweepContact2D} from '../vendor/vanillajs/modules/combat2d/index.js';
export const HZ=60,W=640,H=360,FLOOR=318,MAX_HP=5,MAX_CHARGES=4,MAX_SHOTS=8,LIMIT=72000,CAPTURE_TIME=330,RELEASE_TIME=20;
export const ACTIONS=Object.freeze(['left','right','jump','drop','cast','release']);
const plans=[
 ['Dewdrop Harbor','harbor','0PP 1PPT 2TPS 3PTP 4PTS 5TPW'],
 ['The Kite Orchard','orchard','2PTP 4TSP 1PPP 6PTT 3SWP 7TPS'],
 ['Driftglass Canal','harbor','3PST 5TTSP 0PTW 6PSST 2TPS 7TWP'],
 ['Sunspool Terrace','sun','1TTPS 4PST 6PTWP 2SSP 5TTSP 7PWTS 0SWT'],
 ['Moonseed Conservatory','moon','5PSWT 0TPS 3TTSW 6PSSP 2WTSP 1STP 7WWP'],
 ['Rainbell Rookery','orchard','6TSPW 2TTSP 4PSST 7WPTS 0TSWP 5SWW 1TPST'],
 ['Amber Airworks','sun','7TSPW 4STWP 5PSSP 1WTPS 6TSTW 3SWTP 2WSTP 0WTW'],
 ['The Indigo Weatherworks','moon','3TWSP 0SSWT 7PWST 5TSWP 2WSTW 6TTSP 4WPTS 1SWWS'],
 ['Aurora Refuge','orchard','4WSTP 7TSSW 1WPST 6SWTP 3WTST 0SWWT 5TWSP 2WSTW'],
 ['The Floating Sanctuary','harbor','6STWP 2WWSP 5TWST 0STWW 7WSST 3TWWP 1WSTW 4SWWW 7WWTW']
];
// [left,right] for each one-way deck above the full-width floor. Every adjacent
// deck overlaps with a generous jump corridor. Dock and gust remain authored.
const layouts=[
 {decks:[[70,398],[202,572]],dock:70,gust:null},
 {decks:[[240,578],[76,438]],dock:570,gust:null},
 {decks:[[98,488],[250,598],[82,420]],dock:90,gust:[430,560,-1]},
 {decks:[[168,590],[45,380],[210,546]],dock:550,gust:[80,210,1]},
 {decks:[[46,350],[176,562],[280,610]],dock:326,gust:null},
 {decks:[[286,608],[126,520],[40,386]],dock:110,gust:[420,550,-1]},
 {decks:[[80,540],[32,306],[200,582]],dock:510,gust:[100,230,1]},
 {decks:[[92,370],[224,590],[82,454]],dock:300,gust:[330,460,1]}
];
const TYPES={
 P:{name:'Petal puff',armor:1,speed:1,color:'#ffb2d1'},
 T:{name:'Tumblefin',armor:1,speed:2,color:'#fdcf78'},
 S:{name:'Storm mote',armor:2,speed:2,color:'#92d9fa'},
 W:{name:'Crown wisp',armor:3,speed:2,color:'#d6b4ff'}
};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(plans.map(([name,biome,plan],stage)=>({name,biome,rooms:plan.split(' ').map((code,index)=>{
 const layout=layouts[Number(code[0])],decks=[{lo:12,hi:628,y:FLOOR},...layout.decks.map(([lo,hi],i)=>({lo,hi,y:FLOOR-(i+1)*68}))];
 const creatures=[...code.slice(1)].map((type,id)=>{
  const deck=id%decks.length,d=decks[deck],span=d.hi-d.lo-68;
  const x=d.lo+34+((stage*61+index*47+id*109+143)%span);
  return {id,type,deck,x,y:d.y,dir:(id+index)%2?1:-1,homeX:x};
 });
 return {name:'Roost '+(index+1),decks,dock:layout.dock,gust:layout.gust,creatures};
})})));
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const near=(a,b,x,y)=>Math.abs(a.x-b.x)<=x&&Math.abs(a.y-b.y)<=y;
const room=s=>STAGES[s.stage].rooms[s.room];
const motor={speed:5,acceleration:2,drag:3,jumpSpeed:15,gravity:1,fallSpeed:14};
const bounds={minX:-2000,maxX:2000,minY:-2000,maxY:2000};
function freshCreature(e){return {...e,...TYPES[e.type],shell:TYPES[e.type].armor,mode:'free',timer:0,stun:0};}
function enter(s,index){
 s.room=index;const r=room(s);s.creatures=r.creatures.map(freshCreature);s.shots=[];s.carry=null;s.releaseHold=0;s.roomClear=0;
 Object.assign(s.p,{x:r.dock,y:FLOOR,vx:0,vy:0,deck:0,face:r.dock>320?-1:1,castCD:0,regen:0,charges:MAX_CHARGES,inv:75});
}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 const s={stage,room:0,phase:'ready',tick:0,p:{hp:MAX_HP,jumpHeld:false,dropHeld:false,castHeld:false},
  rescued:0,score:0,casts:0,captures:0,escapes:0,pickups:0,drops:0,cargoDrops:0,jumps:0,landings:0,hits:0,gustTicks:0,roomsCleared:0,event:''};
 enter(s,0);return s;
}
function free(e){
 e.mode='free';e.shell=e.armor;e.timer=0;e.stun=30;
}
function hurt(s){
 const p=s.p;if(p.inv||!p.hp)return;
 p.hp--;s.hits++;p.inv=100;s.event='hurt';s.releaseHold=0;
 if(s.carry!==null){const e=s.creatures.find(x=>x.id===s.carry);e.x=e.homeX;free(e);s.carry=null;s.cargoDrops++;}
}
function move(s,input,r){
 const p=s.p,d=Number(!!input.right)-Number(!!input.left);
 if(d)p.face=d;
 const launch=!!input.jump&&!p.jumpHeld&&p.deck!==null;
 const drop=!!input.drop&&!p.dropHeld&&p.deck!==null&&p.deck>0&&!launch;
 p.jumpHeld=!!input.jump;p.dropHeld=!!input.drop;
 if(launch){s.jumps++;s.event='jump';}
 if(drop){p.y+=2;p.deck=null;s.drops++;s.event='drop';}
 // The reviewed motor handles integer acceleration/gravity. Local platform
 // geometry supplies one-way swept feet and only downward landing contacts.
 const m=stepBody2D(createBody2D({x:0,y:1000,vx:p.vx,vy:-p.vy,grounded:launch}),
  {x:d,jump:launch},{profile:'platform',motor:{...motor,speed:s.carry===null?5:4},bounds,groundY:-2000});
 const g=r.gust,air=p.deck===null||launch||drop;
 const wind=air&&g&&p.x>=g[0]&&p.x<=g[1]&&s.tick%180<90?g[2]:0;
 if(wind)s.gustTicks++;
 const nx=clamp(p.x+m.vx+wind,17,W-17);
 p.vx=nx===p.x&&m.vx!==0?0:m.vx;p.x=nx;
 let ny=p.y-m.vy;const falling=m.vy<=0;
 const landing=falling?r.decks.map((a,i)=>({a,i})).filter(({a})=>p.y<=a.y&&ny>=a.y&&p.x>=a.lo+5&&p.x<=a.hi-5).sort((a,b)=>a.a.y-b.a.y)[0]:null;
 const prior=p.deck;p.deck=null;
 if(landing){ny=landing.a.y;p.vy=0;p.deck=landing.i;if(prior!==p.deck){s.landings++;s.event='land';}}
 else p.vy=-m.vy;
 p.y=Math.max(45,ny);
 if(p.y===45&&p.vy<0)p.vy=0;
 // Floor is a continuous collision surface and x is bounded inside its edges.
 if(p.y>=FLOOR){p.y=FLOOR;p.vy=0;p.deck=0;}
}
function projectiles(s){
 const keep=[];
 for(const q of s.shots){
  let best=null;
  for(const e of s.creatures){
   if(e.mode!=='free')continue;
   const c=sweepContact2D({x:q.x,y:q.y,dx:q.vx,dy:0,radius:4},{minX:e.x-12,maxX:e.x+12,minY:e.y-27,maxY:e.y-2});
   if(c&&(!best||c.n*best.c.d<best.c.n*c.d||(c.n*best.c.d===best.c.n*c.d&&e.id<best.e.id)))best={e,c};
  }
  if(best){
   const e=best.e;e.shell--;e.stun=24;
   if(e.shell===0){e.mode='bubble';e.timer=CAPTURE_TIME;s.captures++;s.event='capture';}
   else s.event='shell';
  }else{q.x+=q.vx;q.ttl--;if(q.ttl>0&&q.x>=0&&q.x<=W)keep.push(q);}
 }
 s.shots=keep;
}
function settle(s,r,input){
 const p=s.p;
 if(s.carry===null){
  const e=s.creatures.find(e=>e.mode==='bubble'&&near(p,e,24,23));
  if(e){e.mode='carried';e.timer=0;s.carry=e.id;s.pickups++;s.event='pickup';}
 }
 if(s.carry!==null&&p.deck===0&&Math.abs(p.x-r.dock)<=32&&input.release){
  if(++s.releaseHold>=RELEASE_TIME){
   const e=s.creatures.find(e=>e.id===s.carry);e.mode='rescued';s.carry=null;s.releaseHold=0;s.rescued++;s.score+=100*e.armor;s.event='rescue';
  }
 }else s.releaseHold=0;
}
export function step(s,input={}){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype||Reflect.ownKeys(input).some(k=>!ACTIONS.includes(k)||typeof input[k]!=='boolean'))throw TypeError('invalid controls');
 if(s.phase!=='playing')return s;
 const r=room(s),p=s.p;s.tick++;s.event='';
 if(s.tick>=LIMIT){s.phase='lost';s.event='lost';return s;}
 if(s.roomClear){
  if(++s.roomClear>=36){if(s.room===STAGES[s.stage].rooms.length-1){s.phase='won';s.event='win';}
   else{p.hp=Math.min(MAX_HP,p.hp+2);enter(s,s.room+1);s.event='room';}}
  return s;
 }
 if(p.inv)p.inv--;if(p.castCD)p.castCD--;
 if(p.charges<MAX_CHARGES){if(++p.regen>=48){p.charges++;p.regen=0;}}else p.regen=0;
 move(s,input,r);
 if(input.cast&&!p.castHeld&&!p.castCD&&p.charges&&s.shots.length<MAX_SHOTS){
  p.charges--;p.castCD=13;s.casts++;s.shots.push({x:p.x+p.face*16,y:p.y-14,vx:p.face*12,ttl:19});s.event='cast';
 }
 p.castHeld=!!input.cast;
 for(const e of s.creatures){
  if(e.mode==='bubble'){if(--e.timer<=0){free(e);s.escapes++;s.event='escape';}continue;}
  if(e.mode!=='free')continue;
  if(e.stun){e.stun--;continue;}
  const deck=r.decks[e.deck],speed=e.speed+(e.type==='W'&&(s.tick+e.id*37)%150>=115?2:0);
  e.x=clamp(e.x+e.dir*speed,deck.lo+19,deck.hi-19);
  if(e.x===deck.lo+19||e.x===deck.hi-19)e.dir*=-1;
 }
 projectiles(s);
 settle(s,r,input);
 for(const e of s.creatures)if(e.mode==='free'&&!e.stun&&near(p,e,22,19)){hurt(s);break;}
 if(!p.hp){s.phase='lost';s.event='lost';return s;}
 if(s.creatures.every(e=>e.mode==='rescued')){s.roomsCleared++;s.roomClear=1;s.event='clear';}
 return s;
}
