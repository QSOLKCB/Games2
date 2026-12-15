// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,contacts,position,JOBS,HZ} from './missions.js';

export const STATIONS=['helm','science','tactical','engineering'];
export const COST={pulse:10,ward:24,patch:24};
export const EFFECT_LIMIT=24;
const specs={
  // integrity, cruise, preferred separation, attack reach, drain, cycle
  wisp:[38,41,68,126,10,45],cutter:[65,32,110,156,17,58],warden:[136,18,135,175,25,67],
};
const quantize=v=>Math.round(v*1000)/1000;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bearing=(a,b)=>Math.round(Math.atan2(b.y-a.y,b.x-a.x)*1e6)/1e6;
const actions=new Set(['course','hold','scan','ping','pulse','ward','patch','equal','lock','next',
  'goal','focus','plot','select','track']);
const limitPoint=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi;
const stopped=s=>s.phase!=='playing';
export const range=s=>126+s.power[2]*28;
export const task=s=>JOBS[s.sites[s.goal].kind];
// High-load tasks draw their extra cell for the duration of the link.
export function demand(s){
  const site=s.sites[s.goal];
  if(site.kind==='anomaly')return 1;
  if(site.kind==='ark'||site.kind==='relay'&&s.stage===6)return 3;
  if(site.kind==='wreck'&&s.stage>=5)return 0;
  if(site.sealed)return 2;
  return -1;
}
export const powered=s=>demand(s)===-1||s.power[demand(s)]>=3;
export const barred=s=>{
  const site=s.sites[s.goal];
  return site.sealed&&s.foes.some(f=>f.hp&&distance(f,site)<=195);
};
export function createGame(stage=0){
  if(!Number.isInteger(stage)||!MISSIONS[stage])throw RangeError('Unknown sector');
  const m=MISSIONS[stage], [x,y]=m.start,sites=contacts(m);
  const ship={x,y,speed:0,angle:bearing({x,y},sites[0]),hull:100,shield:100,hit:0};
  const foes=m.foes.map(([kind,x,y],i)=>{
    const hp=specs[kind][0];
    return {kind,x,y,hp,max:hp,angle:bearing({x,y},ship),hit:0,cool:28+i*2,alert:false};
  });
  return {stage,tick:0,limit:m.limit,phase:'playing',goal:0,target:0,course:-1,waypoint:{x,y},
    lock:-1,link:false,ship,sites,foes,zones:m.zones.map(z=>({...z})),power:[2,2,2,2],charge:100,
    cool:{pulse:0,patch:0,ward:0},field:0,tow:false,score:0,saved:0,kills:0,
    effects:[],log:[],note:'Eno · Choose Course to approach '+sites[0].name+'.',event:'go'};
}

function report(s,event,note){
  s.event=event;
  s.note=note;
  s.log.push([s.tick,note]);
  if(s.log.length>6)s.log.shift();
}
function effect(s,kind,from,to=from){
  s.effects.push({kind,x:from.x,y:from.y,tx:to.x,ty:to.y,life:1});
  if(s.effects.length>EFFECT_LIMIT)s.effects.shift();
}
function target(s){
  const locked=s.foes[s.lock];
  if(locked?.hp&&distance(s.ship,locked)<=range(s))return locked;
  let near=null,best=range(s);
  for(const f of s.foes)if(f.hp){
    const d=distance(f,s.ship);
    if(d<=best){best=d;near=f;}
  }
  return near;
}

function valid(s,cmd){
  if(!cmd||typeof cmd!=='object'||Object.getPrototypeOf(cmd)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(cmd);
  if(keys.some(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return typeof k!=='string'||!d?.enumerable||!Object.hasOwn(d,'value');
  })||!Object.hasOwn(cmd,'op')||!actions.has(cmd.op))return false;
  if(cmd.op==='plot')return keys.length===3&&keys.includes('x')&&keys.includes('y')&&
    limitPoint(cmd.x,960)&&limitPoint(cmd.y,540);
  if(['focus','select','track'].includes(cmd.op)){
    if(keys.length!==2||!keys.includes('id')||!Number.isInteger(cmd.id))return false;
    if(cmd.op==='focus')return limitPoint(cmd.id,3);
    if(cmd.op==='track')return !!s.foes[cmd.id]?.hp;
    return !!s.sites[cmd.id];
  }
  return keys.length===1;
}

