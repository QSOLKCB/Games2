// SPDX-License-Identifier: Apache-2.0
import {createBody,flightConfig,lookFlight,stepFlight} from '../vendor/vanillajs/modules/flight/index.js';
import {add,clamp,cross,dot,length,normalize,rotate,scale,subtract} from '../vendor/vanillajs/modules/math/index.js';
import {castMovingSegment} from '../vendor/vanillajs/modules/collision/index.js';
import {HZ,MISSIONS,SLOTS,TYPES} from './missions.js';

export {HZ};
const drive=flightConfig({assisted:true,acceleration:280,maxSpeed:225,response:5,brake:6});
const axes=['yaw','pitch'],buttons=['brake','boost','fire','track','next','wing','flare'];
export function accepted(cmd){
  return !!cmd && typeof cmd==='object' && Object.getPrototypeOf(cmd)===Object.prototype &&
    Reflect.ownKeys(cmd).every(k=>{
      const d=Object.getOwnPropertyDescriptor(cmd,k);
      return d.enumerable && (axes.includes(k) ? Number.isFinite(d.value)&&Math.abs(d.value)<=1 :
        buttons.includes(k)&&typeof d.value==='boolean');
    });
}

const alive=a=>a.hp>0;
const round=x=>Math.round(x*1e7)/1e7;
const quant=v=>v.map(round);
const forward=p=>rotate(p.orientation,[0,0,-1]);
const offset=(p,v)=>quant(add(p.position,rotate(p.orientation,v)));
const range=(a,b)=>length(subtract(a.position,b.position));
function actor(id,kind,name,position,hp,radius){
  return {id,kind,name,position,hp,max:hp,radius,dir:[0,0,-1],hit:0};
}
function deploy(s,group,angle){
  const cos=Math.cos(angle),sin=Math.sin(angle);
  s.foes=[...group].map((code,i)=>{
    const [x,y,z]=SLOTS[i];
    const [kind,hp,radius,speed]=TYPES[code];
    const position=offset(s.ship,[cos*x-sin*y,sin*x+cos*y,z]);
    const health=hp+(code==='C'&&s.weather==='solstice'?80:0);
    const label=kind[0].toUpperCase()+kind.slice(1)+' '+(i+1);
    const foe=actor(10+i,kind,label,position,health,radius);
    foe.dir=quant(normalize(subtract(s.ship.position,position)));
    return {...foe,speed,reload:30+i*5,surge:false};
  });
  s.target=(s.foes.find(a=>a.kind!=='citadel')??s.foes[0]).id;
}
export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('Unknown sortie');
  const m=MISSIONS[stage];
  const ship={...createBody(),bank:0,hull:100,shield:100,hit:0,heat:0,cutout:false,
    boost:false,charge:100,flare:0,reload:0,radius:13,id:0};
  const s={stage,tick:0,limit:m.limit,phase:'playing',leg:'scramble',route:-1,weather:m.weather,
    ship,convoy:actor(1,'ferry','Lark',[25,-44,-268],280,32),
    friends:[actor(2,'wing','Mica',[-64,18,-94],92,10),actor(3,'wing','Fenn',[78,-12,-126],92,10)],
    wing:'Cover',foes:[],gates:[],bolts:[],effects:[],score:0,kills:0,target:-1,
    lock:false,tracking:false,notice:0,note:'',event:'',reason:''};
  deploy(s,m.scramble,m.roll);
  return s;
}
function notify(s,event,note){
  s.event=event;
  s.note=note;
  s.notice=54;
}
function effect(s,kind,from,to,size){
  if(s.effects.length===48)s.effects.shift();
  s.effects.push({kind,from:[...from],to:[...to],life:1,size});
}

