// SPDX-License-Identifier: Apache-2.0
// Reproduce the implementation review record on the ARENA_FIGHTER-001 revision.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT, sha256} from '../../scripts/site-lib.mjs';
import {verifySite} from '../../scripts/verify-site.mjs';
import {newMatch, step} from '../src/world.js';
import {FIGHTERS, STAGES} from '../src/league.js';
import {replayInputs} from '../../tests/friction-driver.mjs';

assert.equal(process.argv.length, 3, 'Pass the site-manifest.json built from merged Redoubt');
const redoubt = await readFile(process.argv[2]);
assert.equal(sha256(redoubt), '6ecccc8a3ad01e80b5d3fcf71a2cca999cf79b82f32f4286c0d5e3080225205e');
const baseline = JSON.parse(redoubt);
const verified = await verifySite();
const candidate = JSON.parse(await readFile(join(ROOT, 'site/site-manifest.json')));
assert.equal(verified.version, candidate.version);
const retained = candidate.games.filter(g => g.slug !== 'arena-fighter');
assert.deepEqual(retained, baseline.games);
assert.equal(candidate.games.length, retained.length + 1);

function route(p1, cadence) {
  const bouts = STAGES.map(({name}, stage) => {
    const match = newMatch({stage, p1});
    const input = replayInputs(match, step, cadence);
    assert.equal(match.phase, 'won', name);
    const replay = newMatch({stage, p1});
    for (const keys of input) step(replay, keys);
    assert.deepEqual(replay, match);
    return {
      name, score: match.score, ticks: match.tick,
      inputSHA256: sha256(Buffer.from(input)),
      finalStateSHA256: sha256(JSON.stringify(match)),
    };
  });
  return {fighter: FIGHTERS[p1].name, cadence, bouts};
}

console.log(JSON.stringify({
  baseline: baseline.version, site: verified.version, files: verified.files,
  added: candidate.games.find(g => g.slug === 'arena-fighter'), retained,
  routes: [route(0, 4), route(2, 6)],
}, null, 2));
