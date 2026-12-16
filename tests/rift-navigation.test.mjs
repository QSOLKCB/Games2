// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS,HZ} from '../boomer/src/missions.js';
import {gridFor,flow,move,tile,radius,ray,visible,openWall} from '../boomer/src/world.js';
import {createGame,sight,step} from '../boomer/src/game.js';

const index=(s,p)=>Math.floor(p.z)*s.width+Math.floor(p.x);
const centre=(s,i)=>({x:i%s.width+.5,z:Math.floor(i/s.width)+.5});
const free=t=>t==='.'||t==='~';
const fresh=m=>({...m,...m.start,grid:m.grid.slice(),yaw:0,dash:0});
const fractures=m=>[...m.grid.join('')].flatMap((c,i)=>c==='R'?[i]:[]);
const holders=m=>m.enemies.filter(e=>e.kind==='idol'||e.kind==='titan');
const relics=m=>m.items.filter(e=>e.kind==='relic');

// Search literal rows with a queue independent of the engine's field.
// Solid borders prevent the four cardinal offsets from wrapping.
function costs(s,from){
  const w=s.width,cells=s.grid.join('');
  const cost=new Int16Array(cells.length).fill(-1);
  assert.ok(free(cells[from]));
  const queue=[from];
  cost[from]=0;
  for(const i of queue){
    for(const k of [i+w,i-w,i+1,i-1]){
      if(cost[k]===-1&&free(cells[k])){
        cost[k]=cost[i]+1;
        queue.push(k);
      }
    }
  }
  return cost;
}

function open(s,i){
  const x=i%s.width,z=Math.floor(i/s.width);
  const before=s.grid,row=before[z];
  assert.equal(row[x],'R');
  openWall(s,x,z);
  assert.notEqual(s.grid,before);
  assert.equal(before[z][x],'R');
  assert.equal(s.grid[z],row.slice(0,x)+'.'+row.slice(x+1));
  const after=s.grid;
  openWall(s,x,z);
  assert.equal(s.grid,after);
}

