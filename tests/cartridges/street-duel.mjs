// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {KEY, phase, newDuel, step} from '../../street-duel/src/duel.js';
import {CREW,COURTS} from '../../street-duel/src/league.js';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {route} from '../rival-driver.mjs';

const inspect=page=>page.evaluate(()=>rivalCircuit.inspect());
const progress='games2.street-duel.cleared.v1';
const lineup='games2.street-duel.couriers.v1';
const keys={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',palm:'KeyF',kick:'KeyG',cast:'KeyH',counter:'KeyR',burst:'KeyT'};
const picture=(page,dir,name)=>page.screenshot({path:join(dir,name+'.jpg'),quality:90,fullPage:true});
const mode=(page,name)=>page.locator('button[data-mode="'+name+'"]').click();
const click=(page,id)=>page.locator('#'+id).click();
const ready=page=>page.locator('html[data-ready="true"]').waitFor();
const installed=page=>page.locator('#offline[data-state="ready"]').waitFor();
const start=async page=>{await click(page,'start');await page.clock.runFor(50);};
const saved=page=>page.evaluate(key=>localStorage.getItem(key),progress);

export async function controlled(options, run, settings={}) {
  const {browser,url,artifacts}=options;
  const direct=options.direct ?? new URL('street-duel/',url).href;
  const context=await browser.newContext({viewport:{width:1220,height:860},reducedMotion:'reduce',...settings});
  const page=await context.newPage(),errors=[],outside=[];
  page.on('pageerror',e=>errors.push(e.message));
  context.on('request',r=>{if (new URL(r.url()).origin!==new URL(direct).origin) outside.push(r.url());});
  try {
    const now=new Date('2026-01-01T00:00:00Z');
    await page.clock.install({time:now});
    await page.clock.pauseAt(new Date(+now+2000));
    await run({context,page,direct,artifacts});
    assert.deepEqual(errors,[]);
    assert.deepEqual(outside,[]);
  } finally {await context.close();}
}

export async function play(options) {
  await fromCabinet(options,'street-duel','Rival Circuit',async page=>{
    assert.equal((await inspect(page)).stage,0);
    await click(page,'motion');await click(page,'sound');
    await page.waitForFunction(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='true');
    assert.ok(await page.locator('#field').evaluate(c=>c===document.activeElement));
    await click(page,'restart');
    await page.keyboard.press('KeyH');
    await page.waitForFunction(()=>rivalCircuit.inspect().stats[0].casts===1);
    await page.waitForFunction(()=>rivalCircuit.inspect().stats[0].damage>0);
    await page.keyboard.down('KeyD');
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await page.keyboard.up('KeyD');
    const stopped=await inspect(page);
    assert.equal(stopped.phase,'paused');
    assert.equal(stopped.players[0].last,0);
    await page.waitForTimeout(120);
    assert.deepEqual(await inspect(page),stopped);
    await click(page,'pause');
    await page.waitForFunction(t=>rivalCircuit.inspect().tick>t,stopped.tick);
  });
  await playDirect(options);
  await playDevices(options);
  await playCup(options);
}

// Compress only runs of unchanged keys. Browser time is controlled while the
// cartridge animates through its real requestAnimationFrame and device adapters.
export async function keyboard(page,tape,sample=async()=>{},checkpoint=0) {
  const held=new Set();
  let s=await inspect(page);
  assert.equal(s.tick,0);
  while(s.tick<tape.length) {
    const mask=tape[s.tick];
    let end=s.tick+1;
    while(end<tape.length && tape[end]===mask && end-s.tick<150)end++;
    if(s.tick<checkpoint)end=Math.min(end,checkpoint);
    await setKeys(page,held,Object.entries(keys).filter(([action])=>mask&KEY[action]).map(([,code])=>code));
    for(let i=0;i<8 && s.tick<end;i++) {
      await page.clock.runFor((end-s.tick)*16);
      s=await inspect(page);
    }
    assert.equal(s.tick,end,'court '+(s.stage+1)+' tick '+s.tick+' expected '+end+' '+s.phase);
    await sample(s);
  }
  await setKeys(page,held,[]);
  return s;
}

// Complete a fresh championship using natural inputs and earned progress.
// Stage six starts on a new navigation without connectivity.
export async function playCup(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await page.goto(direct);await ready(page);await installed(page);
    assert.equal(await saved(page),null);
    await click(page,'motion');await click(page,'start');
    for(const stage of COURTS.keys()) {
      const expected=newDuel({stage});
      let checkpoint=0;
      const tape=route(expected,(s,mask)=>{
        step(s,mask);
        if(!checkpoint && s.freeze>=4 && s.players[1].chain===2)checkpoint=s.tick+2;
      });
      const initial=await inspect(page);
      assert.equal(initial.stage,stage);
      assert.equal(initial.phase,'playing');
      let captured=false;
      const actual=await keyboard(page,tape,async s=>{
        if(s.tick===checkpoint) {
          assert.ok(s.freeze && s.players[1].chain===2);
          await picture(page,artifacts,'rival-court-'+(stage+1));
          captured=true;
        }
      },checkpoint);
      assert.ok(captured);
      assert.equal(actual.phase,'won');
      assert.deepEqual(actual,expected);
      assert.equal(await saved(page),String(stage+1));
      console.log('Rival Circuit',stage+1,actual.tick,actual.score.join('-'),JSON.stringify(actual.stats[0]));
      if(stage===4) {
        await context.setOffline(true);
        await page.goto('about:blank');await page.goto(direct+'#campaign');
        await ready(page);await installed(page);
        assert.equal((await inspect(page)).stage,5);
        assert.equal(await page.evaluate(()=>navigator.onLine),false);
        assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),direct+'service-worker.js');
        await click(page,'motion');await click(page,'start');
      } else if(stage!==9)await click(page,'advance');
    }
    assert.equal(await page.locator('#stage-choice option:disabled').count(),0);
    assert.match(await page.locator('#progress').textContent(),/Complete/);
    assert.equal(await page.locator('#advance').isVisible(),false);
    assert.equal(await page.locator('#result').textContent(),'Circuit champion!');
    await picture(page,artifacts,'rival-champion');
    await click(page,'restart');
    assert.deepEqual(await inspect(page),newDuel({stage:9}));
    await page.reload();await ready(page);
    assert.equal((await inspect(page)).stage,0);
    assert.equal(await saved(page),'10');
    await context.setOffline(false);
  });
}

