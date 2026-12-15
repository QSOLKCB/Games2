// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {newRun, order, step, liveMask} from '../../squadcommand/src/mission.js';
import {MISSIONS, HZ, UNIT, COLS, ROWS} from '../../squadcommand/src/charts.js';
import {SAVE_KEY, newLog, recordReturn, refit} from '../../squadcommand/src/crew.js';
import {commander, nextRefit} from '../section-driver.mjs';
import {fromCabinet} from '../play-cartridge.mjs';

const cleared = 'games2.squadcommand.cleared.v1';
const click = (page, id) => page.locator('#' + id).click();
const read = page => page.evaluate(() => sectionNine.inspect());
const ready = page => page.locator('html[data-ready="true"]').waitFor();
const installed = page => page.locator('#offline[data-state="ready"]').waitFor();
const picture = (page, dir, name) => page.screenshot({path: join(dir, 'section-' + name + '.jpg'), quality: 91, fullPage: true});

export async function controlled(options, run, settings = {}) {
  const {browser, url, artifacts} = options;
  const direct = options.direct ?? new URL('squadcommand/', url).href;
  const context = await browser.newContext({viewport: {width: 1320, height: 850}, reducedMotion: 'reduce', ...settings});
  const page = await context.newPage(), errors = [], outside = [];
  page.on('pageerror', e => errors.push(e.message));
  context.on('request', r => {
    if (new URL(r.url()).origin !== new URL(direct).origin) outside.push(r.url());
  });
  try {
    const now = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time: now});
    await page.clock.pauseAt(new Date(+now + 2000));
    await run({page, context, direct, artifacts});
    assert.deepEqual(errors, []);
    assert.deepEqual(outside, []);
  } finally { await context.close(); }
}

async function point(page, x, y) {
  const box = await page.locator('#field').boundingBox();
  return [box.x + box.width * x / COLS, box.y + box.height * y / ROWS];
}

async function target(page, p, button = 'left') {
  await page.mouse.click(...await point(page, p.x / UNIT, p.y / UNIT), {button});
}

async function runUntil(page, tick) {
  // Stay a partial frame short, then approach on individual RAF boundaries.
  // No game internals, seeds or clocks are set through the game.
  let here = await page.evaluate(() => sectionNine.inspect().tick);
  for (let attempt = 0; here < tick && attempt < 9; attempt++) {
    await page.clock.runFor(Math.max(15, Math.floor((tick - here) * 1000 / HZ) - 24));
    here = await page.evaluate(() => sectionNine.inspect().tick);
  }
  assert.equal(here, tick, 'browser must stop at tick ' + tick);
}

async function send(page, s, cmd) {
  const accept = input => assert.ok(order(s, input), JSON.stringify(input));
  if (cmd.kind === 'select') {
    if (cmd.mask === 15) await page.keyboard.press('KeyQ');
    else {
      let mask = 0;
      for (let bit = 0; bit < 4; bit++) if ((1 << bit) & cmd.mask) {
        await page.keyboard.press((mask ? 'Shift+' : '') + 'Digit' + (bit + 1));
        mask |= 1 << bit;
        if (mask !== cmd.mask) accept({kind: 'select', mask});
      }
    }
  } else if (cmd.kind === 'move') {
    await page.mouse.click(...await point(page, cmd.x + 0.5, cmd.y + 0.5), {button: 'right'});
  } else if (cmd.kind === 'focus') {
    await target(page, s.rogues.find(e => e.id === cmd.id));
    const actual = await read(page);
    assert.ok(actual.bots.some(b => b.target === cmd.id), 'focus ' + cmd.id + ' at ' + s.tick);
  } else if (cmd.kind === 'form') {
    while ((s.formation + 1) % 3 !== cmd.slot) {
      await page.keyboard.press('KeyF');
      accept({kind: 'form', slot: (s.formation + 1) % 3});
    }
    await page.keyboard.press('KeyF');
  } else if (cmd.kind === 'tow' && s.stage === 4) await click(page, 'tow');
  else await page.keyboard.press(({patch: 'KeyC', boost: 'KeyB', tow: 'KeyT'})[cmd.kind]);
  accept(cmd);
}

function compare(s, observed) {
  for (const key of Object.keys(s))
    assert.deepEqual(observed[key], s[key], 'mission ' + (s.stage + 1) + ' / tick ' + s.tick + ' / ' + key);
}