test('Rift Blast all keys and exits are accessible before either secret and each fracture opens one vault',()=>{
  assert.equal(MISSIONS.length,10);
  for(const m of MISSIONS){
    const {name,width,depth}=m,cells=m.grid.join('');
    assert.ok(width<=65&&depth<=65);
    assert.equal(m.grid.length,depth);
    for(const [z,row] of m.grid.entries()){
      assert.equal(row.length,width);
      assert.match(row,z===0||z===depth-1?/^#+$/:/^#[#.R~]+#$/);
    }
    assert.equal(new Set(m.rooms.map(r=>index(m,r))).size,m.rooms.length,name);
    const sites=[m.start,m.exit,...m.enemies,...m.items];
    assert.equal(new Set(sites.map(p=>index(m,p))).size,sites.length,name);
    const closed=costs(m,index(m,m.start));
    for(const p of [...sites,...m.rooms]){
      const i=index(m,p);
      assert.deepEqual(centre(m,i),{x:p.x,z:p.z});
      assert.ok(free(cells[i]),name);
      assert.equal(closed[i]<0,p.kind==='relic',name);
    }
    for(const p of [m.start,m.exit,...holders(m)])assert.equal(cells[index(m,p)],'.',name);
    assert.equal(holders(m).length,m.quota,name);
    assert.ok(m.quota>0);
    const targets=relics(m).map(p=>index(m,p));
    const doors=fractures(m);
    assert.equal(doors.length,2);
    assert.equal(targets.length,2);
    const isolated=targets.map(t=>costs(m,t));
    assert.ok(isolated[0][targets[1]]<0,name);
    const single=new Set();
    for(const order of [doors,doors.slice().reverse()]){
      const s=fresh(m);
      const first=order[0];
      const p=centre(s,first);
      const neighbours=[first+1,first-1,first+width,first-width];
      // Each vault can be opened from a floor cell on its outside face.
      const faces=neighbours.filter(i=>closed[i]>=0);
      assert.equal(faces.length,1,name);
      const a=centre(s,faces[0]);
      const hit=ray(s,p.x-a.x,p.z-a.z,a);
      assert.deepEqual([hit.wall,hit.x,hit.z,hit.t],['R',Math.floor(p.x),Math.floor(p.z),.5]);
      assert.ok(targets.every(i=>!visible(s,a,centre(s,i))));
      open(s,first);
      const costsOne=costs(s,index(m,m.start));
      const accessible=targets.filter(i=>costsOne[i]>=0);
      assert.equal(accessible.length,1,name);
      single.add(accessible[0]);
      assert.ok(visible(s,a,centre(s,accessible[0])));
      const region=isolated[targets.indexOf(accessible[0])];
      for(let i=0;i<cells.length;i++)
        assert.equal(costsOne[i]>=0,closed[i]>=0||region[i]>=0||i===first,name);
      open(s,order[1]);
      const both=costs(s,index(m,m.start));
      for(let i=0;i<cells.length;i++)assert.equal(both[i]>=0,cells[i]!=='#',name);
    }
    assert.equal(single.size,2,name);
    assert.deepEqual(fractures(m),doors);
  }
});

function inspectField(s,goal){
  Object.assign(s,goal);
  const field=flow(s),grid=gridFor(s);
  assert.equal(field.grid,grid);
  assert.equal(flow(s),field);
  const cells=s.grid.join(''),w=s.width,start=index(s,goal);
  const cost=costs(s,start);
  for(let i=0;i<cells.length;i++){
    const x=i%w,z=Math.floor(i/w),q=[x,z];
    const {status,cost:steps,next,direction}=field.sample(q);
    const walkable=free(cells[i]);
    assert.equal(grid.walkable(q),walkable,s.name);
    if(!walkable||cost[i]<0){
      assert.equal(status,walkable?'unreachable':'blocked');
      assert.equal(steps,null);
      assert.equal(next,null);
    }else if(i===start){
      assert.equal(status,'goal');assert.equal(steps,0);assert.equal(next,null);
    }else{
      assert.equal(status,'reachable');
      assert.equal(steps,cost[i],s.name);
      assert.equal(Math.abs(next[0]-x)+Math.abs(next[1]-z),1);
      assert.equal(next[0]-x,direction[0]);assert.equal(next[1]-z,direction[1]);
      assert.equal(cost[next[1]*w+next[0]],steps-1,s.name);
    }
  }
  return field;
}

test('Rift Blast shared hound field descends the shortest route and refreshes on moves or new openings',()=>{
  for(const m of MISSIONS){
    const s=fresh(m);
    const orig=inspectField(s,m.start);
    s.x+=.24;s.z-=.1;
    assert.equal(flow(s),orig);
    for(const p of [...holders(m),m.exit])inspectField(s,p);
    const doors=fractures(m);
    for(const order of [doors,doors.slice().reverse()]){
      const world=fresh(m);
      let field=flow(world);
      for(const door of order){
        const cell=[door%m.width,Math.floor(door/m.width)];
        open(world,door);
        const next=inspectField(world,m.start);
        assert.notEqual(next,field);
        assert.equal(field.sample(cell).status,'blocked');
        assert.equal(next.sample(cell).status,'reachable');
        field=next;
      }
      for(const p of relics(m))inspectField(world,p);
    }
    for(const p of relics(m))assert.equal(orig.sample([Math.floor(p.x),Math.floor(p.z)]).status,'unreachable');
  }
});

test('Rift Blast walk and dash respect solid boundaries and newly opened cells',()=>{
  assert.equal(HZ,20);
  assert.equal(radius,.2);
  for(const m of MISSIONS){
    const s=fresh(m);
    for(const opened of [false,true]){
      if(opened)for(const d of fractures(m))open(s,d);
      for(let z=1;z<s.depth-1;z++)for(let x=1;x<s.width-1;x++){
        if(!free(s.grid[z][x]))continue;
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const open=free(s.grid[z+dz][x+dx]);
          for(const dash of [0,1]){
            s.x=x+.5;s.z=z+.5;s.dash=dash;
            move(s,dz,dx);
            const length=open?(dash ? .8 : .4):.5-radius-1e-6;
            assert.ok(Math.abs(s.x-(x+.5+dx*length))<1e-8,m.name);
            assert.ok(Math.abs(s.z-(z+.5+dz*length))<1e-8,m.name);
            assert.ok(free(tile(s,s.x,s.z)),m.name);
          }
        }
      }
    }
  }
});


// Character positions here are cell centres. Intersect the segment
// with each solid square in its bounding box, including corner touches.
// This does not use the renderer's stepping or projection routines.
function clear(s,a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  for(let x=Math.floor(Math.min(a.x,b.x));x<=Math.floor(Math.max(a.x,b.x));x++){
    const x0=dx?(x-a.x)/dx:0,x1=dx?(x+1-a.x)/dx:1;
    for(let z=Math.floor(Math.min(a.z,b.z));z<=Math.floor(Math.max(a.z,b.z));z++){
      if(free(s.grid[z][x]))continue;
      const z0=dz?(z-a.z)/dz:0,z1=dz?(z+1-a.z)/dz:1;
      const enter=Math.max(0,Math.min(x0,x1),Math.min(z0,z1));
      const leave=Math.min(1,Math.max(x0,x1),Math.max(z0,z1));
      if(enter<=leave)return false;
    }
  }
  return true;
}

