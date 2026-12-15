// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MAPS} from '../src/maps.js';
import {createGame, order, step} from '../src/game.js';
import {prepare} from '../../tests/bastion-plan.mjs';

const campaign = MAPS.map(({name},stage)=>{
  const s = createGame(stage), inputs = [];
  while (s.phase === 'playing' && s.tick < 60000) {
    inputs.push(...prepare(s),{kind:'wave'});
    assert.ok(order(s,inputs.at(-1)));
    while (s.phase === 'playing' && !s.planning && s.tick < 60000) step(s);
  }
  assert.equal(s.phase,'won');
  return {name, waves:s.wave, ticks:s.tick, orders:inputs.length, kills:s.kills, leaks:s.leaks,
    brass:s.money, integrity:s.hp, inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Astrolance');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '71d6514f814d81bc93150ac4a9659aff6059cc66a6c2241229dc7c7dea43f6c4');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'tower-defence');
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
  added: candidate.games.find(g => g.slug === 'tower-defence'), retained,
  campaign,
}, null, 2));
