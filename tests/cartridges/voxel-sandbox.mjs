// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MISSIONS} from '../../voxel-sandbox/src/missions.js';
import {playRoute} from '../forge-plan.mjs';
import {controlled} from '../forge-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.voxel-sandbox.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'forge-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'voxel-sandbox');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct + '#campaign');
  await ready(page);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller.scriptURL), direct + 'service-worker.js');
  const files = manifest.files.filter(f => f.path !== 'service-worker.js');
  const installed = await page.evaluate(list => Promise.all(list.map(async ({path}) => {
    const response = await fetch(path);
    if (!response.ok) throw Error('Offline miss: ' + path);
    const body = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
    return {path, bytes:body.byteLength, sha256:Array.from(hash, x => x.toString(16).padStart(2,'0')).join('')};
  })), files);
  assert.deepEqual(installed, files);
  return manifest.version;
}

export const read=page=>page.evaluate(()=>({...document.documentElement.dataset}));
const saved=page=>page.evaluate(k=>localStorage.getItem(k),key);

async function setPad(page,buttons=[],axis=0){
  await page.evaluate(({buttons,axis})=>{
    const pad={connected:true,index:0,id:'Sunworks pad',mapping:'standard',axes:[axis,0,0,0],
      buttons:Array.from({length:17},(_,i)=>({pressed:buttons.includes(i),value:Number(buttons.includes(i))}))};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  },{buttons,axis});
}
async function padPress(page,button){
  await setPad(page,[button]);
  await page.clock.runFor(24);
  await setPad(page);
  await page.clock.runFor(24);
}


const keys={up:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown',lower:'KeyQ',raise:'KeyE',
  dig:'Space',craft:'KeyC',build:'KeyB',next:'KeyG',scan:'KeyF',cycle:'KeyX',prev:'KeyZ'};
const buttons={up:12,left:14,right:15,down:13,lower:4,raise:5,dig:0,craft:2,build:1,next:3,scan:8,cycle:7,prev:6};
const sessions=new WeakMap();
async function offlineTouches(page){
  // The auxiliary input session also holds network settings. Keep one
  // per disposable page, explicitly offline through the final reload.
  if(!sessions.has(page)){
    const session=await page.context().newCDPSession(page);
    await session.send('Network.emulateNetworkConditions',{
      offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1,
    });
    sessions.set(page,session);
  }
  return sessions.get(page);
}
async function verifyOffline(page){
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  // This request is outside the game worker. Even an HTTP 404 fails.
  assert.equal(await page.evaluate(async()=>{
    try{await fetch('/forge-unscoped-probe',{cache:'no-store'});return true;}
    catch{return false;}
  }),false);
}

async function order(page,op,mode='keyboard'){
  if(mode==='pad')await padPress(page,buttons[op]);
  else if(mode==='touch')await page.locator('[data-op="'+op+'"]').tap();
  else await page.keyboard.press(keys[op]);
  await page.clock.fastForward(88);
}
async function enter(page,mode,id){
  if(mode==='pad'){
    await setPad(page);await page.clock.runFor(48);
    await padPress(page,0);await page.clock.runFor(48);
  }else if(mode==='touch')await page.locator('#'+id).tap();
  else await page.keyboard.press('Enter');
}
export async function playRouteBrowser(page,mode='keyboard',artifacts,alreadyStarted=false){
  const stage=Number((await read(page)).stage);
  const {inputs,s}=playRoute(stage);
  if(!alreadyStarted)await enter(page,mode,'start');
  assert.equal((await read(page)).phase,'playing');
  for(const [i,{op}] of inputs.entries()){
    await order(page,op,mode);
    if(artifacts&&i===Math.floor(inputs.length*.7))await picture(page,artifacts,mode+'-'+stage+'-work');
  }
  const result=await read(page);
  for(const k of ['phase','stage','energy','lit','done','dug','built','crafted','score','x','z','y','id'])
    assert.equal(result[k],String(s[k]),mode+' '+stage+' '+k+' '+JSON.stringify(result));
  return result;
}

