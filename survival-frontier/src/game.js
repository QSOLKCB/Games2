// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,recipes,actions,HZ} from './missions.js';
import {index,inside,vegetation,landscape,route,reveal,safe,prowl} from './world.js';
export {HZ};
const moves={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const codes='LRUDXEACFWTHSKB';
const item={tree:'wood',reed:'reed',fruit:'fruit',herb:'herb'};
const yieldCount={tree:3,reed:3,fruit:3,herb:2};
const grows={tree:48,reed:24,fruit:18,herb:30};
const standing=c=>['snow','grass','mud'].includes(c);
export const here=s=>s.cells[index(s.x,s.z)];
export const clock=s=>(s.hour+6)%24;
export const day=s=>1+Math.floor(s.hour/24);
export const inventory=k=>k==='part'?'radio':k;
export function accepted(cmd){
  if(cmd===null||typeof cmd!=='object'||Object.getPrototypeOf(cmd)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(cmd);
  if(!keys.length)return true;
  if(!keys.includes('op')||!keys.every(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return d.enumerable&&Object.hasOwn(d,'value');
  }))return false;
  if(cmd.op==='point')return keys.length===3&&keys.includes('x')&&keys.includes('z')&&
    Number.isInteger(cmd.x)&&Number.isInteger(cmd.z)&&inside(cmd.x,cmd.z);
  return keys.length===1&&actions.includes(cmd.op);
}
function start(stage,seed,free){
  const s={stage,free,seed,phase:'playing',tick:0,hour:0,limit:free?720:MISSIONS[stage].limit,
    x:2,z:5,face:'down',hp:100,food:100,water:100,night:false,weather:'clear',
    bag:{wood:0,reed:0,fruit:1,herb:0,flask:1,kit:0,raft:0,part:0},
    coat:false,camps:0,signals:0,crafted:0,gathered:0,rescued:0,score:0,
    fires:[],sites:[],growth:[],seen:new Array(220).fill(false),...landscape(stage,seed,free),
    event:'',note:'Use the tree here for wood. Reeds grow one step east.',path:[],delay:0,history:''};
  reveal(s);return s;
}
export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('route');
  return start(stage,MISSIONS[stage].seed,false);
}
export function createWild(seed=1){
  if(!Number.isInteger(seed)||seed<1||seed>999999)throw new RangeError('seed');
  return start(seed%10,seed,true);
}
function status(s,event,note){
  s.event=event;s.note=note;
}
function reject(s,note){
  status(s,'error',note);
  return 0;
}
export function tasks(s){
  if(s.free)return [];
  const m=MISSIONS[s.stage],todo=[];
  for(const [have,need,name] of [[s.camps,m.camps,'camp'],[s.signals,m.fires,'fire'],[+s.coat,+m.coat,'coat'],
    [s.bag.part,m.parts,'radio'],[s.rescued,m.people,'rescue']]){
    if(have<need)todo.push((need-have)+' '+name);
  }
  return todo;
}
function use(s){
  const i=index(s.x,s.z),type=s.cells[i],b=s.bag;
  if(vegetation.includes(type)){
    const k=item[type],n=Math.min(yieldCount[type],12-b[k]);
    if(!n)return reject(s,'Pack full · use some '+k+' first');
    b[k]+=n;s.gathered++;
    s.growth.push({i,type,due:s.hour+grows[type]});
    s.cells[i]=s.floor[i];
    status(s,'gather','Collected '+n+' '+k+' · grows back in '+grows[type]+' h');
  }else if(type==='spring'){
    b.flask=3;s.water=100;s.gathered++;
    status(s,'gather','Drank at the spring · three full flasks');
  }else if(type==='wreck'||type==='survivor'){
    if(type==='survivor'){
      if(!b.kit)return reject(s,'Craft an aid kit from one herb and one reed');
      b.kit--;s.rescued++;
      status(s,'rescue','Traveler safe · one aid kit used');
    }else{
      b.part++;s.gathered++;
      status(s,'rescue','Radio salvage secured');
    }
    s.cells[i]=s.floor[i];
  }else if(type==='dock'){
    const todo=tasks(s);
    if(todo.length)return reject(s,'Still needed · '+todo.join(' · '));
    status(s,'rescue','Ferry hailed');
  }else return reject(s,type==='shelter'?'Rest here to recover health':'Stand on a resource, survivor, wreck or dock');
  return 1;
}
function make(s,op){
  const cost=recipes[op],i=index(s.x,s.z),place=op==='camp'||op==='fire';
  if(place&&!standing(here(s)))return reject(s,'Build on clear land · harvest plants first');
  if(op==='wrap'&&s.coat)return reject(s,'Already wearing a coat');
  if(s.bag[op]===12)return reject(s,'Pack full');
  if(Object.entries(cost).some(([k,n])=>s.bag[k]<n))
    return reject(s,'Needs '+Object.entries(cost).map(([k,n])=>n+' '+k).join(' + '));
  for(const [k,n] of Object.entries(cost))s.bag[k]-=n;
  s.crafted++;
  if(op==='camp'){
    s.cells[i]='shelter';s.camps++;
    s.growth=s.growth.filter(g=>g.i!==i);
    status(s,'craft','Camp built · Rest here for six hours');
  }else if(op==='fire'){
    s.cells[i]='fire';s.fires.push({x:s.x,z:s.z,until:s.hour+18});
    if(!s.sites.includes(i)){s.sites.push(i);s.signals++;}
    status(s,'craft','Warm within two steps · fire lasts 18 h');
  }else if(op==='wrap'){
    s.coat=true;status(s,'craft','Coat equipped · reduced exposure');
  }else{
    s.bag[op]++;
    status(s,'craft',op==='kit'?'Aid kit packed · Use at a traveler':'Raft ready · step onto water to bridge it');
  }
  return op==='camp'?2:1;
}
function action(s,op){
  if(Object.hasOwn(moves,op)){
    const [dx,dz]=moves[op],x=s.x+dx,z=s.z+dz;
    if(!inside(x,z))return reject(s,'Beyond the coast');
    const i=index(x,z),tile=s.cells[i];
    if(tile==='rock')return reject(s,'Cliffs · go around');
    if(tile==='water'){
      if(!s.bag.raft)return reject(s,'Water · craft a raft with two wood and one reed');
      s.bag.raft--;s.cells[i]='bridge';
    }
    s.x=x;s.z=z;s.face=op;
    status(s,'walk',tile==='water'?'Bridge anchored · free to cross again':
      tile==='mud'?'Mud slows travel · two hours':'');
    return tile==='mud'?2:1;
  }
  if(Object.hasOwn(recipes,op))return make(s,op);
  if(op==='use')return use(s);
  if(op==='rest'){
    if(here(s)!=='shelter')return reject(s,'Rest inside a camp');
    status(s,'rest','Six hours under cover');
    return 6;
  }
  if(op==='wait'){status(s,'rest','Waited for the weather');return 3;}
  if(op==='drink'){
    if(!s.bag.flask)return reject(s,'Use a spring to refill');
    s.bag.flask--;s.water=Math.min(100,s.water+70);
    status(s,'eat','Drank from flask');return 1;
  }
  if(!s.bag.fruit)return reject(s,'Gather fruit to eat');
  s.bag.fruit--;s.food=Math.min(100,s.food+55);s.hp=Math.min(100,s.hp+6);
  status(s,'eat','Ate fruit · recovered some health');return 1;
}

