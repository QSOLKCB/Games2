// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MISSIONS} from '../../tacticalresponse/src/missions.js';
import {playRoute} from '../entry-plan.mjs';
import {controlled} from '../entry-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.tacticalresponse.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'entry-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'tacticalresponse');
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
    const pad={connected:true,index:0,id:'Sunset pad',mapping:'standard',axes:[axis,0,0,0],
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

const keys={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',port:'KeyA',
  starboard:'KeyD',fire:'Space',lune:'KeyX',pip:'KeyF',map:'KeyM',swap:'KeyC'};
const buttons={up:12,down:13,left:14,right:15,port:4,starboard:5,fire:0,pip:1,lune:3,map:6,swap:2};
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
    try{await fetch('/entry-unscoped-probe',{cache:'no-store'});return true;}
    catch{return false;}
  }),false);
}
async function driver(page,mode){
  let held=[];
  let session,points;
  if(mode==='touch'){
    session=await offlineTouches(page);
    points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-ride]')].map((el,id)=>{
      const r=el.getBoundingClientRect();
      return [el.dataset.ride,{x:r.x+r.width/2,y:r.y+r.height/2,id}];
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
  if(mode==='pad'){
    await setPad(page);await page.clock.runFor(48);
    await padPress(page,0);
  }
  else if(mode==='touch')await page.locator(id).tap();
  else await page.keyboard.press('Enter');
}


export async function playRouteBrowser(page,mode='keyboard',artifacts,alreadyStarted=false){
  const stage=Number((await read(page)).stage);
  const {s,holds}=playRoute(stage);
  if(!alreadyStarted)await confirm(page,mode,'#start');
  assert.equal((await read(page)).phase,'playing');
  const send=await driver(page,mode);
  let elapsed=0,snapped=false;
  for(const {cmd,ticks} of holds){
    const on=['pip','lune','swap','fire'].filter(k=>cmd[k]);
    if(cmd.drive)on.push(cmd.drive>0?'up':'down');
    if(cmd.strafe)on.push(cmd.strafe>0?'starboard':'port');
    if(cmd.turn)on.push(cmd.turn>0?'right':'left');
    await send(on);
    for(let i=0;i<ticks;i+=5)await page.clock.fastForward(250);
    elapsed+=ticks;
    const d=await read(page);
    assert.equal(+d.tick,Math.min(elapsed,s.tick),mode+' '+stage+' '+elapsed+' '+JSON.stringify(d));
    if(stage===0&&elapsed===40)assert.equal(d.posted,'2');
    if(stage===0&&elapsed===45){
      assert.equal(await page.locator('#message').textContent(),'Recording 25%');
      assert.equal(await page.locator('#ability').textContent(),'Pip set · Lune set');
    }
    if(stage===0&&elapsed===65)assert.deepEqual([d.films,d.posted],['1','0']);
    if(artifacts&&!snapped&&elapsed>s.tick*.32&&d.phase==='playing'){
      await picture(page,artifacts,mode+'-'+stage+'-work');snapped=true;
    }
  }
  await send([]);
  const d=await read(page);
  for(const k of ['phase','stage','tick','hp','score','films','calmed','orders','casts','misses','switches','tone','x','z'])
    assert.equal(d[k],String(s[k]),mode+' '+stage+' '+k+' '+JSON.stringify(d));
  assert.equal(await page.locator('#result').textContent(),'Gold lantern');
  assert.equal(await page.locator('#review').textContent(),
    s.films+'/'+s.quota+' films · '+s.calmed+' settled · '+s.orders+' crew orders');
  return d;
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
        await confirm(page,mode,'#advance');
        assert.equal((await read(page)).phase,'briefing');
      }
      assert.equal((await read(page)).stage,String(stage));
      const d=await playRouteBrowser(page,mode,artifacts);
      assert.equal(await saved(page),String(stage+1));
      tour.push([m.name,+d.tick,+d.score,+d.hp,+d.films,+d.calmed,+d.orders,+d.misses]);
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
  await fromCabinet(options,'tacticalresponse','Entry Protocol',async page=>{
    await page.keyboard.down('KeyW');
    await page.keyboard.press('KeyF');
    await page.waitForFunction(()=>+document.documentElement.dataset.z>1.5&&document.documentElement.dataset.orders==='1');
    await page.keyboard.up('KeyW');
  });
  await lifecycle(options);
  await playCampaign(options);
}
export async function lifecycle(options){
  await devices(options);
  await touchControls(options);
}

