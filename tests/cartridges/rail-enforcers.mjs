// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {drive} from '../signal-response-driver.mjs';
const inspect=page=>page.evaluate(()=>signalResponse.inspect());
const map={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',fire:'KeyJ',reload:'KeyR',scan:'KeyE',cover:'KeyL'};
const point=async(page,x,y)=>page.locator('#field').evaluate((el,p)=>{
 const r=el.getBoundingClientRect();return {x:r.left+el.clientLeft+p.x*el.clientWidth/el.width,y:r.top+el.clientTop+p.y*el.clientHeight/el.height};
 },{x,y});
async function frozenClock(page){
 const now=new Date('2026-01-01T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+2000));
}
export async function play(options){
 await fromCabinet(options,'rail-enforcers','Signal Response',async page=>{
  const external=[],origin=new URL(page.url()).origin,observe=r=>{if(new URL(r.url()).origin!==origin)external.push(r.url());};
  page.on('request',observe);
  try{
   for(const setting of ['motion','sound']){
    await page.locator('#'+setting).click();assert.equal(await page.locator('#field').evaluate(n=>n===document.activeElement),true);
    const x=(await inspect(page)).aim.x;
    await page.keyboard.down('KeyD');await page.waitForFunction(x=>signalResponse.inspect().aim.x>x+16,x);await page.keyboard.up('KeyD');
   }
   await page.waitForFunction(()=>signalResponse.inspect().targets.some(e=>e.role==='hostile'&&e.mode==='active'));
   let e=(await inspect(page)).targets.find(e=>e.role==='hostile'&&e.mode==='active');const target=await point(page,e.x,e.y);
   await page.mouse.click(target.x,target.y);await page.waitForFunction(()=>signalResponse.inspect().disabled===1);
   assert.equal((await inspect(page)).shots,1);
   await page.keyboard.press('KeyR');await page.waitForFunction(()=>signalResponse.inspect().reloads===1);
   await page.waitForFunction(()=>signalResponse.inspect().mag===6);
   await page.waitForFunction(()=>signalResponse.inspect().targets.some(e=>e.role==='rescue'&&e.mode==='active'));
   e=(await inspect(page)).targets.find(e=>e.role==='rescue'&&e.mode==='active');const rescue=await point(page,e.x,e.y);
   await page.mouse.move(rescue.x,rescue.y);await page.keyboard.down('KeyE');await page.waitForFunction(()=>signalResponse.inspect().rescued===1);await page.keyboard.up('KeyE');
   assert.equal((await inspect(page)).faults,0);
   await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
   const parked=await inspect(page);await page.waitForTimeout(100);assert.equal(parked.phase,'paused');assert.deepEqual(await inspect(page),parked);
   await page.locator('#pause').click();await page.waitForFunction(t=>signalResponse.inspect().tick>t,parked.tick);
   assert.deepEqual(external,[]);
  }finally{page.off('request',observe);}
 });
 const c=await options.browser.newContext({viewport:{width:1110,height:1050},hasTouch:true,reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[],external=[],direct=new URL('rail-enforcers/',options.url);
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await page.addInitScript(()=>{
   window.device={index:0,id:'fixture',mapping:'standard',connected:true,axes:[1,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[window.device]});
  });
  await frozenClock(page);await page.goto(direct.href);await page.locator('html[data-ready="true"]').waitFor();await page.locator('#start').click();
  await page.clock.runFor(100);assert.equal((await inspect(page)).aim.x,320);
  await page.evaluate(()=>device.axes=[0,0]);await page.clock.runFor(70);
  await page.evaluate(()=>device.axes=[1,0]);await page.clock.runFor(100);assert.ok((await inspect(page)).aim.x>320);
  await page.keyboard.press('KeyP');const parked=await inspect(page);await page.clock.runFor(100);assert.deepEqual(await inspect(page),parked);
  await page.keyboard.press('KeyP');await page.clock.runFor(100);assert.equal((await inspect(page)).aim.x,parked.aim.x);
  await page.evaluate(()=>{device=null;});await page.clock.runFor(800);
  // A tap on the canvas only aims in touch mode. Simultaneous aim+Pulse
  // operates the same state as keyboard/mouse, without injected game commands.
  let e=(await inspect(page)).targets.find(e=>e.role==='hostile'&&e.mode==='active'),a=await point(page,e.x,e.y);
  await page.touchscreen.tap(a.x,a.y);await page.clock.runFor(50);assert.equal((await inspect(page)).shots,0);
  assert.ok(Math.abs((await inspect(page)).aim.x-e.x)<=2);
  e=(await inspect(page)).targets.find(e=>e.role==='hostile'&&e.mode==='active');a=await point(page,e.x,e.y);
  const b=await page.locator('[data-control="fire"]').boundingBox(),touch=await c.newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1},{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]});
  await page.clock.runFor(60);assert.equal((await inspect(page)).disabled,1);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
  await page.clock.runFor(250);assert.equal((await inspect(page)).shots,1);
  for(const width of [320,390]){await page.setViewportSize({width,height:860});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
  await page.setViewportSize({width:1110,height:1050});await page.locator('#restart').click();await page.clock.runFor(850);
  // A quick click must resolve at its original point even if the mouse moves
  // before the next fixed step.
  e=(await inspect(page)).targets.find(e=>e.role==='hostile'&&e.mode==='active');a=await point(page,e.x,e.y);
  const empty=await point(page,18,55);
  await page.mouse.click(a.x,a.y);await page.mouse.move(empty.x,empty.y);await page.clock.runFor(34);
  assert.equal((await inspect(page)).disabled,1);assert.equal((await inspect(page)).shots,1);
  await page.locator('#restart').click();await page.clock.runFor(50);
  const held=new Set();let screenshot=false;
  for(let i=0;i<1000;i++){
   const s=await inspect(page);if(s.phase!=='playing')break;
   if(!screenshot&&s.stop===5&&s.targets.some(e=>e.type==='W'&&e.mode==='active')&&s.targets.some(e=>e.role==='rescue'&&e.mode==='active')){
    await page.screenshot({path:join(options.artifacts,'signal-warden.jpg'),type:'jpeg',quality:80,fullPage:true});screenshot=true;
   }
   const input=drive(s),desired=Object.keys(input).filter(k=>map[k]&&input[k]).map(k=>map[k]);
   if(input.aim){const a=await point(page,input.aim.x,input.aim.y);await page.mouse.move(a.x,a.y);}
   await setKeys(page,held,desired);await page.clock.runFor(50);
  }
  await setKeys(page,held,[]);
  const won=await inspect(page);assert.equal(won.phase,'won',JSON.stringify({stop:won.stop,tick:won.tick,hp:won.hp,rescued:won.rescued,disabled:won.disabled,faults:won.faults}));assert.equal(won.stopsCleared,6);assert.equal(won.rescued,7);assert.equal(won.disabled,11);assert.equal(won.faults,0);assert.ok(won.shots>=16);assert.ok(screenshot);
  assert.equal(await page.evaluate(()=>localStorage.getItem('games2.rail-enforcers.cleared.v1')),'1');
  await page.locator('#advance').click();assert.equal((await inspect(page)).stage,1);
  await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice option').nth(1).isDisabled(),false);
  await page.goto(direct.href+'#campaign');await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice').inputValue(),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await c.close();}
}