async function championship({page,context,direct,artifacts}) {
  await page.goto(direct);await ready(page);await installed(page);
  assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.ready).scope),direct);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),9);
  assert.equal(await page.locator('#roster button').count(),10);
  for(const [i,c] of CREW.entries()) {
    await page.getByRole('button',{name:c.name,exact:true}).click();
    assert.equal((await inspect(page)).players[0].id,i);
    assert.ok((await page.locator('#signature').textContent()).includes(c.technique));
  }
  await page.getByRole('button',{name:'Mica',exact:true}).click();
  await picture(page,artifacts,'rival-roster');
  await start(page);
  await page.clock.runFor(32000);
  const loss=await inspect(page),idle=newDuel();
  while(idle.phase==='playing'&&idle.tick<14000)step(idle);
  assert.deepEqual(loss,idle);
  assert.equal(loss.phase,'lost');
  assert.deepEqual(loss.score,[0,2]);
  await page.clock.runFor(420);
  assert.deepEqual(await inspect(page),loss);
  assert.equal(await saved(page),null);
  await click(page,'restart');
  assert.deepEqual(await inspect(page),newDuel());
  const won=newDuel();
  const actual=await keyboard(page,route(won,step));
  assert.deepEqual(actual,won);
  assert.equal(actual.phase,'won');
  assert.equal(await saved(page),'1');
  assert.equal(await page.locator('#stage-choice option:disabled').count(),8);
  await click(page,'advance');
  assert.deepEqual(await inspect(page),newDuel({stage:1}));
  await context.setOffline(true);
  await page.goto('about:blank');await page.goto(direct+'#campaign');
  await ready(page);await installed(page);
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),direct+'service-worker.js');
  assert.equal((await inspect(page)).stage,1);
  assert.equal((await inspect(page)).phase,'ready');
  await start(page);
  await page.keyboard.press('KeyH');
  await page.clock.runFor(300);
  assert.equal((await inspect(page)).stats[0].casts,1);
  await click(page,'restart');
  assert.equal((await inspect(page)).stats[0].casts,0);
  await context.setOffline(false);
  await page.reload();await ready(page);
  assert.equal(await saved(page),'1');
  await page.locator('#stage-choice').selectOption('0');
  await start(page);
  await page.keyboard.down('KeyD');
  await page.clock.runFor(96);await click(page,'help');
  const paused=await inspect(page);
  assert.equal(paused.phase,'paused');
  assert.equal(paused.players[0].last,0);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog').isVisible(),false);
  await page.clock.runFor(300);assert.deepEqual(await inspect(page),paused);
  await click(page,'menu');
  assert.equal(await saved(page),'1');
  console.log('Packaged arcade',loss.phase,loss.tick,actual.phase,actual.tick,'offline stage 2');
}

