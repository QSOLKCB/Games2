// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {fromCabinet} from '../play-cartridge.mjs';
export async function play(options){
 await fromCabinet(options,'shadow-raiders','Shadow Raiders',async page=>{
  const start=await page.evaluate(()=>shadowRaiders.inspect().body);
  await page.keyboard.down('KeyD');await page.waitForFunction(x=>shadowRaiders.inspect().body.x>x+32,start.x);await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS');await page.waitForFunction(y=>shadowRaiders.inspect().body.y>y+12,start.y);await page.keyboard.up('KeyS');
  await page.keyboard.down('KeyK');await page.waitForFunction(()=>shadowRaiders.inspect().attackKind==='heavy'&&shadowRaiders.inspect().attackAge>0);await page.waitForFunction(()=>shadowRaiders.inspect().defeated>=1);await page.keyboard.up('KeyK');
  await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
  const parked=await page.evaluate(()=>shadowRaiders.inspect());await page.waitForTimeout(120);assert.deepEqual(await page.evaluate(()=>shadowRaiders.inspect()),parked);
  await page.locator('#pause').click();await page.waitForFunction(t=>shadowRaiders.inspect().tick>t,parked.tick);
 });
}
