// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {newRun, step} from '../src/game.js';
import {pilot} from '../../tests/astrolance-pilot.mjs';

// Alternate gates in the same order as the packaged Chromium run.
const campaign = MISSIONS.map(({name},stage)=>{
  const s = newRun(stage), inputs = [];
  let guards = 0;
  while (s.phase==='playing' && s.tick<4800) {
    const cmd = pilot(s,Boolean(stage%2));
    inputs.push(cmd);
    for (let t=0; t<12 && s.phase==='playing'; t++) {
      step(s,cmd);
      if (s.cues.includes('shield')) guards++;
    }
  }
  assert.equal(s.phase,'won');
  assert.equal(s.pods,3);
  return {name, route:s.route, ticks:s.tick, orders:inputs.length, kills:s.kills, pods:s.pods, guards,
    score:s.score, shield:s.hp, inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Void Circuit');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'dce458913ba97f434a6488ffeb33de4f703a9af98be7a9bb6ba20b76f536202a');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'star-rail');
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
  added: candidate.games.find(g => g.slug === 'star-rail'), retained,
  campaign,
}, null, 2));