// Query without changing the command log, locks, energy or presentation.
export function denied(s,cmd){
  if(stopped(s))return 'Watch is closed';
  if(!valid(s,cmd))return 'Unknown order';
  const {op,id}=cmd;
  if(Object.hasOwn(COST,op)){
    if(s.cool[op])return 'Ready in '+Math.ceil(s.cool[op]/HZ)+' s';
    if(s.charge<COST[op])return 'Need '+COST[op]+' charge';
  }
  if(op==='focus'&&s.power[id]===4)return 'Already at full power';
  if(op==='hold'&&s.course===-1)return 'Holding position';
  if(op==='pulse'&&!target(s))return 'No drone within '+range(s)+' km';
  if(op==='lock'&&!s.foes.some(f=>f.hp))return 'No active drones';
  if(op==='patch'&&s.ship.hull>=100&&s.ship.shield>=100)return 'At full strength';
  if(op==='scan'){
    const site=s.sites[s.goal];
    if(s.link)return 'Link already open';
    if(!powered(s))return 'Give '+STATIONS[demand(s)]+' 3 power';
    if(barred(s))return 'Clear drones within 195 km of '+site.name;
    if(distance(s.ship,site)>task(s)[2])return 'Approach '+site.name+' within '+task(s)[2]+' km';
  }
  if(op==='ping'){
    const echo=s.sites.at(-1);
    if(echo.done)return 'Echo logged';
    if(distance(s.ship,echo)>165)return 'Approach Echo within 165 km';
  }
  return '';
}

export function order(s,cmd){
  if(denied(s,cmd))return false;
  const {op,id}=cmd,p=s.ship;
  if(Object.hasOwn(COST,op))s.charge=quantize(s.charge-COST[op]);
  switch(op){
    case 'next':case 'select':case 'goal':
      s.target=op==='next'?(s.target+1)%s.sites.length:op==='goal'?s.goal:id;
      report(s,'helm','Eno · Selected '+s.sites[s.target].name+'. Choose Course to follow.');
      break;
    case 'course':
      s.course=s.target;
      report(s,'helm','Eno · Tracking '+s.sites[s.course].name+'.');
      break;
    case 'hold':
      s.course=-1;
      report(s,'helm','Eno · Braking to a stop.');
      break;
    case 'plot':
      s.course=-2;s.waypoint={x:clamp(cmd.x,18,942),y:clamp(cmd.y,18,522)};
      report(s,'helm','Eno · Plot accepted. Choose Course to resume tracking.');
      break;
    case 'focus':{
      const giver=s.power.findIndex((value,i)=>i!==id&&
        value===Math.max(...s.power.filter((_,j)=>j!==id)));
      s.power[giver]--;s.power[id]++;
      report(s,'engineering','Uma · Power from '+STATIONS[giver]+' to '+STATIONS[id]+'.');
      break;
    }
    case 'equal':
      s.power.fill(2);
      report(s,'engineering','Uma · Two cells per station.');
      break;
    case 'scan':
      s.link=true;
      effect(s,'scan',p,s.sites[s.goal]);
      report(s,'science','Mira · Link open. Stay within '+task(s)[2]+' km.');
      break;
    case 'ping':{
      const echo=s.sites.at(-1);
      echo.done=true;echo.progress=100;
      s.charge=100;s.score+=450;
      effect(s,'scan',p,echo);
      report(s,'science','Mira · '+MISSIONS[s.stage].find+' +450');
      break;
    }
    case 'track':case 'lock':{
      if(op==='track')s.lock=id;
      else{
        const n=s.foes.length;
        for(let i=1;i<=n;i++){
          const j=(s.lock+i)%n;
          if(s.foes[j].hp){s.lock=j;break;}
        }
      }
      report(s,'tactical','Kel · Locked '+s.foes[s.lock].kind+'.');
      break;
    }
    case 'pulse':{
      const f=target(s);
      s.cool.pulse=24-3*s.power[2];
      f.hp=Math.max(0,f.hp-22-6*s.power[2]);
      f.hit=6;f.alert=true;
      effect(s,'pulse',p,f);
      if(f.hp===0){
        if(s.foes[s.lock]===f)s.lock=-1;
        s.score+=80;s.kills++;
        effect(s,'burst',f);
        report(s,'clear','Kel · '+f.kind+' offline. +80');
      }else report(s,'tactical','Kel · Pulse connected. '+f.hp+' integrity left.');
      break;
    }
    case 'ward':
      s.field=4*HZ;
      s.cool.ward=11*HZ;
      effect(s,'ward',p);
      report(s,'tactical','Kel · Four seconds of cover. Stay near the ark.');
      break;
    case 'patch':
      p.hull=Math.min(100,p.hull+12+6*s.power[3]);
      p.shield=Math.min(100,p.shield+20+7*s.power[3]);
      s.cool.patch=10*HZ;
      effect(s,'repair',p);
      report(s,'engineering','Uma · Hull patched and shields boosted.');
      break;
  }
  return true;
}

