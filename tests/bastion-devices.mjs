// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';

const pulse = '[data-tower="pulse"]';
const sizes = [[320,480], [320,568], [375,568], [390,844], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('tower-defence/', url).href;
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

const read = page => page.evaluate(() => {
  const {phase, towers, tick, wave, speed} = document.documentElement.dataset;
  return {phase, towers:Number(towers), tick:Number(tick), wave:Number(wave), speed:Number(speed)};
});

async function open(page, direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  assert.equal((await read(page)).phase, 'ready');
}

async function frozen(page) {
  const parked = await read(page);
  assert.equal(parked.phase, 'paused');
  await page.clock.runFor(400);
  assert.deepEqual(await read(page), parked);
  return parked;
}

// The initial cursor sits on open grass in the first map. Use the displayed
// board rectangle so mouse and emulated touch exercise the real CSS scaling.
async function grass(page) {
  const board = page.locator('#board');
  await board.scrollIntoViewIfNeeded();
  const r = await board.boundingBox();
  return {x:r.x + 8.5 * r.width / 16, y:r.y + 5.5 * r.height / 10};
}

async function desktop({page, direct}) {
  await open(page, direct);
  await page.keyboard.press('Enter');
  const fresh = await read(page);
  assert.equal(fresh.phase, 'playing');
  assert.equal(fresh.towers, 0);
  assert.equal(fresh.speed, 1);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'board');
  await page.keyboard.press('Digit1');
  await page.keyboard.press('Enter');
  assert.equal((await read(page)).towers, 1);
  await page.keyboard.press('Space');
  await page.clock.runFor(350);
  const running = await read(page);
  assert.equal(running.wave, fresh.wave + 1);
  assert.ok(running.tick > fresh.tick);
  await page.keyboard.press('KeyP');
  await frozen(page);
  await page.keyboard.press('KeyP');
  assert.equal((await read(page)).phase, 'playing');
  await page.clock.runFor(350);
  const normal = await read(page);
  assert.ok(normal.tick > running.tick);
  await page.locator('#speed').click();
  await page.clock.runFor(350);
  const fast = await read(page);
  assert.ok(fast.speed > 1 && fast.tick - normal.tick > normal.tick - running.tick);
  await page.keyboard.press('KeyR');
  const reset = await read(page);
  assert.equal(reset.towers, 0);
  assert.equal(reset.tick, fresh.tick);
  assert.equal(reset.wave, fresh.wave);

  await page.locator(pulse).click();
  const {x, y} = await grass(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const parked = await frozen(page);
  assert.equal(parked.towers, 0);
  await page.keyboard.press('KeyP');
  await page.mouse.up();
  await page.clock.runFor(100);
  assert.equal((await read(page)).towers, 0, 'release after blur built a tower');
  await page.mouse.click(x, y);
  assert.equal((await read(page)).towers, 1);

  // Native button activation must not leak the Space command into play.
  await page.keyboard.press('KeyP');
  await page.locator('#restart').focus();
  await page.keyboard.press('Space');
  const restarted = await read(page);
  assert.equal(restarted.phase, 'playing');
  assert.equal(restarted.towers, 0);
  assert.equal(restarted.wave, fresh.wave);
}

async function checkSizes(page) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    await page.clock.runFor(50);
    const missed = await page.evaluate(() => {
      const issues = [];
      if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
      const towers = document.querySelectorAll('button[data-tower]');
      if (towers.length < 6) issues.push('tower families');
      const board = document.getElementById('board');
      const controls = ['pause', 'restart', 'wave', 'speed', 'sound'].map(id => document.getElementById(id));
      for (const el of [...controls, ...towers, board]) {
        // Short screens may scroll vertically. The entire board and each
        // individual control must be reachable without panning sideways.
        el.scrollIntoView({block:'center', inline:'nearest', behavior:'instant'});
        const r = el.getBoundingClientRect();
        const label = el.id || el.dataset.tower;
        if (!r.width || !r.height || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1) issues.push([label, r.left, r.top, r.right, r.bottom]);
        const points = el === board ? [[.5,.5], [15.5,.5], [.5,9.5], [15.5,9.5]] : [[8,5]];
        for (const [x, y] of points) {
          const hit = document.elementFromPoint(r.x + x * r.width / 16, r.y + y * r.height / 10);
          if (!el.contains(hit)) issues.push([label, x, y, hit?.id]);
        }
      }
      return issues;
    });
    const size = width + '×' + height;
    assert.deepEqual(missed, [], 'controls at ' + size + ' ' + JSON.stringify(missed));
    await page.locator(pulse).tap();
    const {x, y} = await grass(page);
    await page.touchscreen.tap(x, y);
    assert.equal((await read(page)).towers, 1, 'lost tap at ' + size);
    await page.locator('#restart').tap();
    assert.equal((await read(page)).towers, 0, 'restart at ' + size);
  }
}

