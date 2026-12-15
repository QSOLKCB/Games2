// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {moveAndSlide} from '../vendor/vanillajs/modules/collision/index.js';
import {StaticAABBIndex} from '../vendor/vanillajs/modules/geometry/index.js';
import {NavigationGrid,findPath} from '../vendor/vanillajs/modules/navigation/index.js';
import {MISSIONS,KITS,MACHINES,CELL,SIDE,HZ} from './missions.js';
export {HZ};

const keys=['nav','track','pulse','ward','sprint','vent','link','center'];
const axes=['turn','twist','drive'];
export function accepted(cmd){
  return cmd!==null&&typeof cmd==='object'&&Object.getPrototypeOf(cmd)===Object.prototype&&
    Reflect.ownKeys(cmd).every(k=>{
      const desc=Object.getOwnPropertyDescriptor(cmd,k);
      return desc.enumerable&&(axes.includes(k)?Number.isFinite(desc.value)&&Math.abs(desc.value)<=1:
        keys.includes(k)&&typeof desc.value==='boolean');
    });
}
const round=v=>Math.round(v*1e6)/1e6;
const wrap=a=>round(a-2*Math.PI*Math.floor((a+Math.PI)/(2*Math.PI)));
const gap=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const face=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const mid=n=>(n+.5)*CELL;
const location=(x,z)=>({x:mid(x),z:mid(z)});
const point=(a,h=8)=>[a.x,h,a.z];
const live=f=>f.hp>0;
const STANCE=3.8,SWIVEL=1.92;
const worlds=new Map();

