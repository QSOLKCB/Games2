// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {TRACKS, SERIES} from '../src/tracks.js';
import {createGame, step} from '../src/game.js';
import {records, finishKey, TARGET} from '../src/records.js';
import {drive} from '../../tests/vista-plan.mjs';

assert.equal(TRACKS.length, 10);
const results = new Map();
const storage = () => ({
  getItem:key => results.get(key) ?? null,
  setItem:(key, value) => results.set(key, value),
});
const book = records(storage);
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
  assert.ok(Number.isInteger(place) && place >= 1 && place <= 3, name);
  assert.equal(book.settle(s), true, name);
  assert.equal(results.get(finishKey(stage)), String(place), name);
  return {name, tick, place, inputSHA256:sha256(JSON.stringify(inputs)),
    stateSHA256:sha256(JSON.stringify(s))};
});

// Verify the documented points independently and reread both leagues
// through fresh records so a session-only result cannot pass.
assert.equal(SERIES.length, 2);
assert.equal(TARGET, 34);
assert.equal(results.size, 10);
const restored = records(storage);
const championships = SERIES.map((name, i) => {
  const start = i * 5;
  const places = campaign.slice(start, start + 5).map(r => r.place);
  const points = places.reduce((sum, place) => sum + [10, 7, 5][place - 1], 0);
  assert.ok(points >= TARGET, name);
  const result = restored.league(start);
  assert.deepEqual(result, {places, points, champion:true}, name);
  return {name, ...result};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Circuit Critters');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'ecb65375ecd58e3c10da3d5970db15d057a77452dea8977c7f46dc70c303c462');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 28);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'need4speed2');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'need4speed2') {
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
  added: candidate.games.find(g => g.slug === 'need4speed2'), retained,
  campaign, championships,
}, null, 2));
