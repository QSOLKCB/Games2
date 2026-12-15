// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {KeplerOrbit, circularSpeedSI, GRAVITATIONAL_CONSTANT_SI}
  from '../bridge-command/vendor/vanillajs/modules/orbital-physics/index.js';
import {contacts,position,HZ,MISSIONS} from '../bridge-command/src/missions.js';
import {game} from '../bridge-command/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/orbital-physics/index.js':'04001b0d8aca2e6c7b1300ccdeb2c2aa9293a0e6a5bbb254c75613ca209bc134',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
};

test('Deepwatch Bridge preserves upstream source, licence, attribution and the isolated module set',async()=>{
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

test('Deepwatch Bridge binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-bridge-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'bridge-command');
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
    receipt.modules.find(mod=>mod.path==='modules/orbital-physics/index.js').depends=['math'];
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

test('Deepwatch orbit samples remain near a circular reference through one complete period',()=>{
  // Pick units so the independent initial speed is 1,000 m/s. Check
  // intermediate positions too, including the direction of travel.
  const radius=100000,speed=1000,centre=[1200,-40,730],count=4096;
  const mass=radius*speed**2/6.67430e-11;
  assert.equal(GRAVITATIONAL_CONSTANT_SI,6.67430e-11);
  assert.ok(Math.abs(circularSpeedSI(mass,radius)-speed)<1e-9);
  const orbit=new KeplerOrbit({mass,center:centre,position:[centre[0]+radius,centre[1],centre[2]],
    velocity:[0,speed,0],minimumRadius:radius*.9});
  const dt=2*Math.PI*radius/(speed*count);
  for(let i=1;i<=count;i++){
    const {position:[x,y,z],steps}=orbit.step(dt);
    const angle=2*Math.PI*i/count;
    const error=Math.hypot(x-centre[0]-radius*Math.cos(angle),y-centre[1]-radius*Math.sin(angle));
    assert.ok(error<radius*6e-6,'drift at step '+i+' = '+error+' m');
    assert.equal(z,centre[2]);
    assert.equal(steps,i);
  }
  assert.ok(Math.abs(orbit.energy()+speed**2/2)<1e-5);
});

test('Deepwatch pinned KeplerOrbit isolates snapshots and rejects crossings without advancing time',()=>{
  const position=[100,0,0],velocity=[-200,0,0],center=[0,0,0];
  const orbit=new KeplerOrbit({mass:1e9,position,velocity,center,minimumRadius:10});
  const start=orbit.snapshot();
  position[0]=velocity[0]=center[0]=0;
  const probe=orbit.step(0);
  probe.position[0]=probe.velocity[0]=probe.center[0]=999;
  assert.deepEqual(orbit.snapshot(),start);
  // Both ends lie outside the excluded region but the chord crosses it.
  assert.throws(()=>orbit.step(1),/crosses the excluded central radius/);
  assert.deepEqual(orbit.snapshot(),start);
  for(const dt of [86401,-86401,NaN,Infinity]){
    assert.throws(()=>orbit.step(dt),RangeError);
    assert.deepEqual(orbit.snapshot(),start);
  }
  assert.equal(orbit.step(.01).steps,1);
});

test('Deepwatch charts match independent circular positions, including both directions and the wrap',()=>{
  // A 1200 s source orbit advances 30 times faster on the watch. Compare
  // with the continuous circle independently of the shipped sample table.
  assert.equal(HZ,20);
  const period=40*HZ;
  let moving=0;
  const directions=new Set();
  for(const mission of MISSIONS){
    const original=structuredClone(mission);
    const definitions=[...mission.sites,mission.vault];
    const sites=contacts(mission);
    assert.equal(sites.length,definitions.length);
    for(const [i,site] of sites.entries()){
      const {x,y,orbit}=definitions[i];
      if(!orbit){
        position(site,period+1);
        assert.deepEqual([site.x,site.y],[x,y]);
        continue;
      }
      moving++;
      directions.add(Math.sign(orbit));
      const radius=Math.abs(orbit);
      const start=[site.x,site.y];
      for(let tick=0;tick<=mission.limit;tick++){
        const previous=[site.x,site.y];
        position(site,tick);
        const angle=tick*2*Math.PI/period;
        const dx=site.x-(x+radius*Math.cos(angle));
        const dy=site.y-(y+orbit*Math.sin(angle));
        // Allow 0.02% of the orbital radius for integrator and table
        // rounding. One step can cover at most 1% even at the seam.
        assert.ok(Math.hypot(dx,dy)<radius*.0002,site.name+' at '+tick);
        assert.ok(Math.hypot(site.x-previous[0],site.y-previous[1])<radius*.01);
        assert.ok(site.x>=0&&site.x<960&&site.y>=0&&site.y<540);
        if(tick%period===0)assert.deepEqual([site.x,site.y],start);
      }
    }
    assert.deepEqual(mission,original);
  }
  assert.ok(moving>=10);
  assert.deepEqual([...directions].sort(),[-1,1]);
});