async function offline(page, context, direct) {
  const files = await page.evaluate(async () => (await (await fetch('manifest.json')).json()).files);
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct + '#campaign');
  await ready(page);
  await installed(page);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller.scriptURL), direct + 'service-worker.js');
  const assets = files.filter(row => row.path !== 'service-worker.js');
  assert.deepEqual(await page.evaluate(async rows => {
    const entries = [];
    for (const row of rows) {
      const data = await (await fetch(row.path)).arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
      entries.push({path: row.path, bytes: data.byteLength, sha256: [...digest].map(b => b.toString(16).padStart(2, '0')).join('')});
    }
    return entries;
  }, assets), assets);
}

// Fresh installation, then ten missions offline, via DOM, keyboard and mouse.
// Compare every authoritative field against a separate Node simulation.
export async function playCampaign(options) {
  await controlled(options, async ({page, context, direct, artifacts}) => {
    await page.goto(direct);
    await ready(page);
    await installed(page);
    await offline(page, context, direct);
    await picture(page, artifacts, 'briefing');
    await click(page, 'start');
    let log = newLog();
    for (const stage of MISSIONS.keys()) {
      const s = newRun(stage, log), act = commander();
      compare(s, await read(page));
      if (stage === 4) {
        // On an earned skiff mission the extra escort order needs its own row.
        const original = page.viewportSize();
        const sizes = [[320, 568], [375, 568], [390, 844], [568, 320],
          [320, 480], [540, 541], [768, 580], [768, 691]];
        for (const [width, height] of sizes) {
          await page.setViewportSize({width, height});
          const bounds = await page.locator('#tow').evaluate(el => {
            const box = el.getBoundingClientRect();
            return [box.width > 0 && box.height > 0, box.top >= 0 && box.bottom <= innerHeight,
              el.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 3))];
          });
          assert.deepEqual(bounds, [true, true, true], 'escort order at ' + width + '×' + height);
        }
        // Reproduce the hosted runner's wide fallback even when the first
        // choice desktop font is installed. Keep all native checks above.
        await page.setViewportSize({width: 375, height: 568});
        const fallback = await page.addStyleTag({content: ':root { font-family: "DejaVu Sans", monospace; }'});
        const missed = await page.evaluate(() => {
          const issues = [];
          for (const el of document.querySelectorAll('#crew button, .commands button, #pause, #restart, #rate')) {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 3);
            if (!r.width || !r.height || r.left < 0 || r.top < 0 || r.right > innerWidth ||
                r.bottom > innerHeight || !el.contains(hit)) issues.push([el.id, r.right, r.bottom]);
          }
          return issues;
        });
        assert.deepEqual(missed, [], 'every order reachable with wider fallback at 375×568');
        // Let the first animation frame paint Snowcap Tow after advancing.
        // The simulation must still be at the start of the mission.
        await page.clock.runFor(16);
        compare(s, await read(page));
        await picture(page, artifacts, 'skiff-compact');
        await fallback.evaluate(el => el.remove());
        await page.setViewportSize(original);
      }
      let captured = false, last = 0;
      while (s.phase === 'playing') {
        if (s.tick % HZ === 0) {
          const commands = act(s);
          const capture = !captured && ((stage === 0 && s.tick === 120) ||
            (stage === 4 && s.ferry?.active && s.tick > 350) ||
            (stage === 8 && s.leg === 1 && s.progress > 45) ||
            (stage === 9 && s.relay?.active && s.progress > 400));
          if (commands.length || capture) {
            await runUntil(page, s.tick);
            last = s.tick;
            compare(s, await read(page));
            if (capture) {
              captured = true;
              await picture(page, artifacts, 'mission-' + (stage + 1));
            }
            for (const cmd of commands) await send(page, s, cmd);
            compare(s, await read(page));
          }
        }
        step(s);
      }
      assert.equal(s.phase, 'won', MISSIONS[stage].name);
      assert.ok(last < s.tick);
      if ([0, 4, 8, 9].includes(stage)) assert.ok(captured);
      await runUntil(page, s.tick);
      compare(s, await read(page));
      log = recordReturn(log, stage, liveMask(s), s.cargo, s.tick);
      assert.deepEqual((await read(page)).career, log);
      assert.equal(await page.evaluate(k => localStorage.getItem(k), cleared), String(stage + 1));
      console.log('Section Nine offline', stage + 1, s.tick, s.phase, s.orders, s.disabled, s.used, liveMask(s));
      if (stage === 9) {
        await picture(page, artifacts, 'return');
        await click(page, 'restart');
        compare(newRun(9, log), await read(page));
        break;
      }
      await click(page, 'refit');
      while (true) {
        const id = nextRefit(log);
        const next = refit(log, id);
        if (!next) break;
        await click(page, 'refit-' + id);
        log = next;
      }
      if (stage === 4) {
        assert.equal(await page.locator('#stores').textContent(), '1 part available');
        await picture(page, artifacts, 'workshop');
      }
      await page.locator('#yard form button').click();
      assert.deepEqual(JSON.parse(await page.evaluate(k => localStorage.getItem(k), SAVE_KEY)), log);
      if (stage === 4) {
        await page.reload();
        await ready(page);
        await installed(page);
        assert.equal((await read(page)).stage, 5);
        assert.deepEqual((await read(page)).career, log);
        await click(page, 'start');
      } else await click(page, 'advance');
    }
  });
}

