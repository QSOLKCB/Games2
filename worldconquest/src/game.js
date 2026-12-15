// SPDX-License-Identifier: Apache-2.0
import {MAPS,HOUSES,initial,neighbors} from './maps.js';
import {decide} from './ai.js';

export const MAX_UNITS=12, CAP=99, ACTIONS=3, HISTORY=24;
export const styles=['calm','normal','bold'];
export const costs={
  recruit:[3,2],market:[5,0],fort:[4,1],buy:[3,0],sell:[0,4],
};
const config={move:['type','from','to','n'],pact:['type','with'],pass:['type'],
  buy:['type'],sell:['type'],market:['type','at'],fort:['type','at'],recruit:['type','at']};

const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
function record(x) {
  return x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype&&
    Reflect.ownKeys(x).every(k=>{
      const d=Object.getOwnPropertyDescriptor(x,k);
      return typeof k==='string'&&d.enumerable&&Object.hasOwn(d,'value');
    });
}
function order(cmd) {
  if(!record(cmd)||!Object.hasOwn(cmd,'type')||typeof cmd.type!=='string'||!Object.hasOwn(config,cmd.type))return false;
  const keys=config[cmd.type];
  return keys.length===Object.keys(cmd).length&&keys.every(k=>Object.hasOwn(cmd,k));
}

export function createGame(stage,options) {
  if(!int(stage,0,MAPS.length-1))throw new RangeError('Unknown chart');
  const map=MAPS[stage], skirmish=options!==undefined;
  if(skirmish&&(!record(options)||Object.keys(options).length!==2||
      !Object.hasOwn(options,'seed')||!Object.hasOwn(options,'style')||
      !int(options.seed,1,0xffffffff)||!styles.includes(options.style)))throw new RangeError('Invalid skirmish');
  const seed=options?.seed??map.seed;
  const teams=map.seats.map((home,i)=>({
    id:i,home,policy:i?map.rivals[i-1]:'human',actions:ACTIONS,gold:8,grain:7,prestige:0,
    earned:[0,0],spent:[0,0],overflow:[0,0],received:0,paid:0,
  }));
  const lands=initial(map,stage);
  const links=lands.map(l=>l?neighbors(l.id).filter(i=>lands[i]):[]);
  const accords=[];
  for(let a=0;a<teams.length;a++)for(let b=a+1;b<teams.length;b++)
    accords.push({a,b,until:0,blocked:0});
  return {stage,skirmish,style:options?.style??'normal',seed,random:seed,draws:0,
    phase:'playing',reason:'',winner:-1,round:1,goal:map.goal,need:map.need,limit:map.limit,
    lands,links,marks:map.marks,lanes:map.lanes,storm:-1,teams,accords,
    population:countUnits(lands),recruited:0,removed:0,tick:0,orders:0,log:[],last:null};
}

export const owned=(s,a)=>s.lands.filter(l=>l?.owner===a);
export const alive=(s,a)=>s.lands.some(l=>l?.owner===a);
const countUnits=lands=>lands.reduce((total,l)=>total+(l?.units??0),0);
export function adjacent(s,id) {
  const links=s.links[id].slice();
  s.lanes.forEach(([i,j],k)=>{
    if(k===s.storm)return;
    if(i===id)links.push(j);
    if(j===id)links.push(i);
  });
  return links;
}
const pair=(s,a,b)=>s.accords.find(p=>p.a===Math.min(a,b)&&p.b===Math.max(a,b));
export const allied=(s,a,b)=>pair(s,a,b)?.until>s.round;
const partners=(s,a)=>s.accords.filter(p=>p.until>s.round&&(p.a===a||p.b===a)).length;

