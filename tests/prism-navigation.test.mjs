// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from '../cyber-fps/src/missions.js';
import {castSegment} from '../cyber-fps/vendor/vanillajs/modules/collision/index.js';
import {seededRandom} from '../cyber-fps/vendor/vanillajs/modules/math/index.js';
import {canShift,contact,move,other} from '../cyber-fps/src/world.js';

// Independent spatial reference. Each cardinal edge spans 25 cm, exactly
// one full-speed tick. A second plane stores the other channel. Rasterize
// each wall after expanding by the 35 cm player half-width. Even the
// narrowest expanded partition is wider than an edge.
const channels=['mint','gold'];
const R=.35;
function raster(m){
  const width=m.width*4+1,depth=m.depth*4+1,N=width*depth;
  assert.ok(Number.isInteger(width)&&width<=201&&Number.isInteger(depth)&&depth<=221,m.name);
  const need=new Uint8Array(2*N);
  const cell=({x,z},plane)=>4*x+width*4*z+plane*N;
  const closed=255;
  for(let i=0;i<N;i++){
    const x=i%width/4,z=Math.floor(i/width)/4;
    if(x<R || z<R || x>m.width-R || z>m.depth-R)need[i]=need[i+N]=closed;
  }
  for(const w of m.walls){
    assert.ok(w.x>=0 && w.z>=0 && w.w>=.5 && w.d>=.5 && w.h>=2,m.name);
    assert.ok(w.x+w.w<=m.width && w.z+w.d<=m.depth,m.name);
    const threshold=w.kind==='lock'?w.need:closed;
    if(w.kind==='lock')assert.ok(Number.isInteger(w.need)&&w.need>0&&w.need<=m.nodes.length);
    for(const [plane,channel] of channels.entries()){
      if(w.kind===channel)continue;
      const left=Math.max(0,Math.ceil((w.x-R)*4)),top=Math.max(0,Math.ceil((w.z-R)*4));
      const right=Math.min(width-1,(w.x+w.w+R)*4),bottom=Math.min(depth-1,(w.z+w.d+R)*4);
      for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
        const i=plane*N+z*width+x;
        need[i]=Math.max(need[i],threshold);
      }
    }
  }
  const origin=cell(m.start,0);
  assert.equal(need[origin],0,m.name);
  function flood(collected){
    const seen=new Uint8Array(2*N),queue=new Int32Array(2*N);
    let count=0;
    function add(i){
      if(!seen[i] && need[i]<=collected){
        seen[i]=1;
        queue[count++]=i;
      }
    }
    add(origin);
    for(let j=0;j<count;j++){
      const i=queue[j];
      add(i-1);add(i+1);add(i-width);add(i+width);
      add(i<N?i+N:i-N);
    }
    if(collected===m.nodes.length){
      // The open map must have no isolated free pocket on either channel.
      assert.equal(count,need.filter(n=>n<=collected).length,m.name);
    }
    return seen;
  }
  return {cell,flood};
}

test('Prism Debt has a route through both channels after every feasible prism pickup order',()=>{
  assert.equal(MISSIONS.length,10);
  for(const m of MISSIONS){
    const {cell,flood}=raster(m),total=m.nodes.length;
    assert.ok(total>=2&&total<=6,m.name);
    const seen=Array.from({length:total+1},(_,n)=>flood(n));
    const locations=m.nodes.map(node=>{
      const plane=channels.indexOf(node.channel);
      assert.ok(plane>=0,m.name);
      return cell(node,plane);
    });
    // Locks only open. Every movement and shift edge is reversible.
    // After taking a prism we can always retrace the path to the start
    // on this purely geometric graph. Visit each attainable subset once.
    const full=(1<<total)-1;
    const masks=new Set([0]);
    for(const mask of masks){
      if(mask===full)continue;
      const count=locations.filter((_,i)=>mask&(1<<i)).length;
      let options=0;
      for(const [i,location] of locations.entries()){
        if((mask&(1<<i))||!seen[count][location])continue;
        options++;
        masks.add(mask|(1<<i));
      }
      assert.ok(options>0,m.name+' stranded at mask '+mask);
    }
    assert.ok(masks.has(full),m.name);
    for(const p of [m.exit,...m.packs,...m.patrols.filter(p=>p.kind==='crown').map(p=>p.from)])
      assert.ok(seen[total][cell(p,0)] || seen[total][cell(p,1)],m.name);
    // The optional central pack in Blue Hour is behind the three-prism toll.
    if(m.name==='Blue Hour'){
      const pack=m.packs[1];
      for(const plane of [0,1]){
        assert.equal(seen[2][cell(pack,plane)],0);
        assert.equal(seen[3][cell(pack,plane)],1);
      }
    }
  }
});

