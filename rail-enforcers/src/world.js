// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
import {sweepContact2D} from '../vendor/vanillajs/modules/combat2d/index.js';
export const HZ=60,W=640,H=360,MAX_HP=6,MAG=6,RELOAD=36,SCAN=18,APPROACH=36,DEPART=36,STOP_LIMIT=2400,LIMIT=54000;
export const ACTIONS=Object.freeze(['left','right','up','down','fire','reload','scan','cover']);
const plans=[
 ['Harbor Relay','harbor','0DRN 1DDRN 2DSRN 3VDRN 4SDRRN 5WDRN'],
 ['Copper Junction','industrial','2DDRN 4SVRN 6DVRRN 1SDRNN 3WDRN 7VSRN'],
 ['Glassway Terminal','terminal','3DSVRN 6DDRNN 5SVRRN 0WVDRN 7VSDRN 2WSRRN 4DWSRN'],
 ['Rainline Exchange','rain','4VSDRN 1DWRRN 7SSVRN 5VDVRN 3WSRRN 0SWRNN 6WVRRN'],
 ['Amber Transit','industrial','6WSVRN 3DRRSN 5VVSRN 2SWDRN 7WVRRN 4SDWRN 0DWWRN'],
 ['Quayside Grid','harbor','5WDSRN 0VSVRN 4WDRRN 7SDWRN 3VVWRN 2WSRRN 6WWSRN 1SWVRN'],
 ['Indigo Switchyard','rain','7WSVRN 6SWVRN 1VWWRN 4WSRRN 0VSSRN 3DWWRN 2WWVRN 5WSWRN'],
 ['Meridian Concourse','terminal','1WSDVRN 5WSVRN 2VWVRRN 7SSWRN 6WWSRN 0WWVRN 3SVWRRN 4WWWRN'],
 ['The Night Relay','rain','6WSVDRN 0WWVRN 4SWWRN 1VWSRRN 5WVWVRN 2SWSRN 7WWWRN 3WWSRRN'],
 ['The Clear Signal','terminal','0WWSVRN 3VWWRN 6SWVRRN 2WWWRN 5WSWVRN 7WWVRRN 1WWWSRN 4WVWVRN 6WWWRRN']
];
// Screen-space positions, depth (1 near -> 3 far), and movement span.
const layouts=[
 [[95,182,2,16],[224,118,3,18],[500,213,1,43],[355,240,1,22],[552,127,3,20],[195,250,1,21],[390,123,3,14]],
 [[530,188,2,18],[396,116,3,20],[140,218,1,40],[285,246,1,22],[90,116,3,18],[449,244,1,19],[240,125,3,16]],
 [[124,123,3,22],[320,182,2,20],[510,114,3,22],[230,246,1,26],[410,245,1,22],[555,258,1,14],[70,257,1,10]],
 [[528,132,3,22],[315,175,2,24],[108,124,3,18],[412,240,1,25],[220,245,1,27],[87,250,1,14],[550,252,1,15]],
 [[100,240,1,22],[250,112,3,25],[390,202,2,25],[545,119,3,20],[245,250,1,20],[540,252,1,17],[92,115,3,12]],
 [[540,240,1,22],[390,112,3,25],[250,202,2,25],[95,119,3,20],[395,250,1,20],[100,252,1,17],[548,115,3,12]],
 [[96,125,3,18],[242,200,2,26],[380,110,3,25],[520,215,1,50],[103,258,1,15],[388,256,1,23],[540,113,3,16]],
 [[544,125,3,18],[398,200,2,26],[260,110,3,25],[120,215,1,50],[537,258,1,15],[252,256,1,23],[100,113,3,16]]
];
const TYPES={
 D:{name:'Rogue scout',role:'hostile',hp:1,cycle:165,points:100},
 S:{name:'Shield node',role:'hostile',hp:2,cycle:205,points:180},
 V:{name:'Surge unit',role:'hostile',hp:2,cycle:132,points:160},
 W:{name:'Relay warden',role:'hostile',hp:3,cycle:195,points:300},
 R:{name:'Rescue beacon',role:'rescue',hp:1,cycle:0,points:250},
 N:{name:'Service drone',role:'neutral',hp:1,cycle:0,points:0}
};
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
export const STAGES=freeze(plans.map(([name,biome,plan],stage)=>({name,biome,stops:plan.split(' ').map((code,index)=>{
 const cells=layouts[Number(code[0])];
 const targets=[...code.slice(1)].map((type,id)=>{
  const [bx,by,depth,span]=cells[id];
  return {id,type,bx,by,depth:type==='N'?1:depth,span:type==='N'?Math.min(102,bx-43,597-bx):span,spawn:id*30+((stage+index+id)%3)*7,phaseOffset:type==='W'?50+id*7:type==='S'?35+id*6:type==='V'?12+id*4:0,period:type==='V'?88:type==='N'?126:164,offset:(id*21+stage*13+index*9)%60};
 });
 return {name:'Checkpoint '+(index+1),layout:Number(code[0]),targets};
})})));
const bounds={minX:12,maxX:628,minY:52,maxY:318},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stop=s=>STAGES[s.stage].stops[s.stop];
function triangle(t,period,span){
 const m=((t%period)+period)%period,h=period/2;
 return Math.round(-span+2*span*(m<=h?m:period-m)/h);
}
function instantiate(t){
 const a=TYPES[t.type],hp=a.hp;
 return {...t,...a,hp,maxHP:hp,x:t.bx,y:t.by,age:-t.spawn,mode:'waiting',flash:0};
}
function enter(s,index){
 s.stop=index;s.stopTick=0;s.travel=APPROACH;s.depart=0;s.targets=stop(s).targets.map(instantiate);s.scanId=null;s.scanHold=0;
 s.mag=MAG;s.reload=0;s.fireCD=0;s.cover=false;s.inv=0;s.aim=createBody2D({x:320,y:180});
}
export function newRun(stage=0){
 if(!Number.isInteger(stage)||!STAGES[stage])throw RangeError('invalid stage');
 const s={stage,stop:0,phase:'ready',tick:0,hp:MAX_HP,score:0,shots:0,hits:0,misses:0,faults:0,shieldHits:0,
  disabled:0,rescued:0,covers:0,damage:0,reloads:0,stopsCleared:0,event:'',pulse:0,lastAim:null};
 enter(s,0);return s;
}
export function targetBox(e){
 const half=e.depth===1?28:e.depth===2?23:19,h=e.depth===1?30:e.depth===2?25:21;
 return {minX:e.x-half,maxX:e.x+half,minY:e.y-h,maxY:e.y+h};
}
export function contactAt(s,x,y){
 return s.targets.filter(e=>e.mode==='active'&&sweepContact2D({x,y,dx:0,dy:0},targetBox(e)))
  .sort((a,b)=>a.depth-b.depth||a.id-b.id)[0]??null;
}
const attackPhase=e=>(e.age+e.phaseOffset)%e.cycle;
export function attackIn(e){return e.role==='hostile'&&e.mode==='active'?e.cycle-1-attackPhase(e):Infinity;}
export function exposed(e){return e.type!=='S'&&e.type!=='W'||attackPhase(e)<(e.type==='W'?15:20)||attackIn(e)<=(e.type==='W'?38:48);}
function validate(input){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype)throw TypeError('invalid input');
 for(const k of Reflect.ownKeys(input)){
  if(k==='aim'){
   const a=input.aim;
   if(!a||Object.getPrototypeOf(a)!==Object.prototype||Reflect.ownKeys(a).length!==2||!Object.hasOwn(a,'x')||!Object.hasOwn(a,'y')||
    !Number.isInteger(a.x)||!Number.isInteger(a.y)||a.x<bounds.minX||a.x>bounds.maxX||a.y<bounds.minY||a.y>bounds.maxY)throw TypeError('invalid aim');
  }else if(!ACTIONS.includes(k)||typeof input[k]!=='boolean')throw TypeError('invalid input');
 }
}
function hurt(s){if(s.inv||!s.hp)return;s.hp--;s.damage++;s.inv=45;s.event='hurt';}
function aim(s,input){
 if(input.aim)s.aim=createBody2D(input.aim);
 else{
  const x=Number(!!input.right)-Number(!!input.left),y=Number(!!input.down)-Number(!!input.up);
  s.aim=stepBody2D(s.aim,{x,y},{profile:'shmup',motor:{speed:6},bounds});
 }
}
function shoot(s){
 s.mag--;s.fireCD=11;s.shots++;s.pulse=7;s.lastAim={x:s.aim.x,y:s.aim.y};s.event='pulse';
 const e=contactAt(s,s.aim.x,s.aim.y);
 if(!e){s.misses++;return;}
 if(e.role!=='hostile'){
  s.faults++;s.score=Math.max(0,s.score-100);e.flash=10;hurt(s);s.event='fault';return;
 }
 if(!exposed(e)){s.shieldHits++;e.flash=5;s.event='shield';return;}
 e.hp--;s.hits++;e.flash=7;s.score+=25;s.event='hit';
 if(!e.hp){e.mode='disabled';s.disabled++;s.score+=e.points;s.event='disabled';}
}
function scan(s,input){
 const e=input.scan&&!s.cover?contactAt(s,s.aim.x,s.aim.y):null;
 if(!e||e.role!=='rescue'){s.scanId=null;s.scanHold=0;return;}
 if(s.scanId!==e.id){s.scanId=e.id;s.scanHold=0;}
 if(++s.scanHold>=SCAN){e.mode='rescued';s.rescued++;s.score+=e.points;s.scanHold=0;s.scanId=null;s.event='rescued';}
}
function updateTargets(s){
 for(const e of s.targets){
  if(e.mode!=='active'&&e.mode!=='waiting')continue;
  e.age++;if(e.flash)e.flash--;
  if(e.age<0)continue;
  e.mode='active';
  e.x=e.bx+triangle(e.age+e.offset,e.period,e.span);
  e.y=e.by+triangle(e.age+e.offset,192,e.type==='V'?9:5);
  if(attackIn(e)===0){if(s.cover){s.covers++;s.event='cover';}else hurt(s);}
 }
}
export function step(s,input={}){
 validate(input);
 if(s.phase!=='playing')return s;
 s.tick++;s.event='';
 if(s.tick>=LIMIT){s.phase='lost';s.event='lost';return s;}
 if(s.inv)s.inv--;if(s.fireCD)s.fireCD--;if(s.pulse)s.pulse--;
 aim(s,input);s.cover=!!input.cover;
 if(s.travel){s.travel--;return s;}
 if(s.depart){
  if(--s.depart===0){
   if(s.stop===STAGES[s.stage].stops.length-1){s.phase='won';s.event='win';}
   else{s.hp=Math.min(MAX_HP,s.hp+1);enter(s,s.stop+1);s.event='travel';}
  }
  return s;
 }
 if(++s.stopTick>=STOP_LIMIT){s.phase='lost';s.event='lost';return s;}
 if(s.reload){if(--s.reload===0){s.mag=MAG;s.event='loaded';}}
 else if(input.reload&&s.mag<MAG){s.reload=RELOAD;s.reloads++;s.event='reload';}
 // Input is resolved against the last rendered authoritative target pose
 // before target motion. Cover and scan take priority over the pulse.
 if(input.fire&&!input.scan&&!s.cover&&!s.reload&&!s.fireCD){
  if(s.mag)shoot(s);else s.event='empty';
 }
 scan(s,input);
 if(s.hp&&s.targets.every(e=>e.role==='neutral'||e.mode==='disabled'||e.mode==='rescued')){
  s.stopsCleared++;s.depart=DEPART;s.event='clear';return s;
 }
 updateTargets(s);
 if(!s.hp){s.phase='lost';s.event='lost';}
 return s;
}