// An offer from another league. A border incident closes talks this
// round and next. A signed pact covers the current and following rounds.
export function offer(s,a,b) {
  const p=pair(s,a,b);
  if(!p||!alive(s,a)||!alive(s,b))return null;
  const strength=owned(s,a).length-owned(s,b).length;
  const price=3+Math.max(-1,Math.min(3,strength))+(s.teams[b].policy==='conqueror'?1:0);
  const wait=Math.max(0,p.blocked-s.round);
  const left=Math.max(0,p.until-s.round);
  return {price,wait,left};
}
export function income(s,a) {
  if(!alive(s,a))return {gold:0,grain:0,seals:0};
  const friends=partners(s,a);
  let gold=1+2*friends,grain=1,seals=2*friends;
  for(const l of owned(s,a)){
    if(l.building==='market'){gold+=2;seals+=2;}
    if(l.terrain==='port'){gold++;seals++;}
    if(l.terrain==='plain'||l.terrain==='grove')grain++;
    if(l.seat>=0){gold++;grain++;}
  }
  return {gold,grain,seals};
}
export function score(s,a) {
  const lands=owned(s,a);
  if(s.goal==='guild')return s.teams[a].prestige;
  if(s.goal==='ports')return lands.filter(l=>l.terrain==='port').length;
  if(s.goal==='seats')return lands.filter(l=>l.seat>=0).length;
  if(s.goal==='stars')return lands.filter(l=>s.marks.includes(l.id)).length;
  if(s.goal==='chain'){
    const home=s.teams[a].home;
    if(s.lands[home].owner!==a)return 0;
    const linked=new Set([home]);
    for(const i of linked)for(const j of adjacent(s,i))if(s.lands[j].owner===a)linked.add(j);
    return linked.size;
  }
  return lands.length;
}

export function odds(attack,guard) {
  let wins=0;
  for(let i=0;i<8;i++)wins+=Math.min(8,Math.max(0,attack+i-guard));
  return wins;
}
function forecast(s,a,from,to,n) {
  const l=s.lands[to];
  const support=Math.min(2,adjacent(s,to).filter(i=>i!==from&&s.lands[i].owner===a).length);
  const ridge=Number(l.terrain==='ridge'),fort=l.building==='fort'?2:0,crown=Number(l.seat>=0);
  const attack=n+support,guard=l.units+ridge+fort+crown;
  return {support,ridge,fort,crown,attack,guard,wins:odds(attack,guard),
    occupy:Math.max(1,n-Math.floor(l.units/3)),retreat:Math.ceil(n/2),
    defended:Math.max(1,l.units-Math.floor(n/3))};
}

// Return null on rejection. Only the executor can spend or draw. The
// preview, human commands and opponent orders share this admission path.
export function inspect(s,a,c) {
  if(s.phase!=='playing'||!int(a,0,s.teams.length-1)||!alive(s,a)||!order(c))return null;
  const t=s.teams[a];
  if(c.type==='pass')return {gold:0,grain:0};
  if(!t.actions)return null;
  let [gold,grain]=costs[c.type]??[0,0];
  let contest=null;
  switch(c.type){
    case 'move': {
      if(!int(c.from,0,23)||!int(c.to,0,23))return null;
      const start=s.lands[c.from],end=s.lands[c.to];
      if(start?.owner!==a||!end||!int(c.n,1,start.units-1)||
         !adjacent(s,start.id).includes(end.id))return null;
      if(end.owner===a){
        if(end.units+c.n>MAX_UNITS)return null;
      }else{
        if(end.owner>=0&&allied(s,a,end.owner))return null;
        grain=1;
        contest=forecast(s,a,c.from,c.to,c.n);
      }
      break;
    }
    case 'pact': {
      if(!int(c.with,0,s.teams.length-1))return null;
      const quote=offer(s,a,c.with);
      if(!quote||quote.left||quote.wait||s.teams[c.with].gold+quote.price>CAP)return null;
      gold=quote.price;
      break;
    }
    case 'fort':case 'market':case 'recruit': {
      if(!int(c.at,0,23))return null;
      const l=s.lands[c.at];
      if(l?.owner!==a)return null;
      if(c.type==='recruit'?l.units+2>MAX_UNITS:!!l.building)return null;
      break;
    }
    case 'buy':if(t.grain+4>CAP)return null;break;
    case 'sell':if(t.gold+2>CAP)return null;break;
  }
  if(t.gold<gold||t.grain<grain)return null;
  return {gold,grain,contest};
}
export function legal(s,a) {
  const list=[];
  function add(c){if(inspect(s,a,c))list.push(c);}
  add({type:'pass'});
  if(!list.length||!s.teams[a].actions)return list;
  for(const l of owned(s,a)){
    for(const type of ['recruit','fort','market'])add({type,at:l.id});
    for(const to of adjacent(s,l.id)){
      for(let n=1;n<l.units;n++)add({type:'move',from:l.id,to,n});
    }
  }
  for(const t of s.teams)add({type:'pact',with:t.id});
  add({type:'buy'});add({type:'sell'});
  return list;
}

