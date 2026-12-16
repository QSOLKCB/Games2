// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS,HZ} from '../tacticalresponse/src/missions.js';
import {gridFor,route,move,tile,radius,ray,visible,openCurtain} from '../tacticalresponse/src/world.js';

const index=(s,p)=>Math.floor(p.z)*s.width+Math.floor(p.x);
const centre=(s,i)=>({x:i%s.width+.5,z:Math.floor(i/s.width)+.5});
const point=(s,p)=>s.grid[Math.floor(p.z)][Math.floor(p.x)];
const fresh=(m,stage)=>({...m,stage,films:0,grid:[...m.grid]});

// The chart has a permanent outer wall. Search the strings directly,
// without the game's grid constructor, route finder or position helpers.
function costs(s,from){
  const w=s.width,n=w*s.depth;
  const cost=new Int16Array(n).fill(-1),queue=new Int16Array(n);
  const start=index(s,from);
  assert.equal(point(s,from),'.');
  queue[0]=start;cost[start]=0;
  let size=1;
  for(let j=0;j<size;j++){
    const i=queue[j];
    for(const k of [i-1,i+1,i-w,i+w]){
      if(cost[k]===-1&&s.grid[Math.floor(k/w)][k%w]==='.'){
        cost[k]=cost[i]+1;
        queue[size++]=k;
      }
    }
  }
  return cost;
}
function open(s,room){
  if(room.door){
    const x=Math.floor(room.door.x),z=Math.floor(room.door.z),row=s.grid[z];
    assert.equal(row[x],'D');
    openCurtain(s,room.door);
    assert.equal(s.grid[z],row.slice(0,x)+'.'+row.slice(x+1));
  }
  s.films++;
}

test('Entry Protocol each film unlocks the next room and leaves earlier grid snapshots intact',()=>{
  assert.equal(MISSIONS.length,10);
  for(const [stage,m] of MISSIONS.entries()){
    const s=fresh(m,stage);
    assert.equal(s.grid.length,s.depth);
    assert.ok(s.width<=41&&s.depth<=41);
    assert.ok(s.rooms.length>=2&&s.rooms.length<=5);
    assert.equal(s.grid.join('').split('D').length,s.rooms.length);
    for(const [z,row] of s.grid.entries()){
      assert.equal(row.length,s.width);
      assert.match(row,z===0||z===s.depth-1?/^#+$/:/^#[#.D]+#$/);
    }
    const snapshots=[];
    for(let i=0;i<=s.rooms.length;i++){
      const grid=gridFor(s);
      snapshots.push({grid,rows:[...s.grid]});
      const distance=costs(s,m.start);
      for(const [id,r] of m.rooms.entries()){
        assert.equal(r.id,id);
        assert.equal(r.marks.length,2);
        assert.equal(Boolean(r.door),id+1<m.rooms.length);
        const actors=m.cast.filter(a=>a.room===id);
        assert.ok(actors.length,m.name);
        const targets=[...r.marks,r.seal,...actors];
        assert.equal(new Set(targets.map(p=>index(s,p))).size,targets.length,m.name);
        for(const p of targets){
          assert.equal(point(s,p),'.');
          assert.equal(distance[index(s,p)]>=0,id<=i,m.name);
        }
      }
      assert.equal(distance[index(s,m.exit)]>=0,i>=m.rooms.length-1,m.name);
      if(i===m.rooms.length){
        assert.equal(s.grid.join('').includes('D'),false);
        assert.equal(distance.filter(d=>d>=0).length,s.grid.join('').split('.').length-1,m.name);
      }else open(s,m.rooms[i]);
    }
    // Re-entering the trial must still give a closed first room.
    const retry=fresh(m,stage);
    snapshots.push({grid:gridFor(retry),rows:m.grid});
    for(const {grid,rows} of snapshots){
      for(let z=0;z<m.depth;z++)for(let x=0;x<m.width;x++)
        assert.equal(grid.walkable([x,z]),rows[z][x]==='.',m.name);
    }
  }
});

// On each cue, either toy may start from any tile reached so far.
// Every returned step must descend the independent cost field by one.
test('Entry Protocol both toys have a shortest path to their own mark from every accessible tile',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=fresh(m,stage);
    for(const room of m.rooms){
      const seen=costs(s,m.start);
      for(const mark of room.marks){
        const cost=costs(s,mark);
        for(let i=0;i<seen.length;i++){
          if(seen[i]<0)continue;
          const from=centre(s,i);
          const path=route(s,from,mark);
          assert.ok(path,m.name);
          assert.equal(path.length,cost[i],m.name);
          let prev=from;
          for(const [j,p] of path.entries()){
            assert.equal(Math.abs(p.x-prev.x)+Math.abs(p.z-prev.z),1,m.name);
            assert.equal(cost[index(s,p)],path.length-j-1,m.name);
            prev=p;
          }
          assert.equal(prev.x,mark.x);assert.equal(prev.z,mark.z);
        }
        assert.equal(route(s,mark,{x:.5,z:.5}),null);
        if(room.door){
          assert.equal(route(s,mark,room.door),null);
          assert.equal(route(s,mark,m.rooms[room.id+1].seal),null);
        }
      }
      open(s,room);
    }
  }
});