function rect(x,z,w,d){
  return {x:(x+w*.5)*CELL,z:(z+d*.5)*CELL,w:w*CELL,d:d*CELL};
}
// Cache only immutable geometry and pure cell routes. The simulation
// stays serializable, even when restored into a fresh process.
function world(stage){
  if(worlds.has(stage))return worlds.get(stage);
  const mission=MISSIONS[stage],blocked=[],blocks=[];
  function build(x,z,w,d,kind,h){
    for(let i=x;i<x+w;i++)for(let j=z;j<z+d;j++)blocked.push([i,j]);
    blocks.push({...rect(x,z,w,d),kind,h});
  }
  build(0,0,SIDE,1,'wall',16);
  build(0,SIDE-1,SIDE,1,'wall',16);
  build(0,1,1,SIDE-2,'wall',16);
  build(SIDE-1,1,1,SIDE-2,'wall',16);
  for(const [i,[x,z,w,d,style]] of mission.blocks.entries()){
    const kind=['tower','tank','cliff'][style??((stage+i)%2)];
    build(x,z,w,d,kind,kind==='tank'?22:36+((stage*7+i*13)%29));
  }
  const boxes=blocks.map(({x,z,w,d,h})=>({min:[x-w/2,0,z-d/2],max:[x+w/2,h,z+d/2]}));
  const index=new StaticAABBIndex(boxes.map((box,i)=>({id:'solid-'+i,box})));
  const grid=new NavigationGrid({width:SIDE,height:SIDE,blocked,cellSize:CELL});
  const data={blocks,boxes,index,grid,routes:new Map()};
  worlds.set(stage,data);
  return data;
}
function barrier(s,a,b,size=0){
  return world(s.stage).index.castSegment(point(a),[b.x-a.x,0,b.z-a.z],{halfSize:size});
}
function pathBetween(s,a,b){
  const {grid,routes}=world(s.stage);
  const start=grid.worldToCell([a.x,a.z]),end=grid.worldToCell([b.x,b.z]);
  if(!start||!end)return [];
  const key=(start[0]+SIDE*start[1])*SIDE*SIDE+end[0]+SIDE*end[1];
  if(!routes.has(key)){
    const r=findPath(grid,start,end,{maxExpanded:SIDE*SIDE});
    if(routes.size>=384)routes.clear();
    routes.set(key,r.path.map(([x,z])=>location(x,z)));
  }
  const path=routes.get(key);
  if(!path.length)return [];
  // Extend the lookahead only over a clear swept corridor. Fallback via
  // the current cell centre also handles starting against a corner.
  let i=path.length-1;
  while(i>0&&barrier(s,a,path[i],STANCE))i--;
  return path.slice(i);
}
function guide(s){
  const p=s.p,g=s.goals[s.done];
  if(!g){s.path=[];return;}
  s.path=pathBetween(s,p,g).map(q=>[q.x,q.z]);
}
function updateAim(s){
  const p=s.p,g=s.goals[s.done];
  const reach=s.weather==='fog'?101:152;
  let aim=null,best=Infinity;
  for(const f of s.foes){
    if(!live(f))continue;
    const dist=gap(p,f);
    if(dist>reach)continue;
    const error=Math.abs(wrap(face(p,f)-p.yaw-p.twist));
    const weight=dist+error*26-(f.id===g?.guard?170:0)-(f.id===s.target?20:0);
    if(weight<best&&!barrier(s,p,f)){
      aim=f;
      best=weight;
    }
  }
  s.target=aim?.id??-1;
  s.lock=!!aim&&Math.abs(wrap(face(p,aim)-p.yaw-p.twist))<=.17;
  return aim;
}
export function createGame(stage=0,kit=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length||
     !Number.isInteger(kit)||kit<0||kit>=KITS.length)throw new RangeError('Unknown deployment');
  const m=MISSIONS[stage];
  const p={...location(...m.start),yaw:0,twist:0,speed:0,gait:0,hull:100,left:100,right:100,
    legs:100,energy:100,heat:0,hot:false,ward:false,sprint:false,hit:0,reload:0,vent:0};
  const foes=m.bots.map(([kind,x,z],id)=>({
    id,...location(x,z),kind,hp:MACHINES[kind].hp,max:MACHINES[kind].hp,yaw:0,
    gait:0,hit:0,alert:false,reload:15+id*3,mark:null,
  }));
  const goals=m.tasks.map(({kind,x,z,name})=>{
    const g={...location(x,z),name,kind,progress:0,need:{core:42,relay:28,rescue:32,exit:20}[kind],radius:11};
    const guard=kind==='core'?foes.find(f=>f.kind==='warden'&&gap(f,g)===CELL):null;
    return {...g,guard:guard?.id??-1};
  });
  const terrain=m.patches.map(([x,z,w,d])=>({...rect(x,z,Math.abs(w),d),kind:w<0?'slag':'water'}));
  const s={stage,kit,tick:0,limit:m.limit,weather:m.weather,phase:'playing',p,foes,goals,
    blocks:world(stage).blocks.map(b=>({...b})),terrain,salvage:m.depots.map(v=>({...location(...v),used:false})),
    done:0,goal:0,path:[],kills:0,crew:0,score:0,bolts:[],effects:[],target:-1,lock:false,
    note:'',event:'',notice:0,reason:'',linked:false,surface:'salt',contact:false};
  guide(s);
  p.yaw=round(face(p,{x:s.path[0][0],z:s.path[0][1]}));
  updateAim(s);
  return s;
}
function notice(s,event,note){
  s.event=event;s.note=note;s.notice=36;
}
function flash(s,kind,from,to){
  if(s.effects.length===32)s.effects.shift();
  s.effects.push({kind,from,to,life:1});
}
function move(s,a,speed){
  const v=[Math.sin(a.yaw)*speed,0,-Math.cos(a.yaw)*speed];
  const {position,contacts,truncated}=moveAndSlide(point(a),v,1/HZ,STANCE,world(s.stage).boxes);
  if(!truncated){
    a.x=round(position[0]);a.z=round(position[2]);
  }
  const phase=a.gait;
  a.gait=round((phase+Math.abs(speed)/HZ*.49)%(Math.PI*2));
  if(a===s.p){
    if(Math.floor(a.gait/Math.PI)!==Math.floor(phase/Math.PI))s.event='stomp';
    s.contact=truncated||contacts.length>0;
  }
}
function surface(s){
  return s.terrain.find(r=>Math.abs(s.p.x-r.x)<r.w/2&&Math.abs(s.p.z-r.z)<r.d/2)?.kind??'salt';
}
function stride(s,cmd){
  const a=s.p,k=KITS[s.kit];
  let turn=cmd.turn??0,throttle=cmd.drive??0;
  const steering=k.turn/HZ*(.65+.0035*a.legs);
  if(cmd.nav&&s.path.length&&!turn){
    const [x,z]=s.path[0],next={x,z};
    const aim=inside(s)&&blocked(s)?s.foes[s.goals[s.done].guard]:next;
    const error=wrap(face(a,aim)-a.yaw);
    turn=clamp(error/steering,-1,1);
    if(Math.abs(error)>.33||gap(a,s.goals[s.done])<=8)throttle=0;
    else if(s.path.length>1&&gap(a,next)<11)throttle*=.45;
  }
  a.yaw=wrap(a.yaw+turn*steering);
  a.sprint=!!cmd.sprint&&throttle>0&&a.energy>=1&&!a.hot&&a.legs>25;
  const top=k.speed*(a.sprint?1.22:1)*(s.surface==='water'?.66:1)*(.53+.0047*a.legs)/(1+.065*s.crew);
  const want=throttle<0?throttle*top*.5:throttle*top;
  a.speed=round(a.speed+clamp(want-a.speed,-1.4,throttle?1:1.4));
  move(s,a,a.speed);
  s.surface=surface(s);
  if(s.tick%4===0||s.contact||!s.path.length||
      Math.hypot(s.path[0][0]-a.x,s.path[0][1]-a.z)<4)guide(s);
}
function systems(s,c){
  const p=s.p,k=KITS[s.kit];
  if(p.hit)p.hit--;
  if(p.reload)p.reload--;
  if(p.vent)p.vent--;
  const g=s.goals[s.done];
  const near=gap(p,g)<=g.radius;
  if(c.vent&&!p.vent&&p.energy>=16){
    p.heat=Math.max(0,p.heat-55);
    p.vent=140;
    p.energy-=16;
    flash(s,'vent',point(p),point(p,15));
    notice(s,'vent','Coolant discharged');
  }
  p.ward=!!c.ward&&p.energy>=1&&!p.hot;
  const regen=s.weather==='brownout'&&!near?.5:1;
  const draw=(p.ward?13:0)+(p.sprint?14:0);
  p.energy=round(clamp(p.energy+(k.charge*regen-draw)/HZ,0,100));
  const sink=k.cool*(s.weather==='heat'?.78:1);
  const cooling=s.surface==='water'?sink*2:s.surface==='slag'&&!p.hot?-2:sink;
  p.heat=round(clamp(p.heat+((p.sprint?7:0)+(p.ward?3:0)-cooling)/HZ,0,100));
  if(p.hot&&p.heat<42)p.hot=false;
}
function aim(s,c){
  const a=s.p,target=updateAim(s);
  let twist=(c.twist??0)*.115;
  if(c.center)twist=clamp(-a.twist,-.15,.15);
  else if(c.track&&target&&!twist){
    const desired=clamp(wrap(face(a,target)-a.yaw),-SWIVEL,SWIVEL);
    twist=clamp(desired-a.twist,-.115,.115);
  }else if(c.track&&!target&&!twist)twist=clamp(-a.twist,-.08,.08);
  a.twist=round(clamp(a.twist+twist,-SWIVEL,SWIVEL));
  s.lock=!!target&&Math.abs(wrap(face(a,target)-a.yaw-a.twist))<=.17;
  return target;
}
function pulse(s,target){
  const p=s.p,k=KITS[s.kit];
  if(p.hot||p.reload||p.energy<k.draw)return;
  const yaw=p.yaw+p.twist,reach=s.weather==='fog'?101:152;
  const ray={x:p.x+Math.sin(yaw)*reach,z:p.z-Math.cos(yaw)*reach};
  const from=point(p);
  // A manual shot can hit a visible contact other than the assist target.
  const hit=s.lock?target:s.foes.find(f=>live(f)&&gap(p,f)<=reach&&
    Math.abs(wrap(face(p,f)-yaw))<.14&&!barrier(s,p,f));
  p.reload=9;
  p.energy=round(p.energy-k.draw);
  p.heat=Math.min(100,round(p.heat+k.warm));
  s.event='pulse';
  flash(s,'pulse',from,hit?point(hit):barrier(s,p,ray)?.point.map(round)??point(ray).map(round));
  if(!hit)return;
  const force=k.power*(.55+.0045*p.right);
  hit.hp=Math.max(0,hit.hp-Math.round(force));
  hit.hit=5;
  if(!live(hit)){
    s.score+=hit.kind==='colossus'?500:180;
    s.kills++;
    flash(s,'burst',point(hit),point(hit,18));
    notice(s,'clear',hit.kind+' offline');
  }
}

