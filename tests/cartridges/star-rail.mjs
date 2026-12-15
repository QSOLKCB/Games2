// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {newRun,step,HZ} from '../../star-rail/src/game.js';
import {MISSIONS} from '../../star-rail/src/missions.js';
import {pilot} from '../astrolance-pilot.mjs';
import {controlled,playDevices} from '../astrolance-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';

const key='games2.star-rail.cleared.v1';
const inspect=page=>page.evaluate(()=>astrolance.inspect());
const ready=page=>page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
const picture=(page,dir,name)=>page.screenshot({path:join(dir,'rail-'+name+'.jpg'),quality:92,fullPage:true});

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

// Advance Chromium animation frames, stopping at an ordinary flight-input
// boundary. The browser game exposes only copies of its current state.
async function advance(page,tick) {
  let here=await page.evaluate(()=>astrolance.inspect().tick);
  for (let i=0; i<7 && here<tick; i++) {
    await page.clock.runFor(Math.max(16,Math.floor((tick-here)*1000/HZ)-23));
    here=await page.evaluate(()=>astrolance.inspect().tick);
  }
  assert.equal(here,tick);
}

async function fly(page,stage,artifacts) {
  const s=newRun(stage), right=Boolean(stage%2);
  const box=await page.locator('#field').boundingBox();
  let held=false, shield=false, decisions=0;
  const captures=new Set();
  async function capture(name) {
    if (captures.has(name)) return;
    captures.add(name);
    await picture(page,artifacts,name);
  }
  while (s.phase==='playing' && s.tick<4800) {
    assert.deepEqual(await inspect(page),s,'sortie '+stage+' at '+s.tick);
    if (stage===0 && s.fork) await capture('fork');
    if (stage===1 && s.leg===0 && s.ships.length>=3 && s.reload) await capture('belt');
    if (stage===3 && s.leg===0 && s.ships.length>=3 && s.reload) await capture('trench');
    if (s.finale && s.ships[0].part===1 && s.ships[0].lock===0) await capture('boss-'+(stage+1));
    const cmd=pilot(s,right);
    await page.mouse.move(box.x+cmd.x*box.width/960,box.y+cmd.y*box.height/540);
    if (held!==cmd.fire) {
      held=cmd.fire;
      if (held) await page.mouse.down(); else await page.mouse.up();
    }
    if (shield!==cmd.guard) {
      shield=cmd.guard;
      if (shield) await page.keyboard.down('KeyX'); else await page.keyboard.up('KeyX');
    }
    decisions++;
    for (let i=0;i<12 && s.phase==='playing';i++) step(s,cmd);
    await advance(page,s.tick);
  }
  if (held) await page.mouse.up();
  if (shield) await page.keyboard.up('KeyX');
  assert.deepEqual(await inspect(page),s);
  assert.equal(s.phase,'won');
  assert.equal(s.route,right ? 1 : -1);
  assert.equal(s.pods,3);
  if (MISSIONS[stage].boss) assert.ok(captures.has('boss-'+(stage+1)));
  console.log('Astrolance offline',stage+1,s.phase,s.tick,decisions,s.kills,s.pods,s.hp,s.score);
}

export async function playCampaign(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await picture(page,artifacts,'launch');
    for (const stage of MISSIONS.keys()) {
      if (stage===1) {
        await page.reload();
        await ready(page);
        assert.equal((await inspect(page)).stage,1);
      }
      await page.locator(stage<2 ? '#start' : '#advance').click();
      await fly(page,stage,artifacts);
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),String(stage+1));
    }
    await picture(page,artifacts,'clear');
    assert.equal(await page.locator('#advance').isHidden(),true);
    await page.locator('#restart').click();
    assert.deepEqual(await inspect(page),newRun(9));
    await page.clock.runFor(40000);
    assert.equal((await inspect(page)).phase,'lost');
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'10');
    await page.locator('#start').click();
    assert.deepEqual(await inspect(page),newRun(9));
  });
}

export async function play(options) {
  await fromCabinet(options,'star-rail','Astrolance',async page=>{
    await page.keyboard.down('Space');
    await page.waitForFunction(()=>astrolance.inspect().reload>0);
    await page.keyboard.up('Space');
    assert.ok((await inspect(page)).energy<1000);
  });
  await playDevices(options);
  await playCampaign(options);
}
