// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {createGame, step} from '../src/game.js';
import {playRoute} from '../../tests/forge-plan.mjs';

assert.equal(MISSIONS.length, 10);
const campaign = MISSIONS.map(({name}, stage) => {
  const {s, inputs} = playRoute(stage);
  assert.equal(s.stage, stage, name);
  assert.equal(s.phase, 'won', name);
  const {tick, score, dug, built, crafted, energy} = s;
  assert.ok(Number.isInteger(score) && score > 0 && score <= 99999, name);
  assert.ok(Number.isFinite(energy) && energy >= 0, name);
  for (const count of [tick, dug, built, crafted])
    assert.ok(Number.isSafeInteger(count) && count > 0, name);
  assert.ok(Array.isArray(inputs), name);
  assert.equal(inputs.length, tick, name);

  // Replay only the serialized campaign orders from an untouched world.
  const replay = createGame(stage);
  const commands = JSON.stringify(inputs);
  for (const cmd of JSON.parse(commands)) assert.ok(step(replay, cmd), name);
  assert.deepEqual(replay, s, name);
  return {name, tick, score, dug, built, crafted, energy,
    inputSHA256:sha256(commands), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Titan Relay');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '1a136ba4c337888c347292b1bd6a6d1f32d4f3c8f1ef3dcf447bb37bfa7c6034');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 32);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'voxel-sandbox');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'voxel-sandbox') {
    assert.deepEqual(files, baseline.files.filter(f => f.path.startsWith(prefix)), game.slug);
  }
  const rows = [];
  for (const item of files) {
    const data = await readFile(join(ROOT, 'site', item.path));
    const path = item.path.slice(prefix.length);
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
  added: candidate.games.find(g => g.slug === 'voxel-sandbox'), retained,
  campaign,
}, null, 2));
