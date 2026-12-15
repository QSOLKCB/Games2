// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MAPS} from '../src/scenarios.js';
import {createGame, step} from '../src/game.js';
import {plan} from '../../tests/foundry-plan.mjs';

assert.equal(MAPS.length, 10);
const campaign = MAPS.map((map, stage) => {
  const s = createGame(map), inputs = plan(stage);
  const inputSHA256 = sha256(JSON.stringify(inputs));
  for (const cmd of inputs) assert.ok(step(s, cmd), map.name + ' rejected ' + JSON.stringify(cmd));
  assert.equal(s.phase, 'won', map.name);
  const {round, tick, score, reason} = s;
  return {name:map.name, round, tick, score, reason, orders:inputs.length,
    inputSHA256, stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Iron Citadel');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '949e44f36820a8a5f067844afa291c546b9d22c8407541db56507a96dedf97a5');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'scenario-foundry');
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
  added: candidate.games.find(g => g.slug === 'scenario-foundry'), retained,
  campaign,
}, null, 2));
