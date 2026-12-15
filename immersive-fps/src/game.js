// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,actions} from './missions.js';
import {directions,station,tile,solid,at,collect,remove,ray,lanes,exposure} from './world.js';

export function createGame(stage=0){
  if(!Number.isInteger(stage)||stage<0||stage>=MISSIONS.length)throw new RangeError('Deck number');
  const {rows,target,limit,links}=MISSIONS[stage];
  return {...station(rows),stage,phase:'playing',tick:0,since:20,score:0,hp:100,limit,turn:0,
    pitches:'0'.repeat(target.length),links:links.slice(),target,tuned:false,
    keys:0,patches:0,cells:stage<3?0:1,chimes:0,logs:0,kills:0,
    event:'',note:'',hurt:false,hit:null,fired:false,blast:false,map:false,history:''};
}

function signal(s,event,note=''){
  s.event=event;s.note=note;
}
function blocked(s,note){
  signal(s,'bump',note);
  return false;
}
function pickup(s){
  const c=tile(s);
  if(!'kmptn'.includes(c))return;
  collect(s);
  if(c==='k'){
    s.keys=1;remove(s,'L');signal(s,'open','Brass key · tram line unlocked');
  }else if(c==='m'){
    s.patches++;signal(s,'take','Repair patch · Mend restores 40');
  }else if(c==='p'){
    s.cells++;signal(s,'take','Cell recovered · Surge ready');
  }else if(c==='t'){
    s.chimes++;signal(s,'chime','Voice recovered · '+s.chimes+' of '+s.quota);
  }else{
    s.logs++;signal(s,'take',MISSIONS[s.stage].log);
  }
}
const moves={up:0,starboard:1,down:2,port:3};
function move(s,op){
  const [dx,dy]=directions[(s.dir+moves[op])%4];
  const x=s.x+dx,y=s.y+dy,c=tile(s,x,y);
  if(solid(c))return blocked(s,c==='L'?'Find the brass key':c==='D'?'Match the chord first':'Bulkhead');
  if(at(s,x,y))return blocked(s,'Machine in the way · face it and Pulse');
  s.x=x;s.y=y;s.seen[y*s.grid[0].length+x]=true;
  signal(s,'step');pickup(s);
  return true;
}
function tune(s,index){
  const line=s.links[index];
  s.pitches=[...s.pitches].map((v,i)=>line.includes('ABC'[i])?(Number(v)+1)%3:v).join('');
  if(s.pitches===s.target){
    s.tuned=true;remove(s,'D');
    signal(s,'seal','Chord held · pitch seals lifted');
  }else signal(s,'pitch'+s.pitches[index],'Raised '+line+' · 2 cycles to 0');
}
export function clearance(s){
  if(!s.tuned)return 'Match the target chord';
  if(s.chimes<s.quota)return 'Recover '+(s.quota-s.chimes)+' more chime'+(s.chimes===s.quota-1?'':'s');
  return '';
}
function use(s){
  const c=tile(s);
  if(c==='X'){
    if(clearance(s))return blocked(s,clearance(s));
    signal(s,'open');
  }else if(c==='v'){
    remove(s,'~');remove(s,'v');signal(s,'open','Steam vented across the deck');
  }else if('ABC'.includes(c)){
    if(s.tuned)return blocked(s,'Chord already held');
    tune(s,'ABC'.indexOf(c));
  }else return blocked(s,'Stand on a dial, valve or lift to Use');
  return true;
}
function pulse(s,burst){
  if(burst&&!s.cells)return blocked(s,'Find a surge cell');
  const targets=burst?lanes(s):[ray(s,s.dir)].filter(Boolean);
  if(burst&&!targets.length)return blocked(s,'No machines in an open lane');
  if(burst)s.cells--;
  s.fired=true;s.blast=burst;
  const target=targets[0];
  if(target)s.hit={x:target.x,y:target.y};
  for(const e of targets)e.hp-=burst?4:1;
  const kills=targets.filter(e=>e.hp<=0).length;
  if(kills){
    s.kills+=kills;s.enemies=s.enemies.filter(e=>e.hp>0);
  }
  signal(s,burst?'surge':kills?'break':target?'hit':'shot',
    kills?'Silenced × '+kills:target?target.kind+' · '+target.hp+' left':'Pulse missed');
  return true;
}
function action(s,op){
  if(Object.hasOwn(moves,op))return move(s,op);
  if(op==='use')return use(s);
  if(op==='fire'||op==='surge')return pulse(s,op==='surge');
  if(op==='left'||op==='right'){
    s.dir=(s.dir+(op==='left'?3:1))%4;signal(s,'turn');
  }else if(op==='mend'){
    if(!s.patches||s.hp===100)return blocked(s,s.patches?'Hull intact':'No patches left');
    s.hp=Math.min(s.hp+40,100);s.patches--;signal(s,'mend','Hull patched');
  }else signal(s,'','Waited one beat');
  return true;
}

