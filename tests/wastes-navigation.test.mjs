// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS,HZ} from '../futureshock/src/missions.js';
import {contact,ground,horizon,move,radius,terrain,visible} from '../futureshock/src/world.js';
import {seededRandom} from '../futureshock/vendor/vanillajs/modules/math/index.js';

function skimmer(stage){
  const {width,depth,start,ruins}=MISSIONS[stage];
  return {stage,width,depth,ruins,...start,y:ground(stage,start.x,start.z)+2.5,yaw:0,boosted:true};
}

// One metre per edge. Even the narrowest expanded ruin spans several
// edges. Leave a full metre around each solid and stay inside the map.
function survey(s){
  const {width,depth,ruins}=s;
  assert.ok(width<=320&&depth<=320);
  const stride=width+1,N=stride*(depth+1);
  const index=p=>p.z*stride+p.x;
  const prev=new Int32Array(N).fill(-1);
  const queue=new Int32Array(N);
  for(const r of ruins){
    assert.ok(r.x>0&&r.z>0&&r.x+r.w<width&&r.z+r.d<depth);
    assert.ok(r.w>1&&r.d>1&&r.h>0);
    for(let z=Math.ceil(r.z-1);z<=r.z+r.d+1;z++)
      for(let x=Math.ceil(r.x-1);x<=r.x+r.w+1;x++)prev[z*stride+x]=-2;
  }
  const start=index(s);
  assert.equal(prev[start],-1);
  prev[start]=start;
  queue[0]=start;
  let count=1;
  for(let j=0;j<count;j++){
    const u=queue[j];
    for(const v of [u-1,u+1,u-stride,u+stride]){
      const x=v%stride;
      if(prev[v]!==-1||x<=0||x>=width||v<stride||v>=depth*stride)continue;
      prev[v]=u;
      queue[count++]=v;
    }
  }
  for(let z=1;z<depth;z++)
    assert.equal(prev.subarray(z*stride+1,z*stride+width).includes(-1),false,'isolated at z='+z);
  return function visit(p){
    assert.ok(Number.isInteger(p.x)&&Number.isInteger(p.z));
    const path=[];
    let v=index(p);
    while(v!==start){
      assert.ok(prev[v]>=0&&path.length<count,'unreachable '+JSON.stringify(p));
      path.push(v-prev[v]);
      v=prev[v];
    }
    // Replay actual solver steps without costs or machine activity.
    const player={...s};
    for(const d of path.reverse())
      move(player,Math.trunc(d/stride),d%stride);
    assert.deepEqual([player.x,player.z],[p.x,p.z]);
    assert.ok(Math.abs(player.y-ground(s.stage,p.x,p.z)-2.5)<1e-8);
  };
}

test('Sentinel Wastes has a connected skimmer route to every objective and patrol anchor',()=>{
  assert.equal(HZ,20);
  assert.equal(radius,1);
  assert.equal(MISSIONS.length,10);
  for(const [stage,m] of MISSIONS.entries()){
    const visit=survey(skimmer(stage));
    for(const p of [m.exit,...m.sites,...m.pads,...m.guards])visit(p);
    for(const site of m.sites)
      assert.ok(m.guards.some(g=>g.site===site.id),m.name);
    for(const g of m.guards){
      assert.ok(g.site===-1||m.sites[g.site]?.id===g.site,m.name);
      // Kites can travel four metres from their charted centre.
      const r={kite:6.5,tower:2,mirror:2,titan:5}[g.kind];
      assert.ok(Math.min(g.x,g.z,m.width-g.x,m.depth-g.z)>r,m.name);
      for(const b of m.ruins){
        const dx=Math.max(0,b.x-g.x,g.x-b.x-b.w),dz=Math.max(0,b.z-g.z,g.z-b.z-b.d);
        assert.ok(Math.hypot(dx,dz)>r,m.name);
      }
    }
  }
});

