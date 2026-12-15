// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MISSIONS} from '../../immersive-fps/src/missions.js';
import {playRoute} from '../chime-plan.mjs';
import {controlled} from '../chime-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.immersive-fps.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'chime-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'immersive-fps');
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
    const pad={connected:true,index:0,id:'Depth pad',mapping:'standard',axes:[axis,0,0,0],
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


const keys={up:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown',
  use:'KeyF',fire:'Space',mend:'KeyC',surge:'KeyB',port:'KeyQ',starboard:'KeyE',map:'KeyM',wait:'KeyT'};
const buttons={up:12,left:14,right:15,down:13,use:0,mend:1,fire:2,surge:3,port:4,starboard:5,map:6,wait:8};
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
    try{await fetch('/chime-unscoped-probe',{cache:'no-store'});return true;}
    catch{return false;}
  }),false);
}

async function order(page,op,mode='keyboard'){
  if(mode==='pad')await padPress(page,buttons[op]);
  else if(mode==='touch')await page.locator('[data-op="'+op+'"]').tap();
  else await page.keyboard.press(keys[op]);
  await page.clock.fastForward(180);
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
  for(const [i,{op}] of inputs.filter(c=>c.op).entries()){
    await order(page,op,mode);
    if(artifacts&&i===Math.floor(s.turn*.53))await picture(page,artifacts,mode+'-'+stage+'-work');
  }
  const result=await read(page);
  for(const k of ['phase','stage','hp','score','x','y','dir','turn','chimes','kills','logs','cells','patches','pitches','tuned'])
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
      tour.push([m.name,+d.tick,+d.score,+d.hp,+d.turn,+d.chimes,+d.kills,+d.logs]);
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


export async function play(options){
  await fromCabinet(options,'immersive-fps','Chime Deep',async page=>{
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>+document.documentElement.dataset.patches===1&&+document.documentElement.dataset.kills===1);
  });
  await lifecycle(options);
  await playCampaign(options);
}
export async function lifecycle(options){
  await devices(options);
  await bookmark(options);
}
async function devices(options){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await page.locator('#start').click();
    const at=()=>read(page);
    const event=name=>page.evaluate(name=>window.dispatchEvent(new Event(name)),name);
    const frames=ms=>page.clock.runFor(ms);
    await page.keyboard.down('ArrowUp');await frames(150);await page.keyboard.down('ArrowUp');
    await frames(300);assert.equal((await at()).x,'2');assert.equal((await at()).turn,'1');
    await page.keyboard.down('Space');await page.keyboard.press('KeyD');
    await event('blur');
    const held=await at();
    assert.equal(held.phase,'paused');
    assert.equal(held.kills,'0');
    await frames(100);assert.deepEqual(await at(),held);
    await page.keyboard.press('KeyP');await frames(440);
    assert.equal((await at()).turn,'1');assert.equal((await at()).dir,'1');
    await page.keyboard.up('Space');await page.keyboard.up('ArrowUp');
    await page.locator('#help').click();
    assert.equal((await at()).phase,'paused');
    await page.locator('#close').click();
    // Space on a focused native button commits on release. The press
    // must not survive cancellation while the game is already paused.
    const restart=page.locator('#restart');
    for(const kind of ['gamepaddisconnected','blur','pagehide']){
      await restart.focus();
      await page.keyboard.down('Space');
      await event(kind);
      await page.keyboard.up('Space');
      await frames(100);
      assert.equal((await at()).phase,'paused',kind);
      assert.equal((await at()).turn,'1',kind);
    }
    await restart.focus();await page.keyboard.press('Space');
    assert.equal((await at()).phase,'playing');
    assert.equal((await at()).tick,'0');
    await page.locator('#sound').click();
    await page.locator('#sound[aria-pressed=true]').waitFor();
    const forward=page.locator('[data-op=up]');
    await forward.click();await frames(180);
    assert.equal((await at()).x,'2');
    await page.mouse.down();await frames(520);await page.mouse.up();await frames(180);
    assert.equal((await at()).x,'3');
    const sky=page.locator('#sky');
    await sky.click();await frames(180);
    assert.equal((await at()).hp,'91');
    await sky.click();await frames(180);
    assert.equal((await at()).kills,'1');
    await order(page,'mend');
    assert.equal((await at()).hp,'100');
    assert.equal((await at()).patches,'0');
    await order(page,'map');
    assert.equal((await at()).map,'true');
    await picture(page,artifacts,'chart');
    await sky.click();await frames(180);
    assert.equal((await at()).map,'false');
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    await page.keyboard.press('Escape');await page.keyboard.press('KeyR');
    await setPad(page);await frames(50);
    await setPad(page,[],.9);await frames(220);
    assert.equal((await at()).dir,'2');assert.equal((await at()).turn,'1');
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
    assert.equal((await at()).kills,'0');
    await setPad(page);await frames(40);
    await page.evaluate(()=>Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]}));
    await frames(40);assert.equal((await at()).phase,'paused');
    await page.locator('#resume').click();
    await event('pagehide');assert.equal((await at()).phase,'paused');
    await page.locator('#restart').click();
    for(let i=0;i<36&&(await at()).phase==='playing';i++)await order(page,'wait');
    const loss=await at();
    assert.equal(loss.phase,'lost');assert.equal(loss.hp,'0');assert.equal(loss.turn,'36');
    await frames(120);assert.deepEqual(await at(),loss);
    assert.equal(await saved(page),null);
    await picture(page,artifacts,'defeat');
    await page.keyboard.press('KeyR');
    assert.equal((await at()).tick,'0');
    assert.equal((await at()).hp,'100');
    await playRouteBrowser(page,'keyboard',undefined,true);
    await page.reload();await ready(page);
    assert.equal((await at()).stage,'1');
    await verifyOffline(page);
    console.log('Offline loss, restart, Web Audio, picking, guide, blur, analog, held buttons, pagehide and reconnect passed',loss.tick);
  });
}
async function bookmark(options){
  const slot='games2.immersive-fps.bookmark.v1';
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    const tap=id=>page.locator('#'+id).tap();
    const message=()=>page.locator('#storage').textContent();
    const stored=()=>page.evaluate(k=>localStorage.getItem(k),slot);
    const state=()=>read(page);
    await tap('load');assert.match(await message(),/No saved/);
    await tap('start');
    const touch=await offlineTouches(page);
    const use=await page.locator('[data-op=fire]').boundingBox();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
      {x:use.x+use.width/2,y:use.y+use.height/2,id:7}]});
    await page.clock.runFor(100);
    await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    await page.clock.runFor(100);
    assert.equal((await state()).phase,'paused');
    assert.equal((await state()).turn,'0');
    await tap('restart');
    const {inputs,s}=playRoute(0),commands=inputs.filter(c=>c.op);
    const split=12;
    for(const {op} of commands.slice(0,split))await order(page,op,'touch');
    const dive=await state();
    assert.equal(dive.tuned,'true');assert.equal(dive.logs,'1');
    await tap('pause');
    await tap('save');assert.match(await message(),/Saved dive/);
    const raw=await stored();
    assert.equal(JSON.parse(raw).history.length,split);
    await page.reload();await ready(page);
    await tap('load');
    const resumed=await state();
    for(const k of ['x','y','dir','turn','hp','tuned','pitches','chimes','kills','logs','patches','cells','phase'])
      assert.equal(resumed[k],dive[k],k);
    await picture(page,artifacts,'resumed');
    for(const {op} of commands.slice(split))await order(page,op,'touch');
    const won=await state();
    assert.equal(won.phase,'won');assert.equal(+won.score,s.score);
    assert.equal(await saved(page),'1');assert.equal(await stored(),raw);
    await tap('back');await tap('load');await tap('pause');await tap('restart');
    await order(page,'up','touch');await tap('pause');
    page.once('dialog',d=>d.dismiss());await tap('save');
    assert.equal(await stored(),raw);
    await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError');};});
    page.once('dialog',d=>d.accept());await tap('save');
    assert.match(await message(),/Save failed/);assert.equal(await stored(),raw);
    await tap('exit');
    await page.reload();await ready(page);
    await page.evaluate(k=>localStorage.setItem(k,'bad'),slot);
    await tap('load');
    assert.match(await message(),/Cannot load/);assert.equal((await state()).phase,'briefing');
    assert.equal(await stored(),'bad');assert.equal(await saved(page),'1');
    await verifyOffline(page);
    console.log('Offline touch cancellation, saved and restored after',split,'beats, won after reload, overwrite, quota and invalid bookmark checks passed');
  },{hasTouch:true,viewport:{width:390,height:844}});
}
