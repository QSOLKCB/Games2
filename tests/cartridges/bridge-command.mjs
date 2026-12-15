// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {MISSIONS} from '../../bridge-command/src/missions.js';
import {choose} from '../watch-plan.mjs';
import {controlled} from '../watch-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.bridge-command.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'watch-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'bridge-command');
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
    const pad={connected:true,index:0,id:'Deepwatch pad',mapping:'standard',axes:[axis,0,0,0],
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

async function verifyOffline(page){
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  // This request is outside the game worker. Even an HTTP 404 fails.
  assert.equal(await page.evaluate(async()=>{
    try{await fetch('/watch-unscoped-probe',{cache:'no-store'});return true;}
    catch{return false;}
  }),false);
}
async function confirm(page,mode,id){
  if(mode==='pad')await padPress(page,0);
  else if(mode==='touch')await page.locator(id).tap();
  else await page.keyboard.press('Enter');
}

const keys={goal:'KeyG',next:'KeyN',lock:'KeyL',course:'KeyQ',hold:'KeyW',scan:'KeyE',ping:'KeyF',
  pulse:'Space',ward:'KeyD',patch:'KeyH',equal:'Digit0',focus0:'Digit1',focus1:'Digit2',focus2:'Digit3',focus3:'Digit4'};
const buttons={goal:4,next:5,lock:8,course:0,hold:10,scan:2,ping:6,pulse:7,ward:1,patch:3,equal:11,
  focus0:12,focus1:15,focus2:13,focus3:14};

async function issue(page,mode,op){
  if(mode==='pad')await padPress(page,buttons[op]);
  else if(mode==='touch')await page.locator('[data-do="'+op+'"]').tap();
  else await page.keyboard.press(keys[op]);
}

const status=page=>page.evaluate(()=>({
  ...document.documentElement.dataset,
  available:[...document.querySelectorAll('[data-do][aria-disabled="false"]')].map(b=>b.dataset.do),
}));

// Only public chart telemetry and the enabled orders are observed. The
// simulation runs on the packaged page. Clock advancement is bounded.
export async function sail(page,mode='keyboard',artifacts,alreadyStarted=false){
  if(!alreadyStarted)await confirm(page,mode,'#start');
  let d=await status(page),orders=0,previous=-1,photo=false;
  assert.equal(d.phase,'playing');
  while(d.phase==='playing'){
    assert.ok(+d.tick>previous&&+d.tick<3600);
    previous=+d.tick;
    const op=choose({course:+d.course,goal:+d.goal,target:+d.target,field:+d.field,
      hull:+d.hull,shield:+d.shield,kind:d.kind,progress:+d.progress,
      power:Array.from(d.power,Number),need:+d.need,available:d.available});
    if(op){await issue(page,mode,op);orders++;}
    await page.clock.fastForward(250);
    d=await status(page);
    if(!photo&&artifacts&&+d.progress>20&&d.phase==='playing'){
      await picture(page,artifacts,mode+'-'+d.stage);
      photo=true;
    }
  }
  if(mode==='pad')await page.clock.runFor(48);
  assert.equal(d.phase,'won',JSON.stringify(d));
  assert.equal(+d.goal,MISSIONS[d.stage].sites.length-1);
  assert.equal(+d.progress,100);
  assert.ok(+d.hull>0&&+d.score>0);
  return {...d,orders};
}

export async function playCampaign(options,mode='keyboard'){
  await controlled(options,async({page,context,direct,artifacts})=>{
    const version=await install(page,context,direct);
    await page.evaluate(()=>{
      window.watchInputs={keys:0,touches:0,mouse:0};
      window.addEventListener('keydown',()=>window.watchInputs.keys++,true);
      window.addEventListener('pointerdown',e=>window.watchInputs[e.pointerType==='touch'?'touches':'mouse']++,true);
    });
    if(mode==='pad'){await setPad(page);await page.clock.runFor(48);}
    const tour=[];
    await picture(page,artifacts,mode+'-departure');
    for(const [stage,m] of MISSIONS.entries()){
      const initial=await read(page);
      assert.equal(+initial.stage,stage);
      assert.equal(initial.phase,'briefing');
      const r=await sail(page,mode,artifacts);
      await verifyOffline(page);
      assert.equal(await saved(page),String(stage+1));
      tour.push({name:m.name,tick:+r.tick,hull:+r.hull,shield:+r.shield,score:+r.score,
        saved:+r.saved,kills:+r.kills,orders:r.orders});
      console.log(mode,JSON.stringify(tour.at(-1)));
      if(stage<9)await confirm(page,mode,'#advance');
    }
    await picture(page,artifacts,mode+'-finish');
    const audit=await page.evaluate(()=>window.watchInputs);
    assert.equal(audit.mouse,0);
    assert.equal(audit.keys>0,mode==='keyboard');
    assert.equal(audit.touches>0,mode==='touch');
    await page.reload();
    await ready(page);
    assert.equal(await saved(page),'10');
    assert.match(await page.locator('#progress').textContent(),/Complete/);
    assert.equal(await page.locator('#stage-choice option:disabled').count(),0);
    for(const [i,result] of tour.entries()){
      await page.selectOption('#stage-choice',String(i));
      assert.ok((await page.locator('#record').textContent()).includes(result.score+' points'));
    }
    await verifyOffline(page);
    console.log(JSON.stringify({mode,version,tour,audit,offline:true}));
  },mode==='touch'?{hasTouch:true,viewport:{width:390,height:844}}:{});
}

export async function lifecycle(options){
  await controlled(options,async({page,context,direct})=>{
    // Both drone centres overlap the larger hit area of a nearby site.
    await install(page,context,direct);
    await page.evaluate(k=>localStorage.setItem(k,'8'),key);
    await page.goto(direct);
    await ready(page);
    const chart=page.locator('#chart');
    for(const [stage,x,y,sx,sy,site] of [[6,410,132,414,156,2],[7,795,364,767,365,1]]){
      await page.selectOption('#stage-choice',String(stage));
      await page.locator('#start').tap();
      const {width,height}=await chart.boundingBox();
      const tap=(x,y)=>chart.tap({position:{x:x*width/960,y:y*height/540}});
      await tap(x,y);
      assert.equal((await read(page)).lock,'3','overlap at '+x+','+y);
      assert.equal((await read(page)).target,'0');
      await tap(sx,sy);
      assert.equal((await read(page)).target,String(site));
      await page.locator('#pause').tap();
      await page.locator('#exit').tap();
    }
    await verifyOffline(page);
    console.log('Touch selection at overlapping drone and site radii passed');
  },{hasTouch:true,viewport:{width:390,height:844}});

  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    // Inspector for a returning, partially completed profile.
    await page.evaluate(k=>localStorage.setItem(k,'4'),key);
    await page.goto(direct);
    await ready(page);
    await setPad(page);await page.clock.runFor(48);
    for(let i=0;i<6;i++)await padPress(page,13);
    assert.equal((await read(page)).stage,'4');
    await padPress(page,12);
    assert.equal((await read(page)).stage,'3');
    await padPress(page,0);
    const start=await read(page);
    assert.equal(start.phase,'playing');
    assert.equal(start.course,'-1');
    await setPad(page,[15]);await page.clock.runFor(360);
    assert.equal((await read(page)).power,'1322');
    await setPad(page);await page.clock.runFor(48);
    await padPress(page,0);
    assert.equal((await read(page)).course,'0');
    for(const held of [0,9,3,1,7]){
      await page.evaluate(()=>window.dispatchEvent(new Event('gamepaddisconnected')));
      const paused=await read(page);
      assert.equal(paused.phase,'paused');
      await setPad(page,[held],1);
      await page.evaluate(()=>window.dispatchEvent(new Event('gamepadconnected')));
      await page.clock.runFor(180);
      assert.deepEqual(await read(page),paused);
      await setPad(page,[held]);await page.clock.runFor(48);
      assert.deepEqual(await read(page),paused);
      await setPad(page);await page.clock.runFor(48);
      assert.deepEqual(await read(page),paused);
    }
    await padPress(page,9);
    assert.equal((await read(page)).phase,'playing');
    await padPress(page,9);await padPress(page,1);
    assert.equal((await read(page)).phase,'briefing');
    await padPress(page,13);await padPress(page,0);
    for(let i=0;i<600&&(await read(page)).phase==='playing';i++)await page.clock.fastForward(250);
    const loss=await read(page);
    assert.equal(loss.phase,'lost');
    assert.equal(+loss.hull,0);
    await picture(page,artifacts,'defeat');
    await page.clock.runFor(300);
    assert.deepEqual(await read(page),loss);
    assert.equal(await saved(page),'4');
    await padPress(page,0);
    const again=await read(page);
    assert.equal(again.phase,'playing');
    assert.equal(+again.hull,100);
    assert.equal(+again.course,-1);
    await verifyOffline(page);
    console.log('Pad stage limits, held power, disconnect, reconnect, hull loss and restart passed',loss.tick);
  });

  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
    await page.locator('#start').click();
    await page.keyboard.down('Digit2');
    await page.keyboard.down('Digit2');
    assert.equal((await read(page)).power,'1322');
    await page.keyboard.press('KeyQ');
    await page.clock.runFor(450);
    assert.ok(+(await read(page)).x>118);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    const paused=await read(page);
    assert.equal(paused.phase,'paused');
    await page.clock.runFor(300);
    assert.deepEqual(await read(page),paused);
    await page.keyboard.press('KeyP');
    await page.keyboard.press('KeyR');
    await page.keyboard.down('Digit2');
    await page.clock.runFor(120);
    const fresh=await read(page);
    assert.equal(fresh.power,'2222');
    assert.equal(fresh.x,'118');
    await page.keyboard.up('Digit2');
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    const chart=page.locator('#chart'),box=await chart.boundingBox();
    const pick=(x,y)=>chart.click({position:{x:x*box.width/960,y:y*box.height/540}});
    await pick(706,243);
    assert.equal((await read(page)).lock,'0');
    await pick(248,404);
    assert.equal((await read(page)).course,'-2');
    await pick(604,416);
    assert.equal((await read(page)).target,'2');
    await page.keyboard.press('KeyQ');
    for(let i=0;i<38;i++)await page.clock.fastForward(250);
    await page.keyboard.press('KeyF');
    assert.equal((await read(page)).score,'450');
    await picture(page,artifacts,'echo');
    await sail(page,'keyboard',undefined,true);
    assert.match(await page.locator('#record').textContent(),/Echo recovered/);
    await page.goto(direct);
    await ready(page);
    assert.match(await page.locator('#record').textContent(),/Echo recovered/);
    await page.locator('#start').click();
    await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    assert.equal((await read(page)).phase,'paused');
    await verifyOffline(page);
    console.log('Keyboard repeat, focus, pagehide, sound, plotting, locks and saved Echo passed');
  });

  await controlled(options,async({page,context,direct})=>{
    await install(page,context,direct);
    await page.locator('#start').tap();
    const session=await context.newCDPSession(page);
    await session.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    const b=await page.locator('[data-do="focus3"]').boundingBox();
    const begin=()=>session.send('Input.dispatchTouchEvent',{type:'touchStart',
      touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]});
    await begin();
    await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    assert.equal((await read(page)).power,'2222');
    await begin();
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal((await read(page)).phase,'paused');
    await page.locator('#resume').tap();
    assert.equal((await read(page)).power,'2222');
    await issue(page,'touch','focus3');
    assert.equal((await read(page)).power,'1223');
    await page.locator('#help').tap();
    await page.locator('#close').tap();
    assert.equal((await read(page)).phase,'paused');
    await page.locator('#restart').tap();
    assert.equal((await read(page)).power,'2222');
    assert.equal(await saved(page),null);
    await verifyOffline(page);
    console.log('Touch cancellation, stale release, manual and restart passed');
  },{hasTouch:true,viewport:{width:390,height:844}});
}

export async function play(options){
  await fromCabinet(options,'bridge-command','Deepwatch Bridge',async page=>{
    await page.keyboard.press('KeyQ');
    await page.waitForFunction(()=>Number(document.documentElement.dataset.x)>125);
  });
  await lifecycle(options);
  await playCampaign(options);
}
