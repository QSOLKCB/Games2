// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {createGame, step} from '../src/game.js';
import {playRoute} from '../../tests/prism-plan.mjs';

assert.equal(MISSIONS.length, 10);
const campaign = MISSIONS.map(({name}, stage) => {
  const {s, inputs} = playRoute(stage);
  assert.equal(s.stage, stage, name);
  assert.equal(s.phase, 'won', name);
  const {tick, score, hp, collected, kills, shifts, lures} = s;
  assert.ok(Number.isInteger(score) && score > 0 && score <= 99999, name);
  assert.ok(hp > 0 && hp <= 100, name);
  assert.ok(Number.isSafeInteger(tick) && tick > 0, name);
  assert.ok(tick<=s.limit, name);
  assert.ok(Number.isSafeInteger(collected) && collected > 0 && collected === s.quota, name);
  for (const count of [kills, shifts, lures])
    assert.ok(Number.isSafeInteger(count) && count >= 0, name);
  assert.ok(Array.isArray(inputs), name);
  assert.equal(inputs.length, tick, name);

  // Replay only the serialized campaign orders from an untouched world.
  const replay = createGame(stage);
  const commands = JSON.stringify(inputs);
  for (const cmd of JSON.parse(commands)) assert.ok(step(replay, cmd), name);
  assert.deepEqual(replay, s, name);
  return {name, tick, score, hp, collected, kills, shifts, lures,
    inputSHA256:sha256(commands), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Chime Deep');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '7316e8db69a5e7cfc47acc3b2e3417292853c002dfa670719c2e1c9d336cf229');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 35);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'cyber-fps');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'cyber-fps') {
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
  added: candidate.games.find(g => g.slug === 'cyber-fps'), retained,
  campaign,
}, null, 2));
