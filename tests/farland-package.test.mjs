// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGame,createWild} from '../survival-frontier/src/game.js';
import {MISSIONS} from '../survival-frontier/src/missions.js';
import {route} from '../survival-frontier/src/world.js';
import {seededRandom} from '../survival-frontier/vendor/vanillajs/modules/math/index.js';
import {NavigationGrid,findPath} from '../survival-frontier/vendor/vanillajs/modules/navigation/index.js';
import {game} from '../survival-frontier/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/navigation/index.js':'d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
};

test('Farland preserves upstream source, licence, attribution and the isolated module set',async()=>{
  const root=join(game.root,'vendor/vanillajs');
  const receipt=JSON.parse(await readFile(join(root,'ENGINE_PIN.json')));
  assert.equal(receipt.commit,pin);
  assert.deepEqual(receipt.localChanges,[]);
  assert.deepEqual(receipt.modules.map(m=>m.path),Object.keys(files).filter(f=>f.startsWith('modules/')));
  for(const [name,digest] of Object.entries(files))
    assert.equal(sha(await readFile(join(root,name))),digest,name);
  for(const {path,depends} of receipt.modules){
    assert.deepEqual(depends,[],path);
    const code=await readFile(join(root,path),'utf8');
    const imports=[...code.matchAll(/from '\.\.\/([a-z0-9-]+)\/index\.js'/g)].map(match=>match[1]);
    assert.deepEqual(imports,depends,path);
  }
  await verifySources(game);
});

test('Farland binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-farland-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'survival-frontier');
    assert.equal(engineCommit,pin);
    assert.equal(version,original);
    for(const row of rows){
      const bytes=await readFile(join(root,'dist',row.path));
      assert.equal(bytes.length,row.bytes,row.path);
      assert.equal(sha(bytes),row.sha256,row.path);
    }
    assert.equal(await buildGame(fixture),original);
    assert.deepEqual(await readFile(manifest),first);

    const receiptPath=join(root,'vendor/vanillajs/ENGINE_PIN.json');
    const saved=await readFile(receiptPath);
    const receipt=JSON.parse(saved);
    receipt.modules.find(mod=>mod.path==='modules/navigation/index.js').depends=['math'];
    await writeFile(receiptPath,JSON.stringify(receipt));
    await assert.rejects(verifySources(fixture),assert.AssertionError);
    await writeFile(receiptPath,saved);

    for(const path of Object.keys(game.modules)){
      const file=join(root,'vendor/vanillajs',path);
      const content=await readFile(file);
      const changed=Buffer.from(content);
      changed[0]^=1;
      await writeFile(file,changed);
      await assert.rejects(buildGame(fixture),error=>
        error instanceof assert.AssertionError && error.message.split('\n')[0]===path);
      await writeFile(file,content);
      assert.equal(await verifyGame(fixture),original);
    }

    // Editing both a distributed world and its public digest must still
    // fail, because the local source and generated worker are authoritative.
    const world=rows.find(row=>row.path==='src/world.js');
    const output=join(root,'dist',world.path);
    const modified=await readFile(output);
    modified[0]^=1;
    await writeFile(output,modified);
    world.sha256=sha(modified);
    await writeFile(manifest,JSON.stringify({...JSON.parse(first),files:rows}));
    await assert.rejects(verifyGame(fixture),assert.AssertionError);
    assert.equal(await buildGame(fixture),original);

    const workerPath=join(root,'dist/service-worker.js');
    const worker=await readFile(workerPath,'utf8');
    assert.ok(worker.includes(JSON.stringify(slug)));
    assert.ok(worker.includes(original));
    await writeFile(workerPath,worker.replace(JSON.stringify(slug),'"neon-apex"'));
    await assert.rejects(verifyGame(fixture),assert.AssertionError);
    assert.equal(await buildGame(fixture),original);
    assert.equal(await verifyGame(fixture),original);
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});

test('Farland A* pin respects immutable barriers, deterministic ties and finite search budgets',()=>{
  const barrier=Array.from({length:11},(_,z)=>[9,z]);
  const original=new NavigationGrid({width:20,height:11,blocked:barrier});
  const start=[8,5],end=[10,5],water=[9,5];
  barrier[5][0]=12;
  assert.equal(original.walkable(water),false);
  const stranded=findPath(original,start,end);
  assert.deepEqual(stranded,{status:'unreachable',path:[],cost:null,expanded:99});
  for(const destination of [water,[-1,0],[20,10],[19,11]])
    assert.deepEqual(findPath(original,start,destination),{status:'blocked',path:[],cost:null,expanded:0});
  const dual=original.withBlocked([[9,6],[9,4]],false);
  assert.deepEqual(findPath(dual,start,end).path,[start,[8,4],[9,4],[10,4],end]);
  const landed=dual.withBlocked([water],false);
  assert.deepEqual(findPath(landed,start,end,{maxExpanded:2}),{status:'budget',path:[],cost:null,expanded:2});
  const shortest={status:'found',path:[start,water,end],cost:2,expanded:3};
  assert.deepEqual(findPath(landed,start,end,{maxExpanded:3}),shortest);
  assert.throws(()=>landed.withBlocked([[9,5],[20,10]]),RangeError);
  assert.deepEqual(findPath(landed,start,end),shortest);
  assert.deepEqual(findPath(original,start,end),stranded);
  for(const maxExpanded of [0,1.5,Infinity,65537])
    assert.throws(()=>findPath(landed,start,end,{maxExpanded}),RangeError);
  assert.throws(()=>new NavigationGrid({width:256,height:257}),RangeError);
  assert.throws(()=>findPath(landed,[7.5,2],end),TypeError);
});

