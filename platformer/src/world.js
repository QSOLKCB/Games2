// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';
export const U=256,HZ=60,LIMIT=18000,W=14*U,H=22*U,FLOOR=270;
const rows=[
 ['Verdant Relay',1280,[[320,380],[860,920]],[[180,220,65],[600,216,80]],640,'#57d7a1'],
 ['Copper Orchard',1400,[[350,420],[970,1040]],[[190,210,90],[700,224,75]],720,'#e6ae61'],
 ['Glasswater Steps',1480,[[340,422],[1010,1092]],[[180,220,64],[700,214,90]],760,'#70d5fa'],
 ['Lantern Marsh',1520,[[300,376],[760,825],[1190,1278]],[[140,218,84],[980,222,72]],630,'#b1e879'],
 ['Windmill Ridge',1600,[[350,438],[1100,1190]],[[180,210,72],[800,226,88]],850,'#f1ca75'],
 ['Emberworks',1640,[[300,386],[800,890],[1280,1376]],[[160,224,72],[1080,210,76]],700,'#ff956d'],
 ['Cloudglass',1720,[[340,432],[910,1000],[1370,1466]],[[170,218,78],[660,220,70]],810,'#a4b8ff'],
 ['Moonroot Vault',1800,[[320,416],[880,976],[1430,1526]],[[160,210,76],[1140,226,76]],750,'#d7a3ff'],
 ['Storm Loom',1880,[[360,460],[980,1080],[1510,1610]],[[180,226,90],[1250,210,76]],890,'#85e8db'],
 ['The Spiral Crown',2000,[[340,440],[980,1080],[1600,1700]],[[180,212,82],[1240,210,84],[1780,222,64]],840,'#ffe080']
];
const box=(x,y,w,h)=>({x:x*U,y:y*U,w:w*U,h:h*U});
function freeze(o){if(o&&typeof o==='object'){for(const x of Object.values(o))freeze(x);Object.freeze(o);}return o;}
export const STAGES=freeze(rows.map(([name,firstWidth,gaps,ledges,checkpoint,color],index)=>{
 // A second district uses separately authored gap rhythm, ledges and patrols.
 const extension=[
  [1680,[[210,280],[1120,1200]],[[460,216,76],[1440,220,76]],[[720,750]]],
  [1780,[[230,310],[1220,1310]],[[510,222,92],[1550,214,76]],[[800,830]]],
  [1940,[[180,264],[1120,1204],[1540,1630]],[[450,212,82]],[[740,770]]],
  [2000,[[260,344],[1180,1270],[1600,1690]],[[510,214,70]],[[800,830]]],
  [2100,[[190,286],[1150,1240],[1690,1790]],[[480,210,84]],[[750,780]]],
  [2180,[[290,382],[1270,1366],[1760,1860]],[[570,220,76]],[[870,900]]],
  [2240,[[240,336],[1230,1324],[1820,1920]],[[520,216,90]],[[820,850]]],
  [2340,[[290,390],[1320,1420],[1920,2020]],[[640,212,92]],[[900,930]]],
  [2420,[[210,310],[1260,1360],[2000,2100]],[[560,210,92]],[[850,890]]],
  [2580,[[280,380],[1390,1490],[2160,2260]],[[620,214,92],[1800,210,92]],[[930,960]]]
 ][index];
 const [extra,chasms,platforms,patrols]=extension,width=firstWidth+extra;
 gaps=[...gaps,...chasms.map(([lo,hi])=>[firstWidth+lo,firstWidth+hi])];
 ledges=[...ledges,...platforms.map(([x,y,w])=>[firstWidth+x,y,w])];
 const enemies=patrols.map(([lo,hi])=>[firstWidth+lo,firstWidth+hi]);
 let start=0;const solids=[];for(const [lo,hi] of gaps){solids.push(box(start,FLOOR,lo-start,120));start=hi;}solids.push(box(start,FLOOR,width-start,120));
 return {name,width,gaps,ledges,checkpoint,secondCheckpoint:firstWidth+30,enemies,color,solids:[...solids,...ledges.map(([x,y,w])=>box(x,y,w,10))],coils:[box(110,FLOOR-20,16,20),box(firstWidth-135,FLOOR-20,16,20),box(width-135,FLOOR-20,16,20)],gems:ledges.map(([x,y,w])=>box(x+w/2-6,y-16,12,14))};
}));
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
// ARCADE2 A2-002A rectangular contact and jump policy; original game owns geometry.
export function sweep(a,delta,axis,solids){
 const other=axis==='x'?'y':'x',size=axis==='x'?'w':'h',os=axis==='x'?'h':'w';let d=delta;
 for(const b of solids){
  if(a[other]>=b[other]+b[os]||a[other]+a[os]<=b[other])continue;
  if(d>0&&a[axis]+a[size]<=b[axis])d=Math.min(d,b[axis]-a[axis]-a[size]);
  else if(d<0&&a[axis]>=b[axis]+b[size])d=Math.max(d,b[axis]+b[size]-a[axis]);
 }return d;
}
const bounds={minX:-100000,maxX:100000,minY:-100000,maxY:100000};
const motor={speed:512,acceleration:128,drag:128,jumpSpeed:512,gravity:8,fallSpeed:512};
const body=x=>({x:x*U,y:FLOOR*U-H,w:W,h:H,vx:0,vy:0,grounded:true,coyote:0,buffer:0,held:false,facing:1});
export function newRun(stage=0){
 if(!Number.isInteger(stage)||stage<0||stage>=STAGES.length)throw RangeError('invalid stage');
 const l=STAGES[stage];return {stage,phase:'playing',tick:0,player:body(24),lives:3,checkpoint:false,checkpointX:24,enemies:l.enemies.map(([lo,hi])=>({...box(lo,FLOOR-18,18,18),lo:lo*U,hi:hi*U,dir:1,alive:true})),stomps:0,coils:l.coils.map(()=>false),gems:l.gems.map(()=>false),jumps:0,respawns:0,event:''};
}
function hurt(s){s.lives--;s.event='hurt';if(!s.lives){s.phase='lost';return;}s.respawns++;const held=s.player.held;s.player=body(s.checkpointX);s.player.held=held;}
export function step(s,input={}){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['left','right','jump'].includes(k)||typeof input[k]!=='boolean'))throw TypeError('invalid controls');
 if(s.phase!=='playing')return s;
 const l=STAGES[s.stage],p=s.player;s.tick++;s.event='';
 const grounded=()=>sweep(p,1,'y',l.solids)===0;
 p.grounded=grounded();if(p.grounded)p.coyote=7;
 if(input.jump&&!p.held)p.buffer=7;p.held=!!input.jump;
 const launch=p.buffer>0&&(p.grounded||p.coyote>0);
 if(launch){s.jumps++;p.buffer=p.coyote=0;s.event='jump';}
 const direction=Number(!!input.right)-Number(!!input.left);if(direction)p.facing=direction;
 const vy=!input.jump&&!launch&&p.vy< -180?-180:p.vy;
 const next=stepBody2D(createBody2D({x:0,y:10000,vx:p.vx,vy:-vy,grounded:launch||p.grounded}),{x:direction,jump:launch},{profile:'platform',motor,bounds,groundY:-100000});
 const dx=sweep(p,next.vx,'x',l.solids),nx=clamp(p.x+dx,0,l.width*U-W);p.vx=nx-p.x===next.vx?next.vx:0;p.x=nx;
 const oldBottom=p.y+p.h,want=-next.vy,dy=sweep(p,want,'y',l.solids);p.y+=dy;p.vy=dy===want?want:0;p.grounded=grounded();if(p.grounded&&p.vy>0)p.vy=0;
 if(p.coyote)p.coyote--;if(p.buffer)p.buffer--;
 if(s.tick>=LIMIT){s.phase='lost';s.event='hurt';return s;}
 if(p.y>380*U){hurt(s);return s;}
 for(const e of s.enemies){
  if(!e.alive)continue;e.x=clamp(e.x+e.dir*128,e.lo,e.hi);if(e.x===e.lo||e.x===e.hi)e.dir*=-1;
  if(overlap(p,e)){if(want>0&&oldBottom<=e.y){e.alive=false;p.y=e.y-p.h;p.vy=-384;s.stomps++;s.event='stomp';}else{hurt(s);return s;}}
 }
 for(const flag of [l.checkpoint,l.secondCheckpoint])if(p.grounded&&p.x>=flag*U&&s.checkpointX<flag){s.checkpoint=true;s.checkpointX=flag;s.event='checkpoint';}
 for(const [i,b] of l.coils.entries())if(!s.coils[i]&&overlap(p,b)){s.coils[i]=true;s.event='collect';}
 for(const [i,b] of l.gems.entries())if(!s.gems[i]&&overlap(p,b)){s.gems[i]=true;s.event='collect';}
 if(p.x>=(l.width-48)*U&&p.grounded&&s.coils.every(Boolean)){s.phase='won';s.event='win';}
 return s;
}