export async function playCampaign(options,mode='keyboard'){
  await controlled(options,async({page,context,direct,artifacts})=>{
    const version=await install(page,context,direct);
    const tour=[];
    await page.evaluate(()=>{
      const a=window.audit={keys:0,touches:0,mouse:0};
      window.addEventListener('keydown',e=>{if(e.isTrusted)a.keys++;});
      window.addEventListener('pointerdown',e=>{if(e.isTrusted)a[e.pointerType==='touch'?'touches':'mouse']++;});
    });
    await picture(page,artifacts,mode+'-brief');
    for(const [stage,m] of MISSIONS.entries()){
      if(stage){
        await enter(page,mode,'advance');
        assert.equal((await read(page)).phase,'briefing');
      }
      assert.equal((await read(page)).stage,String(stage));
      const d=await playRouteBrowser(page,mode,artifacts);
      assert.equal(await saved(page),String(stage+1));
      tour.push([m.name,+d.tick,+d.score,+d.dug,+d.built,+d.crafted,+d.energy]);
    }
    await picture(page,artifacts,mode+'-finish');
    const audit=await page.evaluate(()=>window.audit);
    assert.equal(audit.keys>0,mode==='keyboard');
    assert.equal(audit.touches>0,mode==='touch');
    assert.equal(audit.mouse,0);
    await page.reload();await ready(page);
    assert.equal(await saved(page),'10');
    assert.match(await page.locator('#progress').textContent(),/Complete/);
    assert.equal(await page.locator('#stage-choice option:disabled').count(),0);
    for(let i=0;i<10;i++){
      await page.selectOption('#stage-choice',String(i));
      assert.equal(await page.locator('#record').textContent(),'Best '+tour[i][2]);
    }
    await verifyOffline(page);
    console.log(JSON.stringify({mode,version,tour,audit,offline:true}));
  },mode==='touch'?{hasTouch:true,viewport:{width:390,height:820}}:{});
}

export async function lifecycle(options){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await page.locator('#start').click();
    const at=()=>read(page);
    const event=name=>page.evaluate(name=>window.dispatchEvent(new Event(name)),name);
    const frames=ms=>page.clock.runFor(ms);
    await page.keyboard.down('ArrowUp');await frames(150);await page.keyboard.down('ArrowUp');
    await frames(300);assert.equal((await at()).z,'3');
    await page.keyboard.down('Space');
    await event('blur');
    const held=await at();
    assert.equal(held.phase,'paused');
    assert.equal(held.dug,'0');
    await frames(100);assert.deepEqual(await at(),held);
    await page.keyboard.press('KeyP');await frames(120);
    assert.equal((await at()).dug,'0');
    await page.keyboard.up('Space');await page.keyboard.up('ArrowUp');
    await page.locator('#help').click();
    assert.equal((await at()).phase,'paused');
    await page.locator('#close').click();
    await page.locator('#restart').click();
    assert.equal((await at()).tick,'0');
    await page.locator('#sound').click();
    await page.locator('#sound[aria-pressed=true]').waitFor();
    const arrow=page.locator('[data-op=right]');
    await arrow.click();await frames(100);
    assert.equal((await at()).x,'3');
    // Chromium reuses the mouse pointer ID. The cleanup of the first press
    // must not invalidate another press held across that cleanup deadline.
    await page.mouse.down();await frames(520);await page.mouse.up();await frames(100);
    assert.equal((await at()).x,'4');
    const box=await page.locator('#sky').boundingBox();
    await page.mouse.click(box.x+box.width*480/960,box.y+box.height*316/540);
    await frames(100);
    assert.equal((await at()).x,'8');assert.equal((await at()).z,'8');
    await page.keyboard.press('KeyT');await page.keyboard.press('KeyV');await frames(180);
    assert.equal((await at()).rotation,'1');assert.equal((await at()).full,'false');
    await picture(page,artifacts,'slice');
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    await page.keyboard.press('Escape');await page.keyboard.press('KeyR');
    await setPad(page);await frames(50);
    await setPad(page,[],.9);await frames(220);
    assert.equal((await at()).x,'3');
    for(const b of [0,3,9]){
      await event('gamepaddisconnected');
      const stopped=await at();
      assert.equal(stopped.phase,'paused');
      await setPad(page,[b]);await event('gamepadconnected');
      await frames(120);assert.deepEqual(await at(),stopped);
      await setPad(page,[],.6);await frames(60);
      await setPad(page,[b]);await frames(120);assert.deepEqual(await at(),stopped);
      await setPad(page);await frames(50);
    }
    await setPad(page,[0]);await frames(220);
    assert.equal((await at()).phase,'playing');
    assert.equal((await at()).dug,'0');
    await setPad(page);await frames(40);
    await page.evaluate(()=>Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]}));
    await frames(40);assert.equal((await at()).phase,'paused');
    await page.locator('#resume').click();
    await event('pagehide');assert.equal((await at()).phase,'paused');
    await page.locator('#restart').click();
    await page.keyboard.press('Digit3');
    for(let i=0;i<5;i++){
      await order(page,'dig');await order(page,'build');
    }
    const loss=await at();
    assert.equal(loss.phase,'lost');assert.equal(loss.energy,'0');
    await frames(120);assert.deepEqual(await at(),loss);
    assert.equal(await saved(page),null);
    await picture(page,artifacts,'defeat');
    await page.keyboard.press('KeyR');
    assert.equal((await at()).tick,'0');
    assert.equal((await at()).energy,'10');
    await playRouteBrowser(page,'keyboard',undefined,true);
    await page.reload();await ready(page);
    assert.equal((await at()).stage,'1');
    await verifyOffline(page);
    console.log('Offline loss, restart, Web Audio, picking, guide, blur, analog, held buttons, pagehide and reconnect passed',loss.tick);
  });
  await workshop(options);
}

