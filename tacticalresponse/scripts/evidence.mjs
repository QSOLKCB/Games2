// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {createGame, step} from '../src/game.js';
import {playRoute} from '../../tests/entry-plan.mjs';

assert.equal(MISSIONS.length, 10);
const campaign = MISSIONS.map(({name}, stage) => {
  const {s, inputs} = playRoute(stage);
  assert.equal(s.stage, stage, name);
  assert.equal(s.phase, 'won', name);
  const {tick, score, hp, films, calmed, orders, misses} = s;
  assert.ok(Number.isInteger(score) && score > 0 && score <= 99999, name);
  assert.ok(hp > 0 && hp <= 100, name);
  assert.ok(Number.isSafeInteger(tick) && tick > 0, name);
  assert.ok(tick<=s.limit, name);
  assert.ok(Number.isSafeInteger(films) && films > 0 && films === MISSIONS[stage].rooms.length, name);
  assert.ok(s.rooms.every(room => room.done), name);
  assert.equal(calmed, MISSIONS[stage].cast.length, name);
  assert.equal(s.cast.length, 0, name);
  assert.ok(misses <= s.casts, name);
  for (const count of [calmed, orders, misses])
    assert.ok(Number.isSafeInteger(count) && count >= 0, name);
  assert.ok(Array.isArray(inputs), name);
  assert.equal(inputs.length, tick, name);

  // Replay only the serialized campaign orders from an untouched world.
  const replay = createGame(stage);
  const commands = JSON.stringify(inputs);
  for (const cmd of JSON.parse(commands)) assert.ok(step(replay, cmd), name);
  assert.deepEqual(replay, s, name);
  return {name, tick, score, hp, films, calmed, orders, misses,
    inputSHA256:sha256(commands), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Sentinel Wastes');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '5b8f1293fb77eb1107931c362c3e5ce8578de97cb010a650d49cb96a39b74f6a');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 37);
assert.equal(baseline.games.reduce((n, row) => n + row.files, 0), 773);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'tacticalresponse');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'tacticalresponse') {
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
  added: candidate.games.find(g => g.slug === 'tacticalresponse'), retained,
  campaign,
}, null, 2));