function move(p,to,speed){
  const d=distance(p,to);
  if(d<.001)return;
  const ratio=Math.min(1,speed/(HZ*d));
  p.angle=bearing(p,to);
  p.x=quantize(p.x+(to.x-p.x)*ratio);
  p.y=quantize(p.y+(to.y-p.y)*ratio);
}
function advance(s,shoal){
  const p=s.ship;
  const to=s.course===-2?s.waypoint:s.sites[s.course];
  const max=(36+16*s.power[0])*(s.tow ? .76 : 1)*(shoal ? .45 : 1);
  const speed=to?Math.min(max,distance(p,to)*2.5):0;
  p.speed=quantize(clamp(speed,Math.max(0,p.speed-9),p.speed+6));
  if(to){
    move(p,to,p.speed);
    if(s.course===-2&&distance(p,to)<.25)s.course=-1;
  }else if(p.speed){
    p.x=quantize(clamp(p.x+Math.cos(p.angle)*p.speed/HZ,18,942));
    p.y=quantize(clamp(p.y+Math.sin(p.angle)*p.speed/HZ,18,522));
  }
}

function harm(s,n){
  const p=s.ship;
  if(s.field||n<=0)return;
  const remaining=Math.max(0,n-p.shield);
  p.shield=quantize(Math.max(0,p.shield-n));
  p.hull=quantize(Math.max(0,p.hull-remaining));
  if(n>1){
    if(p.hit===0)report(s,'hit',remaining?'Uma · Hull breach. Order Repair.':'Uma · Shields taking damage.');
    p.hit=9;
  }
}
function patrol(s,f,i,ark){
  const [,speed,preferred,reach,power,cycle]=specs[f.kind];
  // Drones home on the rescue signal. An ark becomes a second possible
  // target during its escort. No reinforcements spawn during a watch.
  const d=distance(f,s.ship),a=ark?distance(f,ark):Infinity;
  const aim=a<d?ark:s.ship;
  const gap=Math.min(a,d);
  if(gap<(f.kind==='warden'?235:270))f.alert=true;
  if(f.hit)f.hit--;
  if(f.cool)f.cool--;
  if(!f.alert)return;
  if(gap>preferred+8)move(f,aim,speed);
  else{
    const angle=bearing(f,aim),side=i%2===0?1:-1;
    const vz=(gap-preferred)*.08;
    const vx=Math.cos(angle)*vz-Math.sin(angle)*side;
    const vy=Math.sin(angle)*vz+Math.cos(angle)*side;
    f.x=quantize(clamp(f.x+vx*speed*.48/HZ,18,942));
    f.y=quantize(clamp(f.y+vy*speed*.48/HZ,18,522));
    f.angle=angle;
  }
  if(gap>reach||f.cool)return;
  effect(s,'sting',f,aim);
  f.cool=cycle;
  if(aim===ark){
    if(s.field&&distance(ark,s.ship)<=110)return;
    ark.health=Math.max(0,ark.health-power);
    report(s,'alert','Mira · Ark integrity '+ark.health+'%. Cover us!');
  }else harm(s,power);
}

