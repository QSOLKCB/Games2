// SPDX-License-Identifier: Apache-2.0
import {MISSIONS,HZ} from './missions.js';
import {distance,project,visible,flow,tile,ray,openWall,snap,move} from './world.js';
export {HZ};
const axes=['drive','strafe','turn'],switches=['fire','dash','swap','map'];
export const valid=cmd=>cmd!==null&&typeof cmd==='object'&&Object.getPrototypeOf(cmd)===Object.prototype&&
  Reflect.ownKeys(cmd).every(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return d.enumerable&&Object.hasOwn(d,'value')&&(axes.includes(k)?
      Number.isFinite(d.value)&&Math.abs(d.value)<=1:switches.includes(k)&&typeof d.value==='boolean');
  });


export const spells=[
  {name:'Shard',cost:0,wait:5,range:14,power:2},
  {name:'Briar',cost:20,wait:10,range:8,power:6},
  {name:'Winter',cost:35,wait:15,range:12,power:8},
];
const life={idol:10,hound:4,wisp:6,titan:42};
const keeper=e=>e.kind==='idol'||e.kind==='titan';
export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('Unknown rift');
  const {width,depth,start,exit,limit,grid,quota,enemies,items}=MISSIONS[stage];
  return {stage,width,depth,...start,exit:{...exit},yaw:0,grid:grid.slice(),limit,quota,
    items:items.map(p=>({...p})),
    enemies:enemies.map(e=>({...e,hp:life[e.kind],max:life[e.kind],
      flash:0,frost:0,awake:false,cool:e.kind==='hound'?5:30+e.id%4*5,next:null})),
    tick:0,phase:'playing',score:0,hp:100,mana:100,spell:0,keys:0,secrets:0,kills:0,
    shots:0,hits:0,switches:0,dashes:0,dash:0,cool:0,combo:0,chain:0,best:0,fireWait:0,
    map:false,hurt:0,flash:0,event:'',notice:0,note:'',shot:null,bursts:[],bolts:[]};
}

function tell(s,event,note){
  s.event=event;s.note=note;s.notice=28;
}
function burst(s,{x,z},kind){
  if(s.bursts.length===32)s.bursts.shift();
  s.bursts.push({kind,x,z,life:8});
}
function hurt(s,damage,event){
  if(s.dash||s.hurt||!s.hp)return;
  s.hp=Math.max(0,s.hp-damage);s.hurt=8;
  tell(s,event,(event==='lava'?'Hot stone':'Struck')+' · −'+damage+' HP');
}
function pickup(s){
  s.items=s.items.filter(p=>{
    if(distance(s,p)>.78||!visible(s,s,p))return true;
    if(p.kind==='key'){
      s.keys++;s.hp=Math.min(100,s.hp+25);s.mana=Math.min(100,s.mana+40);
      tell(s,'key',s.keys===s.quota?'All keys · enter the green rift':'Gold key '+s.keys+'/'+s.quota);
    }else if(p.kind==='heart'){
      if(s.hp===100)return true;
      s.hp=Math.min(100,s.hp+35);tell(s,'heal','Heart · health restored');
    }else if(p.kind==='well'){
      if(s.mana===100)return true;
      s.mana=100;tell(s,'well','Well · mana full');
    }else{
      s.secrets++;s.mana=100;s.hp=100;tell(s,'secret','Relic '+s.secrets+'/2 · full power');
    }
    s.flash=8;
    return false;
  });
}

