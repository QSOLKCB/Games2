// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {drive} from '../lantern-strike-driver.mjs';
const inspect=page=>page.evaluate(()=>lanternStrike.inspect());
const map={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',jump:'Space',slash:'KeyJ',throw:'KeyK',guard:'KeyL',light:'KeyE'};
async function frozenClock(page){
 const now=new Date('2026-01-01T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+2000));
}
export async function play(options){
 await fromCabinet(options,'ninja-combat','Lantern Strike',async page=>{
  const external=[],origin=new URL(page.url()).origin,observe=r=>{if(new URL(r.url()).origin!==origin)external.push(r.url());};
  page.on('request',observe);
  try{
   for(const setting of ['motion','sound']){
    await page.locator('#'+setting).click();assert.equal(await page.locator('#field').evaluate(n=>n===document.activeElement),true);
    const x=(await inspect(page)).p.body.x;
    await page.keyboard.down('KeyD');await page.waitForFunction(x=>lanternStrike.inspect().p.body.x>x+16,x);await page.keyboard.up('KeyD');
   }
   await page.keyboard.press('KeyK');await page.waitForFunction(()=>lanternStrike.inspect().throws===1);
   assert.equal((await inspect(page)).p.charges,5);
   await page.keyboard.press('Space');await page.waitForFunction(()=>lanternStrike.inspect().p.z>0);
   await page.keyboard.press('KeyJ');await page.waitForFunction(()=>lanternStrike.inspect().slashes>=1);
   await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
   const parked=await inspect(page);await page.waitForTimeout(100);assert.equal(parked.phase,'paused');assert.deepEqual(await inspect(page),parked);
   await page.locator('#pause').click();await page.waitForFunction(t=>lanternStrike.inspect().tick>t,parked.tick);
   assert.deepEqual(external,[]);
  }finally{page.off('request',observe);}
 });
 const c=await options.browser.newContext({viewport:{width:1110,height:1050},hasTouch:true,reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[],external=[],direct=new URL('ninja-combat/',options.url);
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await page.addInitScript(()=>{
   window.device={index:0,id:'fixture',mapping:'standard',connected:true,axes:[1,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.device]});
  });
  await frozenClock(page);await page.goto(direct.href);await page.locator('html[data-ready="true"]').waitFor();await page.locator('#start').click();
  await page.clock.runFor(100);assert.equal((await inspect(page)).p.body.x,42);
  await page.evaluate(()=>device.axes=[0,0]);await page.clock.runFor(70);
  await page.evaluate(()=>device.axes=[1,0]);await page.clock.runFor(100);assert.ok((await inspect(page)).p.body.x>42);
  await page.keyboard.press('KeyP');const parked=await inspect(page);await page.clock.runFor(100);assert.deepEqual(await inspect(page),parked);
  await page.keyboard.press('KeyP');await page.clock.runFor(100);assert.equal((await inspect(page)).p.body.x,parked.p.body.x);
  await page.evaluate(()=>{device=null;});await page.clock.runFor(70);
  const a=await page.locator('[data-control="right"]').boundingBox(),b=await page.locator('[data-control="jump"]').boundingBox(),touch=await c.newCDPSession(page);
  const x=(await inspect(page)).p.body.x;
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2,id:1},{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]});
  await page.clock.runFor(100);const moving=await inspect(page);assert.ok(moving.p.body.x>x);assert.ok(moving.p.z>0);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
  await page.clock.runFor(100);const released=await inspect(page);await page.clock.runFor(120);assert.equal((await inspect(page)).p.body.x,released.p.body.x);
  await page.locator('#restart').click();await page.clock.runFor(34);
  const held=new Set();let screenshot=false;
  for(let i=0;i<4000;i++){
   const s=await inspect(page);if(s.phase!=='playing')break;
   if(!screenshot&&s.room===5&&s.foes.some(e=>e.hp&&e.windup)&&s.p.z>15){
    await page.screenshot({path:join(options.artifacts,'lantern-warden.jpg'),type:'jpeg',quality:80,fullPage:true});screenshot=true;
   }
   const input=drive(s),desired=Object.keys(input).filter(k=>input[k]).map(k=>map[k]);
   await setKeys(page,held,desired);await page.clock.runFor(17);
  }
  await setKeys(page,held,[]);
  const won=await inspect(page);assert.equal(won.phase,'won',JSON.stringify({room:won.room,tick:won.tick,hp:won.p.hp,kills:won.kills}));assert.equal(won.lanterns,6);assert.equal(won.kills,10);
  assert.ok(won.throws>0&&won.airHits>0&&won.beamAvoids===1);assert.ok(screenshot);
  assert.equal(await page.evaluate(()=>localStorage.getItem('games2.ninja-combat.cleared.v1')),'1');
  await page.locator('#advance').click();assert.equal((await inspect(page)).stage,1);
  await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice option').nth(1).isDisabled(),false);
  await page.goto(direct.href+'#campaign');await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice').inputValue(),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await c.close();}
}
