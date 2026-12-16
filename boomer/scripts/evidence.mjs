// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MISSIONS} from '../src/missions.js';
import {createGame, step} from '../src/game.js';
import {playRoute} from '../../tests/rift-plan.mjs';

assert.equal(MISSIONS.length, 10);
const campaign = MISSIONS.map(({name}, stage) => {
  const {s, inputs} = playRoute(stage);
  assert.equal(s.stage, stage, name);
  assert.equal(s.phase, 'won', name);
  const {tick, score, hp, keys, kills, secrets, dashes} = s;
  assert.ok(Number.isInteger(score) && score > 0 && score <= 99999, name);
  assert.ok(hp > 0 && hp <= 100, name);
  assert.ok(Number.isSafeInteger(tick) && tick > 0, name);
  assert.ok(tick<=s.limit, name);
  const m = MISSIONS[stage];
  assert.equal(keys, m.quota, name);
  assert.ok(keys > 0 && s.keys === s.quota, name);
  assert.ok(!s.items.some(item => item.kind === 'key'), name);
  assert.ok(!s.enemies.some(enemy => ['idol','titan'].includes(enemy.kind)), name);
  assert.equal(kills + s.enemies.length, m.enemies.length, name);
  assert.equal(secrets, 2, name);
  assert.ok(!s.items.some(item => item.kind === 'relic'), name);
  for (const count of [keys, kills, secrets, dashes])
    assert.ok(Number.isSafeInteger(count) && count >= 0, name);
  assert.ok(Array.isArray(inputs), name);
  assert.equal(inputs.length, tick, name);

  // Replay only the serialized campaign controls from an untouched world.
  const replay = createGame(stage);
  const commands = JSON.stringify(inputs);
  for (const cmd of JSON.parse(commands)) assert.ok(step(replay, cmd), name);
  assert.deepEqual(replay, s, name);
  return {name, tick, score, hp, keys, kills, secrets, dashes,
    inputSHA256:sha256(commands), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Entry Protocol');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'a1031d26905f5ce779566c576200e7be75631fc08cfb87afa2dce018251c982e');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 38);
assert.equal(baseline.games.reduce((n, row) => n + row.files, 0), 797);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'boomer');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'boomer') {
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
  added: candidate.games.find(g => g.slug === 'boomer'), retained,
  campaign,
}, null, 2));
