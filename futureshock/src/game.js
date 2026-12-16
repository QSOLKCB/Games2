// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ} from './missions.js';
import {ground,move,snap,distance,visible,contact,horizon,impact} from './world.js';
export {HZ};

const axes=['drive','strafe','turn'],switches=['fire','boost','map','scan','guard'];
export const valid=cmd=>cmd!==null&&typeof cmd==='object'&&Object.getPrototypeOf(cmd)===Object.prototype&&
  Reflect.ownKeys(cmd).every(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return d.enumerable&&Object.hasOwn(d,'value')&&(axes.includes(k)?
      Number.isFinite(d.value)&&Math.abs(d.value)<=1:switches.includes(k)&&typeof d.value==='boolean');
  });

const types={
  tower:{hp:6,size:2,alt:3,range:85,cool:50,speed:1.5,damage:10},
  kite:{hp:5,size:2.5,alt:6,range:65,cool:44,speed:1.35,damage:8},
  mirror:{hp:8,size:2,alt:3,range:75,cool:54,speed:1.65,damage:12},
  titan:{hp:24,size:5,alt:5,range:100,cool:40,speed:1.6,damage:14},
};
const copy=list=>list.map(a=>({...a}));
function position(s,e){
  if(e.kind==='kite'){
    const home=MISSIONS[s.stage].guards[e.id];
    const angle=(s.tick%180)*Math.PI/90+e.id;
    e.x=snap(home.x+4*Math.cos(angle));
    e.z=snap(home.z+4*Math.sin(angle));
  }
  e.y=snap(ground(s.stage,e.x,e.z)+types[e.kind].alt);
}
export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('Unknown basin');
  const m=MISSIONS[stage];
  const {width,depth,limit,start}=m;
  const s={stage,phase:'playing',width,depth,limit,tick:0,score:0,
    ...start,y:snap(ground(stage,start.x,start.z)+2.5),yaw:0,exit:{...m.exit},
    sites:copy(m.sites),pads:copy(m.pads),ruins:copy(m.ruins),quota:m.sites.length,
    enemies:[],bolts:[],shot:null,hp:100,energy:100,heat:0,hot:false,boosted:false,
    scan:0,pulseWait:0,shield:0,fireWait:0,hurt:0,restored:0,kills:0,scans:0,seeds:0,guards:0,
    map:false,event:'',note:'',notice:0};
  s.enemies=m.guards.map((g,id)=>{
    const {hp}=types[g.kind];
    const e={...g,id,hp,max:hp,yaw:Math.PI,cool:28+id%5*7,flash:0};
    position(s,e);
    return e;
  });
  return s;
}
export function weather(s){
  const period=MISSIONS[s.stage].period,phase=s.tick%period;
  const active=s.tick>=period&&phase<40;
  return {period,active,until:active?0:period-phase};
}
export const sheltered=s=>s.sites.some(a=>a.online&&distance(a,s)<=14);
export const defenders=(s,a)=>s.enemies.filter(e=>e.site===a.id).length;
export function sight(s){
  const dx=Math.sin(s.yaw),dz=Math.cos(s.yaw);
  let target=null,best=Infinity;
  for(const e of s.enemies){
    const x=e.x-s.x,z=e.z-s.z;
    const gap=Math.hypot(x,z),size=types[e.kind].size;
    if(gap>95||gap>=best||(x*dx+z*dz<0&&gap>size)||
       Math.abs(x*dz-z*dx)>size+gap*.075||!visible(s,s,e))continue;
    best=gap;target=e;
  }
  if(!target)return horizon(s,dx,dz,95);
  return {x:target.x,y:target.y,z:target.z,target};
}

function tell(s,event,note){
  s.event=event;s.note=note;s.notice=36;
}
function begin(s,cmd){
  s.tick++;s.event='';s.map=!!cmd.map;
  for(const key of ['shield','scan','pulseWait','fireWait','notice','hurt'])if(s[key])s[key]--;
  if(!s.notice)s.note='';
  if(s.shot&&!--s.shot.life)s.shot=null;
  for(const e of s.enemies){
    if(e.flash)e.flash--;
    position(s,e);
  }
  s.heat=Math.max(0,s.heat-(s.hot?2:1));
  if(!s.heat)s.hot=false;
  if(cmd.scan){
    if(!s.pulseWait){
      s.scan=140;s.pulseWait=180;s.scans++;
      tell(s,'scan','Mirrors exposed · double pulse');
    }else tell(s,'blocked','Scanner recharging');
  }
  if(cmd.guard){
    if(!s.shield&&s.energy>=35){
      s.energy-=35;s.guards++;s.shield=60;tell(s,'guard','Storm guard raised');
    }else tell(s,'blocked',s.shield?'Guard already raised':'Guard needs 35 charge');
  }
  const boost=!!(cmd.boost&&(cmd.drive||cmd.strafe)&&s.energy);
  if(boost&&!s.boosted&&!s.event)s.event='boost';
  s.boosted=boost;
  if(boost)s.energy--;
  else if(!cmd.boost&&s.tick%2===0)s.energy=Math.min(100,s.energy+1);
  s.yaw+=(cmd.turn??0)*Math.PI/30;
  if(s.yaw>=Math.PI)s.yaw-=2*Math.PI;
  if(s.yaw< -Math.PI)s.yaw+=2*Math.PI;
  move(s,cmd.drive??0,cmd.strafe??0);
}
function pulse(s){
  const {x,y,z,target:e}=sight(s);
  s.fireWait=4;
  s.heat=Math.min(100,s.heat+12);
  s.shot={x:snap(x),y:snap(y),z:snap(z),life:3,hit:!!e};
  if(e?.kind==='mirror'&&!s.scan){
    s.shot.hit=false;tell(s,'deflect','Mirror sealed · use Scan');
  }else if(e){
    e.flash=3;
    e.hp=Math.max(0,e.hp-(s.scan?2:1));
    if(!e.hp){
      s.enemies.splice(s.enemies.indexOf(e),1);s.kills++;
      tell(s,'break',e.site<0?'Roamer down':defenders(s,s.sites[e.site])?'Escort down':'Engine unbound');
    }else if(!s.event)s.event='hit';
  }else if(!s.event)s.event='fire';
  if(s.heat===100){s.hot=true;tell(s,'heat','Coil hot · cooling');}
}