function mesh(stage){
  const field=terrain(stage),m=MISSIONS[stage],faces=[];
  assert.deepEqual([field.cellsX,field.cellsZ,field.cellSize],[m.width/10,m.depth/10,10]);
  for(let z=0;z<field.cellsZ;z++)for(let x=0;x<field.cellsX;x++){
    const pair=field.triangleAt(x,z);
    for(const [i,[a,b,c]] of pair.entries()){
      const u=b[0]-a[0],v=b[2]-a[2],h=b[1]-a[1];
      const p=c[0]-a[0],q=c[2]-a[2],k=c[1]-a[1];
      const y=v*p-u*q;
      assert.equal(y,100);
      const centre=a.map((n,j)=>(n+b[j]+c[j])/3);
      assert.ok(Math.abs(ground(stage,centre[0],centre[2])-centre[1])<1e-8);
      faces.push({a,slopeX:(k*v-h*q)/y,slopeZ:(p*h-u*k)/y,x:x*10,z:z*10,i});
    }
  }
  return faces;
}

// Independent ray reference. Intersect each triangle's plane and
// reject intersections outside its projected triangle. Samples start
// above ground. This does not use the engine's grid-cut algorithm.
function surfaceTime(faces,a,b){
  let t=Infinity;
  for(const f of faces){
    const gap=v=>v.y-f.a[1]-f.slopeX*(v.x-f.a[0])-f.slopeZ*(v.z-f.a[2]);
    const from=gap(a),to=gap(b);
    if(from<=0||to>0)continue;
    const u=from/(from-to);
    if(u>=t)continue;
    const x=a.x+(b.x-a.x)*u-f.x,z=a.z+(b.z-a.z)*u-f.z;
    if(x<0||x>10||z<0||z>10)continue;
    if(f.i===0?x+z<=10:x+z>=10)t=u;
  }
  return t;
}
function ruinTime(s,a,b){
  let t=Infinity;
  for(const r of s.ruins){
    let start=0,end=1;
    const roof=ground(s.stage,r.x+r.w/2,r.z+r.d/2)+r.h;
    for(const [axis,lo,hi] of [['x',r.x,r.x+r.w],['z',r.z,r.z+r.d],['y',-100,roof]]){
      const d=b[axis]-a[axis];
      if(d===0){
        if(a[axis]<lo||a[axis]>hi)start=Infinity;
        continue;
      }
      const l=(lo-a[axis])/d,h=(hi-a[axis])/d;
      start=Math.max(start,Math.min(l,h));end=Math.min(end,Math.max(l,h));
    }
    if(start<=end)t=Math.min(t,start);
  }
  return t;
}

test('Sentinel Wastes terrain and ruin occlusion agree with independent triangle and box intersections',()=>{
  const rnd=seededRandom(913102);
  let clear=0,ridge=0,ruin=0;
  for(const [stage,m] of MISSIONS.entries()){
    const s=skimmer(stage),faces=mesh(stage);
    function point(){
      const x=rnd()*m.width,z=rnd()*m.depth;
      return {x,z,y:ground(stage,x,z)+1+rnd()*6};
    }
    for(let i=0;i<128;i++){
      const a=point(),b=point();
      const wall=ruinTime(s,a,b),earth=surfaceTime(faces,a,b);
      const expected=Math.min(wall,earth),actual=contact(s,a,b);
      if(expected===Infinity)clear++;
      else if(earth<wall)ridge++;
      else ruin++;
      assert.ok(expected===actual||Math.abs(expected-actual)<1e-9,m.name+' ray '+i);
      assert.equal(visible(s,a,b),expected===Infinity);
    }
  }
  assert.ok(clear>0&&ridge>0&&ruin>0);
});

test('Sentinel Wastes clips horizon queries to the finite field along every edge',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=skimmer(stage);
    for(const x of [1,1.00000001,m.width-1])for(const z of [1,m.depth-1.00000001,m.depth-1]){
      // High enough for an unobstructed reference to the far edge.
      Object.assign(s,{x,y:99,z});
      for(let i=0;i<60;i++){
        const angle=i*Math.PI/30;
        const p=horizon(s,Math.sin(angle),Math.cos(angle),500);
        assert.ok(p.x>=0&&p.z>=0&&p.x<=m.width&&p.z<=m.depth);
        assert.ok(Math.min(p.x,p.z,m.width-p.x,m.depth-p.z)<1e-9,m.name);
        assert.equal(p.y,99);
      }
    }
  }
});