// Find an open, crossable span of every curtain and toll after satisfying
// its conditions. Use the actual player solver to walk it in both directions.
function crossing(wall,cell,seen){
  const alongX=wall.w>wall.d;
  const edge=alongX?wall.z:wall.x;
  const across=alongX?wall.d:wall.w;
  const first=alongX?wall.x:wall.z;
  const last=first+(alongX?wall.w:wall.d);
  const at=(u,v)=>alongX?{x:u,z:v}:{x:v,z:u};
  for(const [plane,channel] of channels.entries()){
    if(wall.kind!=='lock'&&wall.kind!==channel)continue;
    for(let u=first;u<=last;u+=.25){
      const a=at(u,edge-.5),b=at(u,edge+across+.5);
      if(!seen[cell(a,plane)]||!seen[cell(b,plane)])continue;
      if(wall.kind===channel&&(!seen[cell(a,1-plane)]||!seen[cell(b,1-plane)]))continue;
      let clear=true;
      for(let v=edge-.25;v<=edge+across+.25;v+=.25)if(!seen[cell(at(u,v),plane)])clear=false;
      if(clear)return {a,b,channel,steps:4*(across+1)};
    }
  }
}

test('Prism Debt curtains and tolls admit a crossing and prevent switching inside glass',()=>{
  let gates=0;
  for(const m of MISSIONS){
    const {cell,flood}=raster(m);
    const seen=flood(m.nodes.length);
    for(const wall of m.walls){
      if(wall.kind==='block')continue;
      const route=crossing(wall,cell,seen);
      const label=m.name+' '+JSON.stringify(wall);
      assert.ok(route,label);
      const {a,b,steps,channel}=route;
      const walls=m.walls.filter(w=>w.kind!=='lock');
      for(const [start,end] of [[a,b],[b,a]]){
        const s={...start,width:m.width,depth:m.depth,yaw:0,walls,channel};
        const blocked=wall.kind==='lock'?{...s,walls:[...walls,wall]}:{...s,channel:other(channel)};
        const dx=Math.sign(end.x-start.x),dz=Math.sign(end.z-start.z);
        for(let i=0;i<steps;i++){
          move(s,dz,dx);
          move(blocked,dz,dx);
          const travel=(blocked.x-start.x)*dx+(blocked.z-start.z)*dz;
          assert.ok(travel>0&&travel<.5-R,label);
          if(wall.kind===channel&&i===1)assert.equal(canShift(s),false,label);
        }
        assert.deepEqual([s.x,s.z],[end.x,end.z],label);
      }
      gates++;
    }
  }
  assert.equal(gates,62);
});

test('Prism Debt patrols clear all partitions, pickups and landings along their full travel',()=>{
  for(const m of MISSIONS){
    const points=[m.start,m.exit,...m.nodes,...m.packs];
    assert.equal(new Set(points.map(p=>p.x+','+p.z)).size,points.length,m.name);
    const lanes=[];
    for(const {from:a,to:b,kind} of m.patrols){
      const r=kind==='crown'?1.25:.76;
      assert.ok(a.x===b.x||a.z===b.z,m.name);
      const l=Math.min(a.x,b.x)-r,h=Math.max(a.x,b.x)+r;
      const t=Math.min(a.z,b.z)-r,v=Math.max(a.z,b.z)+r;
      assert.ok(l>0 && t>0 && h<m.width && v<m.depth,m.name);
      for(const {x,z,w=0,d=0} of [...m.walls,...points,...lanes])
        assert.ok(h<x||l>x+w||v<z||t>z+d,m.name+' '+kind+' at '+x+','+z);
      lanes.push({x:l,z:t,w:h-l,d:v-t});
    }
  }
});

// Compare the live broad phase and overlap handling to a full scan
// using the pinned segment API, including exact tangents and reversals.
test('Prism Debt wall contacts match unfiltered segment casts on every district',()=>{
  const random=seededRandom(1593847);
  for(const m of MISSIONS)for(const channel of channels)for(const open of [true,false]){
    const walls=m.walls.filter(w=>!open||w.kind!=='lock');
    const boxes=walls.filter(w=>w.kind!==channel).map(({x,z,w,d,h},i)=>
      ({id:String(i),box:{min:[x,0,z],max:[x+w,h,z+d]}}));
    function check(a,b,r){
      const hit=castSegment([a.x,1.55,a.z],[b.x-a.x,0,b.z-a.z],boxes,{halfSize:r});
      assert.equal(contact({walls,channel},a,b,r),hit?.time??Infinity,m.name);
    }
    for(const {x,z,w,d} of walls)for(const r of [0,.08]){
      for(const u of [x-r,x+w+r])for(const v of [z-r,z+d+r]){
        const a={x:u,z:v},b={x:u-1,z:v},c={x:u+1,z:v},e={x:u,z:v-1},f={x:u,z:v+1};
        for(const [from,to] of [[a,a],[a,b],[b,a],[a,c],[c,a],[b,c],[c,b],[e,f],[f,e],[f,a],[e,a]])
          check(from,to,r);
      }
    }
    const point=()=>({x:random()*m.width,z:random()*m.depth});
    for(let i=0;i<100;i++)check(point(),point(),i%2?.08:0);
  }
});
