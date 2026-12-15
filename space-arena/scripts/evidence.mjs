// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {ARENAS} from '../src/arenas.js';
import {newRun, step} from '../src/game.js';
import {pilot} from '../../tests/void-pilot.mjs';

const campaign = ARENAS.map(({name},stage)=>{
  const s = newRun(stage), inputs = [];
  let reflected = 0;
  while (s.phase === 'playing') {
    const cmd = pilot(s);
    inputs.push({...cmd});
    for (let t=0; t<10 && s.phase==='playing'; t++) {
      step(s,cmd);
      reflected += s.events.filter(e=>e.kind==='reflect').length;
      cmd.guard = false;
    }
  }
  assert.equal(s.phase,'won');
  return {name, ticks:s.tick, orders:inputs.length, kills:s.kills, shards:s.shards, reflected,
    score:s.score, hull:s.player.hull, inputSHA256:sha256(JSON.stringify(inputs))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Section Nine');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '5a98380d6d5c43986963e8c0eaaafaf7d75da3481676bee803f3ab30759f2100');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'space-arena');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const rows = [];
  for (const item of candidate.files.filter(f => f.path.startsWith(game.slug + '/'))) {
    const data = await readFile(join(ROOT, 'site', item.path));
    const path = item.path.slice(game.slug.length + 1);
    const row = {path, bytes: data.length, sha256: sha256(data)};
    assert.equal(row.bytes, item.bytes);
    assert.equal(row.sha256, item.sha256);
    if (path === 'manifest.json') assert.equal(row.sha256, game.manifestSHA256);
    rows.push(row);
  }
  assert.equal(rows.length, game.files);
  assert.equal(sha256(JSON.stringify(rows)), game.packageSHA256);
}
console.log(JSON.stringify({
  baseline: baseline.version, site: verified.version, files: verified.files,
  added: candidate.games.find(g => g.slug === 'space-arena'), retained,
  campaign,
}, null, 2));
