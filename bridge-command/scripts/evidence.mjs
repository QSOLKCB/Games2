// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {createGame, order, step} from '../src/game.js';
import {playRoute} from '../../tests/watch-plan.mjs';

assert.equal(MISSIONS.length, 10);
const campaign = MISSIONS.map(({name}, stage) => {
  const {s, inputs} = playRoute(stage);
  assert.equal(s.stage, stage, name);
  assert.equal(s.phase, 'won', name);
  assert.ok(s.tick > 0 && s.ship.hull > 0, name);
  assert.ok(Array.isArray(inputs) && inputs.length, name);
  // Reconstruct the result using only the timed orders, independently of
  // the pilot's decision policy and any intermediate readings.
  const replay = createGame(stage);
  let i = 0;
  while (replay.tick < s.tick) {
    while (inputs[i]?.tick === replay.tick) assert.ok(order(replay, inputs[i++].cmd), name);
    assert.ok(step(replay), name);
  }
  assert.equal(i, inputs.length, name);
  assert.deepEqual(replay, s, name);
  const {tick, score, saved, kills} = s;
  const {hull, shield} = s.ship;
  return {name, tick, hull, shield, score, saved, kills, orders:inputs.length,
    inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Apex Vista');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'e6ec15043c522a19da4d9bbaa05dac9b11431ca4f67177fae7f830e9afd34984');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 29);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'bridge-command');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'bridge-command') {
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
  added: candidate.games.find(g => g.slug === 'bridge-command'), retained,
  campaign,
}, null, 2));
