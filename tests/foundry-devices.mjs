// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Iron Citadel.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('scenario-foundry/', url).href;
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
  const {phase,tick,round,stage,cursor,selected,score,custom} = document.documentElement.dataset;
  return {phase,tick:+tick,round:+round,stage:+stage,cursor:+cursor,selected,score,custom};
});

async function open(page, direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  assert.equal((await read(page)).phase, 'ready');
}
async function fresh(page) {
  const s = await read(page);
  assert.equal(s.phase, 'playing');
  assert.equal(s.stage, 0);
  assert.equal(s.custom, 'false');
  assert.equal(s.tick, 0);
  assert.equal(s.round, 1);
  assert.equal(s.selected, 'H');
  assert.equal(s.cursor, 28);
  return s;
}
async function frozen(page) {
  const parked = await read(page);
  assert.equal(parked.phase, 'paused');
  await page.clock.runFor(350);
  assert.deepEqual(await read(page), parked);
  return parked;
}

// Use the printed tile centres, transformed into the current viewport.
async function point(page, cell) {
  return page.locator('#board').evaluate((board, i) => {
    board.scrollIntoView({block:'center', inline:'nearest', behavior:'instant'});
    const r = board.getBoundingClientRect();
    return {x:r.left + (80 + 100 * (i % 9)) * r.width / 960,
      y:r.top + (80 + 100 * Math.floor(i / 9)) * r.height / 760};
  }, cell);
}

async function desktop({page,direct}) {
  await open(page,direct);
  const press = code => page.keyboard.press(code);
  await press('Enter');
  const start = await fresh(page);
  // Waiting, moving the cursor and rejecting a key during pause spend no turn.
  await page.clock.runFor(2500);
  assert.deepEqual(await read(page), start);
  await press('KeyQ');
  assert.equal((await read(page)).selected,'S');
  await press('Digit1');
  assert.deepEqual(await read(page),start);
  await press('KeyD');
  assert.equal(await page.locator('#threat').getAttribute('aria-pressed'),'true');
  await press('KeyD');
  assert.equal(await page.locator('#threat').getAttribute('aria-pressed'),'false');
  await press('ArrowRight');
  assert.deepEqual(await read(page), {...start,cursor:29});
  await press('Enter');
  const moved = await read(page);
  assert.equal(moved.tick,1);
  assert.equal(moved.round,1);
  await press('KeyP');
  const paused = await frozen(page);
  await press('KeyE');
  await press('ArrowLeft');
  assert.deepEqual(await read(page),paused);
  await press('Enter');
  assert.deepEqual(await read(page),moved);
  await press('KeyE');
  const ended = await read(page);
  assert.equal(ended.tick,2);
  assert.equal(ended.round,2);
  await press('KeyR');
  assert.deepEqual(await read(page),start);

  const a = await point(page,29), b = await point(page,30);
  const begin = async () => {
    await page.mouse.move(a.x,a.y);
    await page.mouse.down();
  };
  await begin();
  await page.mouse.move(b.x,b.y);
  await page.mouse.up();
  assert.equal((await read(page)).tick,0,'released on a different target');
  for (const interruption of ['pause','blur']) {
    await begin();
    if (interruption === 'pause') await press('KeyP');
    else await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await frozen(page);
    await press('Enter');
    assert.equal((await read(page)).phase,'playing');
    await page.mouse.up();
    assert.equal((await read(page)).tick,0,interruption+' retained a pending pointer');
  }
  // A fresh keyboard order also invalidates an unfinished mouse order.
  await begin();
  await press('KeyE');
  await page.mouse.up();
  const passed = await read(page);
  assert.equal(passed.round,2);
  assert.equal(passed.tick,1,'release played in the following round');
  await press('KeyR');
  await page.mouse.click(a.x,a.y);
  assert.equal((await read(page)).tick,1);
  await page.locator('#help').click();
  await page.locator('#guide[open]').waitFor();
  await frozen(page);
  await press('Escape');
  await page.locator('#guide').waitFor({state:'hidden'});
  await frozen(page);
  await page.locator('#restart').click();
  assert.deepEqual(await read(page),start);
  await page.locator('#back').click();
  assert.equal((await read(page)).phase,'ready');
}

