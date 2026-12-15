// SPDX-License-Identifier: Apache-2.0
// Uses the same isolated browser and fixed wall-clock setup as Frontline Works.
import assert from 'node:assert/strict';
import {join} from 'node:path';

const sizes = [[320,480], [320,568], [375,568], [390,844], [412,915], [540,541], [568,320],
  [640,360], [768,580], [768,729], [844,390], [900,560], [1024,600], [1366,551], [1366,768], [1440,900]];

export async function controlled({browser, url, direct, artifacts}, run, settings = {}) {
  const address = direct ?? new URL('mech-rts/', url).href;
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

async function open(page, direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  assert.equal((await read(page)).phase, 'ready');
}

const read = page => page.evaluate(() => {
  const {phase,tick,selected,units,queue,glass,notes,rival,speed,stage} = document.documentElement.dataset;
  return {phase,tick:+tick,selected:+selected,units:+units,queue:+queue,glass:+glass,
    notes:+notes,rival:+rival,speed:+speed,stage:+stage};
});
async function frozen(page) {
  const parked=await read(page);
  assert.equal(parked.phase,'paused');
  await page.clock.runFor(320);
  assert.deepEqual(await read(page),parked);
  return parked;
}

// The 19 × 11 playable cells sit inside a 1140 × 630 canvas with a top margin.
// Drive input at their displayed centres, including when the device scrolls.
async function point(page,x,y) {
  return page.locator('#board').evaluate((canvas,[x,y])=>{
    canvas.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=canvas.getBoundingClientRect();
    return {x:r.x+(60*x+30)*r.width/1140,y:r.y+(52*y+45)*r.height/630};
  },[x,y]);
}
async function click(page,x,y,button='left') {
  const p=await point(page,x,y);
  await page.mouse.click(p.x,p.y,{button});
}
async function tap(page,x,y) {
  const p=await point(page,x,y);
  await page.touchscreen.tap(p.x,p.y);
}

async function reachable(page,size) {
  const issues=await page.evaluate(()=>{
    const missed=[];
    if (document.documentElement.scrollWidth>innerWidth)missed.push('horizontal overflow');
    // Vertical scrolling is allowed. Every exposed control must fit across
    // the viewport, including the outermost grid cells on a tall board.
    for(const el of document.querySelectorAll('main button,main select,main a,#board')) {
      if(!el.getClientRects().length)continue;
      const points=el.id==='board'?[[30,45],[1110,45],[30,565],[1110,565],[570,315]]:[[570,315]];
      for(const [x,y] of points) {
        const tall=el.getBoundingClientRect().height>innerHeight;
        const block=tall && y!==315 ? (y<315?'start':'end'):'center';
        el.scrollIntoView({block,inline:'nearest',behavior:'instant'});
        const r=el.getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+x*r.width/1140,r.y+y*r.height/630);
        if(!r.width || !r.height || r.left < -1 || r.right>innerWidth+1 ||
            (el.id!=='board'&&(r.top < -1||r.bottom>innerHeight+1)) || !el.contains(hit))
          missed.push([el.id || el.textContent,x,y,r.left,r.top,r.right,r.bottom,hit?.id]);
      }
    }
    return missed;
  });
  assert.deepEqual(issues,[],size+' '+JSON.stringify(issues));
}

