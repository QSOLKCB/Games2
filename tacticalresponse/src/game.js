// SPDX-License-Identifier: Apache-2.0
import {createInteractionResolver} from '../vendor/vanillajs/modules/interactions/index.js';
import {MISSIONS,HZ} from './missions.js';
import {route,move,ray,visible,distance,snap,openCurtain,project} from './world.js';
export {HZ};

const axes=['drive','strafe','turn'],switches=['fire','pip','lune','swap','map'];
export const valid=cmd=>cmd!==null&&typeof cmd==='object'&&Object.getPrototypeOf(cmd)===Object.prototype&&
  Reflect.ownKeys(cmd).every(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return d.enumerable&&Object.hasOwn(d,'value')&&(axes.includes(k)?
      Number.isFinite(d.value)&&Math.abs(d.value)<=1:switches.includes(k)&&typeof d.value==='boolean');
  });

const parts={
  imp:{hp:2,delay:88,noise:12},
  whirl:{hp:4,delay:78,noise:9},
  duet:{hp:4,delay:98,noise:14},
  maestro:{hp:6,delay:92,noise:16},
};
const names=['Pip','Lune'];
const voices=['Star','Moon'];
const light=createInteractionResolver(Object.keys(parts).map(kind=>({
  id:kind,match:{source:'lantern',target:kind},
  requires:[
    ...kind==='maestro'?[{scope:'context',key:'both',equals:true,code:'pair',message:'Maestro needs both marks'}]:[],
    {scope:'context',key:'correct',equals:true,code:'tone',message:'Swap the lantern symbol'},
  ],
  effects:[{type:'reduce'},...['duet','maestro'].includes(kind)?[{type:'change'}]:[]],
  reason:{code:'match',message:'Matched the symbol'},
})));
const follower=(p,id)=>({x:p.x,z:p.z,id,order:'follow',posted:false,path:[]});

export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('Unknown trial');
  const {width,depth,grid,rooms,cast,start,exit,limit}=MISSIONS[stage];
  return {stage,width,depth,grid:grid.slice(),rooms:rooms.map(r=>({...r,marks:r.marks.map(p=>({...p})),
    seal:{...r.seal},door:r.door&&{...r.door}})),quota:rooms.length,
    cast:cast.map(p=>({...p,hp:parts[p.kind].hp,max:parts[p.kind].hp,
      flash:0,cool:95+p.id%4*10})),
    crew:[follower({...start,x:start.x-1},0),follower({...start,x:start.x+1},1)],
    ...start,exit:{...exit},yaw:0,phase:'playing',tick:0,limit,score:0,hp:100,tone:0,
    orders:0,films:0,casts:0,misses:0,calmed:0,switches:0,shot:null,fireWait:0,hurt:0,
    map:false,event:'',note:'',notice:0};
}
export const posted=s=>Number(s.crew[0].posted)+Number(s.crew[1].posted);
export const remaining=s=>s.cast.filter(a=>a.room===s.films).length;
export function grade(s){
  if(s.phase!=='won')return 'Rehearsal';
  return s.misses===0?'Gold lantern':s.misses<=s.quota?'Silver lantern':'Bronze lantern';
}

