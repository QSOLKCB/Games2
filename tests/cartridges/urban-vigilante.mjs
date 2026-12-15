// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {fromCabinet} from '../play-cartridge.mjs';
export async function play(options){
 await fromCabinet(options,'urban-vigilante','City Reckoning',async page=>{
  // Clicking settings must not strand gameplay input on a focused button.
  for(const setting of ['motion','sound']){
   await page.locator('#'+setting).click();
   assert.equal(await page.locator('#field').evaluate(node=>node===document.activeElement),true,setting+' restores gameplay focus');
   const x=await page.evaluate(()=>cityReckoning.inspect().body.x);
   await page.keyboard.down('KeyD');
   await page.waitForFunction(x=>cityReckoning.inspect().body.x>x+12,x);
   await page.keyboard.up('KeyD');
   await page.waitForFunction(()=>cityReckoning.inspect().cooldown===0);
   await page.keyboard.down('KeyJ');
   await page.waitForFunction(()=>cityReckoning.inspect().attackKind==='strike'&&cityReckoning.inspect().attackAge>0);
   await page.keyboard.up('KeyJ');
  }
  const start=await page.evaluate(()=>cityReckoning.inspect().body);
  await page.keyboard.down('KeyD');await page.waitForFunction(x=>cityReckoning.inspect().body.x>x+30,start.x);await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyK');await page.waitForFunction(()=>cityReckoning.inspect().shots>=1);await page.waitForFunction(()=>cityReckoning.inspect().defeated>=1);await page.keyboard.up('KeyK');
  await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
  const parked=await page.evaluate(()=>cityReckoning.inspect());await page.waitForTimeout(120);assert.deepEqual(await page.evaluate(()=>cityReckoning.inspect()),parked);
  await page.locator('#motion').click();
  assert.equal(await page.locator('#motion').evaluate(node=>node===document.activeElement),true,'paused settings retain normal focus');
  assert.deepEqual(await page.evaluate(()=>cityReckoning.inspect()),parked);
  await page.locator('#pause').click();await page.waitForFunction(t=>cityReckoning.inspect().tick>t,parked.tick);
 });
}
