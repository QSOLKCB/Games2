// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {KEY, windowAt, newMatch, step} from '../../arena-fighter/src/world.js';
import {FIGHTERS} from '../../arena-fighter/src/league.js';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {pilot,replayInputs} from '../friction-driver.mjs';

const inspect=page=>page.evaluate(()=>frictionArena.inspect());
const progress='games2.arena-fighter.cleared.v1';
const lineup='games2.arena-fighter.lineup.v1';
const keys={left:'KeyA',right:'KeyD',light:'KeyF',heavy:'KeyG',guard:'KeyH',dodge:'KeyR',grab:'KeyT',special:'KeyY'};
const picture=(page,dir,name)=>page.screenshot({path:join(dir,name+'.jpg'),quality:90,fullPage:true});
const mode=(page,name)=>page.locator('button[data-mode="'+name+'"]').click();
const click=(page,id)=>page.locator('#'+id).click();
const ready=page=>page.locator('html[data-ready="true"]').waitFor();
const installed=page=>page.locator('#offline[data-state="ready"]').waitFor();
const start=async page=>{await click(page,'start');await page.clock.runFor(50);};
const saved=page=>page.evaluate(key=>localStorage.getItem(key),progress);

async function controlled(options, run, settings={}) {
  const {browser,url,artifacts}=options;
  const direct=options.direct ?? new URL('arena-fighter/',url).href;
  const context=await browser.newContext({viewport:{width:1366,height:790},reducedMotion:'reduce',...settings});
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
  await fromCabinet(options,'arena-fighter','Friction Arena',async p=>{
    assert.equal((await inspect(p)).stage,0);
    await click(p,'motion');
    await click(p,'sound');
    await p.waitForFunction(()=>document.getElementById('sound').getAttribute('aria-pressed')==='true');
    assert.equal(await p.locator('#field').evaluate(c=>c===document.activeElement),true);
    await click(p,'restart');
    await p.keyboard.down('KeyG');
    await p.waitForFunction(()=>frictionArena.inspect().stats[0].hits>0);
    await p.keyboard.up('KeyG');
    assert.ok((await inspect(p)).stats[0].damage>=18);
    await p.keyboard.down('KeyA');
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await p.keyboard.up('KeyA');
    const frozen=await inspect(p);
    assert.equal(frozen.phase,'paused');
    await p.waitForTimeout(85);
    assert.deepEqual(await inspect(p),frozen);
    await click(p,'pause');
    await p.waitForFunction(t=>frictionArena.inspect().tick>t,frozen.tick);
  });
  await playDirect(options);
  await playDevices(options);
  await playCup(options);
}

async function tournament({context,page,direct,artifacts}) {
  await page.goto(direct);await ready(page);await installed(page);
  assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.ready).scope),direct);
  assert.equal(await page.locator('#roster button').count(),10);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),9);
  for (const [i,kit] of FIGHTERS.entries()) {
    await page.getByRole('button',{name:kit.name,exact:true}).click();
    assert.equal((await inspect(page)).fighters[0].id,i);
    assert.ok((await page.locator('#technique').textContent()).includes(kit.title));
  }
  await page.getByRole('button',{name:'Rivet',exact:true}).click();
  await picture(page,artifacts,'friction-roster');
  // No input is a genuine loss. Terminal states must not advance on their own.
  await start(page);
  await page.clock.runFor(43000);
  const loss=await inspect(page);
  assert.equal(loss.phase,'lost');
  assert.deepEqual(loss.score,[0,2]);
  await page.clock.runFor(100);
  assert.deepEqual(await inspect(page),loss);
  assert.equal(await saved(page),null);
  await click(page,'restart');
  assert.equal((await inspect(page)).tick,0);
  await page.keyboard.down('KeyG');
  await page.clock.runFor(750);
  for(let i=0;i<50;i++){
    const s=await inspect(page);
    if (s.stats[0].hits>0 && s.stop) break;
    await page.clock.runFor(32);
  }
  const hit=await inspect(page);
  assert.ok(hit.stats[0].hits>0 && hit.stop);
  await picture(page,artifacts,'friction-impact');
  await page.clock.runFor(41000);
  await page.keyboard.up('KeyG');
  const victory=await inspect(page);
  assert.equal(victory.phase,'won');
  assert.equal(victory.score[0],2);
  assert.equal(await saved(page),'1');
  assert.equal(await page.locator('#stage-choice option:disabled').count(),8);
  await click(page,'advance');
  assert.equal((await inspect(page)).stage,1);
  assert.equal((await inspect(page)).phase,'playing');
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct+'#campaign');
  await ready(page);await installed(page);
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),direct+'service-worker.js');
  assert.equal((await inspect(page)).stage,1);
  assert.equal((await inspect(page)).phase,'ready');
  await start(page);
  await page.keyboard.press('KeyY');
  await page.clock.runFor(100);
  assert.equal((await inspect(page)).stats[0].specials,1);
  await click(page,'restart');
  assert.equal((await inspect(page)).stats[0].specials,0);
  await context.setOffline(false);
  await page.reload();await ready(page);
  assert.equal(await saved(page),'1');
  assert.equal((await inspect(page)).stage,1);
  await page.locator('#stage-choice').selectOption('0');
  await start(page);
  await click(page,'help');
  assert.equal((await inspect(page)).phase,'paused');
  await page.keyboard.press('Escape');
  assert.ok(!(await page.locator('dialog').isVisible()));
  assert.equal((await inspect(page)).phase,'paused');
  await click(page,'menu');
  assert.equal(await saved(page),'1');
  console.log('Friction Arena packaged loss, win, offline continue',loss.tick,victory.tick,victory.score);
}