function tell(s,event,note){
  s.event=event;s.note=note;s.notice=32;
}
function regroup(d){
  d.path=[];d.order='follow';d.posted=false;
}
function order(s,id){
  const room=s.rooms[s.films],d=s.crew[id];
  if(!room){tell(s,'blocked','All films saved · follow green');return;}
  if(d.order==='post'){
    regroup(d);tell(s,'recall',names[id]+' returning');
  }else{
    const path=route(s,d,room.marks[id]);
    if(!path){tell(s,'blocked','Mark unreachable');return;}
    d.path=path;d.order='post';tell(s,id?'lune':'pip',names[id]+' on the way');
  }
  s.orders++;
}
function travel(s,d){
  if(d.posted)return;
  if(d.order==='follow'&&!d.path.length){
    if(distance(d,s)<=1.4&&visible(s,d,s))return;
    const target={x:Math.floor(s.x)+.5,z:Math.floor(s.z)+.5};
    const path=route(s,d,target);
    // Revisit a moving destination at each cell centre. A curtain
    // change discards the entire old plan for both companions.
    if(path?.length)d.path=path.slice(0,1);
  }
  const p=d.path[0];
  if(p){
    const gap=distance(d,p);
    if(gap<=.25){
      d.x=p.x;d.z=p.z;d.path.shift();
    }else{
      d.x=snap(d.x+.25*(p.x-d.x)/gap);
      d.z=snap(d.z+.25*(p.z-d.z)/gap);
    }
  }
  if(d.order==='post'&&!d.path.length){
    d.posted=true;tell(s,'posted',names[d.id]+' ready · '+voices[d.id]+' ×2');
  }
}
function company(s){
  for(const a of s.cast){
    if(a.flash)a.flash--;
    if(a.room!==s.films||a.kind!=='whirl')continue;
    const home=MISSIONS[s.stage].cast[a.id];
    const angle=(s.tick%120)*Math.PI/60+a.id;
    a.x=snap(home.x+.38*Math.cos(angle));a.z=snap(home.z+.38*Math.sin(angle));
  }
}
export function sight(s){
  const dx=Math.sin(s.yaw),dz=Math.cos(s.yaw);
  let best=Infinity,target=null;
  for(const a of s.cast){
    if(a.room!==s.films)continue;
    const gap=distance(s,a),p=project(s,a);
    if(gap>=best||gap>9||!p||Math.abs(p.offset)>160||
      Math.abs(p.side)>.36+.085*gap||!visible(s,s,a))continue;
    best=gap;target=a;
  }
  if(target)return {target,x:target.x,z:target.z};
  const k=Math.min(9,ray(s,dx,dz).t);
  return {x:s.x+dx*k,z:s.z+dz*k,target:null};
}
function cast(s){
  const {x,z,target:a}=sight(s);
  s.casts++;s.fireWait=5;
  s.shot={x:snap(x),z:snap(z),life:4,hit:false,tone:s.tone};
  if(!a){
    s.misses++;s.hp=Math.max(0,s.hp-2);tell(s,'cast','No match · face a puppet');
    return;
  }
  const result=light.evaluate({source:{kind:'lantern'},target:a,
    context:{correct:s.tone===a.tone,both:posted(s)===2}});
  if(result.status!=='applied'){
    s.misses++;s.hp=Math.max(0,s.hp-5);
    tell(s,'miss',result.reasons[0].message);return;
  }
  s.shot.hit=true;a.flash=4;
  for(const effect of result.effects){
    if(effect.type==='reduce')a.hp=Math.max(0,a.hp-(s.crew[s.tone].posted?2:1));
    if(effect.type==='change')a.tone=1-a.tone;
  }
  if(a.hp){
    tell(s,'match',voices[a.tone]+' next');
  }else{
    s.cast.splice(s.cast.indexOf(a),1);
    s.calmed++;s.hp=Math.min(100,s.hp+6);
    tell(s,'calm',remaining(s)?'Voice settled':'Cast quiet · record the scene');
  }
}
function noise(s){
  for(const a of s.cast){
    if(a.room!==s.films||--a.cool>0)continue;
    const spec=parts[a.kind];
    a.cool=spec.delay;
    const stress=s.crew[a.tone].posted?Math.ceil(spec.noise/2):spec.noise;
    s.hp=Math.max(0,s.hp-stress);
    s.hurt=10;
    tell(s,'noise','Chorus · focus −'+stress);
  }
}
function record(s){
  const r=s.rooms[s.films];
  if(!r)return;
  if(remaining(s)||posted(s)!==2||distance(s,r.seal)>.65){r.progress=0;return;}
  if(++r.progress<20)return;
  r.done=true;s.films++;
  s.hp=Math.min(100,s.hp+20);
  openCurtain(s,r.door);
  for(const d of s.crew)regroup(d);
  if(s.films===s.quota)tell(s,'ready','Every film saved · green exit');
  else tell(s,'record','Film '+s.films+' saved · curtain open');
}
function settle(s){
  if(s.hp&&s.films===s.quota&&distance(s,s.exit)<=.72){
    s.phase='won';
    s.score=(s.stage+1)*1000+s.films*500+s.calmed*150+s.hp*6+s.limit-s.tick+Math.max(0,500-50*s.misses);
    tell(s,'win',s.stage===9?'The hall falls quiet. Your whole crew takes a bow.':'All scenes archived.');
  }else if(!s.hp||s.tick>=s.limit){
    s.phase='lost';tell(s,'lose',s.hp?'The rehearsal ended.':'The chorus drowned out your lantern.');
  }
}
export function step(s,cmd={}){
  if(s.phase!=='playing')return s;
  if(!valid(cmd))throw new TypeError('Invalid control sample');
  s.tick++;s.event='';s.map=!!cmd.map;
  for(const key of ['fireWait','hurt','notice'])if(s[key])s[key]--;
  if(!s.notice)s.note='';
  if(s.shot&&!--s.shot.life)s.shot=null;
  s.yaw+=(cmd.turn??0)*Math.PI/30;
  if(s.yaw>=Math.PI)s.yaw-=2*Math.PI;
  if(s.yaw< -Math.PI)s.yaw+=2*Math.PI;
  move(s,cmd.drive??0,cmd.strafe??0);
  if(cmd.swap){s.tone=1-s.tone;s.switches++;tell(s,'swap',voices[s.tone]+' light');}
  if(cmd.pip)order(s,0);
  if(cmd.lune)order(s,1);
  for(const d of s.crew){
    travel(s,d);
    if(s.tick%20===0&&d.order==='follow'&&distance(d,s)<=1.5&&visible(s,d,s))
      s.hp=Math.min(100,s.hp+1);
  }
  company(s);
  if(cmd.fire&&!s.fireWait)cast(s);
  noise(s);
  if(s.hp)record(s);
  if(s.limit-s.tick===200&&!s.event)tell(s,'warning','Ten seconds left');
  settle(s);
  return s;
}