async function mobile({page,context,direct,artifacts}) {
  await open(page,direct);
  await reachable(page,'touch briefing');
  await page.locator('#start').tap();
  const session=await context.newCDPSession(page);
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const swift={...await point(page,3,5),id:1};
  await touch('touchStart',swift);
  await touch('touchCancel');
  assert.equal((await read(page)).selected,0,'cancelled tap reached a frame');

  const start={...await point(page,1,3),id:1}, end={...await point(page,4,6),id:1};
  await touch('touchStart',start);
  await touch('touchMove',end);
  await touch('touchCancel');
  assert.equal((await read(page)).selected,0,'cancelled box committed a group');
  await touch('touchStart',swift);
  await touch('touchStart',swift,{...end,id:2});
  await touch('touchEnd');
  assert.equal((await read(page)).selected,0,'second contact confirmed a primary tap');

  await touch('touchStart',start);
  await touch('touchMove',end);
  await touch('touchEnd');
  assert.equal((await read(page)).selected,2);
  await session.detach();
  // Switch back to individual selection with an ordinary board tap. This
  // also separates the CDP drag from native button activation on mobile.
  await tap(page,3,5);
  assert.equal((await read(page)).selected,1);
  await page.locator('#rally').tap();
  assert.equal((await read(page)).selected,2);
  await page.locator('#assign').tap();
  assert.equal(await page.locator('#assign').getAttribute('aria-pressed'),'true');
  await page.locator('#wing1').tap();
  await page.locator('#clear').tap();
  assert.equal((await read(page)).selected,0);
  await page.locator('#wing1').tap();
  assert.equal((await read(page)).selected,2);
  await page.locator('#march').tap();
  await tap(page,9,5);
  await page.locator('#train').tap();
  await page.clock.runFor(650);
  assert.equal((await read(page)).queue,1);
  await page.screenshot({path:join(artifacts,'citadel-touch.jpg'),quality:92,fullPage:true});
  await page.locator('#pause').tap();
  await frozen(page);
  await page.locator('#resume').tap();
  assert.equal((await read(page)).phase,'playing');
  await page.locator('#restart').tap();

  for(const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    const size=width+'×'+height;
    await reachable(page,size);
    await tap(page,3,5);
    assert.equal((await read(page)).selected,1,'missed frame at '+size);
    await page.locator('#train').tap();
    assert.equal((await read(page)).queue,1,'failed to assemble at '+size);
    await page.locator('#restart').tap();
    const reset=await read(page);
    assert.equal(reset.selected,0,'stale selection at '+size);
    assert.equal(reset.queue,0,'stale work at '+size);
    assert.equal(reset.glass,180,'stale balance at '+size);
  }
}

async function controller({page,direct}) {
  await page.addInitScript(()=>{
    const pad={index:0,id:'Citadel test',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},(_,i)=>({pressed:i===0,value:Number(i===0)}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  });
  await open(page,direct);
  const connect=connected=>page.evaluate(on=>{navigator.getGamepads()[0].connected=on;},connected);
  async function hold(button=-1,stick=0) {
    await page.evaluate(([button,stick])=>{
      const [pad]=navigator.getGamepads();
      pad.axes[0]=stick;
      pad.buttons.forEach((b,i)=>{b.pressed=i===button;b.value=Number(b.pressed);});
    },[button,stick]);
    await page.clock.runFor(66);
    return read(page);
  }
  assert.equal((await hold(0)).phase,'ready','A held at connection launched');
  await hold();
  const fresh=await hold(0);
  assert.equal(fresh.phase,'playing');
  assert.equal(fresh.selected,0);
  await hold();
  await hold(4);
  assert.equal(await page.locator('.pad').getAttribute('id'),'train');
  await hold();
  assert.equal((await hold(7)).queue,1);
  await hold();
  await hold(5);
  assert.equal(await page.locator('.pad').getAttribute('id'),'cancel');
  await hold();
  assert.equal((await hold(7)).queue,0);
  await hold();
  await hold(15);
  await hold();
  await hold(-1,.8);
  await hold();
  assert.equal((await hold(0)).selected,1,'D-pad and stick failed to reach Swift');
  await hold();
  assert.equal((await hold(1)).selected,0);
  await hold();
  assert.equal((await hold(2)).selected,2);
  await hold();
  assert.equal((await hold(6)).speed,2);
  assert.equal((await hold(6)).speed,2,'held trigger retriggered');
  await hold();
  await hold(9);
  await frozen(page);
  await hold();
  assert.equal((await hold(9)).phase,'playing');
  await hold();
  assert.equal((await hold(3)).selected,0);
  await hold();
  assert.equal((await hold(2)).selected,2);
  await connect(false);
  await page.clock.runFor(66);
  const parked=await frozen(page);
  await connect(true);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false});
    window.dispatchEvent(new Event('blur'));
  });
  await hold();
  assert.deepEqual(await hold(3),parked,'background Y restarted');
  await page.evaluate(()=>{delete document.hasFocus;});
  assert.deepEqual(await hold(3),parked,'held Y restarted on refocus');
  await hold();
  for(const button of [0,3,9]) {
    await connect(false);
    await page.clock.runFor(66);
    await connect(true);
    assert.deepEqual(await hold(button),parked,'held button '+button+' passed reconnect');
    assert.deepEqual(await hold(-1,.9),parked);
    assert.deepEqual(await hold(9,.9),parked,'stick motion armed Start');
    assert.deepEqual(await hold(),parked);
  }
  assert.equal((await hold(9)).phase,'playing');
  await hold();
  assert.equal((await hold(2)).selected,2);
  await hold(-1,.8);
  assert.equal((await hold(1,.8)).selected,0);
  await hold(-1,.8);
  assert.equal((await hold(9,.8)).phase,'paused','ordinary clear disarmed Start');
}

