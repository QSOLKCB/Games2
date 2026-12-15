// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {owned, population, keep, createGame, step} from '../../mech-rts/src/game.js';
import {MAPS, X, Y} from '../../mech-rts/src/maps.js';
import {RATE, FRAMES, KITS, MODS} from '../../mech-rts/src/rules.js';
import {PERIOD, plan} from '../citadel-plan.mjs';
import {controlled, citadelDevices} from '../citadel-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';

export const key = 'games2.mech-rts.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'citadel-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'mech-rts');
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
  const x = r.x + (60*X(cell)+30)*r.width/1140, y = r.y + (52*Y(cell)+45)*r.height/630;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

export async function verify(page, s, speed = 4) {
  const team = s.teams[0], units = owned(s,0);
  const expected = {phase:s.phase, tick:s.tick, speed, stage:s.stage, selected:team.ids.length,
    units:units.length, queue:population(s,0)-units.length, glass:team.glass,
    notes:team.notes, rival:s.teams[1].notes, hp:keep(s,0)?.hp ?? 0, beat:s.beat,
    bases:s.bases.filter(b=>b.side===0).length, heat:units.reduce((n,u)=>n+u.heat,0)};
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

// At 4×, one simulated tick takes 1000/40 ms. Leave the last tick for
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
    await press('#'+cmd.type);
    await clickCell(page,cmd.cell,touch);
  } else if(cmd.kind==='train') {
    const workshop = () => page.locator('html').getAttribute('data-workshop');
    if(await workshop()!==String(cmd.id))await press('#factory','KeyW');
    assert.equal(await workshop(),String(cmd.id));
    for(const [i,key] of ['frame','kit','mod'].entries()){
      const table=[FRAMES,KITS,MODS][i];
      const label=table[cmd.design[i]].name;
      const name=()=>page.locator('#'+key).textContent();
      for(let n=0;n<2&&await name()!==label;n++)
        await press('#'+key,['KeyZ','KeyC','KeyN'][i]);
      assert.equal(await name(),label);
    }
    await press('#train','KeyQ');
  } else {
    assert.deepEqual(cmd.ids,owned(s,0).map(u=>u.id));
    await press('#rally','KeyA');
    if(cmd.kind==='vent')await press('#vent','KeyV');
    else {
      assert.equal(cmd.kind,'march');
      await press('#march','KeyM');
      await clickCell(page,cmd.cell,touch);
    }
    await press('#clear','Escape');
  }
}

const activate = (page, id, touch) => touch ? page.locator(id).tap() : page.locator(id).click();
const progress = page => page.evaluate(k => localStorage.getItem(k), key);

async function mission(page, stage, artifacts, touch) {
  const s = createGame(stage);
  await activate(page, stage === 0 || (!touch && stage === 1) ? '#start' : '#advance', touch);
  await verify(page, s, 1);
  await accelerate(page, touch);
  let count = 0;
  while (s.phase === 'playing') {
    assert.ok(s.tick < s.limit, MAPS[stage].name + ' must finish');
    for (const cmd of plan(s)) {
      await issue(page, s, cmd, touch);
      count++;
    }
    await verify(page, s);
    for (let i = 0; i < PERIOD && s.phase === 'playing'; i++) step(s);
    await advance(page, s.tick);
    await verify(page, s);
    if (!touch && stage === 0 && s.tick === 300) await picture(page, artifacts, 'anvil');
    if (!touch && stage === 3 && s.tick === 510) await picture(page, artifacts, 'gate');
    if (stage === 9 && s.tick === 900) {
      await activate(page, '#rally', touch);
      await picture(page, artifacts, touch ? 'touch-peal' : 'peal');
      await activate(page, '#clear', touch);
    }
  }
  assert.equal(s.phase, 'won');
  assert.equal(await progress(page), String(stage + 1));
  const {notes,glass,spent,kills} = s.teams[0];
  console.log(JSON.stringify({game:'Iron Citadel',offline:true,input:touch?'touch':'keyboard/mouse',
    stage:stage+1,phase:s.phase,tick:s.tick,orders:count,notes,glass,spent,kills,rival:s.teams[1].notes}));
}

// The second pass is opt-in. Count trusted pointer and keyboard events in
// the offline document to catch accidental desktop input on the touch path.
export async function playCampaign(options, touch = false) {
  await controlled(options, async ({page, context, direct, artifacts}) => {
    const version = await install(page, context, direct);
    assert.equal(await page.locator('#mode').inputValue(), 'campaign');
    await picture(page, artifacts, touch ? 'touch-briefing' : 'briefing');
    const audit = touch && await page.evaluateHandle(() => {
      const events = {touch:0, other:0, keyboard:0};
      addEventListener('pointerdown', e => {
        if (e.isTrusted && e.pointerType === 'touch') events.touch++;
        else events.other++;
      }, true);
      addEventListener('keydown', () => events.keyboard++, true);
      return events;
    });
    for (const stage of MAPS.keys()) {
      if (!touch && stage === 1) {
        await page.reload();
        await ready(page);
        assert.equal(await page.locator('#stage-choice').inputValue(), '1');
      }
      await mission(page, stage, artifacts, touch);
    }
    await picture(page, artifacts, touch ? 'touch-complete' : 'complete');
    assert.equal(await page.locator('#advance').isHidden(), true);

    const idle = createGame(9);
    await activate(page, '#restart', touch);
    await verify(page, idle, 1);
    await accelerate(page, touch);
    while (idle.phase === 'playing' && idle.tick < idle.limit) step(idle);
    assert.equal(idle.phase, 'lost');
    await advance(page, idle.tick);
    await verify(page, idle);
    await activate(page, '#start', touch);
    await verify(page, createGame(9), 1);
    assert.equal(await progress(page), '10');
    const events = touch ? await audit.jsonValue() : undefined;
    if (touch) {
      await audit.dispose();
      assert.ok(events.touch > 0 && !events.other && !events.keyboard);
    }
    console.log(JSON.stringify({version, viewport:page.viewportSize(), events, offlineWins:MAPS.length,
      idleLossAt:idle.tick, restarted:true}));
  }, touch ? {hasTouch:true, isMobile:true, viewport:{width:390, height:844}} : {});
}

export async function play(options) {
  await fromCabinet(options, 'mech-rts', 'Iron Citadel', async page => {
    await page.locator('#train').click();
    assert.equal(await page.locator('html').getAttribute('data-queue'), '1');
  });
  await citadelDevices(options);
  await playCampaign(options);
}
