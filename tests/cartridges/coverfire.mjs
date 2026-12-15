// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {drive} from '../redoubt-driver.mjs';
const inspect=page=>page.evaluate(()=>redoubt.inspect());
const map={left:'KeyA',right:'KeyD',aimLeft:'ArrowLeft',aimRight:'ArrowRight',aimUp:'ArrowUp',aimDown:'ArrowDown',fire:'KeyJ',reload:'KeyR',cover:'KeyL'};
const point=(page,x,y)=>page.locator('#field').evaluate((el,p)=>{
 const r=el.getBoundingClientRect();return {x:r.left+el.clientLeft+p.x*el.clientWidth/el.width,y:r.top+el.clientTop+p.y*el.clientHeight/el.height};
},{x,y});
async function frozenClock(page){
 const now=new Date('2026-01-01T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+2000));
}
export async function play(options){
 await fromCabinet(options,'coverfire','Redoubt',async page=>{
  const external=[],origin=new URL(page.url()).origin,observe=r=>{if(new URL(r.url()).origin!==origin)external.push(r.url());};page.on('request',observe);
  try{
   for(const setting of ['motion','sound']){
    await page.locator('#'+setting).click();assert.equal(await page.locator('#field').evaluate(n=>n===document.activeElement),true);
    const x=(await inspect(page)).body.x;
    await page.keyboard.down('KeyD');await page.waitForFunction(x=>redoubt.inspect().body.x>x+14,x);await page.keyboard.up('KeyD');
   }
   await page.locator('#restart').click();await page.waitForFunction(()=>redoubt.inspect().targets[0].mode==='active');
   let s=await inspect(page),e=s.targets[0],a=await point(page,e.x,e.y);
   await page.mouse.click(a.x,a.y);await page.waitForFunction(()=>redoubt.inspect().disabled===1);
   assert.equal((await inspect(page)).shots,1);
   await page.keyboard.down('KeyL');await page.keyboard.press('KeyR');
   await page.waitForFunction(()=>redoubt.inspect().reloads===1);await page.waitForFunction(()=>redoubt.inspect().mag===7);
   await page.waitForFunction(()=>redoubt.inspect().blocks>=1);s=await inspect(page);assert.equal(s.hp,6);assert.equal(s.walls[1].hp,s.walls[1].maxHP-1);await page.keyboard.up('KeyL');
   await page.keyboard.down('KeyA');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyA');
   const parked=await inspect(page);await page.waitForTimeout(100);assert.equal(parked.phase,'paused');assert.deepEqual(await inspect(page),parked);
   await page.locator('#pause').click();await page.waitForFunction(t=>redoubt.inspect().tick>t,parked.tick);
   assert.deepEqual(external,[]);
  }finally{page.off('request',observe);}
 });
 const c=await options.browser.newContext({viewport:{width:1150,height:1100},hasTouch:true,reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[],external=[],direct=new URL('coverfire/',options.url);
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await page.addInitScript(()=>{
   window.device={index:0,id:'fixture',mapping:'standard',connected:true,axes:[1,0,1,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   Object.defineProperty(navigator,'getGamepads',{value:()=>window.device?[window.device]:[]});
  });
  await frozenClock(page);await page.goto(direct.href);await page.locator('html[data-ready="true"]').waitFor();await page.locator('#start').click();
  await page.clock.runFor(100);assert.equal((await inspect(page)).body.x,360);assert.equal((await inspect(page)).aim.x,360);
  await page.evaluate(()=>device.axes=[0,0,0,0]);await page.clock.runFor(70);
  await page.evaluate(()=>device.axes=[1,0,-1,0]);await page.clock.runFor(100);let s=await inspect(page);assert.ok(s.body.x>360&&s.aim.x<360);
  await page.keyboard.press('KeyP');const parked=await inspect(page);await page.clock.runFor(100);assert.deepEqual(await inspect(page),parked);
  await page.keyboard.press('KeyP');await page.clock.runFor(100);s=await inspect(page);assert.equal(s.body.x,parked.body.x);assert.equal(s.aim.x,parked.aim.x);
  await page.evaluate(()=>{device=null;});await page.locator('#restart').click();await page.clock.runFor(650);
  let e=(await inspect(page)).targets[0],a=await point(page,e.x,e.y);
  await page.touchscreen.tap(a.x,a.y);await page.clock.runFor(30);assert.equal((await inspect(page)).shots,0);assert.ok(Math.abs((await inspect(page)).aim.x-e.x)<=2);
  // Simultaneous touch aim + fire: separate control sources, no click-to-fire.
  e=(await inspect(page)).targets[0];a=await point(page,e.x,e.y);
  const b=await page.locator('[data-control="fire"]').boundingBox(),touch=await c.newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1},{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]});
  await page.clock.runFor(40);assert.equal((await inspect(page)).disabled,1);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
  await page.clock.runFor(250);assert.equal((await inspect(page)).shots,1);
  for(const width of [320,390]){await page.setViewportSize({width,height:870});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
  await page.setViewportSize({width:1150,height:1100});await page.locator('#restart').click();await page.clock.runFor(650);
  // A quick click must use its original position even if moved before a tick.
  e=(await inspect(page)).targets[0];a=await point(page,e.x,e.y);const empty=await point(page,16,64);
  await page.mouse.click(a.x,a.y);await page.mouse.move(empty.x,empty.y);await page.clock.runFor(34);
  assert.equal((await inspect(page)).disabled,1);assert.equal((await inspect(page)).shots,1);
  await page.locator('#restart').click();await page.clock.runFor(50);
  const held=new Set();let screenshot=false;
  for(let i=0;i<1000;i++){
   s=await inspect(page);if(s.phase!=='playing')break;
   if(!screenshot&&s.front===4&&s.targets.some(e=>e.type==='W'&&e.mode==='active'&&e.lock!==null)&&s.cover){
    await page.screenshot({path:join(options.artifacts,'redoubt-cover.jpg'),type:'jpeg',quality:85,fullPage:true});screenshot=true;
   }
   const input=drive(s),desired=Object.keys(input).filter(k=>map[k]&&input[k]).map(k=>map[k]);
   if(input.aim){const a=await point(page,input.aim.x,input.aim.y);await page.mouse.move(a.x,a.y);}
   await setKeys(page,held,desired);await page.clock.runFor(50);
  }
  await setKeys(page,held,[]);
  const won=await inspect(page);assert.equal(won.phase,'won',JSON.stringify({front:won.front,tick:won.tick,hp:won.hp,disabled:won.disabled,blocks:won.blocks}));assert.equal(won.frontsCleared,5);assert.equal(won.disabled,14);assert.ok(won.blocks>=1);assert.equal(won.hp,6);assert.ok(screenshot);
  assert.equal(await page.evaluate(()=>localStorage.getItem('games2.coverfire.cleared.v1')),'1');
  await page.locator('#advance').click();assert.equal((await inspect(page)).stage,1);
  await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice option').nth(1).isDisabled(),false);
  await page.goto(direct.href+'#campaign');await page.reload();await page.locator('html[data-ready="true"]').waitFor();assert.equal(await page.locator('#stage-choice').inputValue(),'1');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await c.close();}
}

// Extended hardware-independent browser qualification, intentionally separate
// from the per-cartridge daily sweep. The unlock fixture is a valid persisted
// progress value; actual play only uses DOM position and keyboard events.
export async function playFinal(options){
 const c=await options.browser.newContext({viewport:{width:1150,height:1100},reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[],external=[],direct=new URL('coverfire/#campaign',options.url);
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await page.addInitScript(()=>localStorage.setItem('games2.coverfire.cleared.v1','9'));
  await frozenClock(page);await page.goto(direct.href);await page.locator('html[data-ready="true"]').waitFor();
  assert.equal(await page.locator('#stage-choice').inputValue(),'9');await page.locator('#start').click();
  const held=new Set();let screenshot=false;
  for(let i=0;i<2000;i++){
   const s=await inspect(page);if(s.phase!=='playing')break;
   if(!screenshot&&s.front>=4&&s.walls.some(w=>w.hp===0)&&s.targets.some(e=>e.mode==='active'&&e.lock!==null)){
    await page.screenshot({path:join(options.artifacts,'redoubt-breach.jpg'),type:'jpeg',quality:85,fullPage:true});screenshot=true;
   }
   const input=drive(s),desired=Object.keys(input).filter(k=>map[k]&&input[k]).map(k=>map[k]);
   if(input.aim){const a=await point(page,input.aim.x,input.aim.y);await page.mouse.move(a.x,a.y);}
   await setKeys(page,held,desired);await page.clock.runFor(50);
  }
  await setKeys(page,held,[]);
  const won=await inspect(page);
  assert.equal(won.phase,'won',JSON.stringify({front:won.front,tick:won.tick,hp:won.hp,disabled:won.disabled,blocks:won.blocks,broken:won.broken}));
  assert.equal(won.frontsCleared,8);assert.equal(won.disabled,33);assert.ok(won.blocks>0&&won.broken>0&&won.evades>0&&screenshot);
  assert.equal(await page.evaluate(()=>localStorage.getItem('games2.coverfire.cleared.v1')),'10');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS extended final mission',JSON.stringify({tick:won.tick,hp:won.hp,disabled:won.disabled,shots:won.shots,hits:won.hits,blocks:won.blocks,broken:won.broken,evades:won.evades}));
 }finally{await c.close();}
}