// An odd increment and invertible word mix give each pair of three-bit
// faces equal multiplicity over the full 32-bit state space.
function draw(s) {
  s.draws++;
  s.random=(s.random+0x9e3779b9)>>>0;
  let x=s.random;
  x=Math.imul(x^(x>>>16),0x85ebca6b);
  x=Math.imul(x^(x>>>13),0xc2b2ae35);
  return (x^(x>>>16))>>>26;
}
function credit(t,gold,grain) {
  t.earned[0]+=gold;
  t.earned[1]+=grain;
  t.overflow[0]+=Math.max(0,t.gold+gold-CAP);
  t.overflow[1]+=Math.max(0,t.grain+grain-CAP);
  t.gold=Math.min(CAP,t.gold+gold);
  t.grain=Math.min(CAP,t.grain+grain);
}
function note(s,line) {
  s.log.unshift(line);
  if(s.log.length>HISTORY)s.log.pop();
}
function finish(s,winner,reason) {
  s.winner=winner;
  s.phase=winner===0?'won':'lost';
  s.reason=reason;
  note(s,reason);
}
function check(s,a) {
  if(!alive(s,0))return finish(s,a,'Wind lost its final province.');
  if(s.teams.every(t=>t.id===a||!alive(s,t.id)))return finish(s,a,HOUSES[a]+' united the atlas.');
  if(!['guild','chain'].includes(s.goal)&&score(s,a)>=s.need)
    finish(s,a,HOUSES[a]+' met the charter.');
}
function march(s,a,c,q) {
  const start=s.lands[c.from],end=s.lands[c.to];
  const prefix=HOUSES[a]+' · '+start.name+' → '+end.name;
  const defender=end.owner;
  start.units-=c.n;
  if(!q){
    end.units+=c.n;
    note(s,prefix+' · moved '+c.n);
    return;
  }
  const faces=draw(s),left=(faces>>3)+1,right=(faces&7)+1;
  const won=q.attack+left>q.guard+right;
  s.last.faces=[left,right];
  s.last.won=won;
  const before=end.units;
  if(defender>=0){
    pair(s,a,defender).blocked=s.round+2;
  }
  if(won){
    end.units=q.occupy;
    end.owner=a;
    s.removed+=before+c.n-q.occupy;
    if(defender>=0&&!alive(s,defender)){
      for(const p of s.accords)if(p.a===defender||p.b===defender)p.until=0;
    }
  }else{
    start.units+=c.n-q.retreat;
    end.units=q.defended;
    s.removed+=q.retreat+before-q.defended;
  }
  note(s,prefix+' · '+(won?'claimed':'repelled')+' '+(q.attack+left)+' vs '+(q.guard+right));
}
function execute(s,a,c) {
  const cost=inspect(s,a,c);
  if(!cost||c.type==='pass')return false;
  const t=s.teams[a],name=HOUSES[a];
  t.actions--;s.orders++;
  s.last={a,...c};
  t.gold-=cost.gold;
  t.grain-=cost.grain;
  if(c.type==='pact'){
    const p=pair(s,a,c.with);
    p.until=s.round+2;
    p.blocked=p.until+1;
    const other=s.teams[c.with];
    other.gold+=cost.gold;
    other.received+=cost.gold;
    t.paid+=cost.gold;
    note(s,name+' signed with '+HOUSES[c.with]+' · '+cost.gold+' gold');
  }else{
    t.spent[0]+=cost.gold;
    t.spent[1]+=cost.grain;
    if(c.type==='move')march(s,a,c,cost.contest);
    else if(c.type==='buy'||c.type==='sell'){
      if(c.type==='buy')credit(t,0,4);
      else credit(t,2,0);
      note(s,name+(c.type==='buy'?' bought 4 grain':' sold 4 grain'));
    }else{
      const l=s.lands[c.at];
      if(c.type==='recruit'){l.units+=2;s.recruited+=2;}
      else l.building=c.type;
      note(s,name+' · '+l.name+' · '+(c.type==='recruit'?'+2 units':c.type));
    }
  }
  check(s,a);
  return true;
}

