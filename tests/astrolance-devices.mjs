// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';

const read = page => page.evaluate(() => astrolance.inspect());
const phase = page => page.locator('html').getAttribute('data-phase');
const progress = 'games2.star-rail.cleared.v1';

async function open(page, direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  assert.equal(await phase(page), 'ready');
}

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('star-rail/', url).href;
  const context = await browser.newContext({viewport:{width:1280, height:850}, reducedMotion:'reduce', ...settings});
  try {
    const page = await context.newPage(), errors = [], external = [];
    page.on('pageerror', error => errors.push(error.message));
    context.on('request', request => {
      if (new URL(request.url()).origin !== new URL(address).origin) external.push(request.url());
    });
    const now = new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now + 2000));
    await run({page, context, direct:address, artifacts});
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
  } finally { await context.close(); }
}

async function frozen(page) {
  assert.equal(await phase(page), 'paused');
  const parked = await read(page);
  await page.clock.runFor(400);
  assert.deepEqual(await read(page), parked);
  return parked;
}

async function flight({page, direct}) {
  await open(page, direct);
  await page.locator('#start').click();
  assert.equal(await phase(page), 'playing');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'field');
  const held = ['ArrowRight', 'ArrowUp', 'Space', 'KeyX'];
  for (const key of held) await page.keyboard.down(key);
  await page.clock.runFor(125);
  const first = await read(page);
  assert.ok(first.aim.x > 480 && first.aim.y < 270);
  assert.ok(first.reload > 0 && first.guard > 0 && first.energy < 800);

  // Resume while the keys are still down. Even after the barrier cooldown
  // there must be no second activation or accumulated aim movement.
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await frozen(page);
  await page.keyboard.press('KeyP');
  assert.equal(await phase(page), 'playing');
  await page.clock.runFor(2800);
  const restored = await read(page);
  assert.deepEqual(restored.aim, first.aim);
  assert.ok(!restored.guard && !restored.wait && !restored.reload && restored.energy === 1000);
  for (const key of held) await page.keyboard.up(key);

  await page.keyboard.press('KeyR');
  assert.equal((await read(page)).tick, 0);
  const r = await page.locator('#field').boundingBox();
  await page.mouse.move(r.x + .25 * r.width, r.y + .7 * r.height);
  await page.mouse.down();
  await page.mouse.move(r.x + .75 * r.width, r.y + .25 * r.height);
  await page.clock.runFor(90);
  const dragged = await read(page);
  assert.ok(Math.abs(dragged.aim.x - 720) <= 3 && Math.abs(dragged.aim.y - 135) <= 3);
  assert.ok(dragged.reload > 0);
  await page.keyboard.press('KeyP');
  await frozen(page);
  await page.keyboard.press('KeyP');
  await page.clock.runFor(350);
  assert.equal((await read(page)).reload, 0, 'held mouse fired after resume');
  await page.mouse.up();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2, {button:'right'});
  await page.clock.runFor(80);
  assert.ok((await read(page)).guard > 0);

  // Mouse button transitions after the initial press are pointermove.
  // Release primary while the barrier button remains physically down.
  for (const first of ['left','right']) {
    await page.keyboard.press('KeyR');
    await page.mouse.down({button:first});
    await page.clock.runFor(80);
    await page.mouse.down({button:first==='left' ? 'right' : 'left'});
    await page.clock.runFor(115);
    const both=await read(page);
    assert.ok(both.guard>0 && both.reload>0,'combined buttons after '+first);
    await page.mouse.up({button:'left'});
    await page.clock.runFor(235);
    assert.equal((await read(page)).reload,0,'primary released first');
    await page.mouse.up({button:'right'});
  }

  await page.locator('#help').click();
  await page.locator('#guide[open]').waitFor();
  const before = await frozen(page);
  await page.keyboard.press('KeyR');
  await page.keyboard.press('KeyP');
  assert.deepEqual(await frozen(page), before, 'commands reached the game through the manual');
  await page.keyboard.press('Escape');
  await page.locator('#guide').waitFor({state:'hidden'});
  assert.equal(await phase(page), 'paused');

  await page.locator('#restart').focus();
  await page.keyboard.press('Space');
  assert.equal(await phase(page), 'playing');
  assert.equal((await read(page)).tick, 0);
  await page.clock.runFor(80);
  const clean = await read(page);
  assert.ok(!clean.reload && !clean.guard && clean.energy === 1000, 'restart leaked a shot');
}