// The camera and the spells share the same near plane and wall test.
// Shard passes through a row. Briar touches all visible spirits in a fan.
// Winter spreads from the first contact into nearby open floor.
export function preview(s){
  const next=s.tick+Math.max(1,s.fireWait);
  const mana=s.mana+Math.floor(next/3)-Math.floor(s.tick/3);
  return mana<spells[s.spell].cost?0:s.spell;
}
function contacts(s,spell){
  const result=[],range=spells[spell].range;
  for(const e of s.enemies){
    const d=distance(s,e),p=project(s,e);
    if(!p||d>range||Math.abs(p.offset)>(spell===1?365:160))continue;
    if(spell!==1&&Math.abs(p.side)>(keeper(e) ? .62 : .42)+.07*d)continue;
    if(visible(s,s,e))result.push({e,d});
  }
  return result.sort((a,b)=>a.d-b.d).map(q=>q.e);
}
export function sight(s){
  const spell=preview(s);
  const target=contacts(s,spell)[0];
  if(target)return {x:target.x,z:target.z,target};
  const dx=Math.sin(s.yaw),dz=Math.cos(s.yaw);
  const hit=ray(s,dx,dz),t=Math.min(spells[spell].range,hit.t);
  return {x:snap(s.x+t*dx),z:snap(s.z+t*dz),target:null,wall:t===hit.t&&(hit.wall!=='R'||t<=5)?hit:null,
    distantCrack:hit.wall==='R'&&t===hit.t&&t>5};
}
function orb(s,e,angle){
  if(s.bolts.length>=96)return;
  s.bolts.push({x:e.x,z:e.z,vx:snap(.235*Math.sin(angle)),vz:snap(.235*Math.cos(angle)),life:75});
}
function wound(s,e,power){
  const before=e.hp;
  e.awake=true;e.hp=Math.max(0,e.hp-power);e.flash=4;
  if(e.hp===0){
    burst(s,e,'shatter');s.kills++;
    s.combo++;s.chain=60;s.best=Math.max(s.best,s.combo);
    if(keeper(e))s.items.push({x:e.x,z:e.z,id:e.id+MISSIONS[s.stage].items.length,kind:'key'});
    tell(s,'kill',keeper(e)?'Key dropped · collect it':'Chain ×'+s.combo);
  }else if(e.kind==='titan'&&(before>28&&e.hp<=28||before>14&&e.hp<=14)){
    const count=e.hp<=14?12:8;
    for(let j=0;j<count;j++)orb(s,e,j*Math.PI*2/count);
    tell(s,'titan','Titan · shell fractured');
  }else{
    if(s.spell===2&&!keeper(e))e.frost=40;
    s.event='hit';
  }
}
function cast(s){
  if(s.mana<spells[s.spell].cost){
    s.spell=0;tell(s,'blocked','Low mana · back to Shard');
  }
  const info=spells[s.spell],list=contacts(s,s.spell);
  const {x,z,wall}=list[0]??sight(s);
  s.mana-=info.cost;s.shots++;s.fireWait=info.wait;
  s.shot={x,z,life:4,spell:s.spell,hit:list.length>0};
  if(s.event!=='blocked')s.event=info.name.toLowerCase();
  if(!list.length){
    if(wall?.wall==='R'){
      openWall(s,wall.x,wall.z);
      burst(s,{x,z},'break');tell(s,'break','Hidden vault · claim the relic');
    }
    return;
  }
  s.hits++;
  if(s.spell===2){
    const p=list[0];
    burst(s,p,'frost');
    for(const e of s.enemies){
      if(distance(p,e)<=3.6&&visible(s,p,e))wound(s,e,e===p?info.power:3);
    }
  }else for(const e of list)wound(s,e,info.power);
  s.enemies=s.enemies.filter(e=>e.hp>0);
}