function environment(s,resting){
  s.hour++;
  s.night=clock(s)>=19||clock(s)<6;
  s.weather=(s.hour+Math.floor(s.seed/10))%18<8?MISSIONS[s.stage].weather:'clear';
  s.fires=s.fires.filter(f=>{
    if(f.until>s.hour)return true;
    const i=index(f.x,f.z);
    s.cells[i]=s.floor[i];return false;
  });
  s.growth=s.growth.filter(g=>{
    if(g.due>s.hour||s.cells[g.i]==='fire')return true;
    s.cells[g.i]=g.type;return false;
  });
  const sheltered=safe(s);
  s.food=Math.max(0,s.food-(resting?1:2));
  s.water=Math.max(0,s.water-(resting?1:s.weather==='heat'?5:3));
  const cold=Number(s.night)+Number(['rain','frost','gale'].includes(s.weather));
  const hit=prowl(s);
  const harm=hit+(!s.water?5:0)+(!s.food?4:0)+(sheltered?0:Math.max(0,cold-Number(s.coat)));
  s.hp=clamp(s.hp-harm+(resting&&s.food&&s.water?6:0),0,100);
  if(hit)status(s,'hurt','Prowlers nearby · seek a camp or fire');
  if(!s.water||!s.food)status(s,'hurt',s.water?'Starving · eat fruit':'Dehydrated · drink or find a spring');
  reveal(s);
}
function finish(s,won,note){
  s.phase=won?'won':'lost';s.path=[];s.delay=0;
  if(won)s.score=s.free?30000+s.hp*10+20*s.seen.filter(Boolean).length:(s.stage+1)*1000+s.hp*3+5*(s.limit-s.hour);
  status(s,won?'win':'lose',note);
}
function perform(s,op){
  const hours=action(s,op);
  if(!hours){s.path=[];s.delay=0;return;}
  const escape=op==='use'&&here(s)==='dock';
  s.history+=codes[actions.indexOf(op)];
  for(let j=0;j<hours;j++){
    environment(s,op==='rest');
    if(!s.hp)return finish(s,false,'Exposure, hunger or thirst overcame the expedition.');
    if(s.hour===s.limit){
      if(s.free)return finish(s,true,'Thirty days in the wild. The survey is complete.');
      if(escape)return finish(s,true,'The ferry arrived on the last tide.');
      return finish(s,false,'The ferry left on the last tide.');
    }
  }
  if(escape)return finish(s,true,'The crew and radio are aboard.');
  if(s.event==='hurt')s.path=[];
}
export function stop(s){s.path=[];s.delay=0;}
export function step(s,cmd={}){
  if(s.phase!=='playing'||!accepted(cmd))return false;
  s.tick=Math.min(999999999,s.tick+1);
  s.event='';
  const op=Object.hasOwn(cmd,'op')?cmd.op:null;
  if(op){
    stop(s);
    if(op==='stop')status(s,'','Route cancelled');
    else if(op==='point'){
      s.path=route(s,cmd.x,cmd.z);
      if(!s.path.length)reject(s,'Choose explored, connected ground');
      else status(s,'','Walking · Stop or any action cancels');
    }else perform(s,op);
  }else if(s.path.length){
    if(s.delay){s.delay--;return true;}
    const [x,z]=s.path.shift();
    perform(s,x>s.x?'right':x<s.x?'left':z>s.z?'down':'up');
    s.delay=s.path.length?4:0;
  }
  return true;
}

// Reconstruct the expedition solely from successful, time-consuming
// decisions. No untrusted inventory, geometry, progress or counters.
function record(seed,history){
  let hash=2166136261;
  for(const c of seed+'/'+history)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return JSON.stringify({farland:1,seed,history,check:hash>>>0});
}
export function encode(s){
  if(!s.free||!['playing','paused'].includes(s.phase))throw new RangeError('Active expedition required');
  return record(s.seed,s.history);
}
export function decode(raw){
  if(typeof raw!=='string'||raw.length>840)throw new RangeError('Record size');
  const {seed,history}=JSON.parse(raw);
  if(!Number.isInteger(seed))throw new RangeError('Seed');
  const s=createWild(seed);
  if(typeof history!=='string'||history.length>720||record(seed,history)!==raw)throw new RangeError('Record');
  for(const code of history){
    const i=codes.indexOf(code),before=s.hour;
    if(i<0||actions[i]==='stop')throw new RangeError('Command');
    step(s,{op:actions[i]});
    if(s.phase!=='playing'||s.hour===before)throw new RangeError('Impossible journal');
  }
  return s;
}
