// SPDX-License-Identifier: Apache-2.0
// Play the same island with different rival policies. Neither outcome
// changes the campaign. Sample renderer heap through Chromium's profiler.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {serveSite} from '../../scripts/site-server.mjs';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {game} from './package.mjs';
import {install,key,issue,verify,accelerate,advance,picture} from '../../tests/cartridges/mech-rts.mjs';
import {controlled} from '../../tests/citadel-devices.mjs';
import {PERIOD,plan} from '../../tests/citadel-plan.mjs';
import {createGame,step} from '../src/game.js';

const {chromium}=createRequire(import.meta.url)('playwright');
const version=await verifyGame(game);
const artifacts=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/iron');
await mkdir(artifacts,{recursive:true});
const server=await serveSite({directory:game.root+'dist'});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try{
  await controlled({browser,artifacts,direct:server.url},async({page,context,direct})=>{
    assert.equal(await install(page,context,direct),version);
    const cdp=await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.selectOption('#mode','skirmish');
    for(const [style,expected] of [['weaver','lost'],['warden','won']]){
      await page.selectOption('#style',style);
      const s=createGame(0,{skirmish:true,style,stock:180});
      await page.locator('#start').click();
      await verify(page,s,1);await accelerate(page);
      const heap=[];
      let orders=0;
      while(s.phase==='playing'){
        for(const a of plan(s)){await issue(page,s,a);orders++;}
        await verify(page,s);
        for(let j=0;j<PERIOD&&s.phase==='playing';j++)step(s);
        await advance(page,s.tick);await verify(page,s);
        const {metrics}=await cdp.send('Performance.getMetrics');
        const bytes=metrics.find(m=>m.name==='JSHeapUsedSize').value;
        assert.ok(Number.isFinite(bytes)&&bytes>0);heap.push(bytes);
        if(style==='warden'&&s.tick===450)await picture(page,artifacts,'warden');
      }
      assert.equal(s.phase,expected);
      assert.ok(await page.locator('#advance').isHidden());
      const progress=await page.evaluate(k=>localStorage.getItem(k),key);
      assert.equal(progress,null);
      console.log(JSON.stringify({version,browser:browser.version(),style,stock:s.stock,
        phase:s.phase,tick:s.tick,orders,notes:s.teams.map(t=>t.notes),progress,
        heap:{period:PERIOD,samples:heap.length,peak:Math.max(...heap),last:heap.at(-1)}}));
    }
  });
  assert.equal(await verifyGame(game),version);
}finally{await browser.close();await server.close();}