export async function playDirect(options) {
  await controlled(options, async ({page, direct, artifacts}) => {
    await page.goto(direct);
    await ready(page);
    await installed(page);
    await click(page, 'start');
    const initial = await read(page);
    await page.evaluate(() => { sectionNine.inspect().bots[0].hp = 0; });
    assert.deepEqual(await read(page), initial);
    const dragFrom = await point(page, 0.8, 5.8), dragTo = await point(page, 2.8, 7.8);
    await page.mouse.move(...dragFrom);
    await page.mouse.down();
    await page.mouse.move(...dragTo);
    await page.mouse.up();
    assert.equal((await read(page)).mask, 3);
    await page.keyboard.press('Shift+Digit2');
    assert.equal((await read(page)).mask, 1);
    await page.mouse.click(...await point(page, 2.5, 2.5));
    await click(page, 'crew-1');
    await page.mouse.click(...await point(page, 3.5, 9.5), {button: 'right'});
    await click(page, 'crew-2');
    await target(page, initial.rogues[0]);
    const issued = await read(page);
    assert.equal(issued.bots[2].target, initial.rogues[0].id);
    await runUntil(page, 24);
    const moved = await read(page);
    assert.ok(moved.bots[0].y < initial.bots[0].y);
    assert.ok(moved.bots[1].x > initial.bots[1].x);
    assert.ok(moved.bots[2].x > initial.bots[2].x || moved.bots[2].y < initial.bots[2].y);
    assert.equal(moved.bots[3].x, initial.bots[3].x);
    assert.equal(moved.bots[3].y, initial.bots[3].y);

    await page.keyboard.down('ArrowRight');
    await page.mouse.move(...dragFrom);
    await page.mouse.down();
    await page.mouse.move(...dragTo);
    assert.equal((await read(page)).dragging, true);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.mouse.up();
    const paused = await read(page);
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.dragging, false);
    assert.equal(paused.cursor, null);
    assert.equal(paused.mask, 4);
    await page.clock.runFor(1550);
    assert.deepEqual(await read(page), paused);
    await page.keyboard.press('KeyP');
    await page.clock.runFor(500);
    assert.equal((await read(page)).cursor, null);
    await page.keyboard.up('ArrowRight');
    await click(page, 'guide');
    assert.ok(await page.locator('#manual').isVisible());
    assert.equal((await read(page)).phase, 'paused');
    await page.keyboard.press('Escape');
    await page.locator('#manual').waitFor({state: 'hidden'});
    await click(page, 'restart');
    assert.deepEqual(await read(page), initial);

    await page.keyboard.press('Digit1');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('KeyM');
    assert.deepEqual((await read(page)).cursor, {x: 2, y: 4});
    await page.keyboard.press('KeyV');
    await page.clock.runFor(1000);
    const half = await read(page);
    assert.ok(half.slow && half.tick >= 14 && half.tick <= 15);
    assert.ok(half.bots[0].y < initial.bots[0].y);
    await click(page, 'rate');
    await page.keyboard.press('KeyR');
    await runUntil(page, initial.limit);
    const lost = await read(page);
    assert.equal(lost.phase, 'lost');
    assert.equal(lost.reason, 'Tide reached the launch');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), cleared), null);
    await picture(page, artifacts, 'tide');
    await click(page, 'report-action');
    assert.deepEqual(await read(page), initial);
    console.log('Mouse group, independent crew, focus, cancellation, pause, help, key cursor, half speed, timeout, no credit and retry passed');
  }, {reducedMotion: 'no-preference'});
}