async function sound({page,direct}) {
  await open(page,direct);
  await page.evaluate(()=>{
    window.tracks=[];
    const proto=AudioBufferSourceNode.prototype;
    for(const type of ['start','stop']) {
      const real=proto[type];
      proto[type]=function(...args) {
        tracks.push([type,this.loop,this.buffer.numberOfChannels]);
        return real.apply(this,args);
      };
    }
  });
  await page.locator('#start').click();
  assert.deepEqual(await page.evaluate(()=>window.tracks),[]);
  await page.locator('#sound').click();
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await page.keyboard.press('KeyQ');
  assert.equal((await read(page)).queue,1);
  await page.locator('#pause').click();
  const events=await page.evaluate(()=>window.tracks);
  assert.ok(events.some(([type,loop,n])=>type==='start'&&loop&&n===2));
  assert.ok(events.some(([type,loop,n])=>type==='start'&&!loop&&n===2));
  assert.ok(events.some(([type,loop])=>type==='stop'&&loop));
  await page.locator('#resume').click();
  await page.locator('#sound').click();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  const stopped=await page.evaluate(()=>window.tracks);
  assert.deepEqual(stopped.filter(([,loop])=>loop).map(([type])=>type),['start','stop','start','stop']);
  await page.keyboard.press('KeyA');
  await page.keyboard.press('KeyX');
  assert.deepEqual(await page.evaluate(()=>window.tracks),stopped);
}

