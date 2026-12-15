// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {ARENAS} from '../../space-arena/src/arenas.js';
import {newRun,step,HZ} from '../../space-arena/src/game.js';
import {pilot} from '../void-pilot.mjs';
import {controlled,playDevices} from '../void-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';

const key='games2.space-arena.cleared.v1';
const inspect=page=>page.evaluate(()=>voidCircuit.inspect());
const ready=page=>page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
const click=(page,id)=>page.locator('#'+id).click();
const picture=(page,dir,name)=>page.screenshot({path:join(dir,'void-'+name+'.jpg'),quality:92,fullPage:true});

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
  assert.deepEqual(await page.evaluate(async list=>Promise.all(list.map(async({path})=>{
    const body=await (await fetch(path)).arrayBuffer();
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',body));
    return {path,bytes:body.byteLength,sha256:Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')};
  })),rows),rows);
}

async function advance(page,tick) {
  let here=await page.evaluate(()=>voidCircuit.inspect().tick);
  for(let i=0;i<6 && here<tick;i++) {
    await page.clock.runFor(Math.max(16,Math.floor((tick-here)*1000/HZ)-22));
    here=await page.evaluate(()=>voidCircuit.inspect().tick);
  }
  assert.equal(here,tick);
}

// Rendering angles are not used in the trajectory calculation. Compare
// all game rules, including exact positions, velocities and shot ordering.
function compare(expected,actual) {
  function rules(s) {
    const copy=structuredClone(s);
    for(const b of [copy.player,...copy.enemies]) delete b.angle;
    return JSON.parse(JSON.stringify(copy));
  }
  assert.deepEqual(rules(actual),rules(expected),'flight state at '+expected.stage+'/'+expected.tick);
}

async function send(page,held,cmd) {
  const next=new Set(['Space']);
  if(cmd.x) next.add(cmd.x===1?'KeyD':'KeyA');
  if(cmd.y) next.add(cmd.y===1?'KeyS':'KeyW');
  if(cmd.brake) next.add('KeyC');
  for(const k of held) if(!next.has(k)) await page.keyboard.up(k);
  for(const k of next) if(!held.has(k)) await page.keyboard.down(k);
  if(cmd.guard) await page.keyboard.press('KeyX');
  return next;
}

async function fly(page,stage,artifacts) {
  const s=newRun(stage);
  let held=new Set(), captured=false;
  while(s.phase==='playing') {
    compare(s,await inspect(page));
    if(!captured && ((stage===0 && s.tick>=150) || (stage===1 && s.charge>=20) ||
        (stage===9 && s.duel && s.enemies[0].hp<40))) {
      await picture(page,artifacts,'arena-'+(stage+1));
      captured=true;
    }
    const cmd=pilot(s);
    held=await send(page,held,cmd);
    for(let t=0;t<10 && s.phase==='playing';t++) {
      step(s,cmd);
      cmd.guard=false;
    }
    await advance(page,s.tick);
  }
  for(const k of held) await page.keyboard.up(k);
  compare(s,await inspect(page));
  assert.equal(s.phase,'won');
  if([0,1,9].includes(stage)) assert.ok(captured);
  console.log('Void Circuit offline',stage+1,s.phase,s.tick,s.kills,s.shards,s.score,s.player.hull);
}

export async function campaign(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await picture(page,artifacts,'launch');
    for (const stage of ARENAS.keys()) {
      if (stage===1) {
        await page.reload();
        await ready(page);
        assert.equal((await inspect(page)).stage,1);
      }
      await click(page,stage<2?'start':'advance');
      await fly(page,stage,artifacts);
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),String(stage+1));
    }
    await picture(page,artifacts,'cup');
    assert.equal(await page.locator('#advance').isHidden(),true);
    await click(page,'restart');
    compare(newRun(9),await inspect(page));
    await page.clock.runFor(15000);
    assert.equal((await inspect(page)).phase,'lost');
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'10');
    await click(page,'start');
    compare(newRun(9),await inspect(page));
  });
}

async function recovery({page,direct}) {
  await page.addInitScript(k=>localStorage.setItem(k,'99'),key);
  await page.goto(direct+'#campaign');
  await ready(page);
  assert.equal((await inspect(page)).stage,0);
  assert.equal(await page.locator('#stage-choice option:enabled').count(),1);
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
  await click(page,'sound');
  await page.locator('#sound[aria-pressed=true]').waitFor();
  await click(page,'start');
  await page.keyboard.down('Space');
  await page.clock.runFor(240);
  await click(page,'pause');
  const tracks=await page.evaluate(()=>window.tracks);
  assert.ok(tracks.some(([t,loop,n])=>t==='start' && loop && n===2));
  assert.ok(tracks.some(([t,loop,n])=>t==='start' && !loop && n===2));
  assert.ok(tracks.some(([t,loop])=>t==='stop' && loop));
  await click(page,'sound');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
}

async function denied({page,direct,artifacts}) {
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){ throw Error('disabled'); }}));
  await page.goto(direct);
  await ready(page);
  await click(page,'start');
  await fly(page,0,artifacts);
  assert.match(await page.locator('#progress').textContent(),/session only/);
  await click(page,'advance');
  compare(newRun(1),await inspect(page));
}

export async function playDirect(options) {
  await campaign(options);
  await playDevices(options);
  await controlled(options,recovery);
  await controlled(options,denied);
}

export async function play(options) {
  await fromCabinet(options,'space-arena','Void Circuit',async page=>{
    const x=(await inspect(page)).player.x;
    await page.keyboard.down('KeyD');
    await page.keyboard.down('Space');
    await page.waitForFunction(x=>{
      const s=voidCircuit.inspect();
      return s.player.x>x && s.shots.some(q=>!q.hostile);
    },x);
    await page.keyboard.up('KeyD');
    await page.keyboard.up('Space');
  });
  await playDirect(options);
}
