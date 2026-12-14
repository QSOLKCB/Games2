// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {fromCabinet} from '../play-cartridge.mjs';
export async function play(options){
 await fromCabinet(options,'urban-vigilante','City Reckoning',async page=>{
  const start=await page.evaluate(()=>cityReckoning.inspect().body);
  await page.keyboard.down('KeyD');await page.waitForFunction(x=>cityReckoning.inspect().body.x>x+30,start.x);await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyK');await page.waitForFunction(()=>cityReckoning.inspect().shots>=1);await page.waitForFunction(()=>cityReckoning.inspect().defeated>=1);await page.keyboard.up('KeyK');
  await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
  const parked=await page.evaluate(()=>cityReckoning.inspect());await page.waitForTimeout(120);assert.deepEqual(await page.evaluate(()=>cityReckoning.inspect()),parked);
  await page.locator('#pause').click();await page.waitForFunction(t=>cityReckoning.inspect().tick>t,parked.tick);
 });
}