async function controller({page,direct}) {
  await page.addInitScript(() => {
    const pad = {index:0,id:'Foundry test',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},(_,i) => ({pressed:i===0,value:Number(i===0)}))};
    Object.defineProperty(navigator,'getGamepads',{value:() => [pad]});
  });
  await open(page,direct);
  const connect = on => page.evaluate(on => { navigator.getGamepads()[0].connected=on; }, on);
  async function hold(button=-1, stick=0) {
    await page.evaluate(([button,stick]) => {
      const [pad] = navigator.getGamepads();
      pad.axes[0] = stick;
      pad.buttons.forEach((b,i) => { b.pressed=i===button; b.value=Number(b.pressed); });
    }, [button,stick]);
    await page.clock.runFor(66);
    return read(page);
  }
  async function press(button, stick) {
    await hold();
    return hold(button,stick);
  }
  assert.equal((await hold(0)).phase,'ready','held A launched on connection');
  await press(0);
  const start = await fresh(page);
  await press(4);
  assert.equal(await page.locator('#threat').getAttribute('aria-pressed'),'true');
  await press(4);
  assert.equal(await page.locator('#threat').getAttribute('aria-pressed'),'false');
  assert.equal((await press(15)).cursor,29);
  assert.equal((await press(-1,-.9)).cursor,28);
  assert.equal((await press(1)).selected,'S');
  assert.equal((await press(1)).selected,'H');
  assert.equal((await press(-1,.9)).cursor,29);
  assert.equal((await press(0)).tick,1);
  assert.equal((await hold(0)).tick,1,'held A moved twice');
  const passed = await press(2);
  assert.equal(passed.round,2);
  assert.equal(passed.tick,2);
  assert.deepEqual(await hold(2),passed,'held X skipped a round');
  await press(9);
  await frozen(page);
  assert.deepEqual(await press(9),passed);

  await connect(false);
  await page.clock.runFor(66);
  const parked = await frozen(page);
  await connect(true);
  await page.evaluate(() => {
    Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false});
    window.dispatchEvent(new Event('blur'));
  });
  assert.deepEqual(await press(3),parked,'background Y restarted');
  await page.evaluate(() => { delete document.hasFocus; });
  assert.deepEqual(await hold(3),parked,'held Y restarted on refocus');
  await hold();
  for (const button of [0,3,9]) {
    await connect(false);
    await page.clock.runFor(66);
    await connect(true);
    assert.deepEqual(await hold(button),parked,'held button '+button+' passed reconnect');
    assert.deepEqual(await hold(-1,.9),parked);
    assert.deepEqual(await hold(9,.9),parked,'stick motion armed Start');
    assert.deepEqual(await hold(),parked);
  }
  assert.deepEqual(await press(9),passed);
  assert.deepEqual(await press(3),start);
}

// Vertical scrolling is fine. After scrolling, all controls and the board
// corners must be reachable without another element intercepting the tap.
async function reachable(page,size) {
  const issues = await page.evaluate(() => {
    const missed = [];
    if (document.documentElement.scrollWidth > innerWidth) missed.push('horizontal overflow');
    for (const el of document.querySelectorAll('button, select, nav a, #board')) {
      if (!el.getClientRects().length) continue;
      const cells = el.id === 'board' ? [[80,80],[880,80],[80,680],[880,680],[480,380]] : [[480,380]];
      for (const [x,y] of cells) {
        const tall = el.getBoundingClientRect().height > innerHeight;
        const block = tall && y!==380 ? (y<380 ? 'start' : 'end') : 'center';
        el.scrollIntoView({block,inline:'nearest',behavior:'instant'});
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x+x*r.width/960,r.y+y*r.height/760);
        if (!r.width || !r.height || r.left < -1 || r.right > innerWidth+1 ||
            (el.id !== 'board' && (r.top < -1 || r.bottom > innerHeight+1)) || !el.contains(hit))
          missed.push([el.id || el.textContent,x,y,r.left,r.top,r.right,r.bottom,hit?.id]);
      }
    }
    return missed;
  });
  assert.deepEqual(issues,[],size+' '+JSON.stringify(issues));
}

