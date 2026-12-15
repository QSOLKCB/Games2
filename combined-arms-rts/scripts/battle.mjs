// SPDX-License-Identifier: Apache-2.0
// Optional packaged Chromium run. Build first, then set GAMES2_ARTIFACT_DIR
// to keep captures with the rest of the qualification evidence.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {serveSite} from '../../scripts/site-server.mjs';
import {controlled} from '../../tests/works-devices.mjs';
import {PERIOD, plan} from '../../tests/works-plan.mjs';
import {install, key, picture, issue, accelerate, advance, verify, playCampaign}
  from '../../tests/cartridges/combined-arms-rts.mjs';
import {createGame, step} from '../src/game.js';
import {game} from './package.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const version = await verifyGame(game);
const artifacts = resolve(process.env.GAMES2_ARTIFACT_DIR ?? 'browser-artifacts/works-battle');
await mkdir(artifacts, {recursive:true});

async function skirmish({page, context, direct}) {
  assert.equal(await install(page, context, direct), version);
  const settings = {mode:'skirmish', style:'column', stock:420, opening:'convoy'};
  for (const [name,value] of Object.entries(settings)) await page.selectOption('#' + name, String(value));
  const s = createGame(0, settings);
  const session = await context.newCDPSession(page);
  await session.send('Performance.enable');
  const heap = [];
  let sampledPeakPlayerUnits = 0;
  async function sample() {
    const {metrics} = await session.send('Performance.getMetrics');
    const used = metrics.find(m => m.name === 'JSHeapUsedSize')?.value;
    assert.ok(Number.isFinite(used) && used > 0);
    heap.push(used);
    const units = Number(await page.locator('html').getAttribute('data-units'));
    sampledPeakPlayerUnits = Math.max(sampledPeakPlayerUnits, units);
  }

  await page.locator('#start').click();
  assert.match(await page.locator('#opponent').textContent(), /Convoy.*skirmish/);
  await verify(page, s, 1);
  await accelerate(page);
  await sample();
  let orders = 0, peakUnits = s.units.length, peakShots = 0;
  while (s.phase === 'playing') {
    assert.ok(s.tick < s.limit, 'skirmish did not settle');
    for (const cmd of plan(s)) {
      await issue(page, s, cmd);
      orders++;
    }
    await verify(page, s);
    for (let i = 0; i < PERIOD && s.phase === 'playing'; i++) {
      step(s);
      peakUnits = Math.max(peakUnits, s.units.length);
      peakShots = Math.max(peakShots, s.shots.length);
    }
    await advance(page, s.tick);
    await verify(page, s);
    await sample();
    if (s.tick === 540) {
      await page.keyboard.press('KeyA');
      await picture(page, artifacts, 'skirmish');
      await page.keyboard.press('Escape');
    }
  }
  await session.detach();
  assert.equal(s.phase, 'won');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null, 'skirmish unlocked a district');
  assert.equal(await page.locator('#advance').isHidden(), true);
  const {steel, forged, delivered, kills, salvaged, spentService} = s.sides[0];
  console.log(JSON.stringify({...settings, stage:1, offline:true, input:'keyboard/mouse', phase:s.phase,
    tick:s.tick, orders, steel, forged, delivered, kills, salvaged, spentService, campaignSave:null,
    nodeSimulation:{peakUnits, peakShots}, chromium:{samplePeriodTicks:PERIOD, sampledPeakPlayerUnits,
      JSHeapUsedSize:{samples:heap.length, first:heap[0], peak:Math.max(...heap), last:heap.at(-1)}}}));
}

const server = await serveSite({directory:join(game.root, 'dist')});
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  console.log(JSON.stringify({chromium:browser.version(), package:version}));
  const options = {browser, direct:server.url, artifacts};
  await controlled(options, skirmish);
  await playCampaign(options, true);
  assert.equal(await verifyGame(game), version);
} finally {
  await browser?.close();
  await server.close();
}
