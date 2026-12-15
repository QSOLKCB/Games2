// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Scenario Foundry.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('worldconquest/', url).href;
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
  const d = document.documentElement.dataset;
  const {phase,tick,round,stage,cursor,selected,target,gold,grain,actions} = d;
  return {phase,tick:+tick,round:+round,stage:+stage,cursor:+cursor,selected:+selected,
    target:+target,gold:+gold,grain:+grain,actions:+actions};
});
const start = {phase:'playing',tick:0,round:1,stage:0,cursor:6,selected:6,target:-1,gold:8,grain:7,actions:3};
const preview = {...start,cursor:7,target:7};

async function open(page,direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  assert.equal((await read(page)).phase,'ready');
}
async function frozen(page) {
  const parked = await read(page);
  assert.equal(parked.phase,'paused');
  await page.clock.runFor(350);
  assert.deepEqual(await read(page),parked);
  return parked;
}
async function chance(page,count) {
  // Oriel starts with one defender. Enumerate all 64 die pairs, including ties.
  let wins = 0;
  for (let a=1;a<=8;a++) for (let b=1;b<=8;b++) if (count+a>1+b) wins++;
  assert.equal(await page.locator('html').getAttribute('data-n'),String(count));
  assert.equal(await page.locator('#chance').evaluate(m => m.max),64);
  assert.equal(await page.locator('#chance').evaluate(m => m.value),wins);
  assert.deepEqual(await read(page),preview);
}
function spent(s,recruit=false) {
  assert.equal(s.phase,'playing');
  assert.equal(s.tick,1);
  assert.equal(s.round,1);
  assert.equal(s.actions,2);
  assert.equal(s.gold,recruit?5:8);
  assert.equal(s.grain,recruit?5:6);
  assert.equal(s.target,-1);
}

// The odd rows of the printed atlas shift right by half a province.
async function point(page,cell) {
  return page.locator('#board').evaluate((board,i) => {
    board.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r = board.getBoundingClientRect(), row = Math.floor(i/6);
    return {x:r.left+(100+152*(i%6)+76*(row%2))*r.width/1040,
      y:r.top+(139+132*row)*r.height/684};
  },cell);
}

async function desktop({page,direct}) {
  await open(page,direct);
  const key = code => page.keyboard.press(code);
  await key('Enter');
  await page.clock.runFor(2500);
  assert.deepEqual(await read(page),start);
  await key('ArrowLeft');
  assert.deepEqual(await read(page),{...start,cursor:11});
  await key('ArrowRight');
  await key('ArrowUp');
  await key('ArrowUp');
  assert.deepEqual(await read(page),{...start,cursor:18});
  await key('ArrowDown');
  await key('ArrowDown');
  await key('ArrowRight');
  assert.deepEqual(await read(page),{...start,cursor:7});
  await key('Enter');
  assert.deepEqual(await read(page),preview);
  await chance(page,5);
  await key('Minus');
  await chance(page,4);
  await key('Equal');
  await chance(page,5);
  await page.clock.runFor(850);
  assert.deepEqual(await read(page),preview,'a preview spent an action');
  await key('Enter');
  spent(await read(page));
  await key('KeyP');
  const paused = await frozen(page);
  await key('KeyE');
  await key('KeyQ');
  await key('ArrowLeft');
  assert.deepEqual(await read(page),paused);
  await key('Enter');
  assert.equal((await read(page)).phase,'playing');
  await key('KeyE');
  const ended = await read(page);
  assert.equal(ended.tick,2);
  assert.equal(ended.round,2);
  assert.equal(ended.actions,3);
  await key('KeyR');
  assert.deepEqual(await read(page),start);
  await key('KeyQ');
  spent(await read(page),true);
  await key('KeyR');

  const a = await point(page,7), b = await point(page,1);
  const begin = async () => {
    await page.mouse.move(a.x,a.y);
    await page.mouse.down();
  };
  const cancelled = async name => {
    const s = await read(page);
    assert.equal(s.phase,'playing');
    assert.equal(s.tick,0,name);
    assert.equal(s.target,-1,name);
  };
  await begin();
  await page.mouse.move(b.x,b.y);
  await page.mouse.up();
  await cancelled('released over another province');
  for (const interruption of ['pause','blur']) {
    await begin();
    if (interruption==='pause') await key('KeyP');
    else await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await frozen(page);
    await key('Enter');
    await page.mouse.up();
    await cancelled(interruption+' left a pending pointer');
  }
  // A keyboard order supersedes an unfinished pointer gesture.
  await begin();
  await key('KeyE');
  await page.mouse.up();
  const passed = await read(page);
  assert.equal(passed.round,2);
  assert.equal(passed.tick,1);
  assert.equal(passed.target,-1,'release selected a target on the following round');
  await key('KeyR');
  await page.mouse.click(a.x,a.y);
  assert.deepEqual(await read(page),preview);
  await page.locator('#commit').click();
  spent(await read(page));
  await page.locator('#help').click();
  await page.locator('#guide[open]').waitFor();
  await frozen(page);
  await key('Escape');
  await page.locator('#guide').waitFor({state:'hidden'});
  await frozen(page);
  await page.locator('#restart').click();
  assert.deepEqual(await read(page),start);
  await page.locator('#back').click();
  assert.equal((await read(page)).phase,'ready');
}

