// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {aabb,castSegment,moveAndSlide} from '../mech-sim/vendor/vanillajs/modules/collision/index.js';
import {StaticAABBIndex} from '../mech-sim/vendor/vanillajs/modules/geometry/index.js';
import {NavigationGrid,findPath} from '../mech-sim/vendor/vanillajs/modules/navigation/index.js';
import {game} from '../mech-sim/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/collision/index.js':'99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1',
  'modules/navigation/index.js':'d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed',
  'modules/geometry/index.js':'186c7e4a930deece17a7b6f739f796ab75b0e0381631364ce6f7928a0544c8e2',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
};

test('Titan Relay preserves upstream source, licence, attribution and the isolated module set',async()=>{
  const root=join(game.root,'vendor/vanillajs');
  const receipt=JSON.parse(await readFile(join(root,'ENGINE_PIN.json')));
  assert.equal(receipt.commit,pin);
  assert.deepEqual(receipt.localChanges,[]);
  assert.deepEqual(receipt.modules.map(m=>m.path),Object.keys(files).filter(f=>f.startsWith('modules/')));
  for(const [name,digest] of Object.entries(files))
    assert.equal(sha(await readFile(join(root,name))),digest,name);
  const expected={
    'modules/collision/index.js':['math'],
    'modules/geometry/index.js':['collision'],
  };
  for(const {path,depends} of receipt.modules){
    assert.deepEqual(depends,expected[path]??[],path);
    const code=await readFile(join(root,path),'utf8');
    const imports=[...code.matchAll(/from '\.\.\/([a-z0-9-]+)\/index\.js'/g)].map(match=>match[1]);
    assert.deepEqual(imports,depends,path);
  }
  await verifySources(game);
});

