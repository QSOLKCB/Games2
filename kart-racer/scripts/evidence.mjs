// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {TRACKS} from '../src/tracks.js';
import {createGame, step} from '../src/game.js';
import {drive} from '../../tests/kart-plan.mjs';

assert.equal(TRACKS.length, 10);
const campaign = TRACKS.map(({name}, stage) => {
  const s = createGame(stage), inputs = [];
  while (s.phase === 'racing' && s.tick < 8000) {
    const cmd = drive(s);
    inputs.push(cmd);
    assert.ok(step(s, cmd), name + ' rejected ' + JSON.stringify(cmd));
    assert.equal(s.tick, inputs.length, name);
  }
  assert.equal(s.phase, 'won', name);
  const {tick, place} = s;
  return {name, tick, place, inputSHA256:sha256(JSON.stringify(inputs)),
    stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Cipher Atlas');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'e6a8fb36d602ae72a0764d50e07ff9d54f2114f6613d1b18cdd2096412553ec3');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 27);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'kart-racer');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'kart-racer') {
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
  added: candidate.games.find(g => g.slug === 'kart-racer'), retained,
  campaign,
}, null, 2));
