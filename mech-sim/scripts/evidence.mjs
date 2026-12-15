// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {KITS, MISSIONS} from '../src/missions.js';
import {createGame, step} from '../src/game.js';
import {playRoute} from '../../tests/titan-plan.mjs';

assert.equal(MISSIONS.length, 10);
assert.equal(KITS.length, 3);
function missionLog(kit) {
  return MISSIONS.map(({name, tasks, limit}, stage) => {
    const {s, inputs} = playRoute(stage, kit);
    assert.equal(s.stage, stage, name);
    assert.equal(s.phase, 'won', name);
    assert.equal(s.kit, kit, name);
    assert.ok(s.tick > 0 && s.tick <= limit && s.p.hull > 0, name);
    assert.equal(s.done, tasks.length, name);
    assert.ok(Number.isInteger(s.score) && s.score > 0 && s.score <= 99999, name);
    assert.ok(Array.isArray(inputs), name);
    assert.equal(inputs.length, s.tick, name);

    // Replay the admitted controls from launch, without the pilot's decisions.
    const replay = createGame(stage, kit);
    for (const cmd of JSON.parse(JSON.stringify(inputs))) assert.ok(step(replay, cmd), name);
    assert.deepEqual(replay, s, name);
    const {tick, score, kills, done} = s;
    return {name, kit, tick, hull:s.p.hull, done, score, kills,
      inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
  });
}
const campaign = missionLog(0);
const alternates = [missionLog(1), missionLog(2)];

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Solstice Wing');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '966169a70b3a1773804703218df30e7e40d34c1bc3d6cd5088d83fcd63c5bea9');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 31);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'mech-sim');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'mech-sim') {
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
  added: candidate.games.find(g => g.slug === 'mech-sim'), retained,
  campaign, alternates,
}, null, 2));