const sizes = [[320,480], [320,568], [375,568], [390,844], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,768]];

async function checkSizes(page, stage) {
  assert.equal((await read(page)).stage, stage);
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    const missed = await page.evaluate(() => {
      scrollTo(0, 0);
      const issues = [];
      for (const id of ['field', 'guard', 'pause', 'restart']) {
        const el = document.getElementById(id);
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 3);
        if (!r.width || !r.height || r.left < 0 || r.top < 0 || r.right > innerWidth ||
          r.bottom > innerHeight || !el.contains(hit)) issues.push([id, r.right, r.bottom, hit?.id]);
      }
      if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
      return issues;
    });
    assert.deepEqual(missed, [], 'flight controls in mission ' + (stage + 1) + ' at ' + width + '×' + height);
    await page.locator('#field').tap();
    await page.clock.runFor(80);
    assert.ok((await read(page)).reload > 0, 'short tap lost at ' + width + '×' + height);
    await page.locator('#restart').tap();
  }
}

async function touch({page, context, direct, artifacts}) {
  await open(page, direct);
  await page.locator('#start').tap();
  const session = await context.newCDPSession(page);
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
  const point = async (id, selector, x = .5, y = .5) => {
    const r = await page.locator(selector).boundingBox();
    return {id, x:r.x + x * r.width, y:r.y + y * r.height};
  };

  // A system gesture can cancel both contacts before the next tick.
  const guard = await point(2, '#guard'), aim = await point(1, '#field', .25, .75);
  const initial = await read(page);
  await send('touchStart', aim, guard);
  await send('touchCancel');
  await page.clock.runFor(90);
  const cancelled = await read(page);
  assert.deepEqual(cancelled.aim, initial.aim);
  assert.ok(!cancelled.reload && !cancelled.guard && cancelled.energy === 1000);

  await send('touchStart', aim, guard);
  await send('touchMove', await point(1, '#field', .82, .2), guard);
  await page.clock.runFor(90);
  const aimed = await read(page);
  assert.ok(Math.abs(aimed.aim.x - 787) <= 4 && Math.abs(aimed.aim.y - 108) <= 4);
  assert.ok(aimed.guard > 0 && aimed.reload > 0);
  await page.screenshot({path:join(artifacts, 'astrolance-touch.jpg'), quality:92});
  await send('touchCancel');
  await page.clock.runFor(350);
  assert.equal((await read(page)).reload, 0);
  await page.locator('#pause').tap();
  await frozen(page);
  await page.locator('#pause').tap();
  assert.equal(await phase(page), 'playing');
  await page.locator('#restart').tap();
  await checkSizes(page, 0);

  // Layout fixture only. The earned playthrough has its own fresh profile.
  await page.evaluate(key => localStorage.setItem(key, '9'), progress);
  await page.goto('about:blank');
  await open(page, direct + '#campaign');
  await page.locator('#start').tap();
  await checkSizes(page, 9);
}

