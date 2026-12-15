// SPDX-License-Identifier: Apache-2.0
// Optional packaged Chromium run. Build first and set GAMES2_ARTIFACT_DIR
// to keep screenshots alongside the other qualification evidence.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {serveSite} from '../../scripts/site-server.mjs';
import {controlled} from '../../tests/stellar-devices.mjs';
import {PERIOD, plan} from '../../tests/stellar-plan.mjs';
import {install, key, picture, issue, accelerate, advance, verify} from '../../tests/cartridges/star-command-rts.mjs';
import {createGame, step} from '../src/game.js';
import {MAPS} from '../src/maps.js';
import {game} from './package.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const campaignSave = page => page.evaluate(k => localStorage.getItem(k), key);
const version = await verifyGame(game);
const artifacts = resolve(process.env.GAMES2_ARTIFACT_DIR ?? 'browser-artifacts/stellar-battle');
await mkdir(artifacts, {recursive:true});

async function fight(page, s, touch, sample) {
  await verify(page, s, 1);
  await accelerate(page, touch);
  let orders = 0, peakLiveUnits = s.units.length;
  if (sample) await sample();
  while (s.phase === 'playing') {
    assert.ok(s.tick < 15000, 'battle did not settle');
    for (const cmd of plan(s)) {
      await issue(page, s, cmd, touch);
      orders++;
    }
    await verify(page, s);
    for (let i = 0; i < PERIOD && s.phase === 'playing'; i++) {
      step(s);
      peakLiveUnits = Math.max(peakLiveUnits, s.units.length);
    }
    await advance(page, s.tick);
    await verify(page, s);
    if (sample) await sample();
    if (touch && s.stage === 9 && s.tick === 900) {
      await page.locator('#rally').tap();
      await picture(page, artifacts, 'touch-battle');
      await page.locator('#clear').tap();
    }
    if (!touch && s.tick === 1200) {
      await page.keyboard.press('KeyA');
      await picture(page, artifacts, 'skirmish');
      await page.keyboard.press('Escape');
    }
  }
  assert.equal(s.phase, 'won');
  const {bank, delivered, kills, tier, signal} = s.sides[0];
  console.log(JSON.stringify({mode:s.mode, stage:s.stage + 1, input:touch ? 'touch' : 'keyboard/mouse',
    phase:s.phase, ticks:s.tick, orders, bank, delivered, kills, tier, signal, simulationPeakLiveUnits:peakLiveUnits}));
}

async function lumen({page, context, direct}) {
  assert.equal(await install(page, context, direct), version);
  // Configure the native select once. From Deploy through the final result,
  // every order, speed change and mission transition uses touchscreen input.
  await page.selectOption('#doctrine', 'lumen');
  const audit = await page.evaluateHandle(() => {
    const events = {touch:0, otherPointers:0, keys:0};
    addEventListener('pointerdown', e => {
      if (e.isTrusted && e.pointerType === 'touch') events.touch++;
      else events.otherPointers++;
    }, true);
    addEventListener('keydown', () => events.keys++, true);
    return events;
  });
  for (const stage of MAPS.keys()) {
    await page.locator(stage ? '#advance' : '#start').tap();
    assert.match(await page.locator('#doctrine-name').textContent(), /Lumen Pact/);
    await fight(page, createGame(stage, {doctrine:'lumen'}), true);
    assert.equal(await campaignSave(page), String(stage + 1));
  }
  assert.equal(await page.locator('#advance').isHidden(), true);
  const events = await audit.jsonValue();
  await audit.dispose();
  assert.ok(events.touch > 0 && !events.otherPointers && !events.keys);
  console.log(JSON.stringify({doctrine:'lumen', setup:'selectOption', viewport:page.viewportSize(),
    offlineWins:MAPS.length, gameplayEvents:events}));
}

async function skirmish({page, context, direct}) {
  assert.equal(await install(page, context, direct), version);
  const settings = {mode:'skirmish', foes:3, level:'ace', stock:520};
  for (const [name,value] of Object.entries(settings)) await page.selectOption('#' + name, String(value));
  const session = await context.newCDPSession(page);
  await session.send('Performance.enable');
  const heap = [];
  let peakPlayerUnits = 0;
  async function sample() {
    const {metrics} = await session.send('Performance.getMetrics');
    const bytes = metrics.find(m => m.name === 'JSHeapUsedSize')?.value;
    assert.ok(Number.isFinite(bytes) && bytes > 0);
    heap.push(bytes);
    peakPlayerUnits = Math.max(peakPlayerUnits, Number(await page.locator('html').getAttribute('data-units')));
  }
  await page.locator('#start').click();
  assert.equal(await page.locator('#scores span').count(), 4);
  assert.match(await page.locator('#doctrine-name').textContent(), /Tide Union.*ace AI/);
  await fight(page, createGame(0, settings), false, sample);
  await session.detach();
  assert.equal(await campaignSave(page), null, 'skirmish unlocked a campaign stage');
  console.log(JSON.stringify({...settings, campaignSave:null, periodTicks:PERIOD, sampledPeakPlayerUnits:peakPlayerUnits,
    JSHeapUsedSize:{samples:heap.length, first:heap[0], peak:Math.max(...heap), last:heap.at(-1)}}));
}

const server = await serveSite({directory:join(game.root, 'dist')});
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args:['--no-sandbox','--enable-unsafe-swiftshader']});
  console.log(JSON.stringify({chromium:browser.version(), package:version}));
  const options = {browser, direct:server.url, artifacts};
  await controlled(options, lumen, {hasTouch:true, isMobile:true, viewport:{width:390,height:844}});
  await controlled(options, skirmish);
} finally {
  await browser?.close();
  await server.close();
}