test('Titan Relay binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-titan-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'mech-sim');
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
    receipt.modules.find(mod=>mod.path==='modules/geometry/index.js').depends=[];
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

    // Editing both a distributed mission and its public digest must still
    // fail, because the local source and generated worker are authoritative.
    const mission=rows.find(row=>row.path==='src/missions.js');
    const output=join(root,'dist',mission.path);
    const modified=await readFile(output);
    modified[0]^=1;
    await writeFile(output,modified);
    mission.sha256=sha(modified);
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

const dt=1/20;
test('Titan movement sweeps through narrow walls and preserves motion along the face',()=>{
  const wall=aabb([2,-2,-8],[2.01,2,8]);
  const start=[0,0,0], velocity=[120,0,15], half=.4;
  const step=moveAndSlide(start,velocity,dt,half,[wall]);
  assert.deepEqual(step.contacts,[{index:0,normal:[-1,0,0]}]);
  assert.equal(step.truncated,false);
  assert.deepEqual(step.velocity,[0,0,15]);
  assert.ok(Math.abs(step.position[0]-1.6)<.00001);
  assert.ok(Math.abs(step.position[2]-.75)<1e-12);
  // A second wall at right angles stops the residual motion too.
  const corner=moveAndSlide(start,[120,0,90],dt,half,[wall,aabb([-4,-2,2],[4,2,3])]);
  assert.equal(corner.truncated,false);
  assert.deepEqual(corner.velocity,[0,0,0]);
  assert.deepEqual(corner.contacts.map(hit=>hit.index),[0,1]);
  assert.ok([corner.position[0],corner.position[2]].every(c=>c<1.6&&c>1.5999));
  assert.deepEqual(start,[0,0,0]);
  assert.deepEqual(velocity,[120,0,15]);
});

test('Titan indexed sight matches exhaustive casts, including edges, ties and start overlap',()=>{
  // Force the broad phase to split repeatedly. Duplicate one volume under
  // a different ID so exact-time ties test the original index mapping.
  const walls=Array.from({length:25},(_,i)=>({
    id:'row-'+i,box:aabb([3*i,0,-3],[3*i+1,5,3]),
  }));
  walls.push({id:'first',box:walls[0].box});
  const tree=new StaticAABBIndex(walls);
  const start=[-10,1,0],delta=[100,0,0];
  const hit=tree.castSegment(start,delta);
  assert.equal(hit.id,'first');
  assert.equal(hit.index,25);
  assert.equal(hit.time,.1);
  assert.deepEqual(hit.point,[0,1,0]);
  assert.equal(tree.castSegment(start,delta,{ignoreIds:['first','row-0']}).id,'row-1');
  for(const y of [-1,0,2.5,5,5.5,7]){
    for(const x of [-10,.5,40,90]){
      for(const dx of [-100,0,100]){
        for(const halfSize of [0,.5]){
          const p=[x,y,0],d=[dx,0,0];
          assert.deepEqual(tree.castSegment(p,d,{halfSize}),castSegment(p,d,walls,{halfSize}));
        }
      }
    }
  }
  walls[0].box.max[1]=.25;
  assert.deepEqual(tree.castSegment(start,delta),hit);
  assert.equal(new StaticAABBIndex(walls).castSegment(start,delta).id,'row-1');
  assert.throws(()=>new StaticAABBIndex([walls[0],walls[0]]),TypeError);
  assert.throws(()=>tree.castSegment([1e9,0,0],[1,0,0]),RangeError);
});

test('Titan navigation distinguishes blocked, disconnected and exhausted routes across map edits',()=>{
  const column=Array.from({length:7},(_,z)=>[4,z]);
  const start=[1,2],end=[7,2];
  const sealed=new NavigationGrid({width:9,height:7,cellSize:5,origin:[-20,-15],blocked:column});
  const missed=findPath(sealed,start,end);
  assert.deepEqual(missed,{status:'unreachable',path:[],expanded:28,cost:null});
  const grid=sealed.withBlocked([[4,6]],false);
  assert.equal(findPath(grid,start,[4,2]).status,'blocked');
  assert.deepEqual(findPath(grid,start,end,{maxExpanded:2}),
    {status:'budget',path:[],expanded:2,cost:null});
  const result=findPath(grid,start,end);
  assert.equal(result.status,'found');
  assert.equal(result.cost,(6+2*4)*grid.cellSize);
  assert.deepEqual(result.path[0],start);
  assert.deepEqual(result.path.at(-1),end);
  assert.deepEqual(result.path[7],[4,6]);
  assert.deepEqual(findPath(sealed,start,end),missed);
  assert.equal(grid.worldToCell([25,0]),null);
  assert.deepEqual(grid.worldToCell([-20,-15]),[0,0]);
  assert.throws(()=>findPath(grid,start,end,{maxExpanded:0}),RangeError);
  assert.throws(()=>grid.withBlocked([[0,1],[9,1]]),RangeError);
  assert.deepEqual(findPath(grid,start,end),result);
});

test('Titan grid waypoints clear the same obstacles in continuous three-dimensional motion',()=>{
  const blocked=Array.from({length:6},(_,z)=>[3,z]);
  const grid=new NavigationGrid({width:7,height:7,blocked,cellSize:3});
  const transform=cell=>{const [x,z]=grid.cellCenter(cell);return [x,1,z];};
  const walls=blocked.map(cell=>{
    const [x,y,z]=transform(cell);
    return aabb([x-1.5,0,z-1.5],[x+1.5,y*2,z+1.5]);
  });
  const index=new StaticAABBIndex(walls.map((box,i)=>({id:String(i),box})));
  const start=[1,1],goal=[5,1];
  const route=findPath(grid,start,goal);
  assert.equal(route.status,'found');
  let position=transform(start);
  const relative=cell=>transform(cell).map((v,i)=>v-position[i]);
  assert.ok(index.castSegment(position,relative(goal)));
  for(const cell of route.path.slice(1)){
    const delta=relative(cell);
    assert.equal(index.castSegment(position,delta,{halfSize:1}),null);
    const movement=moveAndSlide(position,delta.map(v=>v/dt),dt,1,walls);
    assert.deepEqual(movement.contacts,[]);
    assert.deepEqual(movement.position,transform(cell));
    assert.deepEqual(grid.worldToCell([movement.position[0],movement.position[2]]),cell);
    position=movement.position;
  }
  assert.deepEqual(position,transform(goal));
});