async function local({page,direct,artifacts}) {
  await page.goto(direct);await ready(page);
  await mode(page,'versus');await click(page,'choose2');
  await page.getByRole('button',{name:'Vesper',exact:true}).click();
  await page.reload();await ready(page);
  await mode(page,'versus');
  assert.deepEqual((await inspect(page)).players.map(f=>f.id),[0,9]);
  await page.locator('#venue').selectOption('9');
  await picture(page,artifacts,'rival-versus');
  await start(page);
  await page.keyboard.down('KeyD');await page.keyboard.down('ArrowLeft');
  await page.clock.runFor(420);
  await page.keyboard.up('KeyD');await page.keyboard.up('ArrowLeft');
  const [a,b]=(await inspect(page)).players;
  assert.ok(a.x>138*8&&b.x<342*8);
  await page.keyboard.down('KeyS');await page.keyboard.press('KeyH');
  await page.keyboard.press('KeyL');
  await page.clock.runFor(224);await page.keyboard.up('KeyS');
  const both=await inspect(page);
  assert.deepEqual(both.stats.map(t=>t.casts),[1,1]);
  assert.equal(both.stats[0].spent,30);
  assert.equal(both.stats[1].spent,0);
  await page.keyboard.press('KeyP');
  const parked=await inspect(page);
  assert.equal(parked.phase,'paused');
  await page.clock.runFor(1000);assert.deepEqual(await inspect(page),parked);
  await page.keyboard.press('KeyP');await page.clock.runFor(350);
  await click(page,'restart');
  assert.deepEqual(await inspect(page),newDuel({mode:'versus',p2:9,stage:9}));
  for(let i=0;i<40 && (await inspect(page)).phase==='playing';i++) {
    await page.keyboard.press('KeyL');
    await page.clock.runFor(1500);
  }
  const win=await inspect(page);
  assert.equal(win.phase,'lost');
  assert.deepEqual(win.score,[0,2]);assert.equal(win.stats[0].damage,0);
  assert.equal(await page.locator('#result').textContent(),'P2 wins');
  assert.equal(await saved(page),null);
  await click(page,'menu');await mode(page,'practice');
  await page.locator('#venue').selectOption('4');await page.locator('#partner').selectOption('1');
  await start(page);
  await page.keyboard.down('KeyD');await page.clock.runFor(1100);await page.keyboard.up('KeyD');
  await page.keyboard.press('KeyG');await page.clock.runFor(64);await page.keyboard.press('KeyP');
  const before=await inspect(page);
  assert.equal(phase(before.players[0]),'windup');
  const ticks=CREW[0].moves.kick.spec.windup-before.players[0].age;
  for(let i=0;i<ticks;i++)await click(page,'frame');
  const after=await inspect(page);
  assert.equal(after.phase,'paused');assert.equal(after.tick,before.tick+ticks);
  assert.equal(phase(after.players[0]),'active');assert.equal(after.stats[1].blocks,1);
  await picture(page,artifacts,'rival-practice');
  await click(page,'boxes');
  assert.equal(await page.locator('#boxes').getAttribute('aria-pressed'),'false');
  await click(page,'pause');await page.clock.runFor(640);
  await click(page,'menu');
  assert.equal(await saved(page),null);
  await page.evaluate(([p,l])=>{
    localStorage.setItem(p,'999');localStorage.setItem(l,'[0,-1]');
  },[progress,lineup]);
  await page.goto('about:blank');await page.goto(direct+'#campaign');await ready(page);
  assert.equal((await inspect(page)).stage,0);
  await mode(page,'versus');assert.deepEqual((await inspect(page)).players.map(f=>f.id),[0,1]);
  assert.equal(await saved(page),'999');
  console.log('Packaged versus P2',win.tick,win.score,'practice guard at tick',after.tick);
}

export async function playDirect(options) {
  await controlled(options,championship);
  await controlled(options,local);
}

