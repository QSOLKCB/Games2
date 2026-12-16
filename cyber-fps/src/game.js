// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ} from './missions.js';
import {snap,move,other,canShift,distance,yawTo,contact,visible,sight,impact} from './world.js';
export {HZ};

const axes=['drive','strafe','turn'],switches=['fire','slow','lure','map','shift'];
const models={
  eye:{hp:3,speed:0,interval:39,damage:12,reach:17},
  skate:{hp:3,speed:2.7,interval:31,damage:9,reach:16},
  choir:{hp:5,speed:0,interval:48,damage:9,reach:19},
  crown:{hp:14,speed:0,interval:27,damage:13,reach:22},
};
const TAU=Math.PI*2;
export const valid=cmd=>cmd!==null&&typeof cmd==='object'&&Object.getPrototypeOf(cmd)===Object.prototype&&
  Reflect.ownKeys(cmd).every(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return d.enumerable&&Object.hasOwn(d,'value')&&(axes.includes(k)?
      Number.isFinite(d.value)&&Math.abs(d.value)<=1:switches.includes(k)&&typeof d.value==='boolean');
  });

export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('District');
  const m=MISSIONS[stage];
  const enemies=m.patrols.map(({kind,from},id)=>{
    const {hp}=models[kind];
    return {kind,id,...from,hp,max:hp,yaw:Math.PI,cool:24+id%4*4,flash:0,second:false,outbound:true};
  });
  return {stage,phase:'playing',tick:0,limit:m.limit,hp:100,score:0,
    ...m.start,yaw:0,width:m.width,depth:m.depth,exit:{...m.exit},
    walls:m.walls.map(w=>({...w})),nodes:m.nodes.map(n=>({...n})),packs:m.packs.map(p=>({...p})),
    enemies,bolts:[],kills:0,energy:100,channel:'mint',shifts:0,decoy:null,lures:0,
    slow:0,slows:0,fireWait:0,shot:null,hurt:0,ready:false,quota:m.nodes.length,collected:0,
    map:false,event:'',note:'',notice:0};
}
function say(s,event,text){
  s.event=event;s.note=text;s.notice=38;
}
function age(s){
  s.tick++;s.event='';
  for(const field of ['fireWait','notice','hurt'])if(s[field])s[field]--;
  if(!s.notice)s.note='';
  if(s.shot&&!--s.shot.life)s.shot=null;
  if(s.decoy&&!--s.decoy.life)s.decoy=null;
  if(s.tick%4===0)s.energy=Math.min(100,s.energy+1);
  for(const e of s.enemies)if(e.flash)e.flash--;
}
function augment(s,cmd){
  if(cmd.shift){
    if(canShift(s)){
      s.channel=other(s.channel);s.shifts++;
      say(s,'shift',s.channel.toUpperCase()+' channel');
    }else say(s,'blocked','Step clear of the curtain to shift');
  }
  if(cmd.lure){
    if(s.energy>=30&&!s.decoy){
      s.energy-=30;s.lures++;s.decoy={x:s.x,z:s.z,life:100};
      say(s,'lure','Echo cast · move away');
    }else say(s,'blocked',s.decoy?'Echo already active':'Echo needs 30 charge');
  }
  if(cmd.slow){
    if(s.energy>=50&&!s.slow){
      s.energy-=50;s.slows++;s.slow=60;say(s,'slow','Dilation · machines at quarter speed');
    }else say(s,'blocked',s.slow?'Dilation already active':'Slow needs 50 charge');
  }
}
function fire(s){
  const {x,z,target}=sight(s);
  s.shot={x:snap(x),z:snap(z),life:3,hit:!!target};s.fireWait=4;
  if(!target){s.event='fire';return;}
  target.flash=3;
  if(--target.hp>0){s.event='hit';return;}
  s.kills++;s.enemies.splice(s.enemies.indexOf(target),1);
  say(s,'break',target.kind==='crown'?'Crown released':'Machine dispersed');
}

