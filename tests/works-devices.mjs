// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('combined-arms-rts/', url).href;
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
  const {phase, selected, units, queue, tick, speed} = document.documentElement.dataset;
  return {phase, selected:Number(selected), units:Number(units), queue:Number(queue),
    tick:Number(tick), speed:Number(speed)};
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

// Tap at a cell centre in Slate Ferry. The player's Works covers (2,10).
// Use the displayed canvas rectangle so CSS scaling is exercised on every tap.
async function point(page, x = 2, y = 10) {
  return page.locator('#board').evaluate((board, [x,y]) => {
    board.scrollIntoView({block:'center', inline:'nearest', behavior:'instant'});
    const r = board.getBoundingClientRect();
    return {x:r.x + (x+.5)*r.width/36, y:r.y + (y+.5)*r.height/22};
  }, [x,y]);
}

async function desktop({page, direct}) {
  await open(page, direct);
  await page.keyboard.press('Enter');
  const fresh = await read(page);
  assert.equal(fresh.phase, 'playing');
  assert.equal(fresh.selected, 0);
  assert.equal(fresh.queue, 0);
  assert.equal(fresh.units, 5);
  assert.equal(fresh.speed, 1);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'board');
  await page.keyboard.press('KeyA');
  const squad = (await read(page)).selected;
  assert.equal(squad, 3);
  await page.keyboard.press('Escape');
  assert.equal((await read(page)).selected, 0);

  // Escape must cancel the native drag as well as its on-screen box.
  const start=await point(page,4,8), end=await point(page,7,12);
  await page.mouse.move(start.x,start.y);
  await page.mouse.down();
  await page.mouse.move(end.x,end.y,{steps:3});
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.equal((await read(page)).selected,0,'released cancelled drag selected a team');

  // Independent orders may end on the same tile. Start from the visible
  // sprite and cycle both units without requiring a group shortcut.
  const scout=await point(page,6,10), rig=await point(page,5,10);
  await page.mouse.click(scout.x,scout.y);
  await page.keyboard.press('KeyM');
  await page.mouse.click(rig.x,rig.y);
  await page.clock.runFor(2000);
  await page.keyboard.press('Escape');
  for(const name of ['Scout','Rig','Scout']){
    await page.mouse.click(rig.x,rig.y);
    assert.equal(await page.locator('#selected').innerText(),name);
  }
  await page.keyboard.press('KeyR');
  assert.deepEqual(await read(page),fresh);

  // Same elapsed time, increasing numbers of actual simulation steps.
  let previous = fresh.tick, delta = 0;
  for (const speed of [1, 2, 4]) {
    if (speed !== 1) await page.keyboard.press('KeyF');
    await page.clock.runFor(500);
    const live = await read(page);
    assert.equal(live.speed, speed);
    assert.ok(live.tick - previous > delta);
    delta = live.tick - previous;
    previous = live.tick;
  }
  await page.locator('#speed').click();
  assert.equal((await read(page)).speed, 1);
  await page.keyboard.press('KeyP');
  await frozen(page);
  await page.keyboard.press('KeyP');
  assert.equal((await read(page)).phase, 'playing');

  const {x,y} = await point(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const parked = await frozen(page);
  assert.equal(parked.selected, 0);
  await page.keyboard.press('KeyP');
  await page.mouse.up();
  await page.clock.runFor(100);
  assert.equal((await read(page)).selected, 0, 'release after blur selected a building');
  await page.mouse.click(x, y);
  assert.equal((await read(page)).selected, 1);
  await page.locator('#train-crew').click();
  assert.equal((await read(page)).queue, 1);

  await page.locator('#help').click();
  await page.locator('#guide[open]').waitFor();
  const waiting = await frozen(page);
  await page.keyboard.press('KeyR');
  await page.keyboard.press('KeyP');
  await page.keyboard.press('KeyA');
  assert.deepEqual(await frozen(page), waiting, 'orders passed through the guide');
  await page.keyboard.press('Escape');
  await page.locator('#guide').waitFor({state:'hidden'});
  assert.equal((await read(page)).phase, 'paused');
  await page.keyboard.press('KeyP');
  await page.clock.runFor(4000);
  const reinforced = await read(page);
  assert.equal(reinforced.queue, 0);
  assert.equal(reinforced.units, fresh.units + 1);
  await page.keyboard.press('KeyR');
  assert.deepEqual(await read(page), fresh);

  // Native Enter should activate the focused button without also selecting
  // the single building under the board cursor.
  await page.locator('#rally').focus();
  await page.keyboard.press('Enter');
  assert.equal((await read(page)).selected, squad);
  await page.keyboard.press('KeyP');
  await page.locator('#restart').focus();
  await page.keyboard.press('Space');
  assert.deepEqual(await read(page), fresh);
}