// Cast stage light against each painted square independently. Touching
// a corner counts. Positions are tile centres, so parallel edges stay
// at least half a tile away from a light travelling along a row or column.
function obstruction(solids,a,b){
  let time=Infinity;
  const dx=b.x-a.x,dz=b.z-a.z;
  if(!dx&&!dz)return time;
  for(const {x,z} of solids){
    if(!dx&&(a.x<x||a.x>x+1)||!dz&&(a.z<z||a.z>z+1))continue;
    const x0=dx?(x-a.x)/dx:0,x1=dx?(x+1-a.x)/dx:Infinity;
    const z0=dz?(z-a.z)/dz:0,z1=dz?(z+1-a.z)/dz:Infinity;
    const first=Math.max(0,Math.min(x0,x1),Math.min(z0,z1));
    const last=Math.min(Math.max(x0,x1),Math.max(z0,z1));
    if(first<=last&&first<time)time=first;
  }
  return time;
}

test('Entry Protocol stage light respects the scenery from every available tile',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=fresh(m,stage);
    for(const room of m.rooms){
      const seen=costs(s,m.start),solids=[];
      for(let z=0;z<s.depth;z++)for(let x=0;x<s.width;x++)
        if(s.grid[z][x]!=='.')solids.push({x,z});
      for(const actor of m.cast.filter(a=>a.room===room.id)){
        assert.ok(visible(s,room.seal,actor),m.name);
        for(let i=0;i<seen.length;i++){
          if(seen[i]<0)continue;
          const p=centre(s,i);
          const t=obstruction(solids,p,actor);
          const hit=ray(s,actor.x-p.x,actor.z-p.z,p);
          assert.ok(t===hit.t||Math.abs(t-hit.t)<1e-10,m.name);
          assert.equal(visible(s,actor,p),t>1,m.name);
          if(t!==Infinity)assert.match(hit.wall,/^[#D]$/);
        }
      }
      open(s,room);
    }
  }
});

test('Entry Protocol motion crosses open cells and stops short of every stage boundary',()=>{
  assert.equal(HZ,20);
  assert.equal(radius,.2);
  for(const [stage,m] of MISSIONS.entries()){
    const s=fresh(m,stage);
    for(const curtain of [true,false]){
      if(!curtain)for(const room of m.rooms)open(s,room);
      for(let z=1;z<s.depth-1;z++)for(let x=1;x<s.width-1;x++){
        if(s.grid[z][x]!=='.')continue;
        const a={x:x+.5,z:z+.5};
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const b={x:a.x+dx,z:a.z+dz};
          const player={...s,...a,yaw:0};
          for(let i=0;i<5;i++)move(player,dz,dx);
          assert.equal(tile(s,player.x,player.z),'.',m.name);
          const travel=Math.hypot(player.x-a.x,player.z-a.z);
          if(point(s,b)==='.'){
            assert.deepEqual([player.x,player.z],[b.x,b.z],m.name);
          }else assert.ok(Math.abs(travel-(.5-radius-1e-6))<1e-8,m.name);
        }
      }
    }
  }
});

test('Entry Protocol interrupted toy orders keep fractional positions and own their route data',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=fresh(m,stage);
    for(const room of m.rooms){
      const [a,b]=room.marks;
      const path=route(s,a,b);
      const from={x:a.x+(path[0].x-a.x)/4,z:a.z+(path[0].z-a.z)/4};
      const to={x:b.x+.125,z:b.z-.125};
      const retry=route(s,from,to);
      assert.deepEqual(retry,[a,...path,to]);
      retry[0].x=-1;
      retry.at(-1).z=-1;
      assert.deepEqual(route(s,from,to),[a,...path,to]);
      assert.deepEqual(route(s,from,a),[a]);
      assert.equal(route(s,from,{x:-.1,z:.5}),null);
      assert.equal(route(s,{x:s.width,z:1},b),null);
      open(s,room);
    }
  }
});