async function localGame({page,direct,artifacts}) {
  await page.goto(direct);await ready(page);
  await mode(page,'versus');
  await click(page,'choose2');
  await page.getByRole('button',{name:'Regent',exact:true}).click();
  await page.reload();await ready(page);await mode(page,'versus');
  assert.deepEqual((await inspect(page)).fighters.map(f=>f.id),[0,9]);
  await page.locator('#venue').selectOption('9');
  await picture(page,artifacts,'friction-versus');
  await start(page);
  await page.keyboard.down('KeyD');await page.keyboard.down('ArrowLeft');
  await page.clock.runFor(600);
  await page.keyboard.up('KeyD');await page.keyboard.up('ArrowLeft');
  const [a,b]=(await inspect(page)).fighters;
  assert.ok(a.x>320*4 && b.x<704*4);
  await page.keyboard.down('KeyH');await page.keyboard.press('KeyI');
  await page.clock.runFor(280);
  await page.keyboard.up('KeyH');
  let s=await inspect(page);
  assert.equal(s.stats[1].throws,1);
  assert.ok(s.fighters[1].x<s.fighters[0].x);
  await page.keyboard.press('KeyP');
  const parked=await inspect(page);
  await page.clock.runFor(1060);assert.deepEqual(await inspect(page),parked);
  await page.keyboard.press('KeyP');await page.clock.runFor(800);
  await click(page,'restart');
  assert.deepEqual((await inspect(page)).stats.map(f=>f.damage),[0,0]);
  // P2 moves into range and wins both rounds by attacking, without a CPU.
  for(let r=0;r<2;r++){
    await page.keyboard.down('ArrowLeft');await page.clock.runFor(1300);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.down('KeyK');
    for(let i=0;i<90;i++) {
      s=await inspect(page);
      if (s.rest||s.phase!=='playing') break;
      const gap=s.fighters[1].x-s.fighters[0].x;
      if(gap>520){
        await page.keyboard.up('KeyK');await page.keyboard.down('ArrowLeft');
        await page.clock.runFor(240);
        await page.keyboard.up('ArrowLeft');await page.keyboard.down('KeyK');
      }
      await page.clock.runFor(180);
    }
    await page.keyboard.up('KeyK');
    assert.equal((await inspect(page)).score[1],r+1);
    await page.clock.runFor(1600);
  }
  assert.equal((await inspect(page)).phase,'lost');
  assert.equal(await page.locator('#message').textContent(),'Player 2 wins.');
  assert.equal(await saved(page),null);
  await click(page,'menu');
  await mode(page,'training');
  await page.locator('#venue').selectOption('4');
  await page.locator('#partner').selectOption('1');
  await start(page);
  await page.keyboard.down('KeyD');await page.clock.runFor(970);await page.keyboard.up('KeyD');
  await page.keyboard.press('KeyG');await page.clock.runFor(90);
  await page.keyboard.press('KeyP');
  const before=await inspect(page);
  assert.equal(windowAt(before.fighters[0]),'startup');
  const n=14-before.fighters[0].age;
  for(let i=0;i<n;i++)await click(page,'frame');
  s=await inspect(page);
  assert.equal(s.tick,before.tick+n);
  assert.equal(s.phase,'paused');
  assert.equal(windowAt(s.fighters[0]),'active');
  assert.equal(s.stats[1].blocks,1);
  await picture(page,artifacts,'friction-training');
  await click(page,'boxes');
  assert.equal(await page.locator('#boxes').getAttribute('aria-pressed'),'false');
  await click(page,'pause');await page.clock.runFor(640);
  await click(page,'menu');
  assert.equal(await saved(page),null);
  await page.evaluate(([won,pick])=>{
    localStorage.setItem(won,'999');
    localStorage.setItem(pick,'[11,-1]');
  },[progress,lineup]);
  await page.goto('about:blank');await page.goto(direct+'#campaign');await ready(page);
  assert.equal((await inspect(page)).stage,0);
  await mode(page,'versus');assert.deepEqual((await inspect(page)).fighters.map(f=>f.id),[0,1]);
  assert.equal(await saved(page),'999');
}

