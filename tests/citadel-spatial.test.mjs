// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,W,H,N,at,hearth} from '../mech-rts/src/maps.js';
import {BASES,LIMITS,LINK} from '../mech-rts/src/rules.js';
import {baseAt,canPlace,createGame,inReach,keep,links,online,open,order,owned,route,step} from '../mech-rts/src/game.js';

const cells=Array.from({length:W*H},(_,i)=>i);
const separation=(a,b)=>(a%W-b%W)**2+(Math.floor(a/W)-Math.floor(b/W))**2;
const near=cells.map(c=>cells.filter(j=>separation(c,j)===1));
const build=(type,cell)=>({kind:'build',type,cell});
const move=(ids,cell,kind='march')=>({kind,ids,cell});
const send=(s,a,i=0)=>assert.equal(order(s,i,a),true,JSON.stringify(a));
function reject(s,a,i=0) {
  const before=structuredClone(s);
  assert.equal(order(s,i,a),false);
  assert.deepEqual(s,before);
}

// Independent cell mask and unit-edge breadth-first search. No game routing,
// reachability, neighbourhood or engine grid functions enter this oracle.
function ground(s,extra=-1) {
  const occupied=new Set([extra,...s.bases.map(b=>b.cell)]);
  const tiles=MAPS[s.stage].tiles;
  return cells.map(c=>tiles[c]!=='~'&&tiles[c]!=='#'&&!occupied.has(c));
}
function survey(floor,start) {
  const distances=Array(N).fill(-1);
  if(!floor[start])return distances;
  distances[start]=0;
  const q=[start];
  for(const a of q) for(const b of near[a]) {
    if(!floor[b]||distances[b]!==-1)continue;
    distances[b]=distances[a]+1;
    q.push(b);
  }
  return distances;
}
function connected(floor) {
  const d=survey(floor,floor.indexOf(true));
  return floor.every((ok,c)=>!ok||d[c]!==-1);
}
function checkPath(floor,start,dest,path) {
  const d=survey(floor,start);
  if(d[dest]===-1)return assert.equal(path,null);
  assert.ok(path.length<N);
  assert.equal(path.length,d[dest]);
  let pos=start;
  for(const [k,c] of path.entries()) {
    assert.equal(separation(c,pos),1);
    assert.ok(floor[c]);
    assert.equal(d[c],k+1);
    pos=c;
  }
  assert.equal(pos,dest);
}
function permittedAtStart(s,side,kind,cell) {
  if(MAPS[s.stage].tiles[cell] !== (kind==='tap'?'*':'.'))return false;
  if(!s.bases.some(b=>b.side===side&&separation(b.cell,cell)<=LINK*LINK))return false;
  if(s.bases.some(b=>b.cell===cell)||s.units.some(u=>u.cell===cell))return false;
  const floor=ground(s,cell);
  return [cell,...s.bases.map(b=>b.cell)].every(c=>near[c].some(j=>floor[j])) && connected(floor);
}

test('all ten islands initially connect every walkable tile, bell and apron for either team',()=>{
  assert.equal(MAPS.length,10);
  assert.equal(N,W*H);
  for(const [stage,map] of MAPS.entries()) {
    const s=createGame(stage), floor=ground(s);
    assert.equal(map.tiles.length,N);
    assert.ok(connected(floor),map.name);
    for(const b of s.bases) {
      assert.ok(online(b));
      assert.ok(near[b.cell].some(c=>floor[c]));
      assert.equal(route(s,b.cell,map.pads[0]),null);
    }
    for(const c of cells)assert.equal(open(s,c),floor[c]);
    for (const u of s.units) {
      assert.ok(floor[u.cell]);
      for(const bell of map.pads) {
        assert.ok(floor[bell]);
        checkPath(floor,u.cell,bell,route(s,u.cell,bell));
      }
      assert.deepEqual(route(s,u.cell,u.cell),[]);
    }
  }
});

test('16,720 building probes match independent terrain, range, clearance and connectivity checks',()=>{
  let probes=0;
  for(const [stage,map] of MAPS.entries())for(const side of [0,1]) {
    const s=createGame(stage);
    const floor=ground(s);
    for(const type of ['tap','bay','prism','aegis'])for(const c of cells) {
      const expected=permittedAtStart(s,side,type,c);
      assert.equal(canPlace(s,side,type,c),expected,map.name+' '+side+' '+type+' '+c);
      probes++;
      if(!expected)continue;
      const draft=structuredClone(s);
      send(draft,build(type,c),side);
      assert.equal(draft.version,s.version+1);
      assert.equal(draft.teams[side].glass,s.teams[side].glass-BASES[type].cost);
      assert.equal(baseAt(draft,c).side,side);
      assert.equal(open(draft,c),false);
      assert.equal(canPlace(draft,side,type,c),false);
      assert.ok(floor[c]);
    }
  }
  assert.equal(probes,16720);
});