function targets(s){
  return s.leg==='fork'?s.gates:s.foes.filter(alive);
}
export function selected(s){
  return targets(s).find(a=>a.id===s.target);
}
function point(s,next=false){
  const group=targets(s);
  let i=group.findIndex(a=>a.id===s.target);
  if(next&&group.length)i=(i+1)%group.length;
  const target=group[i]??group.find(a=>a.kind!=='citadel')??group[0];
  s.target=target?.id??-1;
  return target;
}
function bearing(v){
  return [Math.atan2(-v[0],-v[2]),Math.atan2(v[1],Math.hypot(v[0],v[2]))];
}
function steer(s,cmd,target){
  const p=s.ship;
  const speed=2.25/HZ;
  let yaw=-(cmd.yaw??0)*speed,pitch=(cmd.pitch??0)*speed;
  s.tracking=!!cmd.track&&!!target;
  if(s.tracking){
    const [left,up]=bearing(subtract(target.position,p.position));
    const [heading,elevation]=bearing(forward(p));
    const rate=(s.weather==='static'?1.05:1.94)/HZ;
    const turn=(left-heading+3*Math.PI)%(2*Math.PI)-Math.PI;
    yaw+=clamp(turn,-rate,rate);
    pitch+=clamp(up-elevation,-rate,rate);
  }
  p.bank=round(p.bank*.82-.18*clamp(yaw/speed,-1,1));
  lookFlight(p,{yaw,pitch});
  p.orientation=quant(p.orientation);
  const boost=!!cmd.boost&&!cmd.brake&&p.charge>=1;
  if(boost&&!p.boost)s.event='boost';
  p.boost=boost;
  p.charge=boost?p.charge-1:cmd.boost?p.charge:Math.min(100,p.charge+.5);
  const cruise=s.tracking&&s.leg!=='fork' ? clamp((range(target,p)-140)*.55,8,68) : 56;
  const power=cmd.brake?0:boost?225:cruise;
  stepFlight(p,{thrust:[0,0,-power/225],brake:!!cmd.brake},1/HZ,drive);
  p.position=quant(p.position);
  p.velocity=quant(p.velocity);
  p.orientation=quant(p.orientation);
}
function approach(a,direction,speed){
  if(length(direction)<1e-6)return;
  a.dir=quant(normalize(direction));
  a.position=quant(add(a.position,scale(a.dir,speed/HZ)));
}
export function screened(s,a){
  return a.kind==='citadel'&&s.foes.some(b=>b!==a&&alive(b));
}
function strike(s,a,power){
  const amount=screened(s,a)?Math.ceil(power/5):power;
  a.hp=Math.max(0,a.hp-amount);
  a.hit=5;
  if(!alive(a)){
    s.score+=a.kind==='citadel'?750:150;
    s.kills++;
    effect(s,'blast',a.position,a.position,a.radius*2);
    notify(s,'kill',a.name+' cleared');
  }else if(a.kind==='citadel'&&!a.surge&&a.hp<=a.max/2){
    a.surge=true;
    a.reload=1;
    notify(s,'alert','Carrier surge · flare to clear bolts');
  }
}
function inArc(s,a){
  if(!a||a.kind==='gate')return false;
  const delta=subtract(a.position,s.ship.position);
  const ahead=dot(delta,forward(s.ship));
  return ahead>0&&length(delta)<=545+a.radius &&
    dot(delta,delta)-ahead*ahead<=(a.radius+.095*ahead)**2;
}
function fire(s,cmd,target){
  const p=s.ship;
  const thermal=s.weather==='thermal';
  if(p.reload)p.reload--;
  if(!cmd.fire||p.cutout)p.heat=Math.max(0,p.heat-(s.weather==='frost'?5:thermal?2:3));
  if(p.heat===0)p.cutout=false;
  if(p.hit===0&&s.weather!=='eclipse'&&s.tick%6===0)p.shield=Math.min(100,p.shield+1);
  if(p.flare)p.flare--;
  if(cmd.flare&&!p.flare){
    s.bolts=[];
    p.flare=s.weather==='corona'?300:165;
    effect(s,'flare',p.position,p.position,155);
    notify(s,'flare','Flare · volley cleared');
  }
  if(cmd.fire&&!p.cutout&&!p.reload&&s.leg!=='fork'){
    const a=inArc(s,target)?target:s.foes.find(b=>alive(b)&&inArc(s,b));
    const end=a?a.position:offset(p,[0,0,-545]);
    effect(s,'beam',offset(p,[s.tick%2?8:-8,-2,-12]),end,2);
    p.reload=7;
    p.heat=Math.min(100,p.heat+(thermal?18:14));
    p.cutout=p.heat===100;
    s.event='burst';
    if(a)strike(s,a,13);
    if(p.cutout)notify(s,'alert','Heat cutout · cooling');
  }
}
function nearest(body,group){
  return group.reduce((a,b)=>!a||range(b,body)<range(a,body)?b:a,null);
}
function formation(s){
  const guard=s.wing==='Guard',attack=s.wing==='Strike';
  const c=s.convoy;
  approach(c,c.dir,s.weather==='chase'?40:20);
  for(const w of s.friends.filter(alive)){
    const enemies=s.foes.filter(alive);
    const a=attack&&s.leg!=='fork'?point(s):nearest(guard?c:w,enemies);
    const side=w.id===2?-1:1;
    const station=guard?add(c.position,[side*68,22,0]):
      attack&&a?add(a.position,[side*78,side*34,80]):offset(s.ship,[side*65,side*18,-100]);
    const delta=subtract(station,w.position);
    approach(w,delta,Math.min(160,length(delta)*1.3));
    if(a&&range(w,a)<(attack?485:guard?400:320)&&(s.tick+w.id*13)%(attack?26:34)===0){
      effect(s,'ally',w.position,a.position,1.5);
      strike(s,a,guard?7:5);
    }
  }
}

