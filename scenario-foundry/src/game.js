// SPDX-License-Identifier: Apache-2.0
import {validate,record,cells,validCell,neighbors,distance,W} from './format.js';

export const ROLES={
  H:{name:'Hare',stride:4,hp:2,tip:'Fast · stamps next door'},
  S:{name:'Squid',stride:2,hp:3,tip:'Lines · 3 tiles each way'},
  B:{name:'Bear',stride:2,hp:4,tip:'3 × 3 · ignores pools'},
};

// A draft may be incomplete. Only createGame admits a playable board.
export function preview({name,rows,goal,event,period,rounds,quota}) {
  const raw=rows.join(''), at=c=>cells.filter(i=>raw[i]===c);
  const board=raw.replace(/[HSBM$]/g,'.');
  const crew=cells.filter(i=>'HSB'.includes(raw[i])).map(i=>{
    const role=raw[i], max=ROLES[role].hp;
    return {role,at:i,max,hp:max,done:false,carrying:false};
  });
  const nests=at('M'),parcels=at('$'),seals=at('o');
  const ink=cells.map(i=>raw[i]==='M'?2:'HSB'.includes(raw[i])?1:0);
  return {phase:'editor',tick:0,round:1,score:0,name,goal,event,period,rounds,board,ink,
    crew,nests,moths:nests.map(at=>({at,stunned:false})),seals,parcels,
    need:goal==='stamp'?seals.length:goal==='hold'?quota:parcels.length,
    open:!raw.includes('='),reason:'',last:'',flash:[],tags:0};
}
export function createGame(map) {
  return {...preview(validate(map)),phase:'playing'};
}
export const due=s=>s.event!=='calm'&&s.round%s.period===0;
export const majority=s=>Math.floor(s.seals.length/2)+1;
export const held=s=>s.seals.filter(i=>s.ink[i]===1).length;
const walkable=(s,i)=>s.board[i]!=='#'&&(s.open||s.board[i]!=='=');
const occupant=(s,i)=>s.crew.find(u=>u.hp&&u.at===i);
const blocked=(s,i)=>s.moths.some(m=>m.at===i);

// Small integer terrain costs. Buckets settle the cheapest trail first.
// Printers can pass friends but never stop on them or pass through a moth.
function routes(s,u) {
  const stride=ROLES[u.role].stride;
  const layers=Array.from({length:stride+1},()=>[]);
  const dist=Array(63).fill(Infinity), parent=[];
  layers[0].push(u.at);
  dist[u.at]=0;
  for(let d=0;d<stride;d++)for(const i of layers[d]){
    if(dist[i]!==d)continue;
    for(const j of neighbors[i]){
      if(!walkable(s,j)||blocked(s,j))continue;
      const slow=s.ink[j]===2||(s.board[j]==='~'&&u.role!=='B');
      const cost=d+(slow?2:1);
      if(cost>stride||dist[j]<=cost)continue;
      dist[j]=cost;
      parent[j]=i;
      layers[cost].push(j);
    }
  }
  return {parent,legal:cells.filter(i=>dist[i]<=stride&&(i===u.at||!occupant(s,i)))};
}
export function moves(s,u) {
  if(s.phase!=='playing'||!u?.hp||u.done||!s.crew.includes(u))return [];
  return routes(s,u).legal;
}

// Ink fans out from the landing tile. Bear can wrap around one corner,
// but never reaches diagonally through two touching walls.
export function printArea(s,role,i) {
  const cross=neighbors[i].filter(j=>walkable(s,j));
  if(role==='H')return [i,...cross];
  if(role==='B')return cells.filter(j=>walkable(s,j)&&
    Math.abs(j%W-i%W)<=1&&Math.abs(Math.floor(i/W)-Math.floor(j/W))<=1&&
    (j===i||cross.includes(j)||cross.some(k=>neighbors[k].includes(j))));
  const area=[i];
  for(const j of cross){
    for(let k=1;k<=3;k++){
      const n=i+k*(j-i);
      if(!validCell(n)||distance(i,n)!==k||!walkable(s,n))break;
      area.push(n);
    }
  }
  return area;
}

function paint(s,cell,colour) {
  // Route seals are permanent footprints. Spraying past one never counts.
  if(s.goal!=='stamp'||s.board[cell]!=='o')s.ink[cell]=colour;
}
function print(s,u,cell,parent) {
  const from=u.at;
  u.at=cell;
  u.done=true;
  s.last='move';
  if(s.board[cell]==='+'&&!s.open){s.open=true;s.last='gate';}
  for(let i=cell;i!==from;i=parent[i])paint(s,i,1);
  s.flash=printArea(s,u.role,cell);
  for(const i of s.flash)paint(s,i,1);
  s.moths=s.moths.filter(m=>{
    if(!s.flash.includes(m.at))return true;
    s.last='tag';
    s.tags++;
    if(m.stunned)return false;
    m.stunned=true;
    return true;
  });
  if(s.goal==='stamp'&&s.board[cell]==='o'&&s.ink[cell]!==1){
    s.ink[cell]=1;
    s.score++;
    s.last='stamp';
  }
  if(!u.carrying&&s.parcels.includes(cell)){
    s.parcels.splice(s.parcels.indexOf(cell),1);
    u.carrying=true;
    s.last='pickup';
  }
  if(u.carrying&&s.board[cell]==='>'){
    u.carrying=false;
    s.score++;
    s.last='deliver';
  }
}