async function pads({page,direct}) {
  await page.addInitScript(()=>{
    window.pads=[0,1].map(index=>({
      index,id:'Virtual '+index,mapping:'standard',connected:true,axes:[index?-1:1,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0})),
    }));
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads});
  });
  await page.goto(direct);await ready(page);
  await mode(page,'versus');await start(page);
  const pair=async()=>(await inspect(page)).players;
  const xs=async()=>(await pair()).map(f=>f.x);
  await page.clock.runFor(112);
  assert.deepEqual(await xs(),[138*8,342*8]);
  await page.evaluate(()=>pads.forEach(p=>p.axes[0]=0));
  await page.clock.runFor(64);
  await page.evaluate(()=>{pads[0].buttons[15].pressed=true;pads[1].axes[0]=-1;});
  await page.clock.runFor(144);
  const [a,b]=await xs();
  assert.ok(a>138*8&&b<342*8);
  await page.evaluate(()=>{pads[0].buttons[0].pressed=true;pads[1].axes[1]=1;pads[1].buttons[2].pressed=true;});
  await page.clock.runFor(48);
  assert.deepEqual((await pair()).map(f=>f.action),['step','sweep']);
  await page.evaluate(()=>pads[0].buttons[9].pressed=true);
  await page.clock.runFor(48);
  const parked=await inspect(page);
  assert.equal(parked.phase,'paused');
  await page.clock.runFor(240);assert.deepEqual(await inspect(page),parked);
  await click(page,'pause');await page.clock.runFor(800);
  assert.deepEqual((await pair()).map(f=>[f.action,f.last]),[['idle',0],['idle',0]]);
  await page.evaluate(()=>{pads[0].buttons.forEach(b=>b.pressed=false);pads.pop();});
  await page.clock.runFor(48);
  assert.equal((await inspect(page)).phase,'paused');
  await click(page,'menu');await page.locator('#pad-seat').selectOption('1');
  await page.clock.runFor(64);await start(page);
  await page.evaluate(()=>pads[0].buttons[3].pressed=true);
  await page.keyboard.down('KeyD');await page.clock.runFor(272);await page.keyboard.up('KeyD');
  assert.deepEqual((await inspect(page)).stats.map(t=>t.casts),[0,1]);
  assert.ok((await xs())[0]>138*8);
  await page.evaluate(()=>window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:pads[0]})));
  assert.equal((await inspect(page)).phase,'paused');
  console.log('Two standard pad emulations, neutral gate, held menu, mixed-seat play and disconnect passed');
}

async function touch({context,page,direct,artifacts}) {
  await page.goto(direct);await ready(page);
  const narrow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  const button=(key,side=0)=>page.locator('[data-control="'+key+'"][data-side="'+side+'"]');
  async function point(id,key,side) {
    const b=await button(key,side).boundingBox();
    assert.ok(b && b.width>=40 && b.height>=40);
    assert.ok(b.y>=0 && b.y+b.height<=page.viewportSize().height);
    return {id,x:b.x+b.width/2,y:b.y+b.height/2};
  }
  for(const width of [320,390]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await narrow());
  }
  await mode(page,'practice');await start(page);
  const session=await context.newCDPSession(page);
  const send=(type,touchPoints=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const player=async()=>(await inspect(page)).players[0];
  await send('touchStart',[await point(1,'right')]);await page.clock.runFor(144);
  assert.ok((await player()).x>138*8);
  await send('touchCancel');await page.clock.runFor(96);
  const released=await player();
  assert.equal(released.last,0);assert.equal(released.vx,0);
  await page.clock.runFor(96);assert.equal((await player()).x,released.x);
  // Older touch clicks may report detail 0. Release down then cast before
  // the next tick. The old hold must not convert a signature into a low ring.
  await send('touchStart',[await point(2,'down')]);await page.clock.runFor(80);
  assert.equal((await player()).action,'duck');
  await send('touchEnd');await button('cast').tap();await page.clock.runFor(64);
  assert.equal((await player()).action,'cast');
  await click(page,'restart');await page.clock.runFor(64);
  await send('touchStart',[await point(3,'burst')]);await send('touchCancel');
  await page.clock.runFor(64);
  assert.equal((await inspect(page)).stats[0].spent,0);
  await send('touchStart',[await point(4,'down'),await point(5,'kick')]);
  await page.clock.runFor(80);
  assert.equal((await player()).action,'sweep');
  await send('touchEnd');
  await page.setViewportSize({width:844,height:390});await page.clock.runFor(600);
  assert.ok(await narrow());
  const screen=await page.locator('#field').boundingBox();
  assert.ok((await point(1,'left')).x<screen.x && (await point(2,'palm')).x>screen.x+screen.width);
  await click(page,'menu');await mode(page,'versus');await start(page);
  const ring=await page.locator('#field').boundingBox();
  assert.ok((await point(1,'kick')).x<ring.x && (await point(2,'left',1)).x>ring.x+ring.width);
  await send('touchStart',[await point(6,'right'),await point(7,'left',1)]);
  await page.clock.runFor(228);
  const [a,b]=(await inspect(page)).players;
  assert.ok(a.x>138*8&&b.x<342*8);
  await send('touchEnd');await page.clock.runFor(80);
  await picture(page,artifacts,'rival-landscape');
  await page.setViewportSize({width:390,height:844});
  await send('touchStart',[await point(8,'up'),await point(9,'cast',1)]);
  await page.clock.runFor(300);
  await send('touchEnd');
  const parts=await inspect(page);
  assert.equal(parts.stats[0].jumps,1);assert.equal(parts.stats[1].casts,1);
  assert.ok(await narrow());
  await picture(page,artifacts,'rival-touch');
  // A scrolled roster can leave the narrower, vertically centred playfield
  // in view while clipping the tops of the two flanking controller banks.
  await click(page,'menu');
  await page.setViewportSize({width:568,height:320});
  await page.locator('#start').scrollIntoViewIfNeeded();
  await page.locator('#start').tap();
  await page.clock.runFor(160);
  const jump1=await point(10,'up'),jump2=await point(11,'up',1);
  await send('touchStart',[jump1,jump2]);
  await page.clock.runFor(96);
  assert.deepEqual((await inspect(page)).stats.map(p=>p.jumps),[1,1]);
  await send('touchEnd');
  await page.screenshot({path:join(artifacts,'rival-compact.jpg'),quality:90});
  await session.detach();
  console.log('CDP touch and cancellation, simultaneous directional and two-player controls passed');
}