// Independent unit-cost breadth-first reference. Flattened neighbours
// have explicit row guards. The route returned to the game omits its origin.
function distances({cells,seen,x,z}){
  const d=new Int16Array(220).fill(-1);
  const queue=[x+20*z];
  d[queue[0]]=0;
  for(let n=0;n<queue.length;n++){
    const i=queue[n];
    for(const j of [i-20,i+20,i-1,i+1]){
      if(j<0||j>=220||Math.abs(i%20-j%20)>1||d[j]!==-1)continue;
      if(!seen[j]||cells[j]==='rock'||cells[j]==='water')continue;
      d[j]=d[i]+1;
      queue.push(j);
    }
  }
  return d;
}
function check(s,d,target,description){
  const x=target%20,z=Math.floor(target/20);
  const path=route(s,x,z);
  assert.equal(path.length,Math.max(0,d[target]),description);
  if(!path.length)return;
  let [u,v]=[s.x,s.z];
  for(const [j,[a,b]] of path.entries()){
    assert.ok(Number.isInteger(a)&&a>=0&&a<20&&Number.isInteger(b)&&b>=0&&b<11,description);
    assert.equal(Math.abs(u-a)+Math.abs(v-b),1,description);
    assert.equal(d[a+20*b],j+1,description);
    [u,v]=[a,b];
  }
  assert.deepEqual([u,v],[x,z],description);
}

test('Farland journeys agree with shortest known trails before and after bridging each river',()=>{
  assert.equal(MISSIONS.length,10);
  for(const [i,m] of MISSIONS.entries()){
    const s=createGame(i);
    assert.deepEqual([s.x,s.z,s.cells.length,s.seen.length],[2,5,220,220]);
    const near=distances(s);
    const initial=structuredClone(s);
    for(let j=0;j<220;j++)check(s,near,j,m.name);
    for(const [x,z] of [[-1,6],[20,6],[2,-1],[2,11]])assert.deepEqual(route(s,x,z),[]);
    assert.deepEqual(s,initial);
    const goals=m.trail.map(([x,z,type])=>{
      assert.ok(['wreck','survivor','dock'].includes(type));
      const j=x+20*z;
      assert.equal(s.cells[j],type,m.name);
      return j;
    });
    assert.equal(new Set(goals).size,goals.length);
    assert.equal(s.cells.filter(v=>v==='dock').length,1);
    assert.equal(s.cells.filter(v=>v==='survivor').length,m.people);
    assert.equal(s.cells.filter(v=>v==='wreck').length,m.parts);

    // Separate terrain reachability from fog, inventory and survival costs.
    // Open one actual crossing per channel on the authored west-east trail.
    s.seen.fill(true);
    const before=distances(s);
    for(const j of goals){
      assert.equal(before[j]<0,m.waters.some(x=>x<j%20),m.name);
      check(s,before,j,m.name);
    }
    for(const x of m.waters){
      const left=m.trail.filter(([tx])=>tx<x).at(-1);
      const z=left?left[1]:5;
      const j=x+20*z;
      assert.equal(s.cells[j],'water',m.name);
      assert.deepEqual(route(s,x,z),[]);
      s.cells[j]='bridge';
      const partial=distances(s);
      assert.ok(partial[j]>0,m.name);
      check(s,partial,j,m.name);
    }
    const all=distances(s);
    for(const j of goals){
      assert.ok(all[j]>0,m.name);
      check(s,all,j,m.name);
    }
    // Hide the sole crossing. Its terrain alone cannot justify a route.
    for(const j of s.cells.keys())if(s.cells[j]==='bridge')s.seen[j]=false;
    assert.deepEqual(distances(s),before,m.name);
    for(const j of goals)check(s,before,j,m.name);
  }
});

test('Farland wilderness routing avoids hidden cells and rock walls on seeded surveys',()=>{
  const random=seededRandom(0x47f00d);
  let reachable=0,unreachable=0;
  for(let i=0;i<40;i++){
    const seed=1+Math.floor(random()*999999),s=createWild(seed);
    assert.deepEqual([s.x,s.z,s.cells.length,s.seen.length],[2,5,220,220]);
    assert.ok(!s.cells.some(c=>['survivor','dock','wreck'].includes(c)));
    for(let j=0;j<220;j++)if(random()<.65)s.seen[j]=true;
    const d=distances(s);
    for(let j=0;j<25;j++){
      const target=Math.floor(random()*220);
      check(s,d,target,'seed '+seed+' target '+target);
      if(d[target]>0)reachable++;
      if(d[target]<0)unreachable++;
    }
  }
  assert.ok(reachable>0&&unreachable>0);
});
