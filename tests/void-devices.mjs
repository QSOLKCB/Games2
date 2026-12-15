// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';

const read = page => page.evaluate(() => voidCircuit.inspect());
const fired = s => s.shots.some(shot => !shot.hostile);
async function open(page, direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"]').waitFor();
  await page.locator('#offline[data-state="ready"]').waitFor();
}

async function flight({page, direct}) {
  await open(page, direct);
  await page.keyboard.press('Enter');
  const initial = await read(page);
  assert.equal(initial.phase, 'playing');
  await page.keyboard.down('KeyD');
  await page.keyboard.down('Space');
  await page.keyboard.press('Shift');
  await page.clock.runFor(135);
  const moving = await read(page);
  assert.ok(moving.player.x > initial.player.x && moving.player.vx > 0);
  assert.ok(fired(moving) && moving.player.guard > 0);
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyD');
  await page.clock.runFor(80);
  const coast = await read(page);
  assert.ok(coast.player.x > moving.player.x && !coast.player.thrust);
  await page.keyboard.down('KeyC');
  await page.clock.runFor(135);
  assert.ok(Math.abs((await read(page)).player.vx) < coast.player.vx);
  await page.keyboard.up('KeyC');

  await page.keyboard.press('KeyR');
  assert.equal((await read(page)).tick, 0);
  const r = await page.locator('#field').boundingBox();
  await page.mouse.move(r.x + 0.8 * r.width, r.y + 0.5 * r.height);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * initial.player.x / (16 * 960), r.y + 0.9 * r.height);
  await page.clock.runFor(80);
  assert.ok((await read(page)).shots.some(b => !b.hostile && b.vy > 0 && Math.abs(b.vx) <= 2));
  await page.keyboard.down('ArrowUp');
  await page.keyboard.press('KeyX');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const parked = await read(page);
  assert.equal(parked.phase, 'paused');
  await page.clock.runFor(500);
  assert.deepEqual(await read(page), parked);
  await page.keyboard.press('KeyP');
  await page.clock.runFor(500);
  const resumed = await read(page);
  assert.equal(resumed.phase, 'playing');
  assert.equal(resumed.player.y, initial.player.y);
  assert.ok(!resumed.player.guard && !resumed.player.thrust && !resumed.player.reload);
  assert.equal(resumed.shots.filter(b => !b.hostile).length, 1, 'only the original bank shot remains');
  await page.mouse.up();
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('Escape');
  assert.equal((await read(page)).phase, 'paused');
  await page.locator('#restart').focus();
  await page.keyboard.press('Space');
  assert.equal((await read(page)).tick, 0);
  await page.clock.runFor(80);
  assert.ok(!fired(await read(page)), 'native restart activation leaked into play');
  await page.locator('#help').click();
  await page.locator('#guide[open]').waitFor();
  const guide = await read(page);
  assert.equal(guide.phase, 'paused');
  await page.keyboard.press('KeyR');
  await page.keyboard.press('KeyP');
  await page.clock.runFor(100);
  assert.deepEqual(await read(page), guide, 'game input behind the guide');
  await page.keyboard.press('Escape');
  await page.locator('#guide').waitFor({state: 'hidden'});
  assert.equal((await read(page)).phase, 'paused');
}

async function touch({page, context, direct, artifacts}) {
  await open(page, direct);
  await page.locator('#start').tap();
  const cdp = await context.newCDPSession(page);
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
  const point = async (id, selector, x = 0.5, y = 0.5) => {
    const r = await page.locator(selector).boundingBox();
    return {id, x: r.x + x * r.width, y: r.y + y * r.height};
  };
  // Cancel a tap that began and ended between simulation ticks.
  await send('touchStart', await point(1, '#guard'));
  await send('touchCancel');
  await page.clock.runFor(80);
  assert.equal((await read(page)).player.guard, 0);

  const start = await read(page);
  const fire = await point(2, '#fire'), guard = await point(3, '#guard');
  await send('touchStart', await point(1, '#stick'), fire, guard);
  await send('touchMove', await point(1, '#stick', 0.89, 0.5), fire, guard);
  await page.clock.runFor(135);
  const moved = await read(page);
  assert.ok(moved.player.x > start.player.x && moved.player.thrust);
  assert.ok(moved.player.guard > 0 && fired(moved));
  await page.screenshot({path: join(artifacts, 'void-touch.jpg'), quality: 92});
  await send('touchCancel');
  assert.equal(await page.locator('[data-held="true"]').count(), 0);
  await send('touchStart', await point(1, '#brake'));
  await page.clock.runFor(150);
  const stopped = await read(page);
  assert.ok(!stopped.player.thrust && Math.abs(stopped.player.vx) < moved.player.vx);
  await send('touchEnd');
  await page.locator('#restart').tap();
  await send('touchStart', await point(1, '#field', 0.9, 0.7));
  await send('touchMove', await point(1, '#field', 0.9, 0.1));
  await page.clock.runFor(80);
  assert.ok((await read(page)).shots.some(b => !b.hostile && b.vx > 0 && b.vy < 0));
  await send('touchEnd');
  await page.locator('#pause').tap();
  assert.equal((await read(page)).phase, 'paused');
  await page.locator('#restart').tap();

  await checkSizes(page, 0);
  // Layout fixture only. The final arena displays all four objectives at once.
  await page.evaluate(() => localStorage.setItem('games2.space-arena.cleared.v1', '9'));
  await page.reload();
  await page.locator('html[data-ready="true"]').waitFor();
  await page.locator('#stage-choice').selectOption('9');
  await page.locator('#start').tap();
  await checkSizes(page, 9);
}

