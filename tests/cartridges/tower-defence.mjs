// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createGame,order,step,RATE} from '../../tower-defence/src/game.js';
import {MAPS} from '../../tower-defence/src/maps.js';
import {prepare} from '../bastion-plan.mjs';
import {controlled,bastionDevices} from '../bastion-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';

const key='games2.tower-defence.cleared.v1';
const ready=page=>page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
const picture=(page,dir,name)=>page.screenshot({path:join(dir,'bastion-'+name+'.jpg'),quality:92,fullPage:true});

async function install(page,context,direct) {
  await page.goto(direct);
  await ready(page);
  const {files}=await page.evaluate(async()=> (await fetch('manifest.json')).json());
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct+'#campaign');
  await ready(page);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),direct+'service-worker.js');
  const rows=files.filter(f=>f.path!=='service-worker.js');
  assert.deepEqual(await page.evaluate(list=>Promise.all(list.map(async({path})=>{
    const body=await (await fetch(path)).arrayBuffer();
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',body));
    return {path,bytes:body.byteLength,sha256:Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')};
  })),rows),rows);
}

export async function clickCell(page,cell) {
  const board=page.locator('#board');
  await board.scrollIntoViewIfNeeded();
  const r=await board.boundingBox();
  await page.mouse.click(r.x+(cell%16+0.5)*r.width/16,r.y+(Math.floor(cell/16)+0.5)*r.height/10);
}
export async function verify(page,s) {
  const expected={phase:s.phase,tick:s.tick,wave:s.wave,hp:s.hp,cash:s.money,
    towers:s.towers.length,kills:s.kills,planning:s.planning};
  const actual=await page.evaluate(()=>({...document.documentElement.dataset}));
  for (const [k,v] of Object.entries(expected)) assert.equal(actual[k],String(v),MAPS[s.stage].name+' '+k);
}
async function runWave(page,s,artifacts,photo) {
  assert.ok(order(s,{kind:'wave'}));
  await page.locator('#wave').click();
  const start=s.tick;
  while (!s.planning && s.phase==='playing') {
    step(s);
    assert.ok(s.tick-start<6000);
  }
  const time=Math.ceil((s.tick-start)*1000/(RATE*4))+125;
  if (photo) {
    const part=Math.floor(time*0.67);
    await page.clock.runFor(part);
    await picture(page,artifacts,photo);
    await page.clock.runFor(time-part);
  } else await page.clock.runFor(time);
  await verify(page,s);
}

// Node predicts the result independently. Chromium receives only clicks,
// keyboard input and elapsed time through its animation frame scheduler.
export async function playCampaign(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await picture(page,artifacts,'briefing');
    for (const stage of MAPS.keys()) {
      if (stage===1) {
        await page.reload();
        await ready(page);
        assert.equal(await page.locator('#stage-choice').inputValue(),'1');
      }
      const s=createGame(stage);
      await page.locator(stage<2?'#start':'#advance').click();
      await verify(page,s);
      await page.keyboard.press('KeyF');
      await page.keyboard.press('KeyF');
      while (s.phase==='playing') {
        for (const command of prepare(s)) {
          if (command.kind==='build') await page.locator('[data-tower="'+command.tower+'"]').click();
          await clickCell(page,command.cell);
          if (command.kind==='upgrade') await page.locator('#upgrade').click();
        }
        await verify(page,s);
        await page.keyboard.press('Escape');
        const photo=s.wave===4 ? ({0:'bay',4:'ferry',7:'rookery',9:'meridian'})[stage] : null;
        await runWave(page,s,artifacts,photo);
      }
      assert.equal(s.phase,'won');
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),String(stage+1));
      console.log('Signal Bastion offline',stage+1,s.phase,s.wave,s.tick,s.kills,s.hp,s.money);
    }
    await picture(page,artifacts,'complete');
    assert.equal(await page.locator('#advance').isHidden(),true);
    await page.locator('#restart').click();
    const fresh=createGame(9);
    await verify(page,fresh);
    await page.locator('#back').click();
    await page.selectOption('#mode','endless');
    await page.selectOption('#difficulty','storm');
    await page.locator('#start').click();
    const endless=createGame(9,'storm','endless');
    await page.keyboard.press('KeyF');
    await page.keyboard.press('KeyF');
    while (endless.phase==='playing') await runWave(page,endless,artifacts);
    assert.equal(endless.phase,'lost');
    await page.locator('#start').click();
    await verify(page,createGame(9,'storm','endless'));
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'10');
  });
}

export async function play(options) {
  await fromCabinet(options,'tower-defence','Signal Bastion',async page=>{
    await clickCell(page,88);
    await clickCell(page,88);
    await page.locator('#priority').click();
    assert.match(await page.locator('#priority').textContent(),/Strong/);
    await page.locator('#upgrade').click();
    await page.locator('#sell').click();
    assert.equal(await page.locator('#cash').textContent(),'215');
    await page.locator('[data-tower="arc"]').click();
    await clickCell(page,33);
    await page.locator('#wave').click();
    await page.waitForFunction(()=>Number(document.documentElement.dataset.kills)>0);
  });
  await bastionDevices(options);
  await playCampaign(options);
}