async function touch({page, context, direct, artifacts}) {
  await page.goto(direct);
  await ready(page);
  await installed(page);
  await page.locator('#start').tap();
  const cdp = await context.newCDPSession(page);
  const sendTouch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
  async function finger(id, col, row) {
    const [x, y] = await point(page, col, row);
    return {x, y, id};
  }
  await sendTouch('touchStart', [await finger(1, 4, 4)]);
  await sendTouch('touchMove', [await finger(1, 7, 6)]);
  await page.clock.runFor(200);
  assert.ok((await read(page)).dragging);
  await picture(page, artifacts, 'lens');
  await sendTouch('touchCancel');
  await page.clock.runFor(200);
  const cancelled = await read(page);
  assert.equal(cancelled.dragging, false);
  assert.equal(cancelled.orders, 0);
  await page.locator('#crew-0').tap();
  await page.locator('#multi').tap();
  await page.locator('#crew-2').tap();
  assert.equal((await read(page)).mask, 5);
  await sendTouch('touchStart', [await finger(2, 4, 4)]);
  await sendTouch('touchMove', [await finger(2, 16.5, 2.5)]);
  await sendTouch('touchEnd');
  await page.clock.runFor(1200);
  const moved = await read(page);
  assert.deepEqual(moved.bots.map(b => b.path.length > 0), [true, false, true, false]);
  await page.locator('#pause').tap();
  const paused = await read(page);
  assert.equal(paused.phase, 'paused');
  assert.equal(paused.multi, false);
  await page.clock.runFor(500);
  assert.deepEqual(await read(page), paused);
  await page.locator('#restart').tap();
  await picture(page, artifacts, 'phone');
  for (const [width, height] of [[320,568], [390,844], [568,320], [640,360], [844,390], [896,414]]) {
    await page.setViewportSize({width, height});
    await page.evaluate(() => scrollTo(0, 0));
    const clipped = await page.evaluate(() => {
      const problems = [];
      for (const el of document.querySelectorAll('#crew button, .buttons button, #field, #pause, #restart, #rate')) {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!r.height || r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight ||
            !el.contains(hit)) problems.push([el.id, r.bottom, hit?.id]);
      }
      if (document.documentElement.scrollWidth > innerWidth) problems.push('overflow');
      return problems;
    });
    assert.deepEqual(clipped, [], width + '×' + height + ' ' + JSON.stringify(clipped));
    await page.locator('#crew-1').tap();
    assert.equal((await read(page)).mask, 2);
    await page.touchscreen.tap(...await point(page, 8.5, 5.5));
    await page.clock.runFor(500);
    assert.ok((await read(page)).bots[1].path.length);
    await page.locator('#restart').tap();
  }
  console.log('Touch cancellation, fine aiming, two-member selection, pause, restart and six viewport geometries passed');
}

async function pads({page, direct}) {
  await page.addInitScript(() => {
    window.pad = {index: 0, id: 'Test pad', mapping: 'standard', connected: true, axes: [1, 0],
      buttons: Array.from({length: 17}, () => ({pressed: false, value: 0}))};
    Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]});
  });
  await page.goto(direct);
  await ready(page);
  await click(page, 'start');
  await page.clock.runFor(200);
  assert.equal((await read(page)).cursor, null);
  async function press(i) {
    await page.evaluate(i => { pad.buttons[i].pressed = true; }, i);
    await page.clock.runFor(50);
    await page.evaluate(i => { pad.buttons[i].pressed = false; }, i);
    await page.clock.runFor(50);
  }
  await page.evaluate(() => { pad.axes[0] = 0; });
  await page.clock.runFor(48);
  await press(5);
  assert.equal((await read(page)).mask, 1);
  await press(12);
  await press(12);
  assert.deepEqual((await read(page)).cursor, {x: 2, y: 4});
  await press(7);
  await press(2);
  await press(6);
  let current = await read(page);
  assert.ok(current.bots[0].path.length && current.bots[0].boost);
  assert.ok(!current.bots[1].path.length && !current.bots[1].boost);
  assert.equal(current.formation, 1);
  await page.evaluate(() => { pad.buttons[9].pressed = true; });
  await page.clock.runFor(96);
  const parked = await read(page);
  assert.equal(parked.phase, 'paused');
  await page.clock.runFor(600);
  assert.deepEqual(await read(page), parked);
  await click(page, 'pause');
  await page.clock.runFor(240);
  assert.equal((await read(page)).phase, 'playing');
  await page.evaluate(() => { pad.buttons[9].pressed = false; });
  await page.clock.runFor(64);
  await page.evaluate(() => { pad.axes[0] = 0.91; });
  await page.clock.runFor(470);
  current = await read(page);
  assert.ok(current.cursor.x > 3);
  await page.evaluate(() => { pad.connected = false; });
  await page.clock.runFor(48);
  assert.equal((await read(page)).phase, 'paused');
  assert.equal((await read(page)).cursor, null);
  console.log('Emulated standard controller, neutral gate, bumpers, selection, axis repeat, command, held pause and disconnect passed');
}

