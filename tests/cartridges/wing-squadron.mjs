// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MISSIONS} from '../../wing-squadron/src/missions.js';
import {choose} from '../wing-plan.mjs';
import {controlled} from '../wing-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.wing-squadron.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'wing-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'wing-squadron');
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
    const pad={connected:true,index:0,id:'Orchard pad',mapping:'standard',axes:[axis,0,0,0],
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

const keys={track:'KeyT',boost:'ShiftLeft',next:'KeyN',wing:'KeyW',flare:'KeyF',fire:'Space',brake:'KeyS'};
const buttons={track:6,boost:7,next:2,wing:3,flare:5,fire:0,brake:1};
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
    try{await fetch('/wing-unscoped-probe',{cache:'no-store'});return true;}
    catch{return false;}
  }),false);
}
async function driver(page,mode){
  let held=[];
  let session,points;
  if(mode==='touch'){
    session=await offlineTouches(page);
    points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-fly]')].map((el,id)=>{
      const r=el.getBoundingClientRect();
      return [el.dataset.fly,{x:r.x+r.width/2,y:r.y+r.height/2,id}];
    })));
  }
  const send=async (next,abort=false)=>{
    if(mode==='pad')await setPad(page,next.map(k=>buttons[k]));
    else if(mode==='touch'){
      if(abort)await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      else {
        const kept=held.filter(k=>next.includes(k));
        if(held.length>kept.length)await session.send('Input.dispatchTouchEvent',
          {type:'touchEnd',touchPoints:[]});
        if(next.length&&(kept.length!==next.length||held.length!==kept.length))
          await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:next.map(k=>points[k])});
      }
    }else{
      for(const k of held)if(!next.includes(k))await page.keyboard.up(keys[k]);
      for(const k of next)if(!held.includes(k))await page.keyboard.down(keys[k]);
    }
    held=next;
  };
  return send;
}
async function confirm(page,mode,id){
  if(mode==='pad')await padPress(page,0);
  else if(mode==='touch')await page.locator(id).tap();
  else await page.keyboard.press('Enter');
}

// Read the flight instruments five times per simulated second. Every
// decision travels through normal controls. No game hooks or state edits.
export async function fly(page,mode='keyboard',artifacts,alreadyStarted=false,route=0){
  if(!alreadyStarted)await confirm(page,mode,'#start');
  let d=await read(page);
  assert.equal(d.phase,'playing');
  const send=await driver(page,mode);
  let previous=-1;
  const phases=new Set();
  while(d.phase==='playing'){
    assert.ok(+d.tick>previous&&+d.tick<4500,JSON.stringify(d));
    previous=+d.tick;
    const cmd=choose({leg:d.leg,wing:d.wing,target:+d.target,screen:d.screen==='true',
      flare:+d.flare,bolts:+d.bolts,lock:d.lock==='true',heat:+d.heat},route);
    await send(Object.keys(cmd).filter(k=>cmd[k]));
    await page.clock.fastForward(200);
    d=await read(page);
    if(artifacts&&!phases.has(d.leg)&&+d.tick>=24&&d.phase==='playing'){
      phases.add(d.leg);
      await picture(page,artifacts,[mode,route,d.stage,d.leg].join('-'));
    }
  }
  await send([]);
  if(mode==='pad')await page.clock.runFor(36);
  assert.equal(d.phase,'won',JSON.stringify(d));
  assert.equal(+d.route,route);
  const m=MISSIONS[d.stage];
  assert.equal(+d.kills,m.scramble.length+m.routes[route].group.length);
  assert.ok(+d.hull>0&&+d.convoy>0&&+d.tick<=m.limit&&+d.score>0);
  assert.match(await page.locator('#record').textContent(),route?/Dusk logged/:/Dawn logged/);
  assert.equal(await page.locator('#reason').textContent(),m.routes[route].report);
  return d;
}