test('the last outlet of an isolated ledge cannot be closed even when the new site has its own apron',()=>{
  const s=createGame(), gap=at(0,3);
  send(s,build('bay',at(1,2)));
  const floor=ground(s,gap);
  assert.ok(floor[at(0,2)]);
  assert.ok(near[gap].some(c=>floor[c]));
  assert.ok(s.bases.every(b=>near[b.cell].some(c=>floor[c])));
  assert.equal(connected(floor),false);
  reject(s,build('prism',gap));
  assert.ok(route(s,at(0,2),at(1,4)));
});

test('construction cannot seal a launch square even if the remaining ground stays connected',()=>{
  const s=createGame(), [a,b]=owned(s,0);
  Object.assign(s.teams[0],{initial:500,glass:500});
  send(s,move([a.id],at(3,7)));
  send(s,move([b.id],at(2,6)));
  for(let i=0;i<18;i++)step(s);
  const centre=at(3,4), last=at(4,4);
  for (const c of [centre,at(2,4),at(3,5),at(3,3)])send(s,build('bay',c));
  const floor=ground(s,last);
  assert.ok(connected(floor));
  assert.ok(near[centre].every(c=>!floor[c]));
  reject(s,build('aegis',last));
});

test('both sides respect reserved positions, special terrain, fixed base limits and malformed coordinates',()=>{
  const s=createGame(), u=owned(s,0)[0];
  Object.assign(s.teams[0],{initial:999,glass:999});
  send(s,move([u.id],at(5,5)));
  for(const c of [u.cell,u.path[0],u.dest,at(3,2),hearth(0),-1,N,NaN,Infinity,null,'3',3.5])reject(s,build('bay',c));
  reject(s,build('tap',at(1,2)));
  reject(s,build('keep',at(1,2)));
  const enemy=owned(s,1)[0];
  // A rival crossing the construction radius must also reserve its next cell.
  enemy.cell=enemy.dest=at(3,3);
  send(s,move([enemy.id],at(1,3)),1);
  for(const c of [enemy.cell,enemy.path[0],enemy.dest])reject(s,build('aegis',c));
  enemy.cell=enemy.dest=at(15,5);
  send(s,{kind:'hold',ids:[enemy.id]},1);
  send(s,{kind:'hold',ids:[u.id]});
  for(const [x,y] of [[1,2],[2,2],[1,3],[2,3],[3,3],[4,3],[3,4],[4,4],[5,5]])send(s,build('bay',at(x,y)));
  assert.equal(s.bases.filter(b=>b.side===0).length,LIMITS.bases);
  assert.ok(inReach(s,0,at(1,7)));
  reject(s,build('bay',at(1,7)));
  send(s,build('bay',at(17,7)),1);
});

test('a moving squad member keeps elapsed travel on a retained edge and replans after construction and removal',()=>{
  const s=createGame(), u=owned(s,0)[0], dest=at(8,5), wall=at(5,5);
  send(s,move([u.id],dest));
  step(s);
  assert.equal(u.travel,1);
  assert.equal(u.path[1],wall);
  const prior=s.version, next=u.path[0];
  send(s,build('prism',wall));
  assert.equal(s.version,prior+1);
  assert.equal(route(s,u.cell,wall),null);
  step(s);
  assert.equal(u.version,s.version);
  assert.equal(u.path[0],next);
  assert.equal(u.travel,2);
  assert.ok(!u.path.includes(wall));
  checkPath(ground(s),u.cell,dest,u.path);
  // Force a single destruction through the ordinary exchange and cleanup.
  const b=baseAt(s,wall), rival=owned(s,1)[0];
  b.hp=1;
  rival.cell=rival.dest=at(6,4);
  step(s);
  assert.equal(s.version,prior+2);
  assert.equal(baseAt(s,wall),undefined);
  assert.deepEqual(route(s,u.cell,wall),[wall]);
  step(s);
  assert.equal(u.version,s.version);
  assert.equal(u.path[0],wall);
  assert.equal(u.travel,1);
  checkPath(ground(s),u.cell,dest,u.path);
});