const closedGoal=s=>s.goal==='guild'||s.goal==='chain';
function endTurn(s) {
  const aiAPI={inspect,adjacent,score,owned,allied};
  for(const t of s.teams.slice(1)){
    // The cautious policy saves an order. No extra actions, grants or
    // separate pricing for the computer. Re-plan after every resolution.
    const count=s.style==='calm'||(!s.skirmish&&s.stage<2)?2:ACTIONS;
    for(let k=0;k<count&&alive(s,t.id);k++){
      const cmd=decide(s,t.id,aiAPI);
      if(!cmd||cmd.type==='pass')break;
      if(!execute(s,t.id,cmd))throw Error('Opponent chose an invalid order');
      if(s.phase!=='playing')return;
    }
  }
  for(const t of s.teams){
    const {gold,grain,seals}=income(s,t.id);
    credit(t,gold,grain);
    if(s.goal==='guild')t.prestige+=seals;
  }
  if(closedGoal(s)){
    const scores=s.teams.map(t=>alive(s,t.id)?score(s,t.id):-1);
    const high=Math.max(...scores);
    if(high>=s.need){
      const a=scores.indexOf(high);
      if(scores.lastIndexOf(high)===a)return finish(s,a,HOUSES[a]+' led the closing count.');
      note(s,'Closing count tied · no charter awarded');
    }
  }
  if(s.round>=s.limit)return finish(s,-1,'The charter expired without a winner.');
  s.round++;
  const period=MAPS[s.stage].weather;
  s.storm=period&&s.round%period===0?(s.round/period-1)%s.lanes.length:-1;
  for(const t of s.teams)t.actions=alive(s,t.id)?ACTIONS:0;
  s.last={type:'pass',a:0};
  note(s,'Round '+s.round+' · income settled');
}

// A human order is one tick. Passing resolves the remaining leagues in
// order through the same executor, capped at nine non-human actions.
export function step(s,cmd) {
  if(!order(cmd))return false;
  if(cmd.type==='pass'){
    if(!inspect(s,0,cmd))return false;
    endTurn(s);
  }else if(!execute(s,0,cmd))return false;
  s.tick++;
  return true;
}

export function audit(s) {
  const lands=s.lands.filter(Boolean);
  if(s.lands.length!==24||s.log.length>HISTORY||s.round>s.limit||s.tick>4*s.round||
      s.orders>3*s.round*s.teams.length||s.draws>s.orders||
      countUnits(lands)!==s.population+s.recruited-s.removed)return false;
  if(!lands.every(l=>s.lands[l.id]===l&&int(l.owner,-1,s.teams.length-1)&&int(l.units,1,MAX_UNITS)
    &&['','fort','market'].includes(l.building)))return false;
  if(s.teams.reduce((n,t)=>n+t.received-t.paid,0)!==0)return false;
  return s.teams.every(t=>int(t.actions,0,ACTIONS)&&int(t.gold,0,CAP)&&int(t.grain,0,CAP)&&
    t.gold===8+t.earned[0]+t.received-t.paid-t.spent[0]-t.overflow[0]&&
    t.grain===7+t.earned[1]-t.spent[1]-t.overflow[1]);
}