export async function playCampaign(options,mode='keyboard',both=mode==='keyboard'){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await page.addInitScript(()=>{
      window.flightInputs={keys:0,touches:0,mouse:0};
      window.addEventListener('keydown',()=>window.flightInputs.keys++,true);
      window.addEventListener('pointerdown',e=>window.flightInputs[e.pointerType==='touch'?'touches':'mouse']++,true);
    });
    const version=await install(page,context,direct);
    if(mode==='pad'){
      await setPad(page);
      await page.clock.runFor(48);
    }
    await picture(page,artifacts,mode+'-brief');
    const tour=[],alternate=[],audit={keys:0,touches:0,mouse:0};
    const log=stage=>'games2.wing-squadron.route.v1.'+stage;
    for(const route of both?[0,1]:[0]){
      if(route){
        await page.reload();await ready(page);
        await page.keyboard.press('KeyC');
      }
      for(const [stage,m] of MISSIONS.entries()){
        const initial=await read(page);
        assert.equal(+initial.stage,stage);
        assert.equal(initial.phase,'briefing');
        assert.equal(initial.view,route?'cockpit':'chase');
        const result=await fly(page,mode,artifacts,false,route);
        await verifyOffline(page);
        assert.equal(await saved(page),String(route?10:stage+1));
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),log(stage)),route?'3':'1');
        const row=[m.name,+result.tick,route,+result.hull,+result.convoy,+result.kills];
        (route?alternate:tour).push(row);
        console.log(mode,JSON.stringify(row));
        if(stage<9)await confirm(page,mode,'#advance');
      }
      await picture(page,artifacts,mode+'-finish-'+route);
      const counts=await page.evaluate(()=>window.flightInputs);
      assert.equal(counts.mouse,0);
      assert.equal(counts.keys>0,mode==='keyboard');
      assert.equal(counts.touches>0,mode==='touch');
      for(const k of Object.keys(audit))audit[k]+=counts[k];
    }
    await page.reload();
    await ready(page);
    assert.equal(await saved(page),'10');
    assert.match(await page.locator('#progress').textContent(),/Complete/);
    assert.equal(await page.locator('#stage-choice option:disabled').count(),0);
    for(let i=0;i<10;i++)assert.equal(await page.evaluate(k=>localStorage.getItem(k),log(i)),both?'3':'1');
    await verifyOffline(page);
    console.log(JSON.stringify({mode,version,tour,alternate,audit,offline:true}));
  },mode==='touch'?{hasTouch:true,viewport:{width:390,height:820}}:{});
}