function hurt(s,body,power){
  if(body===s.ship){
    const absorbed=Math.min(power,body.shield);
    body.shield-=absorbed;
    body.hull=Math.max(0,body.hull-(power-absorbed));
    body.hit=24;
    s.event='hit';
  }else{
    body.hp=Math.max(0,body.hp-power);
    body.hit=8;
    if(!body.hp){
      effect(s,'blast',body.position,body.position,body.radius*2);
      notify(s,'alert',body.name+' lost');
    }else if(body===s.convoy)notify(s,'alert','Lark under fire · Guard or flare');
  }
}
function attack(s,a){
  const carrier=a.kind==='citadel',ram=a.kind==='ram';
  const mark=ram||(!carrier&&a.id%5===3)?s.convoy:
    a.kind==='sickle'&&alive(s.friends[a.id%2])?s.friends[a.id%2]:s.ship;
  const toward=subtract(mark.position,a.position),distance=length(toward);
  const axis=a.id%2?[0,1,.25]:[.4,1,0];
  const circle=scale(normalize(cross(toward,axis)),a.id%3===0?-1:1);
  const orbit=carrier?350:ram?90:a.kind==='dart'?180:245;
  const radial=clamp((distance-orbit)/65,-1,1);
  approach(a,add(scale(normalize(toward),radial),scale(circle,1-.78*Math.abs(radial))),a.speed);
  if(a.reload>0)a.reload--;
  if(a.reload||distance>560)return;
  const speed=carrier?320:ram?240:280;
  const lead=mark===s.ship?mark.velocity:mark===s.convoy?scale(mark.dir,s.weather==='chase'?40:20):[0,0,0];
  const aim=add(subtract(mark.position,a.position),scale(lead,distance/speed*.7));
  const offsets=a.surge?[0,-.16,.16]:[0];
  for(const spread of offsets){
    if(s.bolts.length>=64)break;
    const dir=quant(normalize(add(aim,scale(circle,spread*distance))));
    s.bolts.push({position:[...a.position],dir,damage:carrier?10:ram?12:9,speed,life:90});
  }
  a.reload=(a.surge?40:carrier?60:ram?64:75)-s.stage;
}