function hunt(s,e){
  // Commit to one traversable edge at a time. A fresh sample at its
  // end follows the player without cutting through a change of heading.
  if(!e.next){
    const field=flow(s),cell=[Math.floor(e.x),Math.floor(e.z)];
    const {next}=field.sample(cell);
    if(!next)return;
    e.next={x:next[0]+.5,z:next[1]+.5};
  }
  const d=distance(e,e.next);
  if(d<=.145){
    e.x=e.next.x;e.z=e.next.z;e.next=null;
  }else{
    e.x=snap(e.x+.145*(e.next.x-e.x)/d);
    e.z=snap(e.z+.145*(e.next.z-e.z)/d);
  }
}
function company(s){
  for(const e of s.enemies){
    if(e.flash)e.flash--;
    if(e.frost){e.frost--;continue;}
    const near=distance(s,e);
    if(!e.awake&&near<=10&&visible(s,e,s))e.awake=true;
    if(!e.awake)continue;
    if(e.cool)e.cool--;
    if(e.kind==='hound'){
      hunt(s,e);
      if(!e.cool&&distance(e,s)<.9&&visible(s,e,s)){
        hurt(s,7,'hurt');e.cool=22;
      }
      continue;
    }
    if(e.kind==='wisp'){
      const home=MISSIONS[s.stage].enemies[e.id],angle=(s.tick%100)*Math.PI/50+e.id;
      e.x=snap(home.x+.44*Math.sin(angle));e.z=snap(home.z+.44*Math.cos(angle));
    }
    if(e.cool||near>14||!visible(s,e,s))continue;
    const direction=Math.atan2(s.x-e.x,s.z-e.z);
    orb(s,e,direction);
    e.cool=e.kind==='idol'?44:54;
    if(e.kind==='titan'){
      e.cool=e.hp>28?32:e.hp>14?25:18;
      for(const sign of [-1,1])orb(s,e,direction+sign*.34);
    }
  }
}
function orbs(s,from){
  // Closest approach over one tick, including the player's own motion.
  s.bolts=s.bolts.filter(p=>{
    const next={x:snap(p.x+p.vx),z:snap(p.z+p.vz)};
    const dx=p.vx-(s.x-from.x),dz=p.vz-(s.z-from.z);
    const x=p.x-from.x,z=p.z-from.z;
    // Only the part before the first solid face can hit. Minimising over
    // the whole tick would miss an earlier graze if the orb ends in a wall.
    const wall=ray(s,p.vx,p.vz,p).t;
    const end=wall<=1?Math.max(0,wall-1e-8):1;
    const t=Math.max(0,Math.min(end,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
    const impact={x:p.x+t*p.vx,z:p.z+t*p.vz};
    const player={x:from.x+t*(s.x-from.x),z:from.z+t*(s.z-from.z)};
    if(Math.hypot(x+t*dx,z+t*dz)<=.37&&visible(s,p,impact)&&visible(s,impact,player)){
      hurt(s,7,'hurt');return false;
    }
    if(!--p.life||wall<=1||!visible(s,p,next))return false;
    Object.assign(p,next);
    return true;
  });
}
function settle(s){
  if(s.hp&&s.keys===s.quota&&distance(s,s.exit)<=.8){
    s.phase='won';
    s.score=(s.stage+1)*1000+s.keys*500+s.kills*120+s.secrets*1000+s.best*100+s.hp*5+s.limit-s.tick;
    tell(s,'win',s.stage===9?'The crown splits. Daylight floods the coast.':'The rift gives way.');
  }else if(!s.hp||s.tick>=s.limit){
    s.phase='lost';tell(s,'lose',s.hp?'The eclipse closed the rift.':'The cinders took you.');
  }
}
export function step(s,cmd={}){
  if(s.phase!=='playing')return s;
  if(!valid(cmd))throw new TypeError('Invalid control sample');
  const from={x:s.x,z:s.z};
  s.tick++;s.event='';s.map=!!cmd.map;
  for(const k of ['notice','hurt','flash','cool','dash','fireWait'])if(s[k])s[k]--;
  if(!s.notice)s.note='';
  if(s.chain&&!--s.chain)s.combo=0;
  if(s.shot&&!--s.shot.life)s.shot=null;
  s.bursts=s.bursts.filter(p=>--p.life>0);
  if(s.tick%3===0&&s.mana<100)s.mana++;
  if(cmd.swap){
    s.spell=(s.spell+1)%3;s.switches++;
    tell(s,'swap',spells[s.spell].name+' selected');
  }
  if(cmd.dash&&!s.cool){
    s.dash=5;s.cool=40;s.dashes++;tell(s,'dash','Phase dash');
  }
  s.yaw+=(cmd.turn??0)*Math.PI/30;
  if(s.yaw>=Math.PI)s.yaw-=2*Math.PI;
  if(s.yaw< -Math.PI)s.yaw+=2*Math.PI;
  move(s,cmd.drive??0,cmd.strafe??0);
  orbs(s,from);
  if(tile(s,s.x,s.z)==='~')hurt(s,5,'lava');
  if(s.hp){
    if(cmd.fire&&!s.fireWait)cast(s);
    pickup(s);company(s);
  }
  if(s.limit-s.tick===200&&!s.event)tell(s,'warning','Ten seconds left');
  settle(s);
  return s;
}