async function denied({page,direct}) {
  await page.addInitScript(()=>{
    Storage.prototype.setItem=Storage.prototype.getItem=()=>{throw new Error('disabled');};
  });
  await page.goto(direct);await ready(page);
  assert.match(await page.locator('#progress').textContent(),/session only/);
  await click(page,'start');
  const expected=newDuel();
  const result=await keyboard(page,route(expected,step));
  assert.equal(result.phase,'won');assert.deepEqual(result,expected);
  assert.match(await page.locator('#progress').textContent(),/1\/10 cleared.*session only/);
  await click(page,'advance');
  assert.equal((await inspect(page)).stage,1);
  console.log('Storage disabled, first win and session-only advance passed');
}

async function audio({page,direct}) {
  // Record real Web Audio calls, including starts, stops and loop sizes.
  await page.addInitScript(()=>{
    window.cues=[];
    const proto=AudioBufferSourceNode.prototype;
    for(const key of ['start','stop']) {
      const real=proto[key];
      proto[key]=function(...args) {
        window.cues.push([key,this.loop,this.buffer.length,this.context.state]);
        return real.apply(this,args);
      };
    }
  });
  await page.goto(direct);await ready(page);
  assert.deepEqual(await page.evaluate(()=>cues),[]);
  await click(page,'sound');
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await start(page);
  await page.keyboard.press('KeyH');
  await page.clock.runFor(320);
  const playback=await page.evaluate(()=>cues);
  assert.ok(playback.some(([kind,loop,n,status])=>kind==='start'&&loop&&n===368640&&status==='running'));
  assert.ok(playback.some(([kind,loop,n])=>kind==='start'&&!loop&&n===6300));
  await click(page,'pause');
  const quiet=await page.evaluate(()=>cues);
  assert.ok(quiet.some(([kind,loop])=>kind==='stop'&&loop));
  await click(page,'pause');await page.clock.runFor(128);
  assert.ok((await page.evaluate(()=>cues.length))>quiet.length);
  await click(page,'sound');
  await page.locator('#sound[aria-pressed=false]').waitFor();
  const muted=await page.evaluate(()=>cues.length);
  await click(page,'restart');await page.clock.runFor(512);
  assert.equal(await page.evaluate(()=>cues.length),muted);
  console.log('Real stereo Web Audio sources started, paused, resumed and muted');
}

export async function playDevices(options) {
  await controlled(options,pads);
  await controlled(options,touch,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  await controlled(options,audio);
  await controlled(options,denied);
}
