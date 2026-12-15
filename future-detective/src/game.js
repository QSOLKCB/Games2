// SPDX-License-Identifier: Apache-2.0
import {CASES,CAST,card,describe} from './cases.js';

const index=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<n;
const data=(o,k)=>{
  const d=Object.getOwnPropertyDescriptor(o,k);
  return d?.enumerable&&Object.hasOwn(d,'value');
};
const fields={go:['to'],search:[],check:[],review:['events','who'],file:['events','who']};
function command(c) {
  if(!c||typeof c!=='object'||Object.getPrototypeOf(c)!==Object.prototype||
     !data(c,'type')||typeof c.type!=='string'||!Object.hasOwn(fields,c.type))return false;
  const keys=fields[c.type];
  return Reflect.ownKeys(c).length===keys.length+1&&keys.every(k=>data(c,k));
}
function report(m,c) {
  const a=c.events;
  if(!index(c.who,CAST.length)||!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||
    a.length!==m.cards.length||Reflect.ownKeys(a).length!==a.length+1)return false;
  const used=new Set();
  for(let i=0;i<a.length;i++){
    if(!data(a,i)||!card(m,a[i])||used.has(a[i]))return false;
    used.add(a[i]);
  }
  return true;
}

export function createGame(stage) {
  if(!index(stage,CASES.length))throw new RangeError('Unknown case');
  const m=CASES[stage];
  return {stage,time:m.limit,at:m.start,visited:[m.start],found:[],checked:false,
    tick:0,phase:'playing',reason:'',reviews:0,tip:'',last:null};
}
export const complete=s=>s.checked&&s.found.length===CASES[s.stage].cards.length;
export function cost(m,a,b) {
  const edge=m.edges.find(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
  return edge?.[2]??0;
}
export function available(s,id) {
  const entry=card(CASES[s.stage],id);
  return !!entry&&!s.found.includes(id)&&(entry.requires===-1||s.found.includes(entry.requires));
}
export function matches(rule,sequence) {
  const a=sequence.indexOf(rule.a),b=sequence.indexOf(rule.b);
  if(a<0||(rule.b>=0&&b<0))return false;
  switch(rule.kind){
    case 'before':return a<b;
    case 'next':return b===a+1;
    case 'first':return a===0;
    case 'last':return a===sequence.length-1;
    case 'gap':return Math.abs(b-a)===rule.gap+1;
    default:return false;
  }
}
function contradiction(m,c) {
  const clue=m.clues.find(clue=>!clue.allows[c.who]);
  if(clue)return CAST[c.who]+' conflicts with this observation — '+clue.statement+'.';
  const rule=m.rules.find(rule=>!matches(rule,c.events));
  return rule?'Timeline conflict. '+describe(m,rule):'';
}

// Return hours charged, including zero for a final filing. A negative
// quote is a refusal. Only step changes the investigation.
export function quote(s,c) {
  if(s.phase!=='playing'||!command(c))return -1;
  const m=CASES[s.stage];
  if(c.type==='file'||c.type==='review'){
    if(!complete(s)||!report(m,c))return -1;
    return c.type==='file'?0:s.time>0?1:-1;
  }
  if(!s.time||complete(s))return -1;
  if(c.type==='go'){
    const charge=cost(m,s.at,c.to);
    return charge>0&&charge<=s.time?charge:-1;
  }
  if(c.type==='search')return available(s,s.at)?1:-1;
  return s.at===m.lab&&!s.checked&&s.found.includes(m.lab)?1:-1;
}
export function fieldOrders(s) {
  const list=[{type:'search'},{type:'check'}];
  for(let to=0;to<6;to++)list.push({type:'go',to});
  return list.filter(c=>quote(s,c)>0);
}
export function step(s,c) {
  const price=quote(s,c);
  if(price<0)return false;
  const m=CASES[s.stage];
  s.time-=price;s.tick++;
  s.last={...c};
  if(c.type==='go'){
    s.at=c.to;
    if(!s.visited.includes(s.at))s.visited.push(s.at);
  }else if(c.type==='search')s.found.push(s.at);
  else if(c.type==='check')s.checked=true;
  else{
    s.last.events=c.events.slice();
    const error=contradiction(m,c);
    if(c.type==='review'){
      s.reviews++;
      s.tip=error||'The proposed account fits every record.';
    }else{
      s.phase=error?'lost':'won';
      s.reason=error||CAST[c.who]+' made the delivery. '+m.end;
    }
  }
  if(s.phase==='playing'&&!complete(s)&&!fieldOrders(s).length){
    s.phase='lost';
    s.reason='The last tram departed before you could gather every record.';
  }
  return true;
}

export function audit(s) {
  const m=CASES[s.stage];
  const unique=a=>a.length===new Set(a).size;
  return !!m&&index(s.time,m.limit+1)&&index(s.tick,m.limit+2)&&index(s.reviews,s.tick+1)&&
    s.visited[0]===m.start&&s.visited.includes(s.at)&&s.visited.every(id=>index(id,6))&&
    unique(s.visited)&&unique(s.found)&&s.found.every((id,i)=>{
      const entry=card(m,id);
      return entry&&s.visited.includes(id)&&(entry.requires===-1||s.found.slice(0,i).includes(entry.requires));
    })&&(!s.checked||s.found.includes(m.lab))&&
    s.tick>=s.found.length+s.visited.length-1+Number(s.checked)+s.reviews+Number(s.last?.type==='file')&&
    m.limit-s.time>=s.tick-Number(s.last?.type==='file')&&
    (s.phase==='playing'?(complete(s)||fieldOrders(s).length>0):!!s.reason&&
      (s.phase==='lost'||s.phase==='won'&&complete(s)&&s.last.type==='file'&&!contradiction(m,s.last)));
}