async function devices(options){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await page.locator('#start').click();
    const at=()=>read(page);
    const event=name=>page.evaluate(name=>window.dispatchEvent(new Event(name)),name);
    const frames=ms=>page.clock.runFor(ms);
    await page.keyboard.down('KeyW');await page.keyboard.down('KeyF');
    await page.clock.fastForward(250);await page.keyboard.down('KeyF');
    await page.clock.fastForward(250);
    const moved=await at();
    assert.deepEqual([moved.z,moved.tick,moved.orders],['3.5','10','1']);
    await page.keyboard.down('Space');await page.keyboard.press('KeyC');
    await event('blur');
    const held=await at();
    assert.equal(held.phase,'paused');
    await frames(100);assert.deepEqual(await at(),held);
    await page.keyboard.press('KeyP');await frames(340);
    const resumed=await at();
    assert.deepEqual([resumed.z,resumed.orders,resumed.fireWait,resumed.switches],['3.5','1','0','0']);
    await page.keyboard.up('Space');await page.keyboard.up('KeyW');await page.keyboard.up('KeyF');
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
      assert.equal((await at()).tick,resumed.tick,kind);
    }
    await restart.focus();await page.keyboard.press('Space');
    assert.equal((await at()).phase,'playing');
    assert.equal((await at()).tick,'0');
    await page.locator('#sound').click();
    await page.locator('#sound[aria-pressed=true]').waitFor();
    const sky=await page.locator('#sky').boundingBox();
    const x=sky.x+sky.width/2,y=sky.y+sky.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+120,y);await frames(180);
    const dragged=await at();
    assert.ok(+dragged.yaw>.28&&+dragged.fireWait>0);
    await page.mouse.up();await frames(300);
    assert.equal((await at()).yaw,dragged.yaw);
    assert.equal((await at()).fireWait,'0');
    await page.keyboard.down('KeyM');await frames(100);
    assert.equal((await at()).map,'true');
    await picture(page,artifacts,'chart');
    await page.keyboard.up('KeyM');
    await page.keyboard.down('KeyX');await page.keyboard.down('KeyC');
    for(let i=0;i<9;i++)await page.clock.fastForward(250);
    await page.keyboard.up('KeyX');await page.keyboard.up('KeyC');
    const posted=await at();
    assert.deepEqual([posted.posted,posted.lune,posted.orders,posted.switches,posted.tone,posted.map],
      ['1','post','1','1','1','false']);
    await page.keyboard.press('KeyX');await frames(120);
    const recalled=await at();
    assert.deepEqual([recalled.posted,recalled.lune,recalled.orders],['0','follow','2']);
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    await page.keyboard.press('Escape');await page.keyboard.press('KeyR');
    await setPad(page);await frames(50);
    await setPad(page,[],.9);await frames(220);
    assert.ok(+(await at()).x>4.5);assert.equal((await at()).z,'1.5');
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
    assert.equal((await at()).fireWait,'0');
    await setPad(page);await frames(40);
    await page.evaluate(()=>Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[]}));
    await frames(40);assert.equal((await at()).phase,'paused');
    await page.locator('#resume').click();
    await event('pagehide');assert.equal((await at()).phase,'paused');
    await page.locator('#restart').click();
    await page.keyboard.press('KeyC');await page.keyboard.down('Space');
    for(let i=0;i<25&&(await at()).phase==='playing';i++)await page.clock.fastForward(250);
    await page.keyboard.up('Space');
    const loss=await at();
    assert.equal(await page.locator('#result').textContent(),'Rehearsal');
    assert.equal(loss.misses,'20');
    assert.equal(loss.phase,'lost');assert.equal(loss.hp,'0');assert.equal(loss.tick,'96');
    await frames(120);assert.deepEqual(await at(),loss);
    assert.equal(await saved(page),null);
    await picture(page,artifacts,'defeat');
    await page.keyboard.press('KeyR');
    assert.equal((await at()).tick,'0');
    assert.equal((await at()).hp,'100');
    await playRouteBrowser(page,'keyboard',undefined,true);
    await page.reload();await ready(page);
    assert.equal((await at()).stage,'1');
    await page.keyboard.press('Enter');
    for(let i=0;i<362&&(await at()).phase==='playing';i++)await page.clock.fastForward(250);
    assert.equal((await at()).phase,'lost');
    assert.equal(await saved(page),'1');
    await page.reload();await ready(page);
    assert.equal((await at()).stage,'1');
    await verifyOffline(page);
    console.log('Offline loss, restart, Web Audio, drag steering, guide, blur, analog, held buttons, pagehide and reconnect passed',loss.tick);
  });
}
async function touchControls(options){
  await controlled(options,async({page,context,direct})=>{
    await install(page,context,direct);
    const tap=id=>page.locator('#'+id).tap();
    await tap('start');
    const send=await driver(page,'touch');
    await send(['up','fire','pip']);
    await page.clock.fastForward(250);
    const before=await read(page);
    assert.deepEqual([before.z,before.orders,before.fireWait],['2.5','1','1']);
    await send([],true);
    await page.clock.fastForward(250);
    assert.deepEqual(await read(page),{...before,phase:'paused'});
    await tap('resume');await page.clock.fastForward(250);
    const after=await read(page);
    assert.deepEqual([after.z,after.orders,after.fireWait,after.tick],['2.5','1','0','10']);
    await tap('pause');await tap('restart');
    assert.equal((await read(page)).tick,'0');
    const session=await offlineTouches(page);
    const box=await page.locator('#sky').boundingBox();
    const drag=(type,x)=>session.send('Input.dispatchTouchEvent',{type,
      touchPoints:x?[{x:box.x+box.width*x,y:box.y+box.height/2,id:11}]:[]});
    await drag('touchStart',.5);await drag('touchMove',.25);
    await page.clock.fastForward(250);
    const turned=await read(page);
    assert.ok(+turned.yaw<-.5&&+turned.fireWait>0);
    await drag('touchEnd');await page.clock.fastForward(250);
    assert.equal((await read(page)).yaw,turned.yaw);
    await verifyOffline(page);
    console.log('Offline three-finger play, touch cancellation, restart and touch steering passed');
  },{hasTouch:true,viewport:{width:390,height:844}});
}
