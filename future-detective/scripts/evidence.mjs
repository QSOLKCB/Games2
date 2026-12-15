// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {CASES} from '../src/cases.js';
import {createGame, step} from '../src/game.js';
import {plan} from '../../tests/cipher-plan.mjs';

assert.equal(CASES.length, 10);
const campaign = CASES.map(({name}, stage) => {
  const s = createGame(stage), inputs = plan(stage);
  const inputSHA256 = sha256(JSON.stringify(inputs));
  for (const cmd of inputs) assert.ok(step(s, cmd), name + ' rejected ' + JSON.stringify(cmd));
  assert.equal(s.phase, 'won', name);
  const {tick, time, reason} = s;
  assert.equal(typeof name, 'string');
  assert.ok(Number.isSafeInteger(tick) && Number.isSafeInteger(time));
  return {name, tick, time, reason, orders:inputs.length,
    inputSHA256, stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Worldlines');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'f2cab0f663c9300e7c883d8bf0038f6af9874721fc9fe73e69b77cef7412e890');
const baseline = JSON.parse(bytes);
assert.equal(baseline.games.length, 26);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'future-detective');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const prefix = game.slug + '/';
  const files = candidate.files.filter(f => f.path.startsWith(prefix));
  if (game.slug !== 'future-detective') {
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
  added: candidate.games.find(g => g.slug === 'future-detective'), retained,
  campaign,
}, null, 2));
