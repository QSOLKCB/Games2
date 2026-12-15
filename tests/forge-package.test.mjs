// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {island} from '../voxel-sandbox/src/world.js';
import {MISSIONS} from '../voxel-sandbox/src/missions.js';
import {seededRandom} from '../voxel-sandbox/vendor/vanillajs/modules/math/index.js';
import {Heightfield} from '../voxel-sandbox/vendor/vanillajs/modules/terrain/index.js';
import {game} from '../voxel-sandbox/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/terrain/index.js':'500756acf093f44e2e6c7e993a4b8f3f6f720abaf32db99fe0189d9b65fdc186',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
};

test('Forge Frontier preserves upstream source, licence, attribution and the isolated module set',async()=>{
  const root=join(game.root,'vendor/vanillajs');
  const receipt=JSON.parse(await readFile(join(root,'ENGINE_PIN.json')));
  assert.equal(receipt.commit,pin);
  assert.deepEqual(receipt.localChanges,[]);
  assert.deepEqual(receipt.modules.map(m=>m.path),Object.keys(files).filter(f=>f.startsWith('modules/')));
  for(const [name,digest] of Object.entries(files))
    assert.equal(sha(await readFile(join(root,name))),digest,name);
  const expected={
    'modules/terrain/index.js':['math'],
  };
  for(const {path,depends} of receipt.modules){
    assert.deepEqual(depends,expected[path]??[],path);
    const code=await readFile(join(root,path),'utf8');
    const imports=[...code.matchAll(/from '\.\.\/([a-z0-9-]+)\/index\.js'/g)].map(match=>match[1]);
    assert.deepEqual(imports,depends,path);
  }
  await verifySources(game);
});