async function mobile({page,context,direct,artifacts}) {
  await open(page,direct);
  await reachable(page,'390×844 briefing');
  await page.locator('#start').tap();
  const start = await fresh(page);
  const session = await context.newCDPSession(page);
  const touch = (type,...touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const a = {...await point(page,29),id:1}, b = {...await point(page,30),id:1};
  await touch('touchStart',a);
  await touch('touchCancel');
  assert.equal((await read(page)).tick,0,'cancelled tap reached the board');
  await touch('touchStart',a);
  await touch('touchMove',b);
  await touch('touchEnd');
  assert.equal((await read(page)).tick,0,'drag committed a move');
  await touch('touchStart',a);
  await touch('touchStart',a,{...b,id:2});
  await touch('touchEnd');
  assert.equal((await read(page)).tick,0,'second contact confirmed the primary tap');
  const button=await page.locator('#pass').boundingBox();
  for(const outside of [{x:8,y:a.y},{x:button.x+button.width/2,y:button.y+button.height/2}]){
    await touch('touchStart',a);
    await touch('touchStart',a,{...outside,id:2});
    await touch('touchEnd');
    assert.equal((await read(page)).tick,0,'outside contact left a pending board tap');
  }
  await session.detach();

  const move = async () => {
    const {x,y} = await point(page,29);
    await page.touchscreen.tap(x,y);
    const s = await read(page);
    assert.equal(s.tick,1);
    assert.equal(s.round,1);
    assert.equal(s.selected,'S','expected the second available printer');
  };
  await move();
  await page.locator('#pass').tap();
  assert.equal((await read(page)).round,2);
  await page.clock.runFor(400);
  await page.screenshot({path:join(artifacts,'foundry-touch.jpg'),quality:92,fullPage:true});
  await page.locator('#pause').tap();
  await frozen(page);
  await page.locator('#resume').tap();
  assert.equal((await read(page)).round,2);
  await page.locator('#restart').tap();
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    const size = width+'×'+height;
    await reachable(page,size);
    await move();
    await page.locator('#restart').tap();
    assert.deepEqual(await read(page),start,'stale move or selection at '+size);
  }
}

async function sound({page,direct}) {
  await open(page,direct);
  await page.evaluate(() => {
    window.tracks = [];
    const proto = AudioBufferSourceNode.prototype;
    for (const type of ['start','stop']) {
      const real = proto[type];
      proto[type] = function(...args) {
        tracks.push([type,this.loop,this.buffer.numberOfChannels]);
        return real.apply(this,args);
      };
    }
  });
  const tracks = () => page.evaluate(() => window.tracks);
  await page.locator('#start').click();
  assert.deepEqual(await tracks(),[]);
  await page.locator('#sound').click();
  await page.locator('#sound[aria-pressed=true]').waitFor();
  const {x,y} = await point(page,29);
  await page.mouse.click(x,y);
  assert.equal((await read(page)).tick,1);
  await page.locator('#pause').click();
  const events = await tracks();
  assert.ok(events.some(([type,loop,n]) => type==='start' && loop && n===2));
  assert.ok(events.some(([type,loop,n]) => type==='start' && !loop && n===2));
  assert.ok(events.some(([type,loop]) => type==='stop' && loop));
  await page.keyboard.press('Enter');
  assert.equal((await read(page)).phase,'playing');
  await page.locator('#sound').click();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  const stopped = await tracks();
  assert.deepEqual(stopped.filter(([,loop]) => loop).map(([type]) => type),['start','stop','start','stop']);
  await page.locator('#pass').click();
  assert.equal((await read(page)).round,2);
  assert.deepEqual(await tracks(),stopped);
}

export async function foundryDevices(options) {
  await controlled(options,desktop);
  await controlled(options,controller);
  await controlled(options,sound);
  await controlled(options,mobile,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Scenario Foundry keyboard, mouse, virtual pad, touch, interruption, audio and',sizes.length,'viewports passed');
}
