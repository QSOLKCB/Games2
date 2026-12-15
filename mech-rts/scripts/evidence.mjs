// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MAPS} from '../src/maps.js';
import {createGame, step} from '../src/game.js';
import {plan, PERIOD} from '../../tests/citadel-plan.mjs';

const campaign = MAPS.map(({name},stage)=>{
  const s = createGame(stage), inputs = [];
  while (s.phase === 'playing' && s.tick < s.limit) {
    for (const command of plan(s)) inputs.push({tick:s.tick,command});
    for (let i=0;i<PERIOD && s.phase==='playing';i++) step(s);
  }
  assert.equal(s.phase,'won');
  const {notes,glass,spent,kills}=s.teams[0];
  return {name, reason:s.reason, notes, rival:s.teams[1].notes, ticks:s.tick, orders:inputs.length, glass, spent, kills,
    inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
});

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Frontline Works');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), '0676e024e356a79f602d9c9a060892d13dc393d59b499eae31db3cf542534da3');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'mech-rts');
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
  added: candidate.games.find(g => g.slug === 'mech-rts'), retained,
  campaign,
}, null, 2));