function finish(s,phase,note){
  s.phase=phase;
  s.ship.speed=0;s.course=-1;s.link=false;
  if(phase==='won')s.score+=Math.floor(s.ship.hull*3+(s.limit-s.tick)/HZ*5);
  report(s,phase,note);
}
function work(s,site){
  const [,seconds,reach]=task(s);
  if(!s.link||distance(s.ship,site)>reach||!powered(s)||barred(s))return;
  const prior=site.progress;
  site.work+=2+s.power[1];
  site.progress=Math.min(100,Math.floor(site.work*100/(seconds*HZ*4)));
  if(s.tick%10===0)effect(s,'scan',s.ship,site);
  if(site.kind==='anomaly'&&prior<50&&site.progress>=50){
    harm(s,38);
    report(s,'alert',s.field?'Kel · Ward held against the surge.':'Mira · Sample surge!');
  }
  if(site.progress!==100)return;
  site.done=true;
  s.link=false;
  s.score+=200;
  if(site.kind==='relay')s.charge=100;
  if(site.kind==='wreck')s.tow=true;
  if(site.kind==='haven'){
    s.tow=false;s.saved++;
    s.ship.hull=Math.min(100,s.ship.hull+25);
  }
  if(site.kind==='ark')s.saved++;
  if(site.kind==='gate'){
    finish(s,'won','Crossing complete');
    return;
  }
  s.goal++;
  s.target=s.goal;
  report(s,'clear','Mira · '+site.name+' complete. Set course for '+s.sites[s.goal].name+'.');
}

export function step(s){
  if(stopped(s))return false;
  s.tick++;
  s.event='';
  const p=s.ship;
  if(p.hit)p.hit--;
  for(const key of Object.keys(s.cool))if(s.cool[key])s.cool[key]--;
  for(const e of s.effects)e.life=quantize(e.life-.1);
  s.effects=s.effects.filter(e=>e.life>0);
  for(const site of s.sites)position(site,s.tick);
  const inside=kind=>s.zones.some(z=>z.kind===kind&&distance(p,z)<=z.r);
  advance(s,inside('shoal'));
  const storm=inside('storm'),rift=inside('rift');
  s.charge=quantize(clamp(s.charge+(rift&&!s.field?-9:3+1.5*s.power[3])/HZ,0,100));
  if(storm)harm(s,.55);
  else if(p.hit===0&&s.power[3]>1)
    p.shield=quantize(Math.min(100,p.shield+(s.power[3]-1)*2.4/HZ));
  const site=s.sites[s.goal],ark=site.kind==='ark'&&s.link?site:null;
  s.foes.forEach((f,i)=>{if(f.hp)patrol(s,f,i,ark);});
  if(ark&&ark.health===0)finish(s,'lost','Ark lost at '+site.name);
  else if(p.hull===0)finish(s,'lost','Hull integrity lost');
  else{
    work(s,site);
    if(!stopped(s)){
      if(p.hull===0)finish(s,'lost','Lost in the surge');
      else if(s.tick>=s.limit)finish(s,'lost','The crossing window closed');
    }
  }
  if(s.field)s.field--;
  return true;
}