function patrol(s,e){
  const {speed}=models[e.kind];
  if(!speed)return;
  const line=MISSIONS[s.stage].patrols[e.id],goal=e.outbound?line.to:line.from;
  const gap=distance(e,goal);
  const t=gap===0?1:Math.min(1,speed/HZ/gap);
  e.x=snap(e.x+(goal.x-e.x)*t);e.z=snap(e.z+(goal.z-e.z)*t);
  if(t===1)e.outbound=!e.outbound;
}
function act(s,e){
  const model=models[e.kind];
  patrol(s,e);
  const target=s.decoy&&distance(e,s.decoy)<=model.reach&&visible(s,e,s.decoy)?s.decoy:s;
  if(distance(e,target)>model.reach||!visible(s,e,target)){
    e.cool=Math.max(e.cool,13);
    return;
  }
  e.yaw=snap(yawTo(e,target));
  if(--e.cool>0)return;
  for(const offset of e.kind==='choir'?[-.24,0,.24]:[0]){
    if(s.bolts.length>=64)break;
    const speed=e.kind==='crown'?.43:.35;
    s.bolts.push({kind:e.kind,x:e.x,z:e.z,vx:snap(Math.sin(e.yaw+offset)*speed),
      vz:snap(Math.cos(e.yaw+offset)*speed),life:80});
  }
  if(e.kind==='crown')e.second=!e.second;
  e.cool=e.second?7:model.interval;
  if(!s.event)s.event='danger';
}
function processBolt(s,b){
  const end={x:b.x+b.vx,z:b.z+b.vz};
  const wall=contact(s,b,end,.08),hit=impact(b,end,s,.52);
  if(hit<=1&&hit<wall){
    if(!s.hurt){
      s.hp=clamp(s.hp-models[b.kind].damage,0,100);s.hurt=10;s.event='hurt';
    }
    return false;
  }
  if(wall<=1||--b.life===0||end.x<0||end.x>s.width||end.z<0||end.z>s.depth)return false;
  b.x=snap(end.x);b.z=snap(end.z);
  return true;
}
const near=(s,p)=>distance(s,p)<=1.6&&visible(s,s,p);
function harvest(s){
  for(const p of s.packs){
    if(s.hp<100&&near(s,p)){
      s.hp=Math.min(100,s.hp+35);s.packs.splice(s.packs.indexOf(p),1);
      say(s,'heal','Integrity restored');break;
    }
  }
  for(const n of s.nodes){
    if(!near(s,n)||n.channel!==s.channel){n.progress=0;continue;}
    if(++n.progress===15){
      s.collected++;
      s.nodes.splice(s.nodes.indexOf(n),1);
      s.walls=s.walls.filter(w=>w.kind!=='lock'||w.need>s.collected);
      say(s,'take','Daylight recovered · '+s.collected+' / '+s.quota);
      break;
    }
  }
  if(!s.ready&&!s.nodes.length&&!s.enemies.some(e=>e.kind==='crown')){
    s.ready=true;say(s,'ready','Follow violet to the lift');
  }
}
function settle(s){
  if(s.hp&&s.ready&&near(s,s.exit)){
    s.phase='won';
    s.score=1000*(1+s.stage)+s.hp*5+s.energy*2+s.limit-s.tick+s.collected*300+s.enemies.length*75;
    say(s,'win',s.stage===9?'Every roof catches the first free dawn.':'Your district has its morning back.');
  }else if(!s.hp||s.tick>=s.limit){
    s.phase='lost';say(s,'lose',s.hp?'The lease expired.':'Your projection collapsed.');
  }
}

export function step(s,cmd={}){
  if(s.phase!=='playing')return s;
  if(!valid(cmd))throw new TypeError('Invalid control sample');
  age(s);
  s.map=cmd.map===true;
  augment(s,cmd);
  s.yaw+=(cmd.turn??0)*Math.PI/30;
  if(s.yaw>=Math.PI)s.yaw-=TAU;
  if(s.yaw< -Math.PI)s.yaw+=TAU;
  move(s,cmd.drive??0,cmd.strafe??0);
  if(cmd.fire&&!s.fireWait)fire(s);
  if(s.slow%4===0){
    for(const e of s.enemies)act(s,e);
    s.bolts=s.bolts.filter(b=>processBolt(s,b));
  }
  if(s.slow)s.slow--;
  if(s.hp)harvest(s);
  settle(s);
  return s;
}
