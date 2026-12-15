// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {drive} from '../cloudbound-driver.mjs';
const inspect=page=>page.evaluate(()=>cloudboundRescue.inspect());
const map={left:'KeyA',right:'KeyD',jump:'Space',drop:'KeyS',cast:'KeyJ',release:'KeyE'};
async function frozenClock(page){
 const now=new Date('2026-01-01T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+2000));
}
export async function play(options){
 await fromCabinet(options,'bubble-rescue','Cloudbound Rescue',async page=>{
  const external=[],origin=new URL(page.url()).origin,observe=r=>{if(new URL(r.url()).origin!==origin)external.push(r.url());};
  page.on('request',observe);
  try{
   for(const setting of ['motion','sound']){
    await page.locator('#'+setting).click();assert.equal(await page.locator('#field').evaluate(n=>n===document.activeElement),true);
    const x=(await inspect(page)).p.x;
    await page.keyboard.down('KeyD');await page.waitForFunction(x=>cloudboundRescue.inspect().p.x>x+16,x);await page.keyboard.up('KeyD');
   }
   await page.keyboard.press('KeyJ');await page.waitForFunction(()=>cloudboundRescue.inspect().casts===1);
   await page.keyboard.press('Space');await page.waitForFunction(()=>cloudboundRescue.inspect().p.y<318);
   await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
   const parked=await inspect(page);await page.waitForTimeout(100);assert.equal(parked.phase,'paused');assert.deepEqual(await inspect(page),parked);
   await page.locator('#pause').click();await page.waitForFunction(t=>cloudboundRescue.inspect().tick>t,parked.tick);
   assert.deepEqual(external,[]);
  }finally{page.off('request',observe);}
 });
 const c=await options.browser.newContext({viewport:{width:1110,height:1050},hasTouch:true,reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[],external=[],direct=new URL('bubble-rescue/',options.url);
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await page.addInitScript(()=>{
   window.device={index:0,id:'fixture',mapping:'standard',connected:true,axes:[1,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.device]});
  });
  await frozenClock(page);await page.goto(direct.href);await page.locator('html[data-ready="true"]').waitFor();await page.locator('#start').click();
  await page.clock.runFor(100);assert.equal((await inspect(page)).p.x,70);
  await page.evaluate(()=>device.axes=[0,0]);await page.clock.runFor(70);
  await page.evaluate(()=>device.axes=[1,0]);await page.clock.runFor(100);assert.ok((await inspect(page)).p.x>70);
  await page.keyboard.press('KeyP');const parked=await inspect(page);await page.clock.runFor(100);assert.deepEqual(await inspect(page),parked);
  await page.keyboard.press('KeyP');await page.clock.runFor(100);
  // Motor may finish its deceleration after resume; held pad cannot reaccelerate.
  const neutral=await inspect(page);await page.clock.runFor(110);assert.equal((await inspect(page)).p.x,neutral.p.x);assert.ok(neutral.p.x<=parked.p.x+5);
  await page.evaluate(()=>{device=null;});await page.clock.runFor(70);
  const a=await page.locator('[data-control="right"]').boundingBox(),b=await page.locator('[data-control="jump"]').boundingBox(),touch=await c.newCDPSession(page);
  const x=(await inspect(page)).p.x;
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2,id:1},{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]});
  await page.clock.runFor(100);const moving=await inspect(page);assert.ok(moving.p.x>x);assert.ok(moving.p.y<318);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
  await page.clock.runFor(100);const released=await inspect(page);await page.clock.runFor(120);assert.equal((await inspect(page)).p.x,released.p.x);
  for(const width of [320,390]){await page.setViewportSize({width,height:860});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
  await page.setViewportSize({width:1110,height:1050});
  await page.locator('#restart').click();await page.clock.runFor(50);
  const held=new Set();let screenshot=false;
  for(let i=0;i<1500;i++){
   const s=await inspect(page);if(s.phase!=='playing')break;
   if(!screenshot&&s.room===2&&s.carry!==null&&s.p.deck===2){
    await page.screenshot({path:join(options.artifacts,'cloudbound-carry.jpg'),type:'jpeg',quality:80,fullPage:true});screenshot=true;
   }
   const input=drive(s),desired=Object.keys(input).filter(k=>input[k]).map(k=>map[k]);
   await setKeys(page,held,desired);await page.clock.runFor(50);
  }
  await setKeys(page,held,[]);
  const won=await inspect(page);assert.equal(won.phase,'won',JSON.stringify({room:won.room,tick:won.tick,hp:won.p.hp,rescued:won.rescued}));assert.equal(won.roomsCleared,6);assert.equal(won.rescued,17);
  assert.ok(won.casts>0&&won.captures>=17&&won.pickups>=17&&won.jumps>0&&won.drops>0);assert.ok(screenshot);
  assert.equal(await page.evaluate(()=>localStorage.getItem('games2.bubble-rescue.cleared.v1')),'1');
  await page.locator('#advance').click();assert.equal((await inspect(page)).stage,1);
  await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice option').nth(1).isDisabled(),false);
  await page.goto(direct.href+'#campaign');await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice').inputValue(),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await c.close();}
}