function damage(s,b){
  const p=s.p;
  const mult=p.ward?.25+.004*(100-p.left):1;
  const force=Math.ceil(b.damage*KITS[s.kit].armour*mult);
  const part=b.zone;
  const loss=Math.ceil(force*.66);
  const spill=Math.max(0,loss-p[part]);
  p[part]=Math.max(0,p[part]-loss);
  p.hull=Math.max(0,p.hull-force+loss-spill);
  p.hit=16;
  s.event='hit';
  flash(s,'strike',[b.x,8,b.z],point(p));
}
function travel(s){
  const p=s.p;
  s.bolts=s.bolts.filter(b=>{
    // Burst fronts travel at most 3.6 m per tick. Compare the closest
    // point on this segment to the walker's new footprint.
    const dx=b.dx,dz=b.dz;
    const t=clamp(((p.x-b.x)*dx+(p.z-b.z)*dz)/(dx*dx+dz*dz),0,1);
    if(Math.hypot(p.x-b.x-dx*t,p.z-b.z-dz*t)<=5&&!barrier(s,b,p)){
      damage(s,b);
      return false;
    }
    b.x=round(b.x+dx);b.z=round(b.z+dz);
    return --b.life>0;
  });
}
function volley(s,f,stats){
  const phase=f.kind==='colossus'&&f.hp<=f.max/2;
  const over=s.weather==='surge'||s.weather==='storm';
  for(const spread of phase?[0,-.16,.16]:[0]){
    if(s.bolts.length>=48)break;
    const yaw=f.yaw+spread;
    const dx=round(Math.sin(yaw)*3.6),dz=round(-Math.cos(yaw)*3.6);
    const end={x:f.x+dx*44,z:f.z+dz*44};
    const wall=barrier(s,f,end);
    const life=wall?Math.floor(wall.time*44):44;
    if(!life)continue;
    const zone=['left','legs','right'][(s.tick+f.id+s.kills)%3];
    s.bolts.push({x:f.x,z:f.z,dx,dz,life,damage:stats.damage,zone});
  }
  f.reload=stats.delay-(over?8:0)-(phase?9:0);
}
function machines(s){
  const p=s.p;
  for(const f of s.foes){
    if(!live(f))continue;
    if(f.hit)f.hit--;
    const stats=MACHINES[f.kind],distance=gap(p,f);
    const reach=s.weather==='fog'?Math.min(stats.reach,90):stats.reach;
    if(distance<reach+28)f.alert=true;
    if(!f.alert)continue;
    if(f.reload)f.reload--;
    if((s.tick+f.id)%10===0||!f.mark){
      const toward=pathBetween(s,f,p);
      f.mark=toward.length>1?{...toward[0]}:{x:p.x,z:p.z};
    }
    if(stats.speed&&distance>32&&distance<195){
      f.yaw=round(face(f,f.mark));
      if(gap(f,f.mark)>1)move(s,f,stats.speed);
    }
    if(distance<=reach){
      f.yaw=round(face(f,p));
      if(!f.reload&&!barrier(s,f,p))volley(s,f,stats);
    }
  }
}
function salvage(s){
  const p=s.p;
  for(const box of s.salvage){
    if(box.used||gap(box,p)>10)continue;
    box.used=true;
    for(const zone of ['left','right','legs','hull'])p[zone]=Math.min(100,p[zone]+35);
    p.energy=100;p.heat=0;p.hot=false;
    s.score+=100;
    notice(s,'salvage','Cache · systems patched');
  }
}
export function blocked(s){
  const g=s.goals[s.done];
  return !!g&&g.guard!==-1&&live(s.foes[g.guard]);
}
export function inside(s){
  const g=s.goals[s.done];
  return !!g&&gap(s.p,g)<=g.radius;
}
function transmit(s,cmd){
  const p=s.p,g=s.goals[s.done];
  s.linked=false;
  if(!cmd.link||!inside(s)||blocked(s)||Math.abs(p.speed)>1||p.hot||p.energy<1)return;
  p.energy=round(p.energy-.6);
  s.linked=true;
  if(g.progress%8===0)flash(s,'link',point(p),point(g,14));
  g.progress++;
  if(g.progress!==g.need)return;
  if(g.kind==='rescue'){
    p.legs=Math.min(100,p.legs+35);
    s.crew++;
  }else if(g.kind==='relay')p.energy=100;
  else if(g.kind==='core')p.heat=0;
  notice(s,'link',g.name+' · linked');
  s.score+=400;
  s.done++;
  s.goal=s.done;
  s.linked=false;
  guide(s);
}
function settle(s){
  const p=s.p;
  if(!p.hull){
    s.phase='lost';
    s.reason='Hull breached. Use Ward or move behind solid cover.';
  }else if(s.done===s.goals.length){
    s.phase='won';
    s.score+=s.limit-s.tick+p.hull*5+p.left+p.right+p.legs;
    s.reason=s.stage===9?'The gates swing open together. The whole coast answers.':
      s.goals.at(-1).name+' received your crew and the relay log.';
  }else if(s.tick>=s.limit){
    s.phase='lost';
    s.reason='High tide has cut the lift. Leave time for extraction.';
  }
  if(s.phase!=='playing')s.event=s.phase;
}
export function step(s,cmd={}){
  if(s.phase!=='playing'||!accepted(cmd))return false;
  s.tick++;
  if(s.notice)s.notice--;
  s.event='';
  s.effects=s.effects.filter(e=>{
    e.life=round(e.life-(e.kind==='burst'?.05:.2));
    return e.life>0;
  });
  stride(s,cmd);
  systems(s,cmd);
  const target=aim(s,cmd);
  if(cmd.pulse)pulse(s,target);
  if(s.p.heat>=100&&!s.p.hot){
    s.p.hot=true;
    s.p.ward=false;
    notice(s,'overheat','Thermal trip · vent or cool below 42');
  }
  travel(s);
  if(s.p.hull>0){
    machines(s);
    salvage(s);
    transmit(s,cmd);
  }
  settle(s);
  updateAim(s);
  return true;
}