async function unavailable({page, direct}) {
  await page.addInitScript(() => {
    Storage.prototype.getItem = Storage.prototype.setItem = () => { throw Error('storage unavailable'); };
  });
  await page.goto(direct);
  await ready(page);
  assert.equal((await read(page)).save, 'session');
  await click(page, 'start');
  await target(page, (await read(page)).posts[0], 'right');
  await runUntil(page, 450);
  const rescue = await read(page);
  assert.equal(rescue.chicks.length, 1);
  await target(page, rescue.posts[0], 'right');
  await page.clock.runFor(22000);
  assert.equal((await read(page)).phase, 'won');
  assert.match(await page.locator('#progress').textContent(), /1\/10 cleared.*session only/);
  await click(page, 'advance');
  assert.equal((await read(page)).stage, 1);
  assert.ok((await read(page)).career.sorties[0].intact);
  console.log('Unavailable storage, first mission win and session advance passed');
}

async function invalid({page, direct}) {
  await page.addInitScript(({cleared, key}) => {
    localStorage.setItem(key, '{"version":9}');
    localStorage.setItem(cleared, '99');
  }, {cleared, key: SAVE_KEY});
  await page.goto(direct + '#campaign');
  await ready(page);
  assert.equal((await read(page)).stage, 0);
  assert.equal((await read(page)).save, 'invalid');
  assert.deepEqual((await read(page)).career, newLog());
  assert.equal(await page.locator('#stage-choice option:disabled').count(), 9);
  await click(page, 'start');
  await page.clock.runFor(500);
  assert.equal((await read(page)).phase, 'playing');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), SAVE_KEY), '{"version":9}');
  console.log('Invalid crew data and out-of-range progress safely ignored');
}

async function audio({page, direct}) {
  await page.addInitScript(() => {
    window.played = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      played.push([this.buffer.length, this.buffer.numberOfChannels, this.buffer.getChannelData(0).some(Boolean)]);
      return start.apply(this, args);
    };
  });
  await page.goto(direct);
  await ready(page);
  await click(page, 'sound');
  await page.locator('#sound[aria-pressed="true"]').waitFor();
  await click(page, 'start');
  await page.keyboard.press('KeyB');
  await page.clock.runFor(300);
  assert.ok((await read(page)).music);
  const sources = await page.evaluate(() => played);
  assert.ok(sources.length >= 3 && sources.every(r => r[1] === 2 && r[2]));
  assert.ok(sources.some(row => row[0] === 364800));
  await click(page, 'pause');
  assert.ok(!(await read(page)).music);
  await click(page, 'restart');
  assert.ok((await read(page)).music);
  await click(page, 'sound');
  assert.ok(!(await read(page)).audio);
  assert.ok(!(await read(page)).music);
  console.log('Stereo playback, cue, pause, restart and mute passed');
}

export async function playDevices(options) {
  await controlled(options, touch, {viewport: {width: 390, height: 844}, hasTouch: true});
  for (const run of [pads, audio, invalid, unavailable]) await controlled(options, run);
}

export async function play(options) {
  await fromCabinet(options, 'squadcommand', 'Section Nine', async page => {
    const s = await read(page);
    assert.equal(s.stage, 0);
    await target(page, s.rogues[0]);
    await page.waitForFunction(() => sectionNine.inspect().disabled > 0);
    const field = await read(page);
    assert.ok(field.bots.some(bot => bot.damage > 0));
    assert.ok(field.bots.every((bot, i) => bot.x !== s.bots[i].x || bot.y !== s.bots[i].y));
    assert.equal(field.phase, 'playing');
  });
  await playDirect(options);
  await playDevices(options);
  await playCampaign(options);
}