async function orders({page, direct}) {
  await open(page, direct);
  const key = 'games2.combined-arms-rts.cleared.v1';
  await page.evaluate(k => localStorage.setItem(k, '2'), key);
  await page.reload();
  await page.locator('#advance').waitFor();
  await page.selectOption('#mode', 'skirmish');
  assert.ok(await page.locator('#advance').isHidden());
  await page.selectOption('#style', 'raider');
  await page.selectOption('#stock', '420');
  await page.selectOption('#opening', 'convoy');
  await page.locator('#start').click();
  const click = async (x,y) => {
    const pt = await point(page,x,y);
    await page.mouse.click(pt.x,pt.y);
  };
  const value = name => page.locator('html').getAttribute('data-' + name);
  const message = () => page.locator('#message').innerText();
  assert.match(await page.locator('#opponent').textContent(), /Courier.*skirmish/);
  assert.equal((await read(page)).units, 8);
  assert.equal(await value('steel'), '420');
  assert.equal(await value('supply'), '12');
  assert.equal(await value('demand'), '5');

  // The convoy includes a Tender beside the rig. Enclose both and the
  // three starting field units while excluding both trucks and rear crew.
  const a = await point(page, 4.5, 8), b = await point(page, 7, 12.5);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, {steps:4});
  await page.mouse.up();
  assert.equal((await read(page)).selected, 5);
  await page.locator('#rally').click();
  assert.equal((await read(page)).selected, 5);
  await page.locator('#patrol').click();
  await click(12, 11);
  assert.match(await message(), /Patrol/i);
  await page.locator('#guard').click();
  assert.match(await message(), /Guard/i);
  await page.locator('#attack').click();
  await click(32, 10);
  assert.match(await message(), /Advance/i, 'cannot approach the marked Works in fog');
  await page.locator('#trucks').click();
  assert.equal((await read(page)).selected, 2);
  await page.locator('#guard').click();
  await page.locator('#haul').click();
  assert.match(await message(), /Haul/i);

  await page.locator('#home').click();
  await page.locator('#train-crew').click();
  assert.equal(await value('steel'), '390');
  await page.locator('#cancel').click();
  assert.equal(await value('steel'), '420');
  assert.equal((await read(page)).queue, 0);
  await click(5, 13);
  await page.locator('#power').click();
  assert.equal(await value('demand'), '2');
  await page.keyboard.press('KeyL');
  assert.equal(await value('demand'), '5');
  await page.locator('#clear').click();

  await page.locator('#build-garage').click();
  await click(2, 10);
  assert.equal(await value('steel'), '420', 'overlap accepted');
  await click(8, 8);
  assert.equal(await value('steel'), '330');
  await page.clock.runFor(8050);
  await click(8, 8);
  assert.equal(await value('demand'), '8');
  assert.deepEqual(await page.locator('#factory button:visible').evaluateAll(bs => bs.map(b => b.id)),
    ['train-armor', 'train-gun', 'train-tender', 'train-scout']);
  const stock = Number(await value('steel'));
  await page.keyboard.press('Digit2');
  assert.equal((await read(page)).queue, 1);
  assert.equal(await value('steel'), String(stock - 64));
  await page.locator('#power').click();
  assert.equal(await value('demand'), '5');
  await page.clock.runFor(6000);
  assert.equal((await read(page)).queue, 1, 'unpowered job completed');
  await page.locator('#power').click();
  await page.clock.runFor(6000);
  assert.equal((await read(page)).queue, 0);

  await page.locator('#back').click();
  await page.selectOption('#style', 'column');
  await page.selectOption('#stock', '170');
  await page.selectOption('#opening', 'motor');
  await page.locator('#start').click();
  assert.match(await page.locator('#opponent').textContent(), /Convoy.*skirmish/);
  assert.equal((await read(page)).units, 6);
  assert.equal(await value('steel'), '170');
  assert.equal(await value('demand'), '8');
  await click(8, 8);
  await page.locator('#train-tender').click();
  assert.equal(await value('steel'), '122');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), '2');
}

// Drive a newly trained Crawler onto a rival Rig in a Motor pool opening.
// The upper sprite must remain selectable while right-click can still engage.
async function mixedStack({page, direct}) {
  await open(page, direct);
  await page.selectOption('#mode', 'skirmish');
  await page.selectOption('#opening', 'motor');
  await page.selectOption('#stock', '420');
  await page.selectOption('#style', 'builder');
  await page.locator('#start').click();
  const click = async (x, y, button = 'left') => {
    const p = await point(page, x, y);
    await page.mouse.click(p.x, p.y, {button});
  };
  const {accelerate, advance} = await import('./cartridges/combined-arms-rts.mjs');
  await accelerate(page);
  await click(8, 8);
  await page.locator('#train-armor').click();
  await page.keyboard.press('Escape');
  await advance(page, 80);
  await click(10, 9);
  await page.keyboard.press('KeyM');
  await click(30, 10);
  await page.keyboard.press('Escape');
  await advance(page, 250);
  await page.keyboard.press('KeyA');
  await click(30, 10, 'right');
  assert.match(await page.locator('#message').innerText(), /^Engage/);
  await click(30, 10);
  assert.equal(await page.locator('#selected').innerText(), 'Crawler');
}

