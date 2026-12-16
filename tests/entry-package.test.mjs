// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {HZ, MISSIONS} from '../tacticalresponse/src/missions.js';
import {createGame, step} from '../tacticalresponse/src/game.js';
import {FixedClock} from '../tacticalresponse/vendor/vanillajs/modules/time/index.js';
import {playRoute} from './entry-plan.mjs';
import {game} from '../tacticalresponse/scripts/package.mjs';
import {buildGame,verifyGame,verifySources} from '../scripts/cartridge-package.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = 'd6da91b91374d28bdd7c201d214f5618b247904c';
const files = {
  'LICENSE':'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
  'NOTICE':'3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302',
  'modules/time/index.js':'de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2',
  'modules/math/index.js':'4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7',
  'modules/chip-audio/index.js':'7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385',
  'modules/collision/index.js':'99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1',
  'modules/navigation/index.js':'d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed',
  'modules/interactions/index.js':'ac7e3fa91c6b89c7a34da84b869c02d12bbdd62805cd9dd252abfbf5274ed13b',
};

test('Entry Protocol preserves upstream source, licence, attribution and the isolated module set',async()=>{
  const root=join(game.root,'vendor/vanillajs');
  const receipt=JSON.parse(await readFile(join(root,'ENGINE_PIN.json')));
  assert.equal(receipt.commit,pin);
  assert.deepEqual(receipt.localChanges,[]);
  assert.deepEqual(receipt.modules.map(m=>m.path),Object.keys(files).filter(f=>f.startsWith('modules/')));
  for(const [name,digest] of Object.entries(files))
    assert.equal(sha(await readFile(join(root,name))),digest,name);
  for(const {path,depends} of receipt.modules){
    assert.deepEqual(depends,path==='modules/collision/index.js'?['math']:[],path);
    const code=await readFile(join(root,path),'utf8');
    const imports=[...code.matchAll(/from '\.\.\/([a-z0-9-]+)\/index\.js'/g)].map(match=>match[1]);
    assert.deepEqual(imports,depends,path);
  }
  await verifySources(game);
});

test('Entry Protocol binds the worker, manifest and every distributed file to the audited closure',async()=>{
  // Only alter files in a disposable cartridge. Other tests can build the
  // real package concurrently without a second process touching that dist.
  const root=await mkdtemp(join(tmpdir(),'games2-entry-'));
  try {
    const fixture={...game,root};
    await mkdir(join(root,'src'));
    for(const file of [...game.files,'vendor'])
      await cp(join(game.root,file),join(root,file),{recursive:true});
    const original=await buildGame(fixture);
    const manifest=join(root,'dist/manifest.json');
    const first=await readFile(manifest);
    const {files:rows,version,engineCommit,game:slug}=JSON.parse(first);
    assert.equal(slug,'tacticalresponse');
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
    for(const row of receipt.modules.filter(m=>m.depends.length>0)){
      const dependencies=row.depends;
      row.depends=[];
      await writeFile(receiptPath,JSON.stringify(receipt));
      await assert.rejects(verifySources(fixture),assert.AssertionError);
      row.depends=dependencies;
    }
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

// Keep the accepted command stream constant. Frame intervals and long
// suspended gaps may affect its playback duration, never its simulation.
test('Entry Protocol replays every trial on the pinned clock through pauses and late frames',()=>{
  assert.equal(HZ,20);
  assert.equal(MISSIONS.length,10);
  for(const [stage,{name}] of MISSIONS.entries()){
    const {s,inputs}=playRoute(stage);
    assert.equal(s.phase,'won',name);
    const commands=JSON.parse(JSON.stringify(inputs));
    const replay=createGame(stage);
    const clock=new FixedClock({step:1/HZ,maxFrame:.25,maxSteps:5});
    let used=0;
    function advance(dt){
      assert.equal(dt,1/HZ);
      assert.ok(step(replay,commands[used++]),name);
      if(replay.phase!=='playing')clock.setPaused(true);
    }
    // Discard a partial frame at pause, even if the gap spans hours.
    for(const seconds of [NaN,Infinity,-1])
      assert.throws(()=>clock.advance(seconds,advance),RangeError);
    clock.advance(.04,advance);
    clock.setPaused(true);
    clock.advance(7200,advance);
    clock.setPaused(false);
    clock.advance(.03,advance);
    assert.equal(used,0,name);
    const late=clock.advance(2,advance);
    assert.equal(late.steps,5,name);
    assert.equal(late.dropped,1.75,name);
    assert.equal(used,5,name);

    const frames=[.016,.008,.049,.12,.005,.01,.25,.51];
    for(let i=0;i<commands.length*2 && !clock.paused;i++){
      if(i%11===0){
        const before=used;
        clock.setPaused(true);
        clock.advance(30,advance);
        assert.equal(used,before,name);
        clock.setPaused(false);
      }
      const {steps}=clock.advance(frames[i%frames.length],advance);
      assert.ok(steps>=0 && steps<=5,name);
    }
    assert.equal(clock.paused,true,name);
    assert.equal(clock.advance(.25,advance).steps,0,name);
    assert.equal(used,commands.length,name);
    assert.equal(clock.ticks,s.tick,name);
    assert.deepEqual(replay,s,name);
  }
});
