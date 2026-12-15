// SPDX-License-Identifier: Apache-2.0
// Additional packaged, offline scale check. No mutation of the browser simulation.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {serveSite} from '../../scripts/site-server.mjs';
import {controlled} from '../../tests/bastion-devices.mjs';
import {clickCell,verify} from '../../tests/cartridges/tower-defence.mjs';
import {invest} from '../../tests/bastion-endless.mjs';
import {createGame,order,step,CAPS,RATE} from '../src/game.js';

const {chromium}=createRequire(import.meta.url)('playwright');
const artifacts=resolve(process.env.GAMES2_ARTIFACT_DIR ?? 'browser-artifacts/bastion');
await mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args:['--no-sandbox','--enable-unsafe-swiftshader']});
const server=await serveSite();
const log={chromium:browser.version(), scenario:'Sunwake Bay · Calm · Endless · 4×',
  viewport:[1280,850], offline:true, peak:0, peakHeapSample:0, waves:[]};
try {
  await controlled({browser,url:server.url,artifacts},async({page,context,direct})=>{
    const ready=()=>page.locator('#offline[data-state="ready"]').waitFor();
    await page.goto(direct);
    await ready();
    log.version=await page.evaluate(async()=>(await (await fetch('manifest.json')).json()).version);
    await context.setOffline(true);
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    await page.selectOption('#mode','endless');
    await page.selectOption('#difficulty','calm');
    await page.locator('#start').click();
    await page.keyboard.press('KeyF');
    await page.keyboard.press('KeyF');
    const dev=await context.newCDPSession(page);
    await dev.send('Performance.enable');
    async function readMetrics() {
      const {metrics}=await dev.send('Performance.getMetrics');
      return Object.fromEntries(metrics.map(({name,value})=>[name,value]));
    }
    const s=createGame(0,'calm','endless');
    while (s.phase==='playing') {
      for (const cmd of invest(s)) {
        if (cmd.kind==='build') await page.locator('[data-tower="'+cmd.tower+'"]').click();
        await clickCell(page,cmd.cell);
        if (cmd.kind==='upgrade') await page.locator('#upgrade').click();
      }
      await verify(page,s);
      await page.keyboard.press('Escape');
      assert.ok(order(s,{kind:'wave'}));
      await page.locator('#wave').click();
      let peak=0,peakAt=0;
      const start=s.tick;
      while (s.phase==='playing' && !s.planning) {
        step(s);
        assert.ok(s.tick<200000);
        if (s.enemies.length>peak) {
          peak=s.enemies.length;
          peakAt=s.tick-start;
        }
      }
      const ticks=s.tick-start;
      const before=await readMetrics();
      const part=Math.floor(peakAt*1000/(4*RATE));
      await page.clock.runFor(part);
      const during=await readMetrics();
      if (s.towers.length===CAPS.towers && peak>log.peak) {
        await page.screenshot({path:join(artifacts,'bastion-endless.jpg'),quality:92,fullPage:true});
        log.captureWave=s.wave;
      }
      log.peak=Math.max(log.peak,peak);
      await page.clock.runFor(Math.ceil(ticks*1000/(4*RATE))+125-part);
      const after=await readMetrics();
      await verify(page,s);
      const heapSample=Math.max(before.JSHeapUsedSize,during.JSHeapUsedSize,after.JSHeapUsedSize);
      log.peakHeapSample=Math.max(log.peakHeapSample,heapSample);
      log.waves.push({wave:s.wave,ticks,phase:s.phase,hp:s.hp,towers:s.towers.length,
        predictedPeak:peak,heapSample,scriptMs:(after.ScriptDuration-before.ScriptDuration)*1000,
        taskMs:(after.TaskDuration-before.TaskDuration)*1000});
      if (s.wave%10===0) console.log(s.wave,s.towers.length,s.tick,s.kills,s.hp);
    }
    assert.equal(s.phase,'lost');
    assert.equal(await page.evaluate(()=>localStorage.getItem('games2.tower-defence.cleared.v1')),null);
    assert.ok(log.captureWave && log.peak>=40 && log.peakHeapSample>0);
    Object.assign(log,{phase:s.phase,ticks:s.tick,kills:s.kills,leaks:s.leaks});
    await writeFile(join(artifacts,'battle.json'),JSON.stringify(log,null,2)+'\n');
  });
  console.log('PASS',log.peak,log.peakHeapSample);
} finally { await browser.close(); await server.close(); }