// Sweep each bolt against the movement of the crew during the very same
// tick. A newly launched bolt starts moving on the following tick.
function travel(s,crew,starts){
  if(!s.bolts.length)return;
  const boxes=crew.map((a,i)=>({
    id:String(a.id),box:{min:starts[i].map(x=>x-a.radius),max:starts[i].map(x=>x+a.radius)},
    displacement:subtract(a.position,starts[i]),
  })).filter(b=>b.id==="0"||alive(crew[Number(b.id)]));
  s.bolts=s.bolts.filter(b=>{
    const delta=scale(b.dir,b.speed/HZ);
    const hit=castMovingSegment(b.position,delta,boxes,{halfSize:2});
    if(hit){
      hurt(s,crew[Number(hit.id)],b.damage);
      effect(s,'sting',b.position,quant(hit.point),7);
      // Destroyed actors no longer absorb later shots.
      if(Number(hit.id)&&!crew[Number(hit.id)].hp)boxes.splice(hit.index,1);
      return false;
    }
    b.position=quant(add(b.position,delta));
    return --b.life>0;
  });
}
function split(s){
  s.leg='fork';
  s.bolts=[];
  s.gates=['Dawn','Dusk'].map((name,i)=>{
    const a=actor(20+i,'gate',name,offset(s.ship,[i?290:-290,i?80:-80,-610]),1,80);
    a.dir=quant(forward(s.ship));
    return a;
  });
  s.target=20;
  notify(s,'gate','Fork · Next switches gates, Track steers');
}
function crossGate(s,route){
  const m=MISSIONS[s.stage],spec=m.routes[route];
  s.route=route;
  s.leg='strike';
  s.gates=[];
  const p=s.ship;
  if(route)p.shield=100;
  else p.hull=Math.min(100,p.hull+50);
  p.charge=100;
  p.cutout=false;
  p.heat=0;
  for(const a of [s.convoy,...s.friends.filter(alive)]){
    a.position=offset(p,[[25,-44,-268],[-64,18,-94],[78,-12,-126]][a.id-1]);
    a.dir=quant(forward(p));
  }
  deploy(s,spec.group,spec.angle);
  effect(s,'warp',p.position,p.position,180);
  notify(s,'gate',spec.call);
}
function settle(s){
  const distance=range(s.convoy,s.ship);
  if(!s.ship.hull)s.reason='Your fighter went dark';
  else if(!s.convoy.hp)s.reason='Lark was lost';
  else if(distance>3800)s.reason='Beyond ferry range';
  else if(s.leg==='strike'&&!s.foes.some(alive)){
    s.phase='won';
    s.score+=Math.floor((s.limit-s.tick)/3)+s.ship.hull+s.convoy.hp+150*s.friends.filter(alive).length;
    s.reason=MISSIONS[s.stage].routes[s.route].report;
    s.event='won';
    return;
  }else if(s.tick>=s.limit)s.reason='The crossing closed';
  if(s.reason){
    s.phase='lost';
    s.event='lost';
  }else if(s.leg==='scramble'&&!s.foes.some(alive))split(s);
  else if(s.leg==='fork'){
    const gate=s.gates.findIndex(g=>range(g,s.ship)<=g.radius);
    if(gate>=0)crossGate(s,gate);
  }
}
export function step(s,cmd={}){
  if(s.phase!=='playing'||!accepted(cmd))return false;
  s.tick++;
  s.event='';
  if(s.notice)s.notice--;
  for(const a of [s.ship,s.convoy,...s.friends,...s.foes])if(a.hit)a.hit--;
  s.effects=s.effects.filter(e=>{
    e.life=round(e.life-(['beam','ally','sting'].includes(e.kind)?.25:.04));
    return e.life>0;
  });
  if(cmd.wing){
    s.wing={Cover:'Strike',Strike:'Guard',Guard:'Cover'}[s.wing];
    notify(s,'wing','Wing · '+s.wing);
  }
  const crew=[s.ship,s.convoy,...s.friends];
  const starts=crew.map(a=>a.position);
  const target=point(s,cmd.next);
  steer(s,cmd,target);
  fire(s,cmd,target);
  formation(s);
  travel(s,crew,starts);
  for(const a of s.foes.filter(alive))attack(s,a);
  settle(s);
  const locked=inArc(s,point(s));
  if(locked&&!s.lock&&!s.event)s.event='lock';
  s.lock=locked;
  return true;
}
