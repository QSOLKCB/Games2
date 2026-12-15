// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Worldlines.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('future-detective/', url).href;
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
  const {phase,tick,time,at,stage,cursor,panel,who,pins,found,checked} = document.documentElement.dataset;
  return {phase,tick:+tick,time:+time,at:+at,stage:+stage,cursor:+cursor,panel,who:+who,pins,found,checked};
});
const start = {phase:'playing',tick:0,time:14,at:0,stage:0,cursor:0,panel:'map',who:-1,pins:'',found:'',checked:'false'};
const searched = {...start,tick:1,time:13,found:'0'};
const ride = (at=1) => ({...start,tick:1,time:13,at,cursor:at});
const choir = {...ride(3),tick:2,time:12,found:'3'};
const verified = {...choir,tick:3,time:11,checked:'true'};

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

// Use independent printed station coordinates, transformed to CSS pixels.
async function point(page,i) {
  return page.locator('#board').evaluate((board,id) => {
    board.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r = board.getBoundingClientRect();
    return {x:r.left+(146+334*(id%3))*r.width/960,
      y:r.top+(133+270*Math.floor(id/3))*r.height/540};
  },i);
}

async function desktop({page,direct}) {
  await open(page,direct);
  const key = code => page.keyboard.press(code);
  await key('Enter');
  await page.clock.runFor(2500);
  assert.deepEqual(await read(page),start,'waiting consumed time');
  await key('ArrowLeft');
  assert.deepEqual(await read(page),{...start,cursor:2});
  await key('Enter');
  assert.equal((await read(page)).tick,0,'nonadjacent trip spent a turn');
  await key('KeyR');
  await key('ArrowUp');
  assert.deepEqual(await read(page),{...start,cursor:3});
  await key('ArrowDown');
  await key('ArrowRight');
  assert.deepEqual(await read(page),{...start,cursor:1});
  await key('Enter');
  assert.deepEqual(await read(page),ride());
  await key('KeyP');
  const paused = await frozen(page);
  for (const code of ['KeyX','KeyC','Digit3','ArrowLeft']) await key(code);
  assert.deepEqual(await read(page),paused);
  await key('Enter');
  assert.deepEqual(await read(page),ride());
  await key('KeyR');
  assert.deepEqual(await read(page),start);
  await key('KeyC');
  assert.deepEqual(await read(page),start,'witness tip checked at Dial House');
  await key('KeyX');
  assert.deepEqual(await read(page),searched);
  await key('KeyX');
  assert.deepEqual(await read(page),searched,'duplicate search spent an hour');
  for (const [code,panel] of [['Digit2','book'],['Digit3','cast'],['Digit4','line'],['Digit5','file']]) {
    await key(code);
    assert.equal((await read(page)).panel,panel);
    await key('Escape');
    assert.deepEqual(await read(page),searched);
  }
  await key('KeyR');
  await key('ArrowDown');
  await key('Enter');
  assert.deepEqual(await read(page),ride(3));
  await key('KeyC');
  assert.deepEqual(await read(page),ride(3),'verification before searching');
  await key('KeyX');
  assert.deepEqual(await read(page),choir);
  await key('KeyC');
  assert.deepEqual(await read(page),verified);
  await key('KeyC');
  assert.deepEqual(await read(page),verified,'duplicate tip check');
  await key('KeyR');

  const a = await point(page,1), b = await point(page,3);
  const begin = async () => {
    await page.mouse.move(a.x,a.y);
    await page.mouse.down();
  };
  await begin();
  await page.mouse.move(b.x,b.y);
  await page.mouse.up();
  assert.deepEqual(await read(page),start,'drag took a train');
  for (const interruption of ['pause','blur']) {
    await begin();
    if (interruption==='pause') await key('KeyP');
    else await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await frozen(page);
    await key('Enter');
    await page.mouse.up();
    assert.deepEqual(await read(page),start,interruption+' left a pending trip');
  }
  await begin();
  await key('KeyX');
  await page.mouse.up();
  assert.deepEqual(await read(page),searched,'release took a train after a keyboard search');
  await page.mouse.click(a.x,a.y);
  assert.deepEqual(await read(page),{...searched,tick:2,time:12,cursor:1,at:1});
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


// A native button can receive its click after the pointer's original
// command has been superseded, even across a pause and resume.
async function heldOrders({page,context,direct}) {
  await open(page,direct);
  const session = await context.newCDPSession(page);
  const touch = (type,...touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const key = code => page.keyboard.press(code);
  await key('Enter');
  const button = async id => {
    const box = await page.locator('#'+id).boundingBox();
    const x = box.x+box.width/2, y = box.y+box.height/2;
    assert.ok(x>0 && x<page.viewportSize().width && y>0 && y<page.viewportSize().height);
    return {x,y,id:1};
  };
  try {
    for (const device of ['mouse','touch']) {
      const press = async id => {
        const {x,y} = await button(id);
        if (device==='touch') return touch('touchStart',{x,y,id:1});
        await page.mouse.move(x,y);
        await page.mouse.down();
      };
      const release = () => device==='touch' ? touch('touchEnd') : page.mouse.up();
      for (const id of ['search','check']) {
        await key('KeyR');
        if (id==='check') {
          await key('ArrowDown');
          await key('Enter');
          await key('KeyX');
        }
        const expected = id==='check'?choir:start;
        assert.deepEqual(await read(page),expected);
        assert.ok(await page.locator('#'+id).isEnabled());
        await press(id);
        await key('KeyP');
        await frozen(page);
        await key('KeyP');
        assert.deepEqual(await read(page),expected);
        await release();
        await page.clock.runFor(100);
        assert.deepEqual(await read(page),expected,device+' stale '+id+' after pause');
      }
      // Both the original and the new stations can be searched.
      await key('KeyR');
      await press('search');
      await key('ArrowRight');
      await key('Enter');
      assert.deepEqual(await read(page),ride());
      await release();
      assert.deepEqual(await read(page),ride(),device+' stale search after trip');
      await key('KeyR');
      await press('search');
      await release();
      assert.deepEqual(await read(page),searched,device+' fresh search failed');
    }
    for (const first of ['search','board']) {
      await key('KeyR');
      const points = [await button('search'),await point(page,1)];
      if (first==='board') points.reverse();
      const [a,b] = points.map((p,i)=>({...p,id:i+1}));
      await touch('touchStart',a);
      await touch('touchStart',a,b);
      await touch('touchEnd');
      assert.deepEqual(await read(page),start,first+' then second touch spent time');
    }
    await page.locator('#search').focus();
    await key('Enter');
    assert.deepEqual(await read(page),searched,'native keyboard button activation failed');
  } finally { await session.detach(); }
}

async function controller({page,direct}) {
  await page.addInitScript(() => {
    const pad = {index:0,id:'Cipher test',mapping:'standard',connected:true,axes:[0,0,0,0],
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

  assert.equal((await press(15)).cursor,1);
  assert.equal((await press(-1,-.9)).cursor,0);
  assert.equal((await press(-1,.9)).cursor,1);
  assert.deepEqual(await press(0),ride());
  await page.clock.runFor(550);
  assert.deepEqual(await hold(0),ride(),'held A spent an extra hour');
  assert.deepEqual(await press(3),start);
  assert.deepEqual(await press(2),searched);
  assert.deepEqual(await hold(2),searched,'held X spent an extra hour');
  for (const [button,panel] of [[4,'book'],[7,'cast'],[6,'line'],[8,'file']]) {
    assert.equal((await press(button)).panel,panel);
    assert.deepEqual(await press(1),searched);
  }
  assert.deepEqual(await press(3),start);
  await press(13);
  assert.deepEqual(await press(0),ride(3));
  assert.deepEqual(await press(2),choir);
  assert.deepEqual(await press(5),verified);
  await press(9);
  await frozen(page);
  assert.deepEqual(await press(9),verified);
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
  assert.deepEqual(await press(9),verified);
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
      const cells = el.id === 'board' ? [[146,133],[480,133],[814,133],[146,403],[480,403],[814,403]] : [[480,270]];
      for (const [x,y] of cells) {
        const tall = el.getBoundingClientRect().height > innerHeight;
        const block = tall && y!==270 ? (y<270 ? 'start' : 'end') : 'center';
        el.scrollIntoView({block,inline:'nearest',behavior:'instant'});
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x+x*r.width/960,r.y+y*r.height/540);
        if (!r.width || !r.height || r.left < -1 || r.right > innerWidth+1 ||
            (el.id !== 'board' && (r.top < -1 || r.bottom > innerHeight+1)) || !el.contains(hit))
          missed.push([el.id || el.textContent,x,y,r.left,r.top,r.right,r.bottom,hit?.id]);
      }
    }
    return missed;
  });
  assert.deepEqual(issues,[],size+' '+JSON.stringify(issues));
}


// Small screens must offer Resume without scrolling past a live worksheet.
// Try to focus the controls before Enter so a stale button cannot swallow it.
async function pausedPanels({page,direct}) {
  await open(page,direct);
  for (const selector of ['#start','#search','#cast','[data-who="6"]','#line','[data-event="0"]'])
    await page.locator(selector).tap();
  const issues = [];
  for (const panel of ['book','cast','line','file']) {
    await page.locator('#'+panel).tap();
    const active = {...searched,panel,who:6,pins:'0'};
    assert.deepEqual(await read(page),active);
    await page.keyboard.press('KeyP');
    assert.deepEqual(await frozen(page),{...active,phase:'paused'});
    const problems = await page.evaluate(() => {
      const workspace = document.querySelector('#workspace'), resume = document.querySelector('#resume');
      const errors = new Set(), rect = resume.getBoundingClientRect();
      const hit = r => document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      if (resume.disabled || !rect.width || !rect.height || rect.top<0 || rect.bottom>innerHeight ||
          rect.left<0 || rect.right>innerWidth || !resume.contains(hit(rect))) errors.add('Resume unreachable');
      for (const node of [workspace,...workspace.querySelectorAll('button,[tabindex]')]) {
        const box = node.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        if (workspace.contains(hit(box))) errors.add('workspace receives pointer input');
        node.focus({preventScroll:true});
        if (workspace.contains(document.activeElement)) errors.add('workspace receives focus');
      }
      return [...errors];
    });
    await page.keyboard.press('Enter');
    if ((await read(page)).phase==='paused') {
      problems.push('Enter did not resume');
      await page.keyboard.press('KeyP');
    }
    if (problems.length) issues.push([panel,...problems]);
    assert.deepEqual(await read(page),active);
  }
  assert.deepEqual(issues,[]);
}

async function mobile({page,context,direct,artifacts}) {
  await open(page,direct);
  await reachable(page,'390×844 briefing');
  const tap = id => page.locator('#'+id).tap();
  await tap('start');
  assert.deepEqual(await read(page),start);
  const session = await context.newCDPSession(page);
  const touch = (type,...touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const a = {...await point(page,1),id:1}, b = {...await point(page,3),id:1};
  await touch('touchStart',a);
  await touch('touchCancel');
  assert.deepEqual(await read(page),start,'cancelled touch spent a turn');
  await touch('touchStart',a);
  await touch('touchMove',b);
  await touch('touchEnd');
  assert.deepEqual(await read(page),start,'drag took a train');
  const sound = await page.locator('#sound').boundingBox();
  const other = {x:sound.x+sound.width/2,y:sound.y+sound.height/2,id:2};
  assert.ok(other.y>0 && other.y<page.viewportSize().height);
  for (const second of [{...b,id:2},other]) {
    await touch('touchStart',a);
    await touch('touchStart',a,second);
    await touch('touchEnd');
    assert.deepEqual(await read(page),start,'second contact confirmed the primary tap');
  }
  const travel = async i => {
    const {x,y} = await point(page,i);
    await page.touchscreen.tap(x,y);
  };
  await travel(4);
  assert.equal((await read(page)).tick,0,'unlinked station took a fare');
  await travel(3);
  assert.deepEqual(await read(page),ride(3));
  await tap('search');
  assert.deepEqual(await read(page),choir);
  await tap('check');
  assert.deepEqual(await read(page),verified);
  await page.screenshot({path:join(artifacts,'cipher-touch.jpg'),quality:92,fullPage:true});
  await tap('pause');
  await frozen(page);
  await tap('resume');
  assert.deepEqual(await read(page),verified);
  await tap('restart');
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    const size = width+'×'+height;
    await travel(1);
    assert.deepEqual(await read(page),ride(),size);
    await reachable(page,size);
    await tap('search');
    assert.deepEqual(await read(page),{...ride(),time:12,tick:2,found:'1'});
    await tap('restart');
    assert.deepEqual(await read(page),start,'stale case at '+size);
  }

  // An upward pan starting at the lower row must reach the controls.
  await page.setViewportSize({width:640,height:360});
  const {x,y} = await point(page,3);
  const top = await page.evaluate(() => scrollY);
  await touch('touchStart',{x,y,id:1});
  for (let i=1;i<=6;i++) await touch('touchMove',{x,y:y-24*i,id:1});
  await touch('touchEnd');
  await session.detach();
  await page.waitForFunction(top => scrollY>top+30,top,{timeout:3000});
  assert.deepEqual(await read(page),start,'pan across map took a train');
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
  await page.locator('#search').click();
  assert.deepEqual(await read(page),searched);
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
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.equal((await read(page)).at,1);
  assert.deepEqual(await tracks(),stopped);
}

export async function cipherDevices(options) {
  await controlled(options,pausedPanels,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  await controlled(options,heldOrders,{hasTouch:true});
  await controlled(options,desktop);
  await controlled(options,controller);
  await controlled(options,sound);
  await controlled(options,mobile,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  console.log('Cipher Atlas keyboard, mouse, virtual pad, touch, interruption, audio and',sizes.length,'viewports passed');
}