export async function playDirect(options) {
  await controlled(options,tournament);
  await controlled(options,localGame);
}

// Extended qualification. Start with empty storage. Normal keyboard events,
// four-tick decisions, no mutation or loading checkpoints. The final half runs
// in a new navigation offline, continuing only the progress actually earned.
export async function playCup(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await page.goto(direct);await ready(page);await installed(page);
    assert.equal(await saved(page),null);
    await click(page,'motion');
    await click(page,'start');
    const held=new Set();
    for (let stage=0;stage<10;stage++) {
      let s=await inspect(page);
      assert.equal(s.stage,stage);
      assert.equal(s.tick,0);
      let captured=false;
      for(let i=0;i<3500 && s.phase==='playing';i++) {
        const mask=pilot(s);
        await setKeys(page,held,Object.entries(keys).filter(([name])=>mask & KEY[name]).map(([,code])=>code));
        const target=s.tick+4;
        await page.clock.runFor(64);
        s=await inspect(page);
        for(let n=0;n<4 && s.phase==='playing' && s.tick<target;n++){
          await page.clock.runFor(16);
          s=await inspect(page);
        }
        if (s.phase==='playing') assert.equal(s.tick,target);
        if (!captured && s.stop && !s.rest && s.lastImpact?.damage && s.lastImpact.side===1) {
          await picture(page,artifacts,'friction-bout-'+(stage+1));
          captured=true;
        }
      }
      await setKeys(page,held,[]);
      console.log('Cup',stage+1,s.phase,s.tick,s.score,JSON.stringify(s.stats[0]));
      assert.equal(s.phase,'won');
      const expected=newMatch({stage});
      replayInputs(expected,step);
      assert.deepEqual(s,expected);
      assert.equal(await saved(page),String(stage+1));
      assert.ok(captured);
      if (stage===4) {
        await context.setOffline(true);
        await page.goto('about:blank');await page.goto(direct+'#campaign');
        await ready(page);await installed(page);
        assert.equal(await page.evaluate(()=>navigator.onLine),false);
        assert.equal((await inspect(page)).stage,5);
        await click(page,'motion');await click(page,'start');
      } else if (stage!==9) await click(page,'advance');
    }
    assert.equal(await page.locator('#stage-choice option:disabled').count(),0);
    assert.match(await page.locator('#progress').textContent(),/Complete/);
    assert.equal(await page.locator('#advance').isVisible(),false);
    await picture(page,artifacts,'friction-champion');
    await click(page,'restart');
    assert.equal((await inspect(page)).phase,'playing');
    assert.equal((await inspect(page)).stage,9);
    assert.equal((await inspect(page)).tick,0);
    assert.equal(await saved(page),'10');
    await page.reload();await ready(page);
    assert.equal((await inspect(page)).stage,0);
    assert.equal(await saved(page),'10');
    await context.setOffline(false);
  });
}

async function gamepads({page,direct}) {
  await page.addInitScript(()=>{
    window.pads=[0,1].map(index=>({
      index,id:'Virtual '+index,connected:true,mapping:'standard',axes:[index?-1:1,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0})),
    }));
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads});
  });
  await page.goto(direct);await ready(page);
  await mode(page,'versus');
  await start(page);
  await page.clock.runFor(160);
  const xs=async()=>(await inspect(page)).fighters.map(f=>f.x);
  assert.deepEqual(await xs(),[1280,2816]);
  await page.evaluate(()=>pads.forEach(p=>p.axes[0]=0));
  await page.clock.runFor(64);
  await page.evaluate(()=>{pads[0].buttons[15].pressed=true;pads[1].axes[0]=-1;});
  await page.clock.runFor(112);
  const [x,y]=await xs();
  assert.ok(x>1280 && y<2816);
  await page.evaluate(()=>{pads[0].buttons[0].pressed=true;pads[1].buttons[4].pressed=true;});
  await page.clock.runFor(64);
  assert.deepEqual((await inspect(page)).fighters.map(f=>f.action),['light','guard']);
  await page.evaluate(()=>pads[0].buttons[9].pressed=true);
  await page.clock.runFor(100);
  const parked=await inspect(page);
  assert.equal(parked.phase,'paused');
  await page.clock.runFor(100);assert.deepEqual(await inspect(page),parked);
  await click(page,'pause');await page.clock.runFor(640);
  assert.deepEqual(await xs(),[x,y]);
  await page.evaluate(()=>{pads[0].buttons.forEach(b=>b.pressed=false);pads.pop();});
  await page.clock.runFor(48);
  assert.equal((await inspect(page)).phase,'paused');
  await click(page,'menu');
  await page.locator('#pad-seat').selectOption('1');
  await page.clock.runFor(64);
  await start(page);
  await page.evaluate(()=>pads[0].buttons[3].pressed=true);
  await page.clock.runFor(64);
  assert.deepEqual((await inspect(page)).stats.map(t=>t.specials),[0,1]);
}

