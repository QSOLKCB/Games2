// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ScenicRoad,SCENIC_FORMAT} from '../need4speed2/vendor/vanillajs/modules/scenic3d/index.js';
import {TRACKS,VEHICLES,HALF} from '../need4speed2/src/tracks.js';
import {createGame,step,HZ} from '../need4speed2/src/game.js';
import {game} from '../need4speed2/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/road-arcade/index.js':'d887ab6edec499057c75529e0a850a3edc7438fd7c0fdb302d57deca398e24fa',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
  'modules/terrain/index.js':'500756acf093f44e2e6c7e993a4b8f3f6f720abaf32db99fe0189d9b65fdc186',
  'modules/scenic3d/index.js':'dfed00913da27f97806c39ddc5d472de1d9382994fed51101048b24d0775a30e',
  'modules/vehicle-audio/index.js':'fae1d9d8a9c68cffc02deb5233baf66e8ce94085d813c6e71111f8c456e0b283',
};

test('Apex Vista preserves upstream source, licence, attribution and the ScenicRoad closure',async()=>{
  const root=join(game.root,'vendor/vanillajs');
  const receipt=JSON.parse(await readFile(join(root,'ENGINE_PIN.json')));
  assert.equal(receipt.commit,pin);
  assert.deepEqual(receipt.localChanges,[]);
  assert.deepEqual(receipt.modules.map(m=>m.path),Object.keys(files).filter(f=>f.startsWith('modules/')));
  for(const [name,digest] of Object.entries(files))
    assert.equal(sha(await readFile(join(root,name))),digest,name);
  const expected={scenic3d:['math','terrain'],terrain:['math'],'road-arcade':['math']};
  for(const {path,depends} of receipt.modules){
    assert.deepEqual(depends,expected[path.split('/')[1]]??[],path);
    const code=await readFile(join(root,path),'utf8');
    const imports=[...code.matchAll(/from '\.\.\/([a-z0-9-]+)\/index\.js'/g)].map(match=>match[1]);
    assert.deepEqual(imports,depends,path);
  }
  await verifySources(game);
});

test('Apex Vista binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-vista-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'need4speed2');
    assert.equal(engineCommit,pin);
    assert.equal(version,original);
    for(const row of rows){
      const bytes=await readFile(join(root,'dist',row.path));
      assert.equal(bytes.length,row.bytes,row.path);
      assert.equal(sha(bytes),row.sha256,row.path);
    }
    assert.equal(await buildGame(fixture),original);
    assert.deepEqual(await readFile(manifest),first);

    // Audited files on disk cannot compensate for a missing transitive edge.
    const receiptPath=join(root,'vendor/vanillajs/ENGINE_PIN.json');
    const saved=await readFile(receiptPath);
    const receipt=JSON.parse(saved);
    receipt.modules.find(mod=>mod.path==='modules/scenic3d/index.js').depends=['math'];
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

    // Editing both a distributed track and its public digest must still
    // fail, because the local source and generated worker are authoritative.
    const track=rows.find(row=>row.path==='src/tracks.js');
    const output=join(root,'dist',track.path);
    const modified=await readFile(output);
    modified[0]^=1;
    await writeFile(output,modified);
    track.sha256=sha(modified);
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

test('Apex Vista ScenicRoad samples banked metre offsets without exposing mutable stations',()=>{
  // A straight plane rotated about the forward axis gives an analytic
  // reference independent of sampling subdivisions and triangle winding.
  const bank=.23, recipe={
    format:SCENIC_FORMAT,version:1,name:'Survey line',seed:72,environment:'alpine',profile:'low',
    road:Array.from({length:5},(_,i)=>({
      id:'span-'+i,x:0,y:12,z:-40*i,width:14,bank,structure:'bridge',surface:'asphalt',
    })),
  };
  const road=new ScenicRoad(recipe);
  assert.equal(road.length,160);
  assert.equal(road.stationCount,33);
  const stations=road.stations(), triangles=road.triangles();
  recipe.road[2].bank=0;
  stations[16].left[1]=-20;
  triangles[32].normal[1]=0;
  for(const distance of [0,1,40,78.75,80,81.25,159,160]){
    for(const lateral of [-7,-4,0,4,7]){
      // Published station vertices are Float32. Bound position errors to
      // two micrometres in this 14 m wide fixture.
      const sample=road.sample(distance,lateral);
      const expected=[lateral*Math.cos(bank),12+lateral*Math.sin(bank),-distance];
      expected.forEach((value,i)=>assert.ok(Math.abs(sample.position[i]-value)<2e-6));
      assert.ok(Math.abs(sample.normal[1]-Math.cos(bank))<2e-6);
      assert.equal(sample.structure,'bridge');
    }
  }
  assert.throws(()=>road.sample(80,7.01),RangeError);
  assert.throws(()=>road.sample(160.01),RangeError);
  assert.throws(()=>new ScenicRoad({...recipe,road:recipe.road.slice(0,3)}),{name:'TypeError',message:'road requires a bounded dense array'});
});

test('every Apex Vista car can restart from rest on either shoulder and steer back onto all ten roads',()=>{
  // road-arcade adds 18 m/s² of resistance off the asphalt. Northstar
  // previously lacked enough acceleration to move again after stopping.
  for(const [stage,track] of TRACKS.entries()){
    for(const [id,car] of VEHICLES.entries()){
      for(const side of [-1,1]){
        const s=createGame(stage,id,'trial'), player=s.cars[0];
        const label=track.name+' / '+car.name+' / '+(side>0?'right':'left');
        for(let i=0;i<4*HZ;i++)assert.ok(step(s,{steer:side,throttle:true}),label);
        for(let i=0;i<3*HZ;i++)assert.ok(step(s,{steer:side,brake:true}),label);
        assert.equal(player.speed,0,label);
        assert.ok(player.offset*side>HALF,label+' must stop on shoulder');
        const stopped=player.distance;
        for(let i=0;i<8*HZ&&Math.abs(player.offset)>HALF;i++){
          assert.ok(step(s,{steer:-side,throttle:true}),label);
        }
        assert.ok(player.speed>0&&player.distance>stopped,label+' must move from rest');
        assert.ok(Math.abs(player.offset)<=HALF,label+' must rejoin the road');
      }
    }
  }
});