test('Rift Blast every reachable tile agrees on clear paths to the original creature positions',()=>{
  for(const m of MISSIONS){
    const seen=costs(m,index(m,m.start));
    for(let i=0;i<seen.length;i++){
      if(seen[i]<0)continue;
      const a=centre(m,i);
      for(const b of m.enemies){
        const expected=clear(m,a,b);
        assert.equal(visible(m,a,b),expected,m.name);
        assert.equal(visible(m,b,a),expected,m.name);
      }
    }
  }
});

// Project the angle in pixels independently. The picture is 960 across,
// so crossing ±160 leaves the central third. Briar has a wider fan.
function choices(s){
  const list=[];
  for(const e of s.enemies){
    const x=e.x-s.x,z=e.z-s.z,gap=Math.hypot(x,z);
    if(gap>[14,8,12][s.spell]||!gap)continue;
    const angle=Math.atan2(x,z)-s.yaw;
    if(gap*Math.cos(angle)<.09)continue;
    const wide=s.spell===1;
    if(Math.abs(516*Math.tan(angle))>(wide?365:160))continue;
    const half=(e.kind==='idol'||e.kind==='titan') ? .62 : .42;
    if(!wide&&Math.abs(gap*Math.sin(angle))>half+.07*gap)continue;
    if(clear(s,s,e))list.push({e,gap});
  }
  return list.sort((a,b)=>a.gap-b.gap).map(a=>a.e);
}

test('Rift Blast each spell selects the nearest eligible spirit across a full turn in every courtyard',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage);
    for(const p of [m.start,...m.rooms,m.exit]){
      s.x=p.x;s.z=p.z;
      for(let i=-30;i<30;i++){
        s.yaw=i*Math.PI/30;
        for(const spell of [0,1,2]){
          s.spell=spell;
          assert.equal(sight(s).target,choices(s)[0]??null,m.name);
        }
      }
    }
  }
});

test('Rift Blast all three spells break every vault and refresh its reachable cells on the casting tick',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const w=m.width,closed=costs(m,index(m,m.start));
    for(const i of fractures(m)){
      const p=centre(m,i);
      const a=centre(m,[i+1,i-1,i+w,i-w].find(j=>closed[j]>=0));
      for(const spell of [0,1,2]){
        // One isolated test position at each exposed face.
        const s=createGame(stage);
        s.x=a.x;s.z=a.z;s.yaw=Math.atan2(p.x-a.x,p.z-a.z);s.spell=spell;
        const before=flow(s);
        assert.equal(sight(s).wall?.wall,'R',m.name);
        step(s,{fire:true});
        assert.equal(s.shots,1);assert.equal(s.hits,0);
        assert.equal(s.bursts[0].kind,'break');
        const cell=[i%w,Math.floor(i/w)];
        assert.equal(before.sample(cell).status,'blocked');
        assert.equal(flow(s).sample(cell).cost,1);
        assert.equal(tile(s,p.x,p.z),'.');
        for(let n=0;n<5;n++)step(s,{drive:1});
        assert.equal(s.secrets,1,m.name);
        assert.equal(s.items.filter(e=>e.kind==='relic').length,1);
      }
    }
  }
});

// Keep one shadow beast on the actual stage and hold its goal fixed.
// Seven updates span a full edge. Each new centre must be one hop closer.
// Include both once-hidden vaults as destinations after opening their walls.
test('Rift Blast hounds complete their shortest journeys without crossing scenery',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    for(const goal of [m.start,m.exit,...relics(m)]){
      const world=fresh(m);
      if(goal.kind==='relic')for(const door of fractures(m))open(world,door);
      const costsToGoal=costs(world,index(m,goal));
      for(const actor of m.enemies.filter(e=>e.kind==='hound')){
        const s=createGame(stage);
        const hound=s.enemies[actor.id];
        s.enemies=[hound];hound.awake=true;
        s.grid=world.grid.slice();s.x=goal.x;s.z=goal.z;
        const edges=costsToGoal[index(s,hound)];
        assert.ok(edges>0);
        const firstHurt=Math.max(5,(edges-1)*7+1);
        for(let t=1;t<=firstHurt+22;t++){
          const {x,z}=hound;
          step(s);
          assert.ok(free(tile(s,hound.x,hound.z)),m.name);
          assert.ok(hound.x===x||hound.z===z,m.name);
          assert.ok(Math.hypot(hound.x-x,hound.z-z)<=.14500001);
          if(t%7===0){
            const i=index(s,hound);
            assert.deepEqual(centre(s,i),{x:hound.x,z:hound.z});
            assert.equal(costsToGoal[i],Math.max(0,edges-t/7));
          }
          const hits=Number(t>=firstHurt)+Number(t===firstHurt+22);
          assert.equal(s.hp,100-7*hits,m.name);
        }
      }
    }
  }
});
