// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {playRoute, stress} from './trials.mjs';

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Rival Circuit');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '0807931d9fb7a47f40ac61d4b1347f823852d9d194eb1f0210d5938f4d30b711');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'squadcommand');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);
for (const game of candidate.games) {
  const rows = [];
  for (const item of candidate.files.filter(f => f.path.startsWith(game.slug + '/'))) {
    const data = await readFile(join(ROOT, 'site', item.path));
    const path = item.path.slice(game.slug.length + 1);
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
  added: candidate.games.find(g => g.slug === 'squadcommand'), retained,
  campaigns: [playRoute(30), playRoute(45)], stress: stress(),
}, null, 2));