async function touch({page, context, direct, artifacts}) {
  await open(page, direct);
  await page.locator('#start').tap();
  await page.locator(pulse).tap();
  const session = await context.newCDPSession(page);
  const {x, y} = await grass(page);
  await session.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x, y, id:1}]});
  await session.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]});
  await page.clock.runFor(100);
  const cancelled = await read(page);
  assert.equal(cancelled.towers, 0, 'cancelled contact spent resources');
  await page.touchscreen.tap(x, y);
  assert.equal((await read(page)).towers, 1);
  await page.locator('#wave').tap();
  await page.clock.runFor(450);
  const live = await read(page);
  assert.equal(live.wave, cancelled.wave + 1);
  assert.ok(live.tick > cancelled.tick);
  await page.screenshot({path:join(artifacts, 'bastion-touch.jpg'), quality:92, fullPage:true});
  await page.locator('#pause').tap();
  await frozen(page);
  await page.locator('#pause').tap();
  assert.equal((await read(page)).phase, 'playing');
  await page.locator('#restart').tap();
  await checkSizes(page);
}

async function controller({page, direct}) {
  await page.addInitScript(() => {
    const pad = {index:0, id:'Bastion test', mapping:'standard', connected:true, axes:[0,0,0,0],
      buttons:Array.from({length:17}, () => ({pressed:false, value:0}))};
    Object.defineProperty(navigator, 'getGamepads', {value:() => [pad]});
  });
  await open(page, direct);
  const connect = value => page.evaluate(on => { navigator.getGamepads()[0].connected = on; }, value);
  async function hold(button = -1, stick = 0) {
    await page.evaluate(({button, stick}) => {
      const [pad] = navigator.getGamepads();
      pad.axes[0] = stick;
      pad.buttons.forEach((b, i) => { b.pressed = i === button; b.value = Number(b.pressed); });
    }, {button, stick});
    await page.clock.runFor(140);
    return read(page);
  }
  await hold();
  const fresh = await hold(0);
  assert.equal(fresh.phase, 'playing');
  assert.equal(fresh.towers, 0, 'held A built on launch');
  await hold();
  assert.equal((await hold(0)).towers, 1);
  await hold();
  await hold(9);
  await frozen(page);
  await hold();
  assert.equal((await hold(9)).phase, 'playing');
  await hold();
  const reset = await hold(3);
  assert.equal(reset.phase, 'playing');
  assert.equal(reset.towers, 0);
  await hold();
  assert.equal((await hold(0)).towers, 1);
  await connect(false);
  await page.clock.runFor(90);
  const parked = await frozen(page);
  await connect(true);

  // A visible window can lose focus without the document becoming hidden.
  await page.evaluate(() => {
    Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false});
    window.dispatchEvent(new Event('blur'));
  });
  await hold();
  assert.deepEqual(await hold(3), parked, 'background polling accepted Y');
  await page.evaluate(() => { delete document.hasFocus; });
  assert.deepEqual(await hold(3), parked, 'held Y restarted on refocus');
  await hold();
  await connect(false);
  await page.clock.runFor(90);
  await connect(true);
  assert.deepEqual(await hold(9), parked, 'held Start resumed on reconnect');
  assert.deepEqual(await hold(), parked);
  assert.equal((await hold(9)).phase, 'playing');

  // A disconnect after a neutral poll on the pause screen must also
  // disarm the controller. A held stick is not a neutral sample.
  await hold();
  await hold(9);
  const paused = await frozen(page);
  await hold();
  for (const button of [0, 3, 9]) {
    await connect(false);
    await page.clock.runFor(90);
    await connect(true);
    assert.deepEqual(await hold(button), paused, 'paused reconnect accepted button ' + button);
    assert.deepEqual(await hold(-1, .9), paused);
    assert.deepEqual(await hold(9, .9), paused, 'non-neutral stick rearmed Start');
    assert.deepEqual(await hold(), paused);
  }
  assert.equal((await hold(9)).phase, 'playing');
}

async function sound({page, direct}) {
  await open(page, direct);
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
  await page.locator('#start').click();
  assert.deepEqual(await page.evaluate(() => window.tracks), []);
  await page.locator('#sound').click();
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await page.locator(pulse).click();
  const {x, y} = await grass(page);
  await page.mouse.click(x, y);
  assert.equal((await read(page)).towers, 1);
  await page.locator('#pause').click();
  const tracks = await page.evaluate(() => window.tracks);
  assert.equal(tracks.filter(([type, loop, channels]) => type === 'start' && loop && channels === 2).length, 1);
  assert.ok(tracks.some(([type, loop, channels]) => type === 'start' && !loop && channels === 2));
  assert.ok(tracks.some(([type, loop]) => type === 'stop' && loop));
  await page.locator('#pause').click();
  await page.locator('#sound').click();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
  const events = await page.evaluate(() => window.tracks);
  assert.deepEqual(events.filter(([, loop]) => loop).map(([type]) => type), ['start', 'stop', 'start', 'stop']);
}

export async function bastionDevices(options) {
  await controlled(options, desktop, {reducedMotion:'no-preference'});
  await controlled(options, touch, {hasTouch:true, isMobile:true, viewport:{width:375, height:568}});
  await controlled(options, controller);
  await controlled(options, sound);
  console.log('Signal Bastion keyboard, mouse, touch, cancellation, pad, speed, audio and',
    sizes.length, 'viewports passed');
}