// Moths queue in nest order. Recompute after every step, including the
// second step in a gust. A new brood joins the back of the queue.
function chase(s,m) {
  const queue=[m.at],first=[];
  first[m.at]=m.at;
  let best=Infinity,choice=m.at;
  const cost=[];
  cost[m.at]=0;
  for(const i of queue){
    const near=s.crew.filter(u=>u.hp&&distance(i,u.at)===1);
    const claim=s.goal==='hold'&&s.board[i]==='o'&&s.ink[i]!==2;
    if(near.length||claim){
      const value=cost[i]-(claim?2:0)-(near.some(u=>u.carrying)?2:0);
      if(value<best){best=value;choice=first[i];}
    }
    if(cost[i]>=best+2)continue;
    for(const j of neighbors[i]){
      if(first[j]!==undefined||!walkable(s,j)||occupant(s,j)||blocked(s,j))continue;
      first[j]=i===m.at?j:first[i];
      cost[j]=cost[i]+1;
      queue.push(j);
    }
  }
  return choice;
}
function hurt(s,u) {
  if(--u.hp===0){
    u.done=true;
    if(u.carrying){u.carrying=false;s.parcels.push(u.at);}
  }
}
function endRound(s) {
  const pulse=due(s)?s.event:'';
  s.last=pulse?'tide':'pass';
  s.flash=[];
  for(const m of s.moths){
    if(m.stunned){m.stunned=false;continue;}
    const steps=pulse==='gust'?2:1;
    for(let k=0;k<steps;k++){
      const next=chase(s,m);
      const captured=s.goal==='hold'&&s.board[next]==='o'&&s.ink[next]!==2;
      m.at=next;
      paint(s,next,2);
      if(captured)break;
    }
    const prey=s.crew.filter(u=>u.hp&&distance(m.at,u.at)===1)
      .sort((a,b)=>Number(b.carrying)-Number(a.carrying)||a.hp-b.hp)[0];
    if(prey){s.flash.push(prey.at);hurt(s,prey);}
  }
  if(pulse==='flood')for(const u of s.crew){
    if(u.hp&&u.role!=='B'&&s.board[u.at]==='~'){s.flash.push(u.at);hurt(s,u);}
  }
  if(pulse==='hatch')for(const at of s.nests){
    if(s.moths.length===s.nests.length)break;
    if(!occupant(s,at)&&!blocked(s,at)&&s.ink[at]!==1){
      s.moths.push({at,stunned:false});
      s.flash.push(at);
    }
  }
  if(!s.crew.some(u=>u.hp))return finish(s,'lost','No printers left');
  if(s.goal==='hold'&&held(s)>=majority(s))s.score++;
  if(s.score===s.need)return finish(s,'won','The colours held');
  if(s.round===s.rounds)return finish(s,'lost','Last round spent');
  if(s.goal==='hold'&&s.score+s.rounds-s.round<s.need)return finish(s,'lost','Too few rounds to hold the plates');
  s.round++;
  for(const u of s.crew)u.done=!u.hp;
}
function finish(s,phase,reason) {
  s.phase=phase;
  s.reason=reason;
}

// One accepted order is one fixed turn tick. No wall time advances the
// tactics. Invalid orders cost nothing, including the final settlement.
export function step(s,cmd) {
  if(s.phase!=='playing')return false;
  if(record(cmd,['type'])&&cmd.type==='pass'){
    endRound(s);
  }else{
    if(!record(cmd,['type','role','cell'])||cmd.type!=='move'||!validCell(cmd.cell))return false;
    const u=s.crew.find(p=>p.role===cmd.role);
    if(!u?.hp||u.done)return false;
    const {parent,legal}=routes(s,u);
    if(!legal.includes(cmd.cell))return false;
    print(s,u,cmd.cell,parent);
    if(s.score===s.need)finish(s,'won',s.goal==='stamp'?'Chart restored':'Mail delivered');
  }
  s.tick++;
  return true;
}

// Conservative overlay includes every possible arrival plus its adjacent
// tag cells, ignoring moving blockers. Water highlights when the tide is due.
export function danger(s) {
  const tiles=new Set();
  for(const m of s.moths){
    if(m.stunned)continue;
    let front=[m.at];
    for(let i=0;i<(due(s)&&s.event==='gust'?3:2);i++){
      const ring=new Set();
      for(const j of front)for(const k of neighbors[j])if(walkable(s,k)){ring.add(k);tiles.add(k);}
      front=[...ring];
    }
  }
  if(due(s)&&s.event==='flood')for(const i of cells)if(s.board[i]==='~')tiles.add(i);
  return [...tiles];
}