async function reachable(page, size, ids) {
  const missed = await page.evaluate(ids => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth) issues.push('overflow');
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) { issues.push(['missing',id]); continue; }
      // On short devices, permit vertical scrolling to each control and to
      // both edges of the map. Do not permit sideways panning or occlusion.
      const points = id === 'board' ? [[.5,.5], [35.5,.5], [.5,21.5], [35.5,21.5], [18,11]] : [[18,11]];
      for (const [x,y] of points) {
        const tall = el.getBoundingClientRect().height > innerHeight;
        const block = tall && y !== 11 ? (y < 11 ? 'start' : 'end') : 'center';
        el.scrollIntoView({block, inline:'nearest', behavior:'instant'});
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + x*r.width/36, r.y + y*r.height/22);
        if (!r.width || !r.height || r.left < -1 || r.right > innerWidth + 1 ||
          (id !== 'board' && (r.top < -1 || r.bottom > innerHeight + 1)) || !el.contains(hit))
          issues.push([id, x, y, r.left, r.top, r.right, r.bottom, hit?.id]);
      }
    }
    return issues;
  }, ids);
  assert.deepEqual(missed, [], size + ' controls ' + JSON.stringify(missed));
}

async function checkSizes(page) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    await page.clock.runFor(100);
    const size = width + '×' + height;
    await reachable(page, size, ['pause', 'restart', 'speed', 'sound', 'help', 'rally', 'workers',
      'trucks', 'home', 'clear', 'build-depot', 'build-garage', 'board']);
    const {x,y} = await point(page);
    await page.touchscreen.tap(x, y);
    assert.equal((await read(page)).selected, 1, 'Works tap at ' + size);
    await reachable(page, size, ['train-crew', 'board']);
    await page.locator('#train-crew').tap();
    assert.equal((await read(page)).queue, 1, 'Crew order at ' + size);
    await page.locator('#restart').tap();
    const reset = await read(page);
    assert.equal(reset.selected, 0, 'selection after restart at ' + size);
    assert.equal(reset.queue, 0, 'queue after restart at ' + size);
  }
}

async function touch({page, context, direct, artifacts}) {
  await open(page, direct);
  await page.locator('#start').tap();
  const session = await context.newCDPSession(page);
  const {x,y} = await point(page);
  await session.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y,id:1}]});
  await session.send('Input.dispatchTouchEvent', {type:'touchCancel', touchPoints:[]});
  await page.clock.runFor(100);
  assert.equal((await read(page)).selected, 0, 'cancelled touch selected a building');
  await page.touchscreen.tap(x, y);
  assert.equal((await read(page)).selected, 1);
  await page.locator('#train-crew').tap();
  await page.clock.runFor(450);
  assert.equal((await read(page)).queue, 1);
  await page.screenshot({path:join(artifacts, 'works-touch.jpg'), quality:92, fullPage:true});
  const empty = await point(page, 1, 8);
  await page.touchscreen.tap(empty.x, empty.y);
  assert.equal((await read(page)).selected, 0);
  await page.locator('#rally').tap();
  assert.ok((await read(page)).selected > 1);
  await page.locator('#pause').tap();
  await frozen(page);
  await page.locator('#pause').tap();
  assert.equal((await read(page)).phase, 'playing');
  await page.locator('#restart').tap();
  await checkSizes(page);
}

async function controller({page, direct}) {
  await page.addInitScript(() => {
    const pad = {index:0, id:'Frontline test', mapping:'standard', connected:true, axes:[0,0,0,0],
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
  assert.equal(fresh.selected, 0, 'held A selected the Works on launch');
  await hold();
  assert.equal((await hold(0)).selected, 1);
  await hold();
  assert.equal((await hold(1)).selected, 0);
  await hold();
  assert.equal((await hold(2)).selected, 3);
  await hold();
  assert.equal((await hold(8)).selected, 1);
  await hold();
  assert.equal((await hold(6)).speed, 2);
  await hold();
  await hold(9);
  await frozen(page);
  await hold();
  assert.equal((await hold(9)).phase, 'playing');
  await hold();
  const reset = await hold(3);
  assert.equal(reset.phase, 'playing');
  assert.equal(reset.selected, 0);
  await hold();
  assert.equal((await hold(0)).selected, 1);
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

  // Clear is an ordinary command. A held stick should not block the
  // next new Start edge unless an actual interruption occurred.
  await hold();
  assert.equal((await hold(2)).selected, 3);
  await hold(-1, .8);
  assert.equal((await hold(1, .8)).selected, 0);
  await hold(-1, .8);
  assert.equal((await hold(9, .8)).phase, 'paused', 'clear disarmed Start while moving');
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
  const {x, y} = await point(page);
  await page.mouse.click(x, y);
  assert.equal((await read(page)).selected, 1);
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

export async function worksDevices(options) {
  await controlled(options, desktop, {reducedMotion:'no-preference'});
  await controlled(options, mixedStack);
  await controlled(options, orders);
  await controlled(options, touch, {hasTouch:true, isMobile:true, viewport:{width:375, height:568}});
  await controlled(options, controller);
  await controlled(options, sound);
  console.log('Frontline Works keyboard, mouse, touch, cancellation, pad, speed, audio and',
    sizes.length, 'viewports passed');
}
