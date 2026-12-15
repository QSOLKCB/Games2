// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fromCabinet} from '../play-cartridge.mjs';
import {setKeys} from '../timed-play.mjs';
import {route} from '../relic-road-driver.mjs';
const inspect=page=>page.evaluate(()=>relicRoad.inspect());
const map=[{left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',light:'KeyJ',heavy:'KeyK',guard:'KeyL',magic:'KeyF',revive:'KeyE'},
 {left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',light:'KeyU',heavy:'KeyI',guard:'KeyO',magic:'KeyM',revive:'KeyN'}];
async function frozenClock(page){
 const now=new Date('2026-01-01T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(+now+2000));
}
async function enterCoop(page,url){
 await page.goto(url);await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
 await page.locator('#mode-choice').selectOption('coop');
 assert.equal((await inspect(page)).heroes.length,2);
 await page.locator('#start').click();await page.clock.runFor(130);
 assert.equal((await inspect(page)).phase,'playing');
}
async function checkPadsAndTouch(options){
 const c=await options.browser.newContext({viewport:{width:1150,height:1250},hasTouch:true,reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Mock only hardware, not gameplay state. Keep two real input slots independent.
  await page.addInitScript(()=>{
   const device=(index,id,axes)=>({index,id,axes,connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
   window.relicTestDevices=[device(0,'mock-one',[1,0]),device(1,'mock-two',[0,0])];
   window.makeRelicTestDevice=device;
   Object.defineProperty(navigator,'getGamepads',{value:()=>window.relicTestDevices});
  });
  await frozenClock(page);await enterCoop(page,new URL('fantasy-brawler/',options.url).href);
  let [a,b]=(await inspect(page)).heroes;assert.equal(a.body.x,36);assert.equal(b.body.x,36);
  await page.evaluate(()=>{relicTestDevices[1].axes=[1,0];});await page.clock.runFor(150);
  let now=(await inspect(page)).heroes;assert.equal(now[0].body.x,a.body.x);assert.ok(now[1].body.x>b.body.x);
  await page.evaluate(()=>{relicTestDevices[0].axes=[0,0];relicTestDevices[1].axes=[0,0];});await page.clock.runFor(80);
  await page.evaluate(()=>{relicTestDevices[0].axes=[1,0];});await page.clock.runFor(150);
  [a,b]=(await inspect(page)).heroes;assert.ok(a.body.x>now[0].body.x);assert.equal(b.body.x,now[1].body.x);
  await page.evaluate(()=>{relicTestDevices[0]=null;relicTestDevices[1].axes=[0,-1];});await page.clock.runFor(150);
  now=(await inspect(page)).heroes;assert.equal(now[0].body.x,a.body.x);assert.ok(now[1].body.y<b.body.y);
  await page.evaluate(()=>{relicTestDevices[0]=makeRelicTestDevice(0,'replacement',[1,0]);relicTestDevices[1].axes=[0,0];});await page.clock.runFor(150);
  assert.equal((await inspect(page)).heroes[0].body.x,now[0].body.x,'replacement pad must be neutral first');
  await page.evaluate(()=>{relicTestDevices[0].axes=[0,0];});await page.clock.runFor(80);
  const replacementX=(await inspect(page)).heroes[0].body.x;
  await page.evaluate(()=>{relicTestDevices[0].axes=[1,0];relicTestDevices[1].axes=[1,0];});await page.clock.runFor(130);
  assert.ok((await inspect(page)).heroes[0].body.x>replacementX);
  await page.keyboard.press('KeyP');const paused=await inspect(page);await page.clock.runFor(130);assert.deepEqual(await inspect(page),paused);
  await page.keyboard.press('KeyP');await page.clock.runFor(130);
  assert.deepEqual((await inspect(page)).heroes.map(p=>[p.body.x,p.body.y]),paused.heroes.map(p=>[p.body.x,p.body.y]),'held controllers neutral-gated after resume');
  await page.evaluate(()=>{relicTestDevices[0].axes=[0,0];relicTestDevices[1].axes=[0,0];});await page.clock.runFor(80);
  // Actual emulated simultaneous touches at two independent on-screen controls.
  const first=await page.locator('[data-player="0"][data-control="right"]').boundingBox(),
   second=await page.locator('[data-player="1"][data-control="down"]').boundingBox();
  assert.ok(first&&second);
  const touch=await page.context().newCDPSession(page);
  [a,b]=(await inspect(page)).heroes;
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
   {x:first.x+first.width/2,y:first.y+first.height/2,id:1},{x:second.x+second.width/2,y:second.y+second.height/2,id:2}]});
  await page.clock.runFor(130);
  now=(await inspect(page)).heroes;assert.ok(now[0].body.x>a.body.x);assert.ok(now[1].body.y>b.body.y);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();
  await page.clock.runFor(80);const parked=(await inspect(page)).heroes.map(p=>p.body);
  await page.clock.runFor(130);assert.deepEqual((await inspect(page)).heroes.map(p=>p.body),parked);
  assert.deepEqual(errors,[]);
 }finally{await c.close();}
}
export async function play(options){
 await fromCabinet(options,'fantasy-brawler','Relic Road',async page=>{
  const external=[],origin=new URL(page.url()).origin,observe=r=>{if(new URL(r.url()).origin!==origin)external.push(r.url());};
  page.on('request',observe);
  try{
   assert.equal((await inspect(page)).mode,'solo');assert.equal((await inspect(page)).seals,0);
   for(const setting of ['motion','sound']){
    await page.locator('#'+setting).click();assert.equal(await page.locator('#field').evaluate(n=>n===document.activeElement),true);
    const x=(await inspect(page)).heroes[0].body.x;
    await page.keyboard.down('KeyD');await page.waitForFunction(x=>relicRoad.inspect().heroes[0].body.x>x+20,x);await page.keyboard.up('KeyD');
   }
   await page.keyboard.down('KeyD');await page.keyboard.down('KeyK');
   await page.waitForFunction(()=>relicRoad.inspect().defeated>=1);await page.keyboard.up('KeyD');await page.keyboard.up('KeyK');
   await page.waitForFunction(()=>relicRoad.inspect().heroes[0].cooldown===0);
   const runes=(await inspect(page)).heroes[0].runes;
   await page.keyboard.press('KeyF');await page.waitForFunction(()=>relicRoad.inspect().spells===1);
   assert.equal((await inspect(page)).heroes[0].runes,runes-2);
   await page.keyboard.down('KeyD');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('KeyD');
   const parked=await inspect(page);await page.waitForTimeout(120);assert.deepEqual(await inspect(page),parked);
   await page.locator('#motion').click();assert.equal(await page.locator('#motion').evaluate(n=>n===document.activeElement),true);
   assert.deepEqual(await inspect(page),parked);
   await page.locator('#pause').click();await page.waitForFunction(t=>relicRoad.inspect().tick>t,parked.tick);
   assert.deepEqual(external,[]);
  }finally{page.off('request',observe);}
 });
 await checkPadsAndTouch(options);
 // Complete an actual first co-op trial using two sets of keyboard inputs
 // under the deterministic browser clock; no state writes or injected unlocks.
 const c=await options.browser.newContext({viewport:{width:1110,height:1050},reducedMotion:'reduce'});
 try{
  const page=await c.newPage(),errors=[],external=[],direct=new URL('fantasy-brawler/',options.url);
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin!==direct.origin)external.push(r.url());});
  await frozenClock(page);await enterCoop(page,direct.href);
  const held=new Set();let screenshot=false;
  for(let i=0;i<450;i++){
   const s=await inspect(page);if(s.phase!=='playing')break;
   if(!screenshot&&s.foes.some(e=>e.type==='C'&&e.windup)&&s.heroes.every(p=>p.hp)){
    await page.screenshot({path:join(options.artifacts,'relic-road-colossus.jpg'),type:'jpeg',quality:75,fullPage:true});screenshot=true;
   }
   const commanded=route(s),desired=[];
   for(const [i,name] of ['p1','p2'].entries())for(const [a,on] of Object.entries(commanded[name]??{}))if(on)desired.push(map[i][a]);
   await setKeys(page,held,desired);await page.clock.runFor(66);
  }
  await setKeys(page,held,[]);
  const end=await inspect(page);assert.equal(end.phase,'won');assert.equal(end.seals,5);assert.equal(end.bosses,1);
  assert.ok(end.heroes.every(p=>p.hits>0));assert.equal(await page.evaluate(()=>localStorage.getItem('games2.fantasy-brawler.cleared.v1')),'1');
  if(!screenshot)await page.screenshot({path:join(options.artifacts,'relic-road-colossus.jpg'),type:'jpeg',quality:75,fullPage:true});
  await page.locator('#advance').click();await page.clock.runFor(100);
  assert.equal((await inspect(page)).stage,1);assert.equal((await inspect(page)).mode,'coop');
  await page.goto(direct.href+'#campaign');await page.reload();
  await page.waitForFunction(()=>relicRoad.inspect().stage===1&&relicRoad.inspect().phase==='ready');
  assert.equal(await page.locator('#stage-choice').inputValue(),'1');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 }finally{await c.close();}
}
