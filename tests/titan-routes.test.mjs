// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../mech-sim/src/game.js';
import {MISSIONS,CELL,SIDE,HZ} from '../mech-sim/src/missions.js';
import {NavigationGrid,findPath} from '../mech-sim/vendor/vanillajs/modules/navigation/index.js';
import {moveAndSlide,castSegment} from '../mech-sim/vendor/vanillajs/modules/collision/index.js';
import {StaticAABBIndex} from '../mech-sim/vendor/vanillajs/modules/geometry/index.js';

const stance=3.8;
const id=([x,z])=>z*SIDE+x;
const cell=i=>[i%SIDE,Math.floor(i/SIDE)];
const center=i=>cell(i).map(v=>(v+.5)*CELL);
const point=([x,z])=>[x,8,z];
const coords=a=>[a.x,a.z];
const delta=(a,b)=>[b[0]-a[0],0,b[1]-a[1]];

// Derive occupancy directly from the mission rectangles. Water and slag
// may run underneath a building and have no effect on connectivity.
function district(m){
  const blocked=new Set();
  for(let n=0;n<SIDE;n++){
    for(const pair of [[0,n],[SIDE-1,n],[n,0],[n,SIDE-1]])blocked.add(id(pair));
  }
  for(const [x,z,w,d] of m.blocks){
    assert.ok([x,z,w,d].every(Number.isInteger));
    assert.ok(x>0&&z>0&&w>0&&d>0&&x+w<SIDE&&z+d<SIDE);
    for(let j=0;j<d;j++)for(let i=0;i<w;i++){
      const pos=id([x+i,z+j]);
      assert.ok(!blocked.has(pos),m.name+' overlapping building');
      blocked.add(pos);
    }
  }
  return blocked;
}

// A FIFO oracle independent of the engine heap and route cache.
function distances(blocked,start){
  assert.ok(Number.isSafeInteger(start)&&start>=0&&start<SIDE*SIDE&&!blocked.has(start));
  const distance=new Map([[start,0]]);
  const queue=[start];
  for(let i=0;i<queue.length;i++){
    const at=queue[i];
    for(const dest of [at-1,at+1,at-SIDE,at+SIDE]){
      if(blocked.has(dest)||distance.has(dest))continue;
      distance.set(dest,distance.get(at)+1);
      queue.push(dest);
    }
  }
  return distance;
}

function geometry(s){
  const boxes=s.blocks.map(({x,z,w,d,h})=>({min:[x-w/2,0,z-d/2],max:[x+w/2,h,z+d/2]}));
  const colliders=boxes.map((box,index)=>({id:String(index),box}));
  return {boxes,colliders,index:new StaticAABBIndex(colliders)};
}

test('Titan mission spawns, objectives and supplies are distinct and reachable across every district',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage);
    const blocked=district(m);
    const start=id(m.start);
    const open=distances(blocked,start);
    assert.equal(open.size+blocked.size,SIDE*SIDE,m.name+' disconnected ground');
    const actors=[s.p,...s.goals,...s.foes,...s.salvage];
    const tiles=[m.start,...m.tasks.map(g=>[g.x,g.z]),...m.bots.map(([,x,z])=>[x,z]),...m.depots];
    assert.equal(actors.length,tiles.length);
    assert.equal(new Set(tiles.map(id)).size,actors.length,m.name+' duplicate start');
    for(const [i,a] of actors.entries()){
      assert.deepEqual(cell(id(tiles[i])),tiles[i]);
      assert.ok(open.has(id(tiles[i])),m.name+' unreachable start');
      assert.deepEqual(coords(a),center(id(tiles[i])));
    }
    assert.equal(s.goals.at(-1).kind,'exit');
    const grid=new NavigationGrid({width:SIDE,height:SIDE,cellSize:CELL,blocked:[...blocked].map(cell)});
    let from=m.start;
    for(const goal of s.goals){
      const to=grid.worldToCell(coords(goal));
      const route=findPath(grid,from,to,{maxExpanded:SIDE*SIDE});
      assert.equal(route.status,'found',m.name);
      assert.equal(route.cost,distances(blocked,id(from)).get(id(to))*CELL,m.name);
      for(const tile of route.path)assert.ok(open.has(id(tile)));
      if(goal.kind==='core'){
        const guard=s.foes[goal.guard];
        assert.equal(guard.kind,'warden');
        assert.equal(Math.abs(guard.x-goal.x)+Math.abs(guard.z-goal.z),CELL);
      }
      from=to;
    }
  }
});

test('Titan movement and indexed sight agree with all open and solid cardinal edges',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const blocked=district(m);
    const {boxes,index}=geometry(createGame(stage));
    for(const i of distances(blocked,id(m.start)).keys()){
      const from=center(i);
      for(const j of [i-1,i+1,i-SIDE,i+SIDE]){
        const to=center(j),move=delta(from,to);
        const hit=index.castSegment(point(from),move,{halfSize:stance});
        const result=moveAndSlide(point(from),move.map(n=>n*HZ),1/HZ,stance,boxes);
        assert.equal(result.truncated,false);
        assert.equal(Boolean(hit),blocked.has(j),m.name+' '+i+' to '+j);
        assert.equal(result.contacts.length>0,blocked.has(j));
        if(!hit)assert.deepEqual(result.position,point(to));
        else {
          assert.ok(Math.abs(hit.distance-(CELL/2-stance))<1e-8);
          assert.ok(hit.point.every((v,k)=>Math.abs(v-result.position[k])<.00001));
        }
      }
    }
  }
});

test('Titan guidance never cuts through solids from any traversable cell centre',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const blocked=district(m);
    const s=createGame(stage),{colliders}=geometry(s);
    // Synthetic positions isolate the real guide refresh, including the
    // lookahead that can collapse several grid steps into one diagonal.
    for(const i of distances(blocked,id(m.start)).keys()){
      const a=createGame(stage);
      [a.p.x,a.p.z]=center(i);
      a.path=[];
      assert.ok(step(a,{}));
      assert.deepEqual(a.path.at(-1),coords(s.goals[0]),m.name);
      let from=coords(a.p);
      for(const to of a.path){
        const hit=castSegment(point(from),delta(from,to),colliders,{halfSize:stance});
        assert.equal(hit,null,m.name+' '+from+' to '+to);
        from=to;
      }
    }
  }
});
