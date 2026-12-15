// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {sweepContact2D} from '../vendor/vanillajs/modules/combat2d/index.js';

export const HZ=60,W=720,H=420,MAX_HP=6,MAG=7,RELOAD=42,ENTRY=30,EXIT=32,FRONT_LIMIT=3000,LIMIT=54000;
export const ACTIONS=Object.freeze(['left','right','aimLeft','aimRight','aimUp','aimDown','fire','reload','cover']);
const plans=[
 ['Outpost Thaw','frost','0SR 1RSR 2SBS 3RSB 4WSR'],
 ['Glass Reservoir','water','2RBS 4RRS 6SWR 1BRR 5WSB'],
 ['Cinder Foundry','cinder','1RBR 5BSR 3WRR 7RBS 0WBRS 6WRB'],
 ['Silt Canal','water','4RBS 0WRS 2RBRW 6WBRS 1BRR 5HRS'],
 ['Ferrite Ridge','cinder','3WRSB 6RBB 4WRBR 0WBRS 5WBRW 2HBRS'],
 ['White Array','frost','7BWRR 1WRBW 2WRSB 5BBRW 0WBRR 3HWRB'],
 ['Obsidian Yard','night','6WBRW 2BRWB 0WWRB 4RBBW 7WRBW 1WBRW 5HBRW'],
 ['Aether Docks','water','3BRWR 5WRBW 1WWBR 7BRWB 0WBRW 6WRBW 2HWBW'],
 ['Midnight Basin','night','2WWRB 4BRWW 7WBWR 0BWRW 5WRBW 3WWBR 6HWRBW'],
 ['The Last Redoubt','cinder','7WBRW 0WWBR 2WBWR 4BRWW 1HBRW 6WWBR 3HWBW 5HWBRW']
];
// Each authored formation selects its own ordered target composition and a
// layout of screen slots, depth and lateral movement, plus barricade geometry.
const layouts=[
 {cells:[[128,141,2,22],[364,98,3,18],[580,193,1,31],[248,225,1,22],[515,118,3,14]],walls:[[110,42,3],[360,46,4],[610,42,3]]},
 {cells:[[590,139,2,23],[354,96,3,18],[135,199,1,38],[470,224,1,21],[192,117,3,16]],walls:[[94,40,3],[325,40,3],[585,48,4]]},
 {cells:[[110,103,3,18],[320,170,2,23],[560,102,3,22],[195,221,1,26],[485,222,1,22]],walls:[[135,48,4],[382,37,3],[624,38,3]]},
 {cells:[[608,108,3,19],[398,171,2,22],[160,108,3,22],[525,218,1,24],[230,217,1,24]],walls:[[88,38,3],[340,50,4],[550,41,3]]},
 {cells:[[135,221,1,22],[275,111,3,28],[430,171,2,31],[602,105,3,23],[575,227,1,22]],walls:[[147,39,3],[410,43,3],[650,33,4]]},
 {cells:[[585,222,1,23],[445,112,3,26],[290,172,2,32],[117,110,3,20],[145,225,1,20]],walls:[[85,33,4],[310,43,3],[563,39,3]]},
 {cells:[[100,108,3,15],[253,168,2,27],[430,112,3,19],[600,221,1,34],[250,232,1,15]],walls:[[115,45,3],[368,36,3],[590,48,4]]},
 {cells:[[620,108,3,15],[467,168,2,27],[290,112,3,19],[120,221,1,34],[470,232,1,15]],walls:[[130,48,4],[352,36,3],[605,45,3]]}
];
const kinds={
 S:{name:'Sentinel',hp:1,cycle:152,lead:38,radius:28,wall:1,points:100},
 R:{name:'Rover',hp:2,cycle:130,lead:34,radius:33,wall:1,points:170},
 B:{name:'Breaker',hp:2,cycle:162,lead:44,radius:45,wall:2,points:230},
 W:{name:'Bulwark',hp:3,cycle:176,lead:46,radius:36,wall:1,points:330},
 H:{name:'Horizon core',hp:5,cycle:186,lead:48,radius:57,wall:2,points:650}
};
function deepFreeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(deepFreeze);Object.freeze(v);}return v;}
export const STAGES=deepFreeze(plans.map(([name,biome,plan],stage)=>({name,biome,fronts:plan.split(' ').map((code,front)=>{
 const layout=Number(code[0]),l=layouts[layout];
 return {layout,walls:l.walls.map(([x,half,hp],id)=>({id,x,half,hp})),targets:[...code.slice(1)].map((type,id)=>{
  const [bx,by,depth,span]=l.cells[id],k=kinds[type];
  return {id,type,bx,by,depth,span,period:type==='R'?100:174,spawn:id*25+(stage+front+id)%3*5,
   first:k.lead+22+(id*17+front*11+stage*7)%35,offset:(id*19+front*13+stage*5)%80};
 })};
})})));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const aimBounds={minX:12,maxX:708,minY:63,maxY:276},bodyBounds={minX:24,maxX:696,minY:325,maxY:327};
const stageFront=s=>STAGES[s.stage].fronts[s.front];
function triangle(t,p,a){const m=((t%p)+p)%p,h=p/2;return Math.round(-a+2*a*(m<=h?m:p-m)/h);}
function instantiate(t){const k=kinds[t.type];return {...t,...k,maxHP:k.hp,x:t.bx,y:t.by,age:-t.spawn,mode:'waiting',lock:null,warning:0,flash:0};}
function enter(s,index){
 s.front=index;s.frontTick=0;s.entry=ENTRY;s.exit=0;
 const f=stageFront(s);s.walls=f.walls.map(w=>({...w,maxHP:w.hp,flash:0}));
 s.targets=f.targets.map(instantiate);s.body=createBody2D({x:s.walls[1].x,y:326});
 s.aim=createBody2D({x:360,y:163});s.mag=MAG;s.reload=0;s.fireCD=0;s.cover=false;s.inv=0;s.pulse=0;s.lastAim=null;s.beams=[];
}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 const s={stage,front:0,phase:'ready',tick:0,hp:MAX_HP,score:0,shots:0,hits:0,misses:0,shieldHits:0,disabled:0,
  blocks:0,broken:0,evades:0,damage:0,reloads:0,frontsCleared:0,event:''};
 enter(s,0);return s;
}
export function targetBox(e){
 const x=e.type==='H'?36:e.depth===1?29:e.depth===2?24:20;
 const y=e.type==='H'?29:e.depth===1?28:e.depth===2?25:22;
 return {minX:e.x-x,maxX:e.x+x,minY:e.y-y,maxY:e.y+y};
}
export function contactAt(s,x,y){
 return s.targets.filter(e=>e.mode==='active'&&sweepContact2D({x,y,dx:0,dy:0},targetBox(e)))
  .sort((a,b)=>a.depth-b.depth||a.id-b.id)[0]??null;
}
// A barricade covers only the player's entire 12px-wide core, never the gap.
export function shelter(s){return s.walls.find(w=>w.hp>0&&Math.abs(s.body.x-w.x)<=w.half-6)??null;}
export function attackIn(e){
 if(e.mode!=='active')return Infinity;
 if(e.age<=e.first)return e.first-e.age;
 return (e.cycle-(e.age-e.first)%e.cycle)%e.cycle;
}
export function exposed(e){return !['W','H'].includes(e.type)||attackIn(e)<=(e.type==='H'?16:13)||e.age>=e.first&&(e.age-e.first)%e.cycle<40;}
function validate(input){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype)throw TypeError('invalid input');
 const desc=Object.getOwnPropertyDescriptors(input);
 for(const k of Reflect.ownKeys(input)){
  if(!Object.hasOwn(desc[k],'value'))throw TypeError('input must be data');
  if(k==='aim'){
   const a=input.aim,d=a&&Object.getOwnPropertyDescriptors(a);
   if(!a||Object.getPrototypeOf(a)!==Object.prototype||Reflect.ownKeys(a).length!==2||
    !d.x||!d.y||!Object.hasOwn(d.x,'value')||!Object.hasOwn(d.y,'value')||
    !Number.isInteger(a.x)||!Number.isInteger(a.y)||a.x<aimBounds.minX||a.x>aimBounds.maxX||a.y<aimBounds.minY||a.y>aimBounds.maxY)throw TypeError('invalid aim');
  }else if(!ACTIONS.includes(k)||typeof input[k]!=='boolean')throw TypeError('invalid input');
 }
}
function aim(s,input){
 if(input.aim)s.aim=createBody2D(input.aim);
 else s.aim=stepBody2D(s.aim,{x:Number(!!input.aimRight)-Number(!!input.aimLeft),y:Number(!!input.aimDown)-Number(!!input.aimUp)},
  {profile:'shmup',motor:{speed:7},bounds:aimBounds});
}
function hurt(s){if(s.inv||!s.hp)return;s.hp--;s.inv=36;s.damage++;s.event='hurt';}
function shoot(s){
 s.mag--;s.fireCD=12;s.shots++;s.pulse=6;s.lastAim={x:s.aim.x,y:s.aim.y};s.event='pulse';
 const e=contactAt(s,s.aim.x,s.aim.y);
 if(!e){s.misses++;return;}
 if(!exposed(e)){s.shieldHits++;e.flash=6;s.event='shield';return;}
 e.hp--;s.hits++;e.flash=7;s.score+=20;s.event='hit';
 if(!e.hp){e.mode='disabled';e.lock=null;e.warning=0;s.disabled++;s.score+=e.points;s.event='disabled';}
}
function enemyTick(s,e){
 if(e.mode==='disabled')return;
 e.age++;if(e.flash)e.flash--;
 if(e.age<0)return;
 e.mode='active';
 e.x=e.bx+triangle(e.age+e.offset,e.period,e.span);
 e.y=e.by+triangle(e.age+e.offset,202,e.type==='R'?8:4);
 const until=attackIn(e);
 if(until===e.lead){e.lock=s.body.x;e.warning=e.lead;}
 else if(e.warning)e.warning--;
 if(until!==0||e.lock===null)return;
 const x=e.lock;e.lock=null;e.warning=0;
 const blocked=Math.abs(s.body.x-x)<=e.radius+6;
 s.beams.push({x,y:e.y,from:e.x,radius:e.radius,life:8});
 if(!blocked){s.evades++;s.event='evade';return;}
 const wall=s.cover?shelter(s):null;
 if(wall){wall.hp=Math.max(0,wall.hp-e.wall);wall.flash=12;s.blocks++;s.event='block';
  if(!wall.hp){s.broken++;s.event='break';}
 }else hurt(s);
}
export function step(s,input={}){
 validate(input);
 if(s.phase!=='playing')return s;
 s.tick++;s.event='';
 if(s.tick>=LIMIT){s.phase='lost';s.event='lost';return s;}
 if(s.inv)s.inv--;if(s.fireCD)s.fireCD--;if(s.pulse)s.pulse--;
 s.beams=s.beams.filter(b=>--b.life>0);for(const w of s.walls)if(w.flash)w.flash--;
 s.cover=!!input.cover;aim(s,input);
 s.body=stepBody2D(s.body,{x:Number(!!input.right)-Number(!!input.left)},
  {profile:'shmup',motor:{speed:s.cover?4:7},bounds:bodyBounds});
 if(s.entry){s.entry--;return s;}
 if(s.exit){
  if(--s.exit===0){
   if(s.front===STAGES[s.stage].fronts.length-1){s.phase='won';s.event='win';}
   else{s.hp=Math.min(MAX_HP,s.hp+1);enter(s,s.front+1);s.event='advance';}
  }return s;
 }
 if(++s.frontTick>=FRONT_LIMIT){s.phase='lost';s.event='lost';return s;}
 if(s.reload){if(--s.reload===0){s.mag=MAG;s.event='loaded';}}
 else if(input.reload&&s.mag<MAG){s.reload=RELOAD;s.reloads++;s.event='reload';}
 // Resolve shots against the last rendered target pose. Reload/cover take
 // priority; an empty trigger cannot spend a charge or produce a hit.
 if(input.fire&&!s.cover&&!s.reload&&!s.fireCD){if(s.mag)shoot(s);else s.event='empty';}
 if(s.targets.every(e=>e.mode==='disabled')){s.frontsCleared++;s.exit=EXIT;s.event='clear';return s;}
 for(const e of s.targets)enemyTick(s,e);
 if(!s.hp){s.phase='lost';s.event='lost';}
 return s;
}