// Native buttons dispatch click after pointerup even if the original
// action was hidden, resumed or replaced between pressing and releasing.
async function heldOrders({page,context,direct}) {
  await open(page,direct);
  const session = await context.newCDPSession(page);
  const touch = (type,...touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const key = code => page.keyboard.press(code);
  const failures = [];
  await key('Enter');
  const button = async id => {
    const box = await page.locator('#'+id).boundingBox();
    const x = box.x+box.width/2, y = box.y+box.height/2;
    assert.ok(x>0 && x<page.viewportSize().width && y>0 && y<page.viewportSize().height);
    return {x,y,id:1};
  };
  async function releaseCheck(label,release) {
    const before = await read(page);
    await release();
    await page.clock.runFor(100);
    const after = await read(page);
    if (!Object.keys(before).every(k => before[k]===after[k]))
      failures.push([label,before.tick,after.tick,before.target,after.target]);
  }
  try {
    for (const device of ['mouse','touch']) {
      const press = async id => {
        const {x,y} = await button(id);
        if (device==='touch') return touch('touchStart',{x,y,id:1});
        await page.mouse.move(x,y);
        await page.mouse.down();
      };
      const release = () => device==='touch' ? touch('touchEnd') : page.mouse.up();
      for (const id of ['pass','recruit','commit']) {
        await key('KeyR');
        if (id==='commit') {
          await key('ArrowRight');
          await key('Enter');
          await chance(page,5);
        }
        await press(id);
        await key('KeyP');
        await frozen(page);
        await key('KeyP');
        assert.deepEqual(await read(page),id==='commit'?preview:start);
        await releaseCheck(device+' '+id+' after pause',release);
      }

      await key('KeyR');
      await press('pass');
      await key('KeyE');
      assert.equal((await read(page)).round,2);
      await releaseCheck(device+' pass after keyboard pass',release);

      await key('KeyR');
      await key('ArrowRight');
      await key('Enter');
      await press('commit');
      await key('Minus');
      await chance(page,4);
      await releaseCheck(device+' commit after changing count',release);
      // The next fresh click must still be accepted.
      await key('KeyR');
      await press('recruit');
      await release();
      spent(await read(page),true);
    }
    // Start on the toolbar, then touch the chart. Also test the reverse.
    for (const first of ['pass','board']) {
      await key('KeyR');
      const points = [await button('pass'),await point(page,7)];
      if (first==='board') points.reverse();
      const [a,b] = points.map((p,i)=>({...p,id:i+1}));
      await touch('touchStart',a);
      await touch('touchStart',a,b);
      assert.deepEqual(await read(page),start);
      await releaseCheck(first+' then second contact',()=>touch('touchEnd'));
    }
    await key('KeyR');
    await page.locator('#recruit').focus();
    await key('Enter');
    spent(await read(page),true);
    assert.deepEqual(failures,[],'A cancelled button interaction spent an order or changed the preview');
  } finally { await session.detach(); }
}

async function controller({page,direct}) {
  await page.addInitScript(() => {
    const pad = {index:0,id:'Worldlines test',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},(_,i) => ({pressed:i===0,value:Number(i===0)}))};
    Object.defineProperty(navigator,'getGamepads',{value:() => [pad]});
  });
  await open(page,direct);
  const connect = on => page.evaluate(on => { navigator.getGamepads()[0].connected=on; }, on);
  async function hold(button=-1, stick=0) {
    await page.evaluate(([button,stick]) => {
      const [pad] = navigator.getGamepads();
      pad.axes[0] = stick;
      const held = Array.isArray(button) ? button : [button];
      pad.buttons.forEach((b,i) => { b.pressed=held.includes(i); b.value=Number(b.pressed); });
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
  assert.deepEqual(await read(page),start);
  assert.equal((await press(15)).cursor,7);
  assert.equal((await press(-1,-.9)).cursor,6);
  assert.equal((await press(-1,.9)).cursor,7);
  assert.deepEqual(await press(0),preview);
  await page.clock.runFor(550);
  assert.deepEqual(await hold(0),preview,'held A confirmed its own preview');
  await press(10);
  await chance(page,4);
  await press(11);
  await chance(page,5);
  const cancelled = await press(1);
  assert.equal(cancelled.target,-1);
  assert.equal(cancelled.tick,0);
  assert.deepEqual(await press(3),start);
  await press(15);
  assert.deepEqual(await press(0),preview);
  spent(await press(0));
  assert.deepEqual(await press(3),start);
  for (const [button,gold,grain] of [[0,5,11],[2,10,3],[4,5,7]]) {
    await press(8);
    await hold([8,button]);
    await hold(8);
    const changed = await hold();
    assert.equal(changed.tick,1,'View chord must issue one command');
    assert.equal(changed.gold,gold);
    assert.equal(changed.grain,grain);
    assert.equal(changed.actions,2);
    assert.equal(await page.locator('#transfer').getAttribute('aria-pressed'),'false');
    assert.deepEqual(await press(3),start);
  }
  const hired = await press(4);
  spent(hired,true);
  assert.deepEqual(await hold(4),hired,'held bumper spent another action');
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
    for (const el of document.querySelectorAll('button, select, input, summary, nav a, #board')) {
      if (!el.getClientRects().length) continue;
      const cells = el.id === 'board' ? [[100,139],[860,139],[176,535],[936,535],[520,342]] : [[520,342]];
      for (const [x,y] of cells) {
        const tall = el.getBoundingClientRect().height > innerHeight;
        const block = tall && y!==342 ? (y<342 ? 'start' : 'end') : 'center';
        el.scrollIntoView({block,inline:'nearest',behavior:'instant'});
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x+x*r.width/1040,r.y+y*r.height/684);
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
  await reachable(page,'390×844 briefing, skirmish closed');
  await page.locator('#custom summary').tap();
  await page.locator('#custom[open] #sail').waitFor();
  await reachable(page,'390×844 briefing, skirmish open');
  await page.locator('#custom summary').tap();
  await page.locator('#start').tap();
  assert.deepEqual(await read(page),start);
  const session = await context.newCDPSession(page);
  const touch = (type,...touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const a = {...await point(page,7),id:1}, b = {...await point(page,1),id:1};
  const cancelled = async label => {
    const state = await read(page);
    assert.equal(state.target,-1,label);
    assert.equal(state.tick,0,label);
  };
  await touch('touchStart',a);
  await touch('touchCancel');
  await cancelled('cancelled tap selected a target');
  await touch('touchStart',a);
  await touch('touchMove',b);
  await touch('touchEnd');
  await cancelled('drag selected a target');
  const sound = await page.locator('#sound').boundingBox();
  const other = {x:sound.x+sound.width/2,y:sound.y+sound.height/2,id:2};
  assert.ok(other.y>0 && other.y<page.viewportSize().height);
  for (const second of [{...b,id:2},other]) {
    await touch('touchStart',a);
    await touch('touchStart',a,second);
    await touch('touchEnd');
    await cancelled('second contact confirmed the primary tap');
  }
  const previewTarget = async () => {
    const {x,y} = await point(page,7);
    await page.touchscreen.tap(x,y);
    assert.deepEqual(await read(page),preview);
  };
  await previewTarget();
  await page.locator('#minus').tap();
  await chance(page,4);
  await page.locator('#plus').tap();
  await chance(page,5);
  await page.screenshot({path:join(artifacts,'worldlines-touch.jpg'),quality:92,fullPage:true});
  await page.locator('#commit').tap();
  spent(await read(page));
  await page.locator('#pass').tap();
  assert.equal((await read(page)).round,2);
  await page.locator('#pause').tap();
  await frozen(page);
  await page.locator('#resume').tap();
  assert.equal((await read(page)).round,2);
  await page.locator('#restart').tap();
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    const size = width+'×'+height;
    await previewTarget();
    await reachable(page,size);
    await page.locator('#commit').tap();
    spent(await read(page));
    await page.locator('#restart').tap();
    assert.deepEqual(await read(page),start,'stale order or selection at '+size);
  }

  // Landscape phones can show a board taller than the viewport. A gesture
  // starting over a province must scroll to the controls and cancel the tap.
  await page.setViewportSize({width:640,height:360});
  const {x,y} = await point(page,13);
  const top = await page.evaluate(() => scrollY);
  await touch('touchStart',{x,y,id:1});
  for (let i=1;i<=6;i++) await touch('touchMove',{x,y:y-24*i,id:1});
  await touch('touchEnd');
  await session.detach();
  await page.waitForFunction(top => scrollY>top+30,top,{timeout:3000});
  assert.deepEqual(await read(page),start,'pan across board selected a province');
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
  await page.locator('#recruit').click();
  spent(await read(page),true);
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

export async function worldlinesDevices(options) {
  await controlled(options,heldOrders,{hasTouch:true});
  await controlled(options,desktop);
  await controlled(options,controller);
  await controlled(options,sound);
  await controlled(options,mobile,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Worldlines keyboard, mouse, virtual pad, touch, interruption, audio and',sizes.length,'viewports passed');
}