test('Forge Frontier binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-forge-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'voxel-sandbox');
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
    receipt.modules.find(mod=>mod.path==='modules/terrain/index.js').depends=[];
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

test('Forge height samples agree with the authored plane at both edges, corners and interiors',()=>{
  const cellsX=8,cellsZ=12,cellSize=2,originX=-5,originZ=3;
  const height=(x,z)=>3*x-2*z+16;
  const vertices=Array.from({length:(cellsX+1)*(cellsZ+1)},(_,i)=>
    height(originX+(i%(cellsX+1))*cellSize,originZ+Math.floor(i/(cellsX+1))*cellSize));
  const field=new Heightfield({cellsX,cellsZ,cellSize,originX,originZ,heights:vertices});
  const normal=[-3,1,2].map(n=>n/Math.sqrt(14));
  vertices.fill(0);
  for(let z=originZ;z<=originZ+cellsZ*cellSize;z+=.5){
    for(let x=originX;x<=originX+cellsX*cellSize;x+=.5){
      const s=field.sample(x,z);
      assert.equal(s.height,height(x,z));
      assert.ok(s.normal.every((n,i)=>Math.abs(n-normal[i])<1e-12));
    }
  }
  const corner=field.sample(11,27);
  assert.deepEqual(corner.cell,[7,11]);
  corner.cell[0]=0;
  corner.normal.fill(0);
  assert.deepEqual(field.sample(11,27).cell,[7,11]);
  assert.ok(field.sample(11,27).normal[1]>0);
});

test('Forge triangular sampling preserves the shared diagonal and the first crest crossing',()=>{
  // A single raised far corner would affect every interior point under
  // bilinear interpolation. Only the upper triangle has a gradient here.
  const heights=new Float32Array([0,0,0,8]);
  const field=new Heightfield({cellsX:1,cellsZ:1,heights});
  heights.fill(12);
  assert.equal(field.sample(.25,.25).height,0);
  assert.equal(field.sample(.25,.75).height,0);
  assert.equal(field.sample(.25,.75).triangle,0);
  assert.equal(field.sample(.75,.75).height,4);
  assert.equal(field.sample(.75,.75).triangle,1);
  const triangles=field.triangleAt(0,0);
  assert.deepEqual(triangles,[[[0,0,0],[0,0,1],[1,0,0]],[[1,0,0],[0,0,1],[1,8,1]]]);
  triangles[1][2][1]=99;
  assert.equal(field.sample(1,1).height,8);

  const ridge=new Heightfield({cellsX:2,cellsZ:1,heights:[0,8,0,0,8,0]});
  for(const [x,dx] of [[0,2],[2,-2]]){
    const hit=ridge.castSegment([x,5,.5],[dx,0,0],{verticalOffset:1});
    assert.equal(hit.time,.25);
    assert.equal(hit.height,4);
    assert.deepEqual(hit.point,[x+.25*dx,5,.5]);
    assert.equal(hit.startedInside,false);
  }
  assert.equal(ridge.castSegment([0,9,.5],[2,0,0]),null);
  assert.equal(ridge.castSegment([1,8,.5],[1,0,0]).startedInside,true);
});

test('Forge terrain rejects invalid sizes, vertices, cells and partially out-of-world segments',()=>{
  const source={cellsX:1,cellsZ:1,heights:[0,1,2,3]};
  for(const patch of [
    {cellsX:0},{cellsZ:-1},{cellsX:1.5},{cellsZ:129},{cellSize:0},{cellSize:1e7},
    {originX:1e9},{originZ:NaN},{heights:[0,1,2]},{heights:[0,,2,3]},
    {heights:[0,NaN,2,3]},{heights:[0,Infinity,2,3]},{heights:[0,-1e10,2,3]},
    {heights:new Uint8Array(4)},
  ])assert.throws(()=>new Heightfield({...source,...patch}));
  const field=new Heightfield(source);
  const before=field.triangleAt(0,0);
  for(const [x,z] of [[-.0001,0],[1.0001,1],[0,Infinity],[NaN,0]]){
    assert.throws(()=>field.sample(x,z),RangeError);
    assert.throws(()=>field.triangleAt(x,z),RangeError);
  }
  // The origin is below the surface, but the entire segment must be valid.
  assert.throws(()=>field.castSegment([0,-1,0],[1.1,0,0]),RangeError);
  assert.throws(()=>field.castSegment([0,1,0],[1,0,1],{verticalOffset:-1}),RangeError);
  assert.deepEqual(field.triangleAt(0,0),before);
});

test('Forge chart islands match triangular heights and retain their eight prospecting terraces',()=>{
  // Check the game-to-engine boundary before the mission places any sockets.
  // Reconstruct each height from integer barycentric weights on the coarse
  // lattice. At the far boundary the final cell receives local coordinate 3.
  for(const [biome,{seed,name}] of MISSIONS.entries()){
    const cells=island(seed,biome),random=seededRandom(seed);
    const vertices=Array.from({length:36},()=>2+random()*(4+biome%4));
    assert.equal(cells.length,16*16*12);
    let terraces=0;
    for(let z=0;z<16;z++)for(let x=0;x<16;x++){
      const col=Math.min(4,Math.floor(x/3)),row=Math.min(4,Math.floor(z/3));
      const u=x-col*3,v=z-row*3,i=col+6*row;
      const weights=[Math.max(3-u-v,0),Math.min(u,3-v),Math.min(v,3-u),Math.max(u+v-3,0)];
      const h=[i,i+1,i+6,i+7].reduce((sum,k,j)=>sum+vertices[k]*weights[j],0)/3;
      const radius=Math.sqrt((2*x-15)**2+(2*z-15)**2)/2;
      const top=Math.max(1,Math.floor(1.5+h-Math.max(radius-6,0)));
      const base=x+16*z;
      assert.equal(cells[base],1);
      let observed=11;
      while(observed&&cells[base+256*observed]===0)observed--;
      if(z>=4&&z<=11&&x===(z%2?13:2)){
        assert.equal(observed,4,name);
        assert.equal(cells[base+4*256],4+(z-4)%3,name);
        terraces++;
      }else assert.equal(observed,top,name+' '+x+','+z);
    }
    assert.equal(terraces,8);
  }
});
