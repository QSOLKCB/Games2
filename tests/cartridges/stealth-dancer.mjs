// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {STAGES} from '../../stealth-dancer/src/world.js';
import {fromCabinet} from '../play-cartridge.mjs';
export async function play(options){
 await fromCabinet(options,'stealth-dancer','Moonline',async page=>{
  const external=[],origin=new URL(page.url()).origin;
  const observe=request=>{if(new URL(request.url()).origin!==origin)external.push(request.url());};
  page.on('request',observe);
  try{
   const first=await page.evaluate(()=>moonline.inspect());
   assert.equal(first.relays,0);assert.equal(first.sector,0);
   for(const setting of ['motion','sound']){
    await page.locator('#'+setting).click();
    assert.equal(await page.locator('#field').evaluate(n=>n===document.activeElement),true);
    const x=await page.evaluate(()=>moonline.inspect().body.x);
    await page.keyboard.down('KeyD');await page.waitForFunction(x=>moonline.inspect().body.x>x+20,x);await page.keyboard.up('KeyD');
   }
   await page.keyboard.press('Space');await page.waitForFunction(()=>moonline.inspect().body.y>20);
   await page.waitForFunction(()=>moonline.inspect().body.grounded);
   await page.keyboard.down('KeyD');await page.waitForFunction(()=>moonline.inspect().body.x>=130);await page.keyboard.up('KeyD');
   await page.keyboard.down('KeyS');await page.waitForFunction(()=>moonline.inspect().hidden);
   await page.keyboard.press('KeyK');await page.waitForFunction(()=>moonline.inspect().droneUses===1);
   assert.ok(await page.evaluate(()=>moonline.inspect().guards[0].distract>0));
   await page.keyboard.up('KeyS');
   await page.keyboard.press('KeyJ');await page.waitForFunction(()=>moonline.inspect().attackAge>0);
   await page.keyboard.down('KeyD');await page.waitForFunction(()=>moonline.inspect().body.x>=750);await page.keyboard.up('KeyD');
   await page.keyboard.down('KeyE');await page.waitForFunction(()=>moonline.inspect().relays===1);await page.keyboard.up('KeyE');
   await page.keyboard.down('KeyD');await page.waitForFunction(()=>moonline.inspect().sector===1);
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
   const parked=await page.evaluate(()=>moonline.inspect());await page.waitForTimeout(130);
   assert.deepEqual(await page.evaluate(()=>moonline.inspect()),parked);
   await page.locator('#motion').click();assert.equal(await page.locator('#motion').evaluate(n=>n===document.activeElement),true);
   assert.deepEqual(await page.evaluate(()=>moonline.inspect()),parked);
   await page.locator('#pause').click();await page.waitForFunction(t=>moonline.inspect().tick>t,parked.tick);
   assert.deepEqual(external,[]);
  }finally{page.off('request',observe);}
 });
 // Prove a real complete mission and earned progression, not injected storage.
 const context=await options.browser.newContext({viewport:{width:1110,height:850},reducedMotion:'reduce'});
 try{
  const page=await context.newPage(),errors=[],external=[],direct=new URL('stealth-dancer/',options.url);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await page.goto(direct.href);await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  await page.locator('#start').click();
  const firstStage=STAGES[0];
  for(const [i,sector] of firstStage.sectors.entries()){
   await page.keyboard.down('KeyD');await page.keyboard.down('KeyJ');
   if(sector.beam!==null){
    await page.waitForFunction(x=>moonline.inspect().body.x>=x,sector.beam-50);
    await page.keyboard.press('Space');
   }
   await page.waitForFunction(x=>moonline.inspect().body.x>=x,sector.relay-8);
   await page.keyboard.up('KeyD');await page.keyboard.up('KeyJ');
   await page.keyboard.down('KeyE');await page.waitForFunction(n=>moonline.inspect().relays===n,i+1);await page.keyboard.up('KeyE');
   if(i===0)await page.screenshot({path:join(options.artifacts,'moonline-linked.jpg'),type:'jpeg',quality:75,fullPage:true});
   await page.keyboard.down('KeyD');
   await page.waitForFunction(({i,last})=>last?moonline.inspect().phase==='won':moonline.inspect().sector===i+1,{i,last:i===firstStage.sectors.length-1});
   await page.keyboard.up('KeyD');
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('games2.stealth-dancer.cleared.v1')),'1');
  assert.ok(await page.evaluate(()=>moonline.inspect().hp>0));
  await page.locator('#advance').click();await page.waitForFunction(()=>moonline.inspect().stage===1&&moonline.inspect().phase==='playing');
  await page.goto(direct.href+'#campaign');await page.reload();
  await page.waitForFunction(()=>moonline.inspect().stage===1&&moonline.inspect().phase==='ready');
  assert.equal(await page.locator('#stage-choice').inputValue(),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await context.close();}
}