test('incomplete links and isolated cycles do not provide power, even next to a live rival',()=>{
  const s=createGame(), left=keep(s,0);
  function fixture(side,x,y,building=0) {
    const b={...left,id:s.next++,kind:'bay',side,cell:at(x,y),queue:[],building};
    s.bases.push(b);
    return b;
  }
  const relay=fixture(0,5,5,1), middle=fixture(0,9,5), far=fixture(0,13,5);
  const branch=fixture(0,12,4), bypass=fixture(1,14,4);
  s.version++;
  links(s);
  assert.ok(relay.linked&&!online(relay));
  assert.ok(online(bypass));
  assert.ok([middle,far,branch].every(b=>!b.linked));
  assert.equal(inReach(s,0,middle.cell),false);
  relay.building=0;
  links(s);
  assert.ok([relay,middle,far,branch].every(online));
  relay.hp=0;
  links(s);
  assert.ok([relay,middle,far,branch].every(b=>!b.linked));
  assert.ok(online(bypass));
});

test('1,000 synthetic obstacle revisions match shortest routes and nearest complete 12-frame formations',()=>{
  let routed=0,unreachable=0,full=0,refused=0;
  let seed=0x1c17;
  const random=bound=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*bound);
  for(const [stage] of MAPS.entries()) {
    const s=createGame(stage), initial=s.bases.slice(), base=keep(s,0), u=owned(s,0)[0];
    const available=cells.filter(c=>open(s,c));
    // Deliberately vary connectivity beyond legal building edits. The route
    // API must terminate and a failed multi-unit plan must be atomic.
    for(let k=0;k<100;k++) {
      const obstacles=available.filter(()=>random(100)<k%60);
      s.bases=initial.concat(obstacles.map((cell,j)=>({...base,kind:'prism',cell,id:1000+j})));
      s.version++;
      const floor=ground(s), free=cells.filter(c=>floor[c]);
      assert.ok(free.length>LIMITS.frames);
      const dest=free[random(free.length)], distances=survey(floor,dest);
      const first=free[random(free.length)];
      const path=route(s,first,dest);
      checkPath(floor,first,dest,path);
      if(path)routed++;else unreachable++;
      const starts=new Set([first]);
      for(let j=0;starts.size<LIMITS.frames;j++)starts.add(free[j]);
      s.units=Array.from(starts,(cell,j)=>({...u,id:500+j,cell,dest:cell,path:[],version:s.version}));
      const ids=s.units.map(unit=>unit.id);
      const cmd=move(ids,dest,k%2?'march':'rush');
      const nearest=distances.filter(v=>v>=0).sort((a,b)=>a-b).slice(0,LIMITS.frames);
      if(nearest.length<LIMITS.frames||[...starts].some(c=>distances[c]<0)) {
        reject(s,cmd);
        refused++;
        continue;
      }
      send(s,cmd);
      full++;
      assert.equal(new Set(s.units.map(unit=>unit.dest)).size,LIMITS.frames);
      assert.deepEqual(s.units.map(unit=>distances[unit.dest]),nearest);
      for(const unit of s.units) {
        assert.equal(unit.stance,cmd.kind);
        checkPath(floor,unit.cell,unit.dest,unit.path);
      }
    }
  }
  assert.equal(routed+unreachable,1000);
  assert.equal(full+refused,1000);
  assert.ok(routed>100&&unreachable>100&&full>100&&refused>100);
});

test('orders to a structure choose adjacent floor and target rivals only, malformed destinations keep the old order',()=>{
  const s=createGame(), [a,b]=owned(s,0), ids=[a.id,b.id];
  for(const side of [0,1]) {
    const target=keep(s,side);
    send(s,move(ids,target.cell));
    assert.ok(near[target.cell].includes(a.dest));
    assert.notEqual(a.dest,b.dest);
    for(const u of [a,b]) {
      assert.equal(u.target,side?target.id:0);
      checkPath(ground(s),u.cell,u.dest,u.path);
    }
    for(const bad of [0,at(7,3),-1,N,NaN,Infinity,null,'0',3.5]) {
      reject(s,move(ids,bad));
      assert.equal(route(s,a.cell,bad),null);
      assert.equal(route(s,bad,b.cell),null);
    }
  }
});