const sizes = [[320,480], [320,568], [375,568], [390,844], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,768]];

async function checkSizes(page, stage) {
  assert.equal((await read(page)).stage, stage);
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    const issues = await page.evaluate(() => {
      scrollTo(0, 0);
      const missed = [];
      const selectors = ['#field','#stick','#fire','#guard','#brake','#pause','#restart','.hud','#orders'];
      for (const selector of selectors) {
        const el = document.querySelector(selector);
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!r.height || !r.width || r.left < 0 || r.top < 0 || r.right > innerWidth ||
          r.bottom > innerHeight || !el.contains(hit)) missed.push([selector, r.right, r.bottom, hit?.id]);
      }
      if (document.documentElement.scrollWidth > innerWidth) missed.push('overflow');
      return missed;
    });
    assert.deepEqual(issues, [], 'controls and HUD in arena ' + (stage + 1) + ' at ' + width + '×' + height);
    await page.locator('#fire').tap();
    await page.clock.runFor(80);
    assert.ok(fired(await read(page)), 'short tap lost at ' + width + '×' + height);
    await page.locator('#restart').tap();
  }
}

async function controller({page, direct}) {
  await page.addInitScript(() => {
    window.pad = {index: 0, id: 'Void test', mapping: 'standard', connected: true, axes: [1,0,0,0],
      buttons: Array.from({length: 17}, () => ({pressed: false}))};
    Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]});
  });
  await open(page, direct);
  const hold = async (buttons = [], axes = [0,0,0,0], elapsed = 80) => {
    await page.evaluate(({buttons, axes}) => {
      pad.axes = axes;
      pad.buttons.forEach((b, i) => { b.pressed = buttons.includes(i); });
    }, {buttons, axes});
    await page.clock.runFor(elapsed);
    return read(page);
  };
  assert.equal((await hold([0])).phase, 'ready', 'require a neutral controller before use');
  await hold();
  const launch = await hold([0]);
  assert.equal(launch.phase, 'playing');
  assert.ok(!fired(launch));
  await hold();
  const thrust = await hold([0, 2], [0.93, 0, 0, 0], 135);
  assert.ok(thrust.player.vx > 0 && thrust.player.guard > 0 && fired(thrust));
  await hold([1], undefined, 240);
  const aimed = await hold([1], [0, 0, 0, -0.95]);
  assert.ok(Math.abs(aimed.player.vx) < thrust.player.vx);
  assert.ok(aimed.shots.some(b => !b.hostile && b.vy < 0 && Math.abs(b.vx) <= 2));
  const paused = await hold([9]);
  assert.equal(paused.phase, 'paused');
  assert.deepEqual(await hold([9], undefined, 300), paused);
  await hold();
  assert.equal((await hold([9])).phase, 'playing');
  await hold();
  assert.ok((await hold([12])).player.vy < 0);
  await page.evaluate(() => { pad.connected = false; });
  await page.clock.runFor(80);
  assert.equal((await read(page)).phase, 'paused');
}

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('space-arena/', url).href;
  const context = await browser.newContext({viewport: {width: 1280, height: 850}, reducedMotion: 'reduce', ...settings});
  try {
    const page = await context.newPage();
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    context.on('request', r => {
      if (new URL(r.url()).origin !== new URL(address).origin) external.push(r.url());
    });
    const now = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time: now});
    await page.clock.pauseAt(new Date(+now + 2000));
    await run({page, context, direct: address, artifacts});
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
  } finally {
    await context.close();
  }
}

export async function playDevices(options) {
  await controlled(options, flight, {reducedMotion: 'no-preference'});
  await controlled(options, touch, {hasTouch: true, isMobile: true, viewport: {width: 375, height: 568}});
  await controlled(options, controller);
  console.log('Void Circuit keyboard, mouse, focus, multi-touch, HUD in two arenas at', sizes.length, 'sizes and standard pad passed');
}