export async function play(options){
  await fromCabinet(options,'voxel-sandbox','Forge Frontier',async page=>{
    await page.keyboard.press('Space');
    await page.keyboard.press('KeyC');
    await page.waitForFunction(()=>+document.documentElement.dataset.crafted===1);
  });
  await lifecycle(options);
  await playCampaign(options);
}

async function workshop(options){
  const slot='games2.voxel-sandbox.world.v1.1';
  let raw;
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    const tap=id=>page.locator('#'+id).tap();
    const message=()=>page.locator('#storage').textContent();
    const stored=()=>page.evaluate(k=>localStorage.getItem(k),slot);
    await page.locator('#seed').fill('0');
    await tap('creative');
    assert.equal((await read(page)).phase,'briefing');
    await page.locator('#seed').fill('812');
    await tap('creative');
    const touch=await offlineTouches(page);
    const dig=await page.locator('[data-op=dig]').boundingBox();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
      {x:dig.x+dig.width/2,y:dig.y+dig.height/2,id:7}]});
    await page.clock.runFor(100);
    await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    await page.clock.runFor(100);
    assert.equal((await read(page)).phase,'paused');
    assert.equal((await read(page)).dug,'0');
    await tap('restart');
    for(const op of ['dig','cycle','build','raise','build','raise','cycle','build','turn'])
      await order(page,op,'touch');
    const built=await read(page);
    assert.deepEqual([built.dug,built.built,built.cell,built.y,built.rotation,built.dirty],['1','3','9','6','1','true']);
    await picture(page,artifacts,'creative');
    await tap('pause');
    page.once('dialog',d=>d.dismiss());
    await tap('exit');
    assert.equal((await read(page)).phase,'paused');
    await tap('save');assert.match(await message(),/Saved/);
    raw=await stored();
    assert.equal(JSON.parse(raw).seed,812);
    const [download]=await Promise.all([page.waitForEvent('download'),tap('export')]);
    assert.equal(download.suggestedFilename(),'forge-812.json');
    const chunks=[];
    for await(const piece of await download.createReadStream())chunks.push(piece);
    assert.equal(Buffer.concat(chunks).toString(),raw);
    await page.reload();await ready(page);
    await tap('load');
    const restored=await read(page);
    for(const k of ['cell','rotation','seed','id','x','y','z','full','free'])assert.equal(restored[k],built[k]);
    await order(page,'dig','touch');await tap('pause');
    page.once('dialog',d=>d.dismiss());await tap('save');
    assert.equal(await stored(),raw);
    await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
    page.once('dialog',d=>d.accept());await tap('save');
    assert.match(await message(),/Save failed/);
    assert.equal(await stored(),raw);assert.equal((await read(page)).dirty,'true');
    page.once('dialog',d=>d.accept());await tap('exit');
    assert.equal(await saved(page),null);
    await verifyOffline(page);
  },{hasTouch:true,viewport:{width:390,height:844}});
  await controlled(options,async({page,context,direct})=>{
    await install(page,context,direct);
    await page.evaluate(k=>localStorage.setItem(k,'bad'),slot);
    await page.locator('#load').click();
    assert.match(await page.locator('#storage').textContent(),/Cannot read/);
    const send=body=>page.locator('#file').setInputFiles({
      name:'world.json',mimeType:'application/json',buffer:Buffer.from(body),
    });
    for(const bad of ['x'.repeat(3601),raw.replace('"forge":1','"forge":2'),'{}']){
      await send(bad);
      await page.getByText('Invalid world. Import cancelled.').waitFor();
      assert.equal((await read(page)).phase,'briefing');
      await page.locator('#load').click();
    }
    await send(raw);
    await page.locator('html[data-phase="playing"]').waitFor({state:'attached'});
    const d=await read(page);
    assert.deepEqual([d.seed,d.cell,d.id,d.y,d.rotation,d.free],['812','9','9','6','1','true']);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),slot),'bad');
    await page.keyboard.press('KeyP');
    await page.selectOption('#slot','2');
    await page.locator('#save').click();
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),slot.slice(0,-1)+'2'),raw);
    assert.equal(await saved(page),null);
    await verifyOffline(page);
    console.log('Creative touch cancellation, construction, slot restore, quota, invalid input and separate-profile offline transfer passed',raw.length);
  });
}