function resolve(s,op){
  s.turn++;
  s.history+=String.fromCharCode(65+actions.indexOf(op));
  const harm=exposure(s)+(tile(s)==='~'?12:0);
  if(harm){
    s.hp=clamp(s.hp-harm,0,100);s.hurt=true;
    s.note='−'+harm+' hull · '+(s.note||'Move out of danger');
  }
  // The final lift beat still risks exposure. A living pilot can leave
  // exactly on the last beat before the tide cuts the power.
  if(s.hp&&op==='use'&&tile(s)==='X'){
    s.phase='won';
    s.score=1000*(s.stage+1)+s.hp*4+(s.limit-s.turn)*5+s.logs*500+s.kills*30;
    signal(s,'win',s.stage===9?'The relay carries every voice home. Mira answers.':'The lift carries your chimes to the relay.');
  }else if(!s.hp||s.turn>=s.limit){
    s.phase='lost';
    signal(s,'lose',s.hp?'The tide caught the lift.':'Your dive shell cracked.');
  }
}

function command(cmd){
  if(!cmd||typeof cmd!=='object'||Object.getPrototypeOf(cmd)!==Object.prototype)throw new TypeError('Order');
  const keys=Reflect.ownKeys(cmd);
  if(!keys.length)return null;
  const d=Object.getOwnPropertyDescriptor(cmd,'op');
  if(keys.length!==1||keys[0]!=='op'||!d?.enumerable||!Object.hasOwn(d,'value')||
      !actions.includes(d.value))throw new TypeError('Order');
  return d.value;
}
export function step(s,cmd={}){
  if(s.phase!=='playing')return s;
  const op=command(cmd);
  s.tick=Math.min(999999999,s.tick+1);
  if(!op||s.since<2){s.since=Math.min(s.since+1,20);return s;}
  s.since=0;s.prev={x:s.x,y:s.y,dir:s.dir};
  s.hurt=s.fired=s.blast=false;s.hit=null;
  s.map=op==='map'&&!s.map;
  if(op==='map')signal(s,'',s.map?'Chart open · Map to close':'');
  else if(action(s,op))resolve(s,op);
  return s;
}

// A bookmark contains only completed turns, never coordinates, inventory,
// terminal results or local progression. Replay through the same rules.
function bookmark(stage,history){
  let check=2166136261;
  for(const c of stage+'/'+history)check=Math.imul(check^c.charCodeAt(0),16777619);
  return JSON.stringify({chime:1,stage,history,check:check>>>0});
}
export function save(s){
  if(s.phase!=='paused')throw new RangeError('Pause to save');
  return bookmark(s.stage,s.history);
}
export function restore(raw,unlocked){
  if(typeof raw!=='string'||raw.length>320||!Number.isInteger(unlocked)||unlocked<0||unlocked>10)
    throw new RangeError('Invalid bookmark');
  const {stage,history}=JSON.parse(raw);
  if(!Number.isInteger(stage))throw new RangeError('Deck number');
  const s=createGame(stage);
  if(stage>unlocked||typeof history!=='string'||history.length>=s.limit||
    bookmark(stage,history)!==raw)throw new RangeError('Bookmark mismatch');
  for(const code of history){
    const op=actions[code.charCodeAt(0)-65],turn=s.turn;
    if(!op)throw new RangeError('Order');
    step(s,{op});
    if(s.turn===turn||s.phase!=='playing')throw new RangeError('Invalid route');
    step(s);step(s);
  }
  s.since=20;
  return s;
}
