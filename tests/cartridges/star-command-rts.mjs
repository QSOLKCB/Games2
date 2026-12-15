// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {base, createGame, step} from '../../star-command-rts/src/game.js';
import {MAPS, WIDTH, HEIGHT, col, row} from '../../star-command-rts/src/maps.js';
import {RATE} from '../../star-command-rts/src/rules.js';
import {PERIOD, plan} from '../stellar-plan.mjs';
import {controlled, stellarDevices} from '../stellar-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';

export const key = 'games2.star-command-rts.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'stellar-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'star-command-rts');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct + '#campaign');
  await ready(page);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller.scriptURL), direct + 'service-worker.js');
  const files = manifest.files.filter(f => f.path !== 'service-worker.js');
  const installed = await page.evaluate(list => Promise.all(list.map(async ({path}) => {
    const response = await fetch(path);
    if (!response.ok) throw Error('Offline miss: ' + path);
    const body = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
    return {path, bytes:body.byteLength, sha256:Array.from(hash, x => x.toString(16).padStart(2,'0')).join('')};
  })), files);
  assert.deepEqual(installed, files);
  return manifest.version;
}

export async function clickCell(page, cell, touch = false) {
  const board = page.locator('#board');
  await board.scrollIntoViewIfNeeded();
  const r = await board.boundingBox();
  const x = r.x + (col(cell)+.5)*r.width/WIDTH, y = r.y + (row(cell)+.5)*r.height/HEIGHT;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

export async function verify(page, s, speed = 4) {
  const {bank, delivered, signal, tier, kills} = s.sides[0];
  const expected = {phase:s.phase, tick:s.tick, speed, selected:s.selected.length,
    units:s.units.filter(u => !u.side).length,
    queue:s.buildings.reduce((n,b) => n + (b.side ? 0 : b.queue.length), 0),
    bank, delivered, signal, tier, kills, hp:base(s,0)?.hp ?? 0};
  const actual = await page.evaluate(() => ({...document.documentElement.dataset}));
  for (const [k,v] of Object.entries(expected))
    assert.equal(actual[k], String(v), MAPS[s.stage].name + ' tick ' + s.tick + ' ' + k);
}

export async function accelerate(page, touch = false) {
  for (let i = 0; i < 2; i++) {
    if (touch) await page.locator('#speed').tap();
    else await page.keyboard.press('KeyF');
  }
  assert.equal(await page.locator('html').getAttribute('data-speed'), '4');
}

// At 4×, one simulated tick takes 1000/60 ms. Leave the last tick for
// individual animation frames so the next batch of orders never runs late.
export async function advance(page, goal) {
  const tick = () => page.evaluate(() => Number(document.documentElement.dataset.tick));
  const jump = Math.floor((goal - await tick() - 1) * 1000 / (RATE * 4));
  if (jump > 0) await page.clock.runFor(jump);
  let current = await tick();
  for (let i = 0; i < 6 && current < goal; i++) {
    await page.clock.runFor(16);
    current = await tick();
  }
  assert.equal(current, goal, 'campaign tick');
}

// The planner mutates only the independent Node simulation. Chromium sees
// ordinary player input. Clear selection between orders to end each window
// in the same neutral state as the simulation.
export async function issue(page, s, cmd, touch = false) {
  const press = (selector, shortcut) => touch ? page.locator(selector).tap() :
    shortcut ? page.keyboard.press(shortcut) : page.locator(selector).click();
  if (cmd.kind === 'build') {
    await press('#build-' + cmd.type);
    await clickCell(page, cmd.cell, touch);
  } else if (cmd.kind === 'train') {
    const producer = s.buildings.find(b => !b.side && b.id === cmd.producer);
    assert.ok(producer);
    await clickCell(page, producer.cell, touch);
    assert.equal(await page.locator('html').getAttribute('data-selected'), '1');
    await press('#train-' + cmd.type);
  } else {
    assert.equal(cmd.kind, 'attack');
    await press('#rally', 'KeyA');
    assert.equal(await page.locator('html').getAttribute('data-selected'), String(cmd.ids.length));
    await press('#attack', 'KeyE');
    await clickCell(page, cmd.cell, touch);
  }
  if (!touch || cmd.kind !== 'build') await press('#clear', 'Escape');
}

async function mission(page, stage, artifacts) {
  const s = createGame(stage);
  await page.locator(stage < 2 ? '#start' : '#advance').click();
  await verify(page, s, 1);
  await accelerate(page);
  let count = 0;
  while (s.phase === 'playing') {
    assert.ok(s.tick < 15000, MAPS[stage].name + ' must finish');
    for (const cmd of plan(s)) {
      await issue(page, s, cmd);
      count++;
    }
    await verify(page, s);
    for (let i = 0; i < PERIOD && s.phase === 'playing'; i++) step(s);
    await advance(page, s.tick);
    await verify(page, s);
    if (stage === 0 && s.tick === 300) await picture(page, artifacts, 'orbit');
    if (stage === 3 && s.tick === 900) await picture(page, artifacts, 'rime');
    if (stage === 9 && s.tick === 900) await picture(page, artifacts, 'dawn');
  }
  assert.equal(s.phase, 'won');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), String(stage + 1));
  const f = s.sides[0];
  console.log('Stellar Command offline', stage + 1, s.phase, s.tick, count, f.bank, f.delivered, f.signal, f.tier, f.kills);
}

export async function playCampaign(options) {
  await controlled(options, async ({page, context, direct, artifacts}) => {
    await install(page, context, direct);
    assert.equal(await page.locator('#doctrine').inputValue(), 'tide');
    await picture(page, artifacts, 'briefing');
    for (const stage of MAPS.keys()) {
      if (stage === 1) {
        await page.reload();
        await ready(page);
        assert.equal(await page.locator('#stage-choice').inputValue(), '1');
      }
      await mission(page, stage, artifacts);
    }
    await picture(page, artifacts, 'complete');
    assert.equal(await page.locator('#advance').isHidden(), true);

    const idle = createGame(9);
    await page.locator('#restart').click();
    await verify(page, idle, 1);
    await accelerate(page);
    while (idle.phase === 'playing' && idle.tick < 15000) step(idle);
    assert.equal(idle.phase, 'lost');
    await advance(page, idle.tick);
    await verify(page, idle);
    await page.locator('#start').click();
    await verify(page, createGame(9), 1);
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), '10');
  });
}

export async function play(options) {
  await fromCabinet(options, 'star-command-rts', 'Stellar Command', async page => {
    await page.locator('#home').click();
    await page.locator('#train-ranger').click();
    assert.equal(await page.locator('html').getAttribute('data-queue'), '1');
  });
  await stellarDevices(options);
  await playCampaign(options);
}
