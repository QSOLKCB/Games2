// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createBody,flightConfig,lookFlight,stepFlight}
  from '../wing-squadron/vendor/vanillajs/modules/flight/index.js';
import {rotate} from '../wing-squadron/vendor/vanillajs/modules/math/index.js';
import {aabb,castMovingSegment} from '../wing-squadron/vendor/vanillajs/modules/collision/index.js';
import {game} from '../wing-squadron/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/collision/index.js':'99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1',
  'modules/flight/index.js':'da9d416b5148a61bdad9ec46e499a62428eb96a091be4ff40248f3bb3cb9dcc6',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
};

test('Solstice Wing preserves upstream source, licence, attribution and the isolated module set',async()=>{
  const root=join(game.root,'vendor/vanillajs');
  const receipt=JSON.parse(await readFile(join(root,'ENGINE_PIN.json')));
  assert.equal(receipt.commit,pin);
  assert.deepEqual(receipt.localChanges,[]);
  assert.deepEqual(receipt.modules.map(m=>m.path),Object.keys(files).filter(f=>f.startsWith('modules/')));
  for(const [name,digest] of Object.entries(files))
    assert.equal(sha(await readFile(join(root,name))),digest,name);
  const expected={
    'modules/collision/index.js':['math'],
    'modules/flight/index.js':['math','collision'],
  };
  for(const {path,depends} of receipt.modules){
    assert.deepEqual(depends,expected[path]??[],path);
    const code=await readFile(join(root,path),'utf8');
    const imports=[...code.matchAll(/from '\.\.\/([a-z0-9-]+)\/index\.js'/g)].map(match=>match[1]);
    assert.deepEqual(imports,depends,path);
  }
  await verifySources(game);
});

test('Solstice Wing binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-wing-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'wing-squadron');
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
    receipt.modules.find(mod=>mod.path==='modules/flight/index.js').depends=['math'];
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

const dt=1/30;
function close(actual,expected){
  assert.ok(Math.abs(actual-expected)<1e-9,actual+' vs '+expected);
}

test('Wing flight maps yaw left and pitch up, levels roll and keeps world velocity on takeover',()=>{
  const position=[4,7,9],velocity=[3,2,1];
  const body=createBody({position,velocity,angularVelocity:[1,2,3],orientation:[0,0,1,0]});
  lookFlight(body,{yaw:Math.PI/2,pitch:Math.PI/6});
  const forward=rotate(body.orientation,[0,0,-1]);
  close(forward[0],-Math.sqrt(3)/2);
  close(forward[1],.5);
  close(forward[2],0);
  close(rotate(body.orientation,[0,1,0])[1],Math.sqrt(3)/2);
  assert.deepEqual(body.angularVelocity,[0,0,0]);
  assert.deepEqual(body.position,position);
  assert.deepEqual(body.velocity,velocity);
  for(const direction of [-1,1]){
    lookFlight(body,{pitch:direction*4});
    close(rotate(body.orientation,[0,0,-1])[1],direction*Math.cos(.01));
    close(Math.hypot(...body.orientation),1);
  }
});

test('Wing assisted thrust at 30 Hz obeys a single speed budget and predictable coasting',()=>{
  const config=flightConfig({assisted:true,maxSpeed:30,response:3,acceleration:90});
  const body=createBody();
  lookFlight(body,{yaw:Math.PI/2});
  // Local up and forward should move equally along world +Y and -X.
  let distance=0;
  for(let tick=1;tick<=120;tick++){
    stepFlight(body,{thrust:[0,1,-1]},dt,config);
    const speed=30*(1-.9**tick);
    distance+=dt*speed;
    close(body.velocity[0],-speed/Math.SQRT2);
    close(body.velocity[1],speed/Math.SQRT2);
    close(body.velocity[2],0);
    close(Math.hypot(...body.position),distance);
  }
  const initial=Math.hypot(...body.velocity);
  for(let tick=1;tick<=60;tick++){
    stepFlight(body,{},dt,config);
    close(Math.hypot(...body.velocity),initial*.9**tick);
  }
});

test('Wing flight rejects invalid time or look before movement and sweeps through a whole tick',()=>{
  const body=createBody({velocity:[3,0,-120],halfSize:.25});
  const start=structuredClone(body), config=flightConfig({assisted:true,response:0});
  for(const invalid of [-.1,.050001,Infinity,NaN]){
    assert.throws(()=>stepFlight(body,{},invalid,config),RangeError);
    assert.deepEqual(body,start);
  }
  for(const angle of [{pitch:Infinity},{yaw:NaN}]){
    assert.throws(()=>lookFlight(body,angle),RangeError);
    assert.deepEqual(body,start);
  }
  // A thin wall sits between the start and unconstrained end point.
  const wall=aabb([-2,-2,-2.01],[2,2,-2]);
  const {contacts,truncated}=stepFlight(body,{},dt,config,[wall]);
  assert.deepEqual(contacts,[{index:0,normal:[0,0,1]}]);
  assert.equal(truncated,false);
  assert.deepEqual(body.velocity,[3,0,0]);
  close(body.position[0],.1);
  assert.ok(body.position[2]>-1.75 && body.position[2]<-1.7499);
});

test('Wing moving contacts use the first shared instant and stable IDs, independent of array order',()=>{
  // Segment travels along X. A box crosses it along Y, missing at both
  // endpoints. Increasing the half extent moves first contact earlier.
  const origin=[0,0,0],delta=[10,0,0];
  const crossing={id:'b',box:aabb([4,-6,-1],[6,-4,1]),displacement:[0,10,0]};
  const first={...crossing,id:'a'};
  const later={id:'c',box:aabb([8,-1,-1],[9,1,1])};
  for(const group of [[crossing,later,first],[first,later,crossing]]){
    const before=structuredClone(group);
    const hit=castMovingSegment(origin,delta,group);
    assert.equal(hit.id,'a');
    close(hit.time,.4);
    assert.deepEqual(hit.point,[4,0,0]);
    const expanded=castMovingSegment(origin,delta,group,{halfSize:1,ignoreIds:['a']});
    assert.equal(expanded.id,'b');
    close(expanded.time,.3);
    assert.deepEqual(expanded.point,[3,0,0]);
    assert.deepEqual(group,before);
  }
  assert.equal(castMovingSegment(origin,delta,[{...crossing,displacement:[0,20,0]}]),null);
});
