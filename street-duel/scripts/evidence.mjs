// SPDX-License-Identifier: Apache-2.0
// Recreate the implementation receipt from two independently built sites.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT,sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {newDuel,step} from '../src/duel.js';
import {CREW,COURTS} from '../src/league.js';
import {route} from '../../tests/rival-driver.mjs';

assert.equal(process.argv.length,3,'Pass site-manifest.json from merged Friction Arena');
const bytes=await readFile(process.argv[2]);
assert.equal(sha256(bytes),'b062bd5158e0873b8681cfaf75e47304f79e5a7259139e13c79bd6086ed6346f');
const baseline=JSON.parse(bytes);
const verified=await verifySite();
const candidate=JSON.parse(await readFile(join(ROOT,'site/site-manifest.json')));
assert.equal(candidate.version,verified.version);
const retained=candidate.games.filter(g=>g.slug!=='street-duel');
assert.deepEqual(retained,baseline.games);
assert.equal(candidate.games.length,retained.length+1);
for(const game of candidate.games) {
  const rows=[];
  for(const item of candidate.files.filter(f=>f.path.startsWith(game.slug+'/'))) {
    const data=await readFile(join(ROOT,'site',item.path));
    const path=item.path.slice(game.slug.length+1);
    const row={path,bytes:data.length,sha256:sha256(data)};
    assert.equal(row.bytes,item.bytes);assert.equal(row.sha256,item.sha256);
    if(path==='manifest.json')assert.equal(row.sha256,game.manifestSHA256);
    rows.push(row);
  }
  assert.equal(rows.length,game.files);
  assert.equal(sha256(JSON.stringify(rows)),game.packageSHA256);
}

function championship(p1,cadence) {
  const matches=COURTS.map(({name},stage)=>{
    const s=newDuel({stage,p1}),replay=newDuel({stage,p1});
    const tape=route(s,step,cadence);
    assert.equal(s.phase,'won',name);
    const data=Buffer.alloc(tape.length*2);
    tape.forEach((mask,i)=>{
      step(replay,mask);
      data.writeUInt16LE(mask,i*2);
    });
    assert.deepEqual(replay,s);
    return {name,score:s.score,ticks:s.tick,inputs:sha256(data),final:sha256(JSON.stringify(s))};
  });
  return {courier:CREW[p1].name,cadence,matches};
}
console.log(JSON.stringify({
  baseline:baseline.version,site:verified.version,files:verified.files,
  added:candidate.games.find(g=>g.slug==='street-duel'),retained,
  championships:[championship(0,4),championship(5,6)],
},null,2));
