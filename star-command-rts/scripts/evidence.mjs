// SPDX-License-Identifier: Apache-2.0
// Recompute the receipt from two independent collection builds.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {MAPS} from '../src/maps.js';
import {createGame, step} from '../src/game.js';
import {plan, PERIOD} from '../../tests/stellar-plan.mjs';

const campaign = ['tide','lumen'].flatMap(doctrine=>MAPS.map(({name},stage)=>{
  const s = createGame(stage,{doctrine}), inputs = [];
  while (s.phase === 'playing' && s.tick < 15000) {
    for (const command of plan(s)) inputs.push({tick:s.tick,command});
    for (let i=0;i<PERIOD && s.phase==='playing';i++) step(s);
  }
  assert.equal(s.phase,'won');
  const {bank,spent,delivered,signal,tier,kills}=s.sides[0];
  return {name, doctrine, ticks:s.tick, orders:inputs.length, bank, spent, delivered, signal, tier, kills,
    inputSHA256:sha256(JSON.stringify(inputs)), stateSHA256:sha256(JSON.stringify(s))};
}));

assert.equal(process.argv.length, 3, 'Pass site-manifest.json from merged Signal Bastion');
const bytes = await readFile(process.argv[2]);
assert.equal(sha256(bytes), 'b23c8195d16e622b78ed690f699b1f56c49a3668cddde400a6495def46f2e478');
const baseline = JSON.parse(bytes);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(candidate.version, verified.version);
const retained = candidate.games.filter(g => g.slug !== 'star-command-rts');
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
  added: candidate.games.find(g => g.slug === 'star-command-rts'), retained,
  campaign,
}, null, 2));