export async function lifecycle(options){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await page.locator('#start').click();
    await page.keyboard.down('ShiftLeft');
    await page.clock.fastForward(200);
    assert.equal((await read(page)).boost,'true');
    const at=()=>read(page);
    const event=name=>page.evaluate(name=>window.dispatchEvent(new Event(name)),name);
    const frames=ms=>page.clock.runFor(ms);
    await event('blur');
    const held=await at();
    assert.equal(held.phase,'paused');
    await frames(100);
    assert.deepEqual(await at(),held);
    await page.keyboard.press('KeyP');
    await frames(120);
    assert.equal((await at()).boost,'false');
    await page.keyboard.up('ShiftLeft');
    await page.locator('#help').click();
    assert.equal((await at()).phase,'paused');
    const close=await page.locator('#close').boundingBox();
    await page.mouse.move(close.x+10,close.y+10);
    await page.mouse.down();await frames(150);await page.mouse.up();
    assert.equal(await page.locator('dialog').isVisible(),false);
    await page.locator('#restart').click();
    assert.equal((await at()).tick,'0');
    await page.locator('#sound').click();
    await page.locator('#sound[aria-pressed=true]').waitFor();
    const box=await page.locator('#sky').boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+90,y-70);await frames(300);
    const mouse=await at();
    assert.ok(+mouse.x>0&&+mouse.y>0);
    await page.mouse.up();
    await page.keyboard.down('KeyW');
    await frames(100);
    await page.keyboard.down('KeyW');await frames(100);
    assert.equal((await at()).wing,'Strike');
    await page.keyboard.up('KeyW');
    await page.keyboard.press('KeyW');await frames(100);
    assert.equal((await at()).wing,'Guard');
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    await page.keyboard.press('Escape');
    await page.keyboard.press('KeyR');
    await setPad(page);
    await frames(50);
    await setPad(page,[6,7],.9);
    await frames(160);
    const analog=await at();
    assert.equal(analog.track,'true');
    assert.equal(analog.boost,'true');
    assert.ok(+analog.x>0);
    for(const b of [0,3,9]){
      await event('gamepaddisconnected');
      const stopped=await at();
      assert.equal(stopped.phase,'paused');
      await setPad(page,[b]);await event('gamepadconnected');
      await frames(120);
      assert.deepEqual(await at(),stopped);
      await setPad(page,[],.6);await frames(60);
      await setPad(page,[b]);await frames(120);
      assert.deepEqual(await at(),stopped);
      await setPad(page);await frames(50);
    }
    await setPad(page,[0]);await frames(220);
    assert.equal((await at()).phase,'playing');
    assert.equal((await at()).heat,'0');
    await setPad(page);await frames(40);
    await page.evaluate(()=>Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]}));
    await frames(40);
    assert.equal((await at()).phase,'paused');
    await page.locator('#resume').click();
    await event('pagehide');
    assert.equal((await at()).phase,'paused');
    await page.locator('#restart').click();
    // Coast through the opening scramble. No navigation through a gate.
    for(let n=0;n<700&&(await at()).phase==='playing';n++)await page.clock.fastForward(200);
    const loss=await at();
    assert.equal(loss.phase,'lost');
    await frames(120);
    assert.deepEqual(await at(),loss);
    assert.equal(await saved(page),null);
    await picture(page,artifacts,'defeat');
    await page.keyboard.press('KeyR');
    assert.equal((await at()).tick,'0');
    assert.equal((await at()).hull,'100');
    await fly(page,'keyboard',undefined,true);
    await page.reload();await ready(page);
    assert.equal((await at()).stage,'1');
    await verifyOffline(page);
    console.log('Offline loss, restart, Web Audio, mouse, guide, blur, analog, held buttons, pagehide and reconnect passed',loss.tick);
  });
  await controlled(options,async({page,context,direct})=>{
    await install(page,context,direct);
    await page.locator('#start').tap();
    const send=await driver(page,'touch');
    await send(['boost','track']);
    await page.clock.runFor(260);
    const held=await read(page);
    assert.equal(held.boost,'true');
    assert.equal(held.track,'true');
    await send([],true);
    await page.clock.runFor(120);
    assert.deepEqual(await read(page),{...held,phase:'paused'});
    await page.locator('#restart').tap();
    const stick=await page.locator('#stick').boundingBox();
    const touch=await offlineTouches(page);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
      {x:stick.x+stick.width*.8,y:stick.y+stick.height*.3,id:7}]});
    await page.clock.runFor(220);
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const moved=await read(page);
    assert.ok(+moved.x>0&&+moved.y>0);
    assert.equal(moved.boost,'false');
    await send(['fire','track']);await page.clock.runFor(240);
    assert.ok(+(await read(page)).heat>0);
    await send([]);
    await page.locator('#pause').tap();
    await page.locator('#exit').tap();
    assert.equal((await read(page)).phase,'briefing');
    assert.equal(await saved(page),null);
    await verifyOffline(page);
    console.log('Touch multitap, cancellation, restart and briefing passed');
  },{hasTouch:true,viewport:{width:390,height:844}});
}

export async function play(options){
  await fromCabinet(options,'wing-squadron','Solstice Wing',async page=>{
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(()=>+document.documentElement.dataset.x>1);
    await page.keyboard.up('ArrowRight');
  });
  await lifecycle(options);
  await playCampaign(options);
}
