// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {fromCabinet} from '../play-cartridge.mjs';
export async function play(options){
 await fromCabinet(options,'platformer','Spiral Spring',async page=>{
  const before=await page.evaluate(()=>spiralSpring.inspect().player.x);
  await page.keyboard.down('KeyD');await page.waitForFunction(x=>spiralSpring.inspect().player.x>x+24*256,before);await page.keyboard.up('KeyD');
  const y=await page.evaluate(()=>spiralSpring.inspect().player.y);
  await page.keyboard.down('Space');await page.waitForFunction(y=>spiralSpring.inspect().player.y<y-12*256,y);await page.keyboard.up('Space');
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const tick=await page.evaluate(()=>spiralSpring.inspect().tick);
  await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>spiralSpring.inspect().tick),tick);
  await page.locator('#pause').click();await page.waitForFunction(t=>spiralSpring.inspect().tick>t,tick);
 });
}