async function desktop({page,direct}) {
  await open(page,direct);
  const key=k=>page.keyboard.press(k);
  const message=()=>page.locator('#message').innerText();
  await key('Enter');
  const fresh=await read(page);
  assert.deepEqual(fresh,{phase:'playing',tick:0,selected:0,units:2,queue:0,glass:180,notes:0,rival:0,speed:1,stage:0});
  assert.equal(await page.evaluate(()=>document.activeElement.id),'board');
  await key('ArrowRight');
  await key('ArrowRight');
  await key('Enter');
  assert.match(await page.locator('#roster').innerText(),/Swift/);
  await key('KeyC');
  await key('KeyU');
  assert.match(await page.locator('#roster').innerText(),/Swift.*Beam/);
  assert.equal((await read(page)).glass,147);
  await key('KeyR');
  assert.deepEqual(await read(page),fresh);

  const a=await point(page,1,3),b=await point(page,4,6);
  async function drag() {
    await page.mouse.move(a.x,a.y);
    await page.mouse.down();
    await page.mouse.move(b.x,b.y,{steps:3});
  }
  await drag();
  await key('Escape');
  await page.mouse.up();
  assert.equal((await read(page)).selected,0,'release committed a cancelled drag');
  await drag();
  await page.mouse.up();
  assert.equal((await read(page)).selected,2);
  await key('Shift+Digit1');
  await key('Escape');
  await key('Digit1');
  assert.equal((await read(page)).selected,2);
  await click(page,9,5,'right');
  assert.match(await message(),/^March/);
  await key('KeyE');
  await click(page,8,4);
  assert.match(await message(),/^Rush/);
  await key('KeyH');
  assert.match(await message(),/^Hold/);
  await click(page,3,5);
  assert.equal((await read(page)).selected,1);
  await page.keyboard.down('Shift');
  await click(page,2,4);
  await page.keyboard.up('Shift');
  assert.equal((await read(page)).selected,2);

  await key('Escape');
  await drag();
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const parked=await frozen(page);
  assert.equal(parked.selected,0);
  await key('KeyP');
  await page.mouse.up();
  assert.equal((await read(page)).selected,0,'old drag survived blur');
  await key('KeyQ');
  assert.equal((await read(page)).glass,132);
  assert.equal((await read(page)).queue,1);
  await page.locator('#help').click();
  await page.locator('#guide[open]').waitFor();
  const waiting=await frozen(page);
  for(const k of ['KeyP','KeyR','KeyA','KeyX'])await key(k);
  assert.deepEqual(await frozen(page),waiting,'guide allowed commands');
  await key('Escape');
  await page.locator('#guide').waitFor({state:'hidden'});
  assert.equal((await read(page)).phase,'paused');
  await page.locator('#resume').click();
  await key('KeyX');
  assert.deepEqual(await read(page),fresh);
  await page.locator('#rally').focus();
  await key('Enter');
  assert.equal((await read(page)).selected,2,'native button lost Enter');
  await key('KeyP');
  await page.locator('#restart').focus();
  await key('Space');
  assert.deepEqual(await read(page),fresh);

  // A gesture begun before entering build mode cannot buy a site on release.
  const vent=await point(page,3,2);
  await page.mouse.move(vent.x,vent.y);
  await page.mouse.down();
  await key('KeyT');
  await page.mouse.up();
  assert.deepEqual(await read(page),fresh,'stale pointer release spent glass');
  assert.equal(await page.locator('html').getAttribute('data-bases'),'1');
  await click(page,3,5);
  assert.equal((await read(page)).glass,180,'invalid tap charged');
  await click(page,3,2);
  assert.equal((await read(page)).glass,134);
  assert.equal(await page.locator('html').getAttribute('data-bases'),'2');
  await page.locator('#bay').click();
  await click(page,4,4);
  assert.equal((await read(page)).glass,62);
  let delta=0;
  for(const speed of [1,2,4]) {
    if(speed!==1)await key('KeyF');
    const previous=await read(page);
    assert.equal(previous.speed,speed);
    await page.clock.runFor(450);
    const n=(await read(page)).tick-previous.tick;
    assert.ok(n>delta);
    delta=n;
  }
  await page.clock.runFor(890);
  await key('KeyW');
  assert.match(await page.locator('#factory').innerText(),/^Bay/);
  await key('KeyQ');
  await page.clock.runFor(650);
  assert.equal((await read(page)).units,3);
  assert.equal((await read(page)).queue,0);
  await page.locator('#speed').click();
  const slow=await read(page);
  assert.equal(slow.speed,.5);
  await page.clock.runFor(450);
  assert.ok([2,3].includes((await read(page)).tick-slow.tick));
  await key('KeyF');
  assert.equal((await read(page)).speed,1);

  await page.locator('#back').click();
  await page.selectOption('#mode','skirmish');
  await page.selectOption('#style','warden');
  await page.selectOption('#stock','260');
  await page.locator('#start').click();
  assert.equal((await read(page)).glass,260);
  assert.equal((await read(page)).units,3);

  // Shift must pick a different frame on the second visit to the same
  // occupied cell. Both Swift and Atlas remain individually selectable.
  await click(page,3,5);
  await key('KeyM');
  await click(page,2,4);
  await page.clock.runFor(700);
  await click(page,2,6);
  assert.match(await page.locator('#roster').innerText(),/Spire/);
  await page.keyboard.down('Shift');
  for(const count of [2,3]) {
    await click(page,2,4);
    assert.equal((await read(page)).selected,count,'missed stacked frame');
  }
  await page.keyboard.up('Shift');
  await key('Escape');
  await click(page,2,4);
  const first=await page.locator('#roster').innerText();
  await click(page,2,4);
  const second=await page.locator('#roster').innerText();
  assert.deepEqual([first,second].map(name=>name.split(' ')[0]).sort(),['Atlas','Swift']);

  for (const k of ['KeyZ','KeyC','KeyN','KeyQ'])await key(k);
  assert.equal((await read(page)).glass,171);
  assert.match(await page.locator('#job').innerText(),/Atlas/);
  await page.locator('#cancel').click();
  assert.equal((await read(page)).glass,260);
  await page.locator('#back').click();
  await page.selectOption('#mode','campaign');
  await page.locator('#start').click();
  assert.deepEqual(await read(page),fresh);
}

export async function citadelDevices(options) {
  await controlled(options,desktop,{reducedMotion:'no-preference'});
  await controlled(options,mobile,{hasTouch:true,isMobile:true,viewport:{width:375,height:568}});
  await controlled(options,controller);
  await controlled(options,sound);
  console.log('Iron Citadel keyboard, mouse, touch, pad, interruption, audio and',sizes.length,'viewports passed');
}