function act(s,e){
  const spec=types[e.kind],gap=distance(e,s);
  if(gap>spec.range||!visible(s,e,s)){
    e.cool=Math.max(18,e.cool);return;
  }
  const dy=s.y-e.y;
  e.yaw=snap(Math.atan2(s.x-e.x,s.z-e.z));
  if(--e.cool>0)return;
  const len=Math.hypot(gap,dy)||1;
  for(const offset of e.kind==='titan'?[-.17,0,.17]:[0]){
    if(s.bolts.length>=64)break;
    const speed=spec.speed/len;
    s.bolts.push({kind:e.kind,x:e.x,y:e.y,z:e.z,life:80,
      vx:snap(speed*gap*Math.sin(e.yaw+offset)),vy:snap(speed*dy),vz:snap(speed*gap*Math.cos(e.yaw+offset))});
  }
  e.cool=spec.cool;
  if(!s.event)s.event='danger';
}
function spark(s,b){
  const end={x:b.x+b.vx,y:b.y+b.vy,z:b.z+b.vz};
  const k=impact(b,end,s,1.5);
  // Clip to the map before sampling the final partial segment.
  const edge=(x,d,n)=>d>0?(n-x)/d:d<0?-x/d:Infinity;
  const f=Math.min(1,edge(b.x,b.vx,s.width),edge(b.z,b.vz,s.depth));
  const to=f<1?{x:clamp(b.x+f*b.vx,0,s.width),y:b.y+f*b.vy,z:clamp(b.z+f*b.vz,0,s.depth)}:end;
  const wall=contact(s,b,to);
  if(k<=f&&(wall>1||k<wall*f)){
    if(!s.shield&&!s.hurt){
      s.hurt=12;s.hp=Math.max(0,s.hp-types[b.kind].damage);s.event='hurt';
    }else if(s.shield&&!s.event)s.event='deflect';
    return false;
  }
  if(f<1||wall<=1||!--b.life)return false;
  b.x=snap(end.x);b.y=snap(end.y);b.z=snap(end.z);
  return true;
}
function squall(s){
  const {period,active,until}=weather(s);
  if(until===60)tell(s,'storm','Squall in 3 s · Guard or shelter');
  if(active&&s.tick%period%10===0&&!s.shield&&!sheltered(s)){
    s.hp=Math.max(0,s.hp-5);s.hurt=Math.max(s.hurt,4);s.event='hurt';
  }
}
function restore(s){
  const index=s.pads.findIndex(p=>distance(s,p)<=5);
  if(index!==-1){
    s.pads.splice(index,1);s.seeds++;
    s.hp=Math.min(100,s.hp+32);s.energy=100;
    tell(s,'heal','Seed secured · charge full');
  }
  for(const a of s.sites){
    if(a.online)continue;
    if(distance(s,a)>7||defenders(s,a)){a.progress=0;continue;}
    if(++a.progress<40)continue;
    a.online=true;s.restored++;s.hp=Math.min(100,s.hp+15);
    if(s.restored===s.quota)tell(s,'ready','Rain confirmed · reach cyan arch');
    else tell(s,'restore','Rain engine online · shelter active');
  }
}
function settle(s){
  if(s.hp&&s.restored===s.quota&&distance(s,s.exit)<=7){
    s.phase='won';
    s.score=(s.stage+1)*1000+s.hp*8+s.energy*2+s.restored*500+s.kills*100+s.seeds*350+s.limit-s.tick;
    tell(s,'win',s.stage===9?'The sea comes home as rain.':'Rainfall recorded. Basin restored.');
  }else if(!s.hp||s.tick>=s.limit){
    s.phase='lost';tell(s,'lose',s.hp?'The front moved on.':'The skimmer lost power.');
  }
}
export function step(s,cmd={}){
  if(s.phase!=='playing')return s;
  if(!valid(cmd))throw new TypeError('Invalid control sample');
  begin(s,cmd);
  if(cmd.fire&&!s.hot&&!s.fireWait)pulse(s);
  for(const e of s.enemies)act(s,e);
  s.bolts=s.bolts.filter(b=>spark(s,b));
  squall(s);
  if(s.hp)restore(s);
  settle(s);
  return s;
}
