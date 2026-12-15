// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {createGame, step} from '../src/game.js';
import {playRoute} from '../../tests/wing-plan.mjs';

assert.equal(MISSIONS.length, 10);
function flightLog(route) {
  return MISSIONS.map(({name}, stage) => {
    const {s, inputs} = playRoute(stage, route);
    assert.equal(s.stage, stage, name);
    assert.equal(s.phase, 'won', name);
    assert.equal(s.route, route, name);
    assert.ok(s.tick > 0 && s.tick <= s.limit && s.ship.hull > 0, name);
    assert.ok(Array.isArray(inputs), name);
    assert.equal(inputs.length, s.tick, name);

    // Replay the admitted controls from launch, without the pilot's decisions.
    const replay = createGame(stage);
    for (const cmd of inputs) assert.ok(step(replay, cmd), name);
    assert.deepEqual(replay, s, name);
    const {tick, score, kills} = s;
    const {hull, shield} = s.ship;
    return {name, route, tick, hull, shield, convoy:s.convoy.hp, score, kills,
      inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
  });
}
const campaign = flightLog(0);
const alternate = flightLog(1);

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Deepwatch Bridge');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'b6d09cef8a29a1097e8be283588eafe9eb8059055c7784ab39b1dea4e015c7b7');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 30);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'wing-squadron');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'wing-squadron') {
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
  added: candidate.games.find(g => g.slug === 'wing-squadron'), retained,
  campaign, alternate,
}, null, 2));