async function touch({context,page,direct,artifacts}) {
  await page.goto(direct);await ready(page);
  const narrow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  const button=(key,side=0)=>page.locator('[data-control="'+key+'"][data-side="'+side+'"]');
  async function point(id,key,side) {
    const b=await button(key,side).boundingBox();
    assert.ok(b && b.width>=40 && b.height>=40);
    return {id,x:b.x+b.width/2,y:b.y+b.height/2};
  }
  for(const width of [320,390]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await narrow());
  }
  await mode(page,'training');await start(page);
  const cdp=await context.newCDPSession(page);
  const dispatch=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await dispatch('touchStart',[await point(1,'right')]);
  await page.clock.runFor(128);
  await dispatch('touchCancel');
  const moved=(await inspect(page)).fighters[0].x;
  assert.ok(moved>1280);
  await page.clock.runFor(128);
  assert.equal((await inspect(page)).fighters[0].x,moved);
  // Quick release into a different action before the next simulation tick.
  await dispatch('touchStart',[await point(2,'guard')]);
  await page.clock.runFor(96);
  assert.equal((await inspect(page)).fighters[0].action,'guard');
  await dispatch('touchEnd');
  await button('light').tap();
  await page.clock.runFor(32);
  const light=(await inspect(page)).fighters[0];
  assert.equal(light.action,'light');
  assert.equal(light.guardTicks,0);
  await click(page,'quick-restart');await page.clock.runFor(64);
  await dispatch('touchStart',[await point(3,'special')]);await dispatch('touchCancel');
  await page.clock.runFor(64);
  assert.equal((await inspect(page)).stats[0].specials,0);
  await dispatch('touchStart',[await point(4,'right'),await point(5,'dodge')]);
  await page.clock.runFor(80);
  const slip=(await inspect(page)).fighters[0];
  assert.equal(slip.action,'dodge');assert.ok(slip.x>1280);
  await dispatch('touchEnd');
  await page.setViewportSize({width:844,height:390});await page.clock.runFor(420);
  assert.ok(await narrow());
  const ring=await page.locator('#field').boundingBox();
  const left=await point(1,'right'),right=await point(2,'light');
  assert.ok(left.x<ring.x && right.x>ring.x+ring.width);
  await page.screenshot({path:join(artifacts,'friction-landscape.jpg'),quality:90});
  await page.setViewportSize({width:390,height:844});
  await click(page,'quick-menu');await mode(page,'versus');await start(page);
  assert.ok(await narrow());
  await dispatch('touchStart',[await point(6,'right'),await point(7,'left',1)]);
  await page.clock.runFor(180);
  const [a,b]=(await inspect(page)).fighters;
  assert.ok(a.x>1280 && b.x<2816);
  await dispatch('touchEnd');
  await picture(page,artifacts,'friction-touch');
  await cdp.detach();
}

async function storageDenied({page,direct}) {
  await page.addInitScript(()=>{
    Storage.prototype.setItem=Storage.prototype.getItem=()=>{throw new Error('disabled');};
  });
  await page.goto(direct);await ready(page);
  assert.match(await page.locator('#progress').textContent(),/session only/);
  await start(page);
  await page.keyboard.down('KeyG');
  await page.clock.runFor(36000);
  await page.keyboard.up('KeyG');
  assert.equal((await inspect(page)).phase,'won');
  assert.match(await page.locator('#progress').textContent(),/1\/10 cleared.*session only/);
  await click(page,'advance');
  assert.equal((await inspect(page)).stage,1);
}

export async function playDevices(options) {
  await controlled(options,gamepads);
  await controlled(options,touch,{hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  await controlled(options,storageDenied);
}