async function controller({page, direct}) {
  await page.addInitScript(() => {
    const pad = {index:0, id:'Astrolance test', mapping:'standard', connected:true, axes:[0,0,0,0],
      buttons:Array.from({length:17}, () => ({pressed:false, value:0}))};
    Object.defineProperty(navigator, 'getGamepads', {value:() => [pad]});
  });
  await open(page, direct);
  const hold = async (buttons = [], axes = [0,0,0,0], elapsed = 90) => {
    await page.evaluate(({buttons, axes}) => {
      const [pad] = navigator.getGamepads();
      pad.axes = axes;
      pad.buttons.forEach((b, i) => { b.pressed = buttons.includes(i); b.value = Number(b.pressed); });
    }, {buttons, axes});
    await page.clock.runFor(elapsed);
    return read(page);
  };
  await hold();
  await hold([9]);
  assert.equal(await phase(page), 'playing');
  await hold();
  const moved = await hold([0,1], [.9,-.65,0,0], 125);
  assert.ok(moved.aim.x > 480 && moved.aim.y < 270 && moved.reload > 0 && moved.guard > 0);
  await hold([9]);
  await frozen(page);
  await hold();
  await hold([9]);
  assert.equal(await phase(page), 'playing');
  await hold();
  const reset = await hold([3]);
  assert.ok(reset.tick < moved.tick && reset.energy === 1000 && !reset.reload && !reset.guard);
  assert.ok((await hold([3], undefined, 240)).tick > reset.tick + 4, 'held Y restarted twice');
  await hold();
  const alternate = await hold([6,7,14]);
  assert.ok(alternate.aim.x < 480 && alternate.guard > 0 && alternate.reload > 0);

  const connect = value => page.evaluate(on => { navigator.getGamepads()[0].connected = on; }, value);
  await connect(false);
  await page.clock.runFor(80);
  const parked = await frozen(page);
  await connect(true);
  assert.deepEqual(await hold([0]), parked, 'reconnected A bypassed the neutral latch');
  assert.equal(await phase(page), 'paused');
  await hold();
  await hold([9]);
  assert.equal(await phase(page), 'playing');

  // Disconnecting after pause and a neutral poll must rearm the latch too.
  await hold();
  await hold([9]);
  const paused = await frozen(page);
  await hold();
  for (const button of [0,9,3]) {
    await connect(false);
    await page.clock.runFor(80);
    await connect(true);
    assert.deepEqual(await hold([button], [.9,0,0,0], 240), paused,
      'reconnection while paused accepted held button '+button);
    assert.deepEqual(await hold([], [.9,0,0,0]), paused, 'non-neutral stick rearmed the pad');
    assert.deepEqual(await hold([0], [.9,0,0,0]), paused);
    assert.deepEqual(await hold(), paused, 'neutral poll resumed without a press');
  }
  await hold([0]);
  assert.equal(await phase(page), 'playing');
  await hold();
  assert.ok((await hold([0,1], [.9,-.65,0,0], 125)).reload > 0);
}

async function recovery({page, direct}) {
  await page.addInitScript(key => localStorage.setItem(key, '99'), progress);
  await open(page, direct + '#campaign');
  assert.equal((await read(page)).stage, 0);
  assert.equal(await page.locator('#stage-choice option:enabled').count(), 1);
  await page.evaluate(() => {
    window.tracks = [];
    const proto = AudioBufferSourceNode.prototype;
    for (const type of ['start', 'stop']) {
      const real = proto[type];
      proto[type] = function (...args) {
        tracks.push([type, this.loop, this.buffer.numberOfChannels]);
        return real.apply(this, args);
      };
    }
  });
  await page.locator('#sound').click();
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await page.locator('#start').click();
  await page.keyboard.down('Space');
  await page.clock.runFor(250);
  await page.keyboard.up('Space');
  await page.locator('#pause').click();
  const tracks = await page.evaluate(() => window.tracks);
  assert.ok(tracks.some(([t, loop, channels]) => t === 'start' && loop && channels === 2));
  assert.ok(tracks.some(([t, loop, channels]) => t === 'start' && !loop && channels === 2));
  assert.ok(tracks.some(([t, loop]) => t === 'stop' && loop));
  await page.locator('#sound').click();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
}

async function denied({page, direct}) {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Disabled', 'SecurityError'); }
  }));
  await open(page, direct + '#campaign');
  assert.match(await page.locator('#progress').textContent(), /session only/);
  await page.locator('#start').click();
  await page.clock.runFor(80);
  const [drone] = (await read(page)).ships;
  const r = await page.locator('#field').boundingBox();
  await page.mouse.move(r.x + r.width * drone.weakX / 960, r.y + r.height * drone.weakY / 540);
  await page.mouse.down();
  await page.clock.runFor(250);
  await page.mouse.up();
  const result = await read(page);
  assert.ok(result.kills === 1 && result.score > 0, 'storage denial prevented gameplay');
}

export async function playDevices(options) {
  await controlled(options, flight, {reducedMotion:'no-preference'});
  await controlled(options, touch, {hasTouch:true, isMobile:true, viewport:{width:375, height:568}});
  await controlled(options, controller);
  await controlled(options, recovery);
  await controlled(options, denied);
  console.log('Astrolance keyboard, mouse, cancellation, multi-touch, pad, sound, storage and two missions at',
    sizes.length, 'sizes passed');
}
