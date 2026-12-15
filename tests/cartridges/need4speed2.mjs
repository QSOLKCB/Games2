// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {TRACKS} from '../../need4speed2/src/tracks.js';
import {drive} from '../vista-plan.mjs';
import {controlled} from '../vista-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.need4speed2.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'vista-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'need4speed2');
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
    const pad={connected:true,index:0,id:'Meridian pad',mapping:'standard',axes:[axis,0,0,0],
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

const keys={left:'ArrowLeft',right:'ArrowRight',gas:'ArrowUp',brake:'ArrowDown'};
const buttons={left:14,right:15,gas:7,brake:1};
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
    try{await fetch('/vista-unscoped-probe',{cache:'no-store'});return true;}
    catch{return false;}
  }),false);
}
async function driver(page,mode){
  let held=[];
  let session,points;
  if(mode==='touch'){
    session=await offlineTouches(page);
    points=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-drive]')].map((el,id)=>{
      const r=el.getBoundingClientRect();
      return [el.dataset.drive,{x:r.x+r.width/2,y:r.y+r.height/2,id}];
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

// Advance the browser's presentation clock in ten-Hz intervals. Inputs
// travel through the public controls. Only rendered telemetry is observed.
export async function race(page,mode='keyboard',artifacts,alreadyStarted=false){
  if(!alreadyStarted)await confirm(page,mode,'#start');
  let data=await read(page);
  assert.equal(data.phase,'playing');
  const send=await driver(page,mode);
  let previous=-1,photo=false;
  while(data.phase==='playing'){
    const {stage,distance,offset,lateral,speed,driver:id,tick}=data;
    assert.ok(+tick>previous&&+tick<7200);
    previous=+tick;
    const cmd=drive({stage:+stage,cars:[{distance:+distance,offset:+offset,lateralSpeed:+lateral,speed:+speed,id:+id}]});
    const pressed=[];
    if(cmd.steer)pressed.push(cmd.steer<0?'left':'right');
    if(cmd.throttle)pressed.push('gas');
    if(cmd.brake)pressed.push('brake');
    await send(pressed);
    await page.clock.fastForward(100);
    data=await read(page);
    if(!photo&&artifacts&&+data.distance>125){
      photo=true;
      await picture(page,artifacts,mode+'-'+data.mode+'-'+data.stage);
    }
  }
  await send([]);
  if(mode==='pad')await page.clock.runFor(36); // Let a neutral poll re-arm after settlement.
  assert.equal(data.phase,'won',JSON.stringify(data));
  assert.equal(data.lap,'2');
  assert.ok(+data.place<=3&&+data.distance===2*TRACKS[data.stage].length);
  return data;
}

export async function playCampaign(options,mode='keyboard',allTrials=false){
  await controlled(options,async({page,context,direct,artifacts})=>{
    const version=await install(page,context,direct);
    const audit={keys:0,touches:0,mouse:0};
    await page.evaluate(()=>{
      window.raceInputs={keys:0,touches:0,mouse:0};
      window.addEventListener('keydown',()=>window.raceInputs.keys++,true);
      window.addEventListener('pointerdown',e=>window.raceInputs[e.pointerType==='touch'?'touches':'mouse']++,true);
    });
    if(mode==='pad'){
      await setPad(page);
      await page.clock.runFor(48);
      await padPress(page,15);
    }else if(mode==='touch')await page.locator('#paint button').nth(2).tap();
    const driver=mode==='pad'?1:mode==='touch'?2:0;
    assert.equal(+(await read(page)).driver,driver);
    await picture(page,artifacts,mode+'-grid');
    const tour=[],scores=[];
    let points=0;
    for(const [stage,t] of TRACKS.entries()){
      const initial=await read(page);
      assert.equal(+initial.stage,stage);
      assert.equal(initial.phase,'grid');
      const result=await race(page,mode,artifacts);
      assert.equal(+result.driver,driver);
      await verifyOffline(page);
      assert.equal(await saved(page),String(stage+1));
      const {tick,place,contacts}=result;
      tour.push([t.name,+tick,+place,+contacts]);
      points+=[0,10,7,5][+place];
      const label=await page.locator('#points').textContent();
      assert.ok(label.startsWith(points+' pts'));
      if(stage%5===4){
        assert.equal(label.includes('Champion'),points>=34);
        scores.push(points);
        points=0;
      }
      console.log(mode,JSON.stringify(tour.at(-1)));
      if(stage<9)await confirm(page,mode,'#advance');
    }
    await picture(page,artifacts,mode+'-finish');
    Object.assign(audit,await page.evaluate(()=>window.raceInputs));
    assert.equal(audit.mouse,0);
    assert.equal(audit.keys>0,mode==='keyboard');
    assert.equal(audit.touches>0,mode==='touch');
    await page.reload();
    await ready(page);
    assert.equal(await saved(page),'10');
    assert.match(await page.locator('#progress').textContent(),/Complete/);
    assert.equal(await page.locator('#stage-choice option:disabled').count(),0);
    await verifyOffline(page);
    const trials=[];
    if(allTrials){
      // Enter from the Tour we just completed, using the fourth car.
      await page.locator('#paint button').nth(3).click();
      for(const [stage,t] of TRACKS.entries()){
        await page.selectOption('#stage-choice',String(stage));
        await page.locator('#trial').click();
        const run=await race(page,'keyboard',stage===0?undefined:artifacts,true);
        assert.equal(run.mode,'trial');
        assert.equal(+run.stage,stage);
        assert.equal(run.driver,'3');
        assert.equal(run.ghost,run.tick);
        assert.ok(+run.tick<=t.trial*60);
        trials.push([t.name,+run.tick,t.trial*60]);
        await page.locator('#back').click();
        assert.match(await page.locator('#points').textContent(),/Champion/);
        assert.equal(await saved(page),'10');
        await verifyOffline(page);
        console.log('Axiom',JSON.stringify(trials.at(-1)));
      }
      await page.reload();
      await ready(page);
      for(const [stage,[,ticks]] of trials.entries()){
        await page.selectOption('#stage-choice',String(stage));
        assert.equal(+(await read(page)).ghost,ticks);
      }
      await verifyOffline(page);
    }
    console.log(JSON.stringify({mode,version,tour,scores,audit,trials,offline:true}));
    if(mode==='keyboard')assert.ok(scores.every(score=>score>=34));
  },mode==='touch'?{hasTouch:true,viewport:{width:390,height:820}}:{});
}

export async function playTrial(options){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    await page.keyboard.press('KeyT');
    const result=await race(page,'keyboard',artifacts,true);
    assert.equal(result.mode,'trial');
    assert.equal(result.ghost,result.tick);
    assert.equal(await saved(page),null);
    assert.match(await page.locator('#points').textContent(),/^0 pts/);
    await picture(page,artifacts,'trial');
    await page.reload();
    await ready(page);
    assert.equal((await read(page)).ghost,result.tick);
    await page.locator('#trial').click();
    await page.keyboard.press('KeyC');
    for(let i=0;i<24;i++)await page.clock.fastForward(100);
    const next=await read(page);
    assert.equal(next.view,'hood');
    assert.ok(+next.pace>40&&+next.distance===0);
    await picture(page,artifacts,'ghost');
    await page.keyboard.press('KeyC');
    const retry=await race(page,'keyboard',undefined,true);
    assert.ok(+retry.tick>+result.tick);
    assert.equal(retry.ghost,result.tick);
    assert.equal(await page.locator('#sectors b').count(),6);
    assert.match(await page.locator('#sectors b').last().textContent(),/ · \+/);
    assert.equal(await saved(page),null);
    await page.evaluate(()=>localStorage.setItem('games2.need4speed2.trial.v1.0',
      '{"format":1,"stage":0,"id":0,"ticks":1,"trace":[{"toString":null}]}'));
    await page.reload();
    await ready(page);
    assert.equal((await read(page)).ghost,'0');
    await verifyOffline(page);
    console.log('Trial, hood view, offline ghost, slower retry and malformed record passed',result.tick,retry.tick);
  });
}

export async function lifecycle(options){
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    // Returning player with five Tour clears on the ordinary launch URL.
    await page.evaluate(k=>localStorage.setItem(k,'5'),key);
    await page.goto(direct);
    await page.reload();
    await ready(page);
    assert.equal((await read(page)).stage,'0');
    await setPad(page);
    await page.clock.runFor(48);
    await padPress(page,12);
    assert.equal((await read(page)).stage,'0');
    for(let i=1;i<=5;i++){
      await padPress(page,13);
      assert.equal((await read(page)).stage,String(i),'D-pad must select an unlocked race');
    }
    await padPress(page,13);
    assert.equal((await read(page)).stage,'5','locked race');
    await padPress(page,12);
    assert.equal((await read(page)).stage,'4');
    await padPress(page,13);
    await picture(page,artifacts,'pad-return');
    await padPress(page,2);
    const trial=await read(page);
    assert.equal(trial.phase,'playing');
    assert.equal(trial.mode,'trial');
    assert.equal(trial.stage,'5');
    await padPress(page,9);
    await padPress(page,1);
    assert.equal((await read(page)).phase,'grid');
    await padPress(page,0);
    const tour=await read(page);
    assert.equal(tour.phase,'playing');
    assert.equal(tour.mode,'series');
    assert.equal(tour.stage,'5');
    assert.equal(await saved(page),'5');
    await verifyOffline(page);
    console.log('Returning pad player selected unlocked tracks and entered time trials and Tour offline');
  });
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    const key=code=>page.keyboard.press(code);
    const frames=ms=>page.clock.runFor(ms);
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
    await page.locator('#start').click();
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await frames(800);
    const started=await read(page);
    assert.ok(+started.offset>0&&+started.tick>40);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    const paused=await read(page);
    assert.equal(paused.phase,'paused');
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await frames(160);
    assert.deepEqual(await read(page),paused);
    await key('KeyP');
    await key('KeyR');
    await frames(600);
    assert.equal(+(await read(page)).offset,0);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowUp');
    await page.locator('#sound').click();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
    await setPad(page);await frames(50);
    await padPress(page,4);
    assert.equal((await read(page)).view,'hood');
    await setPad(page,[7],-.9);await frames(460);
    assert.ok(+(await read(page)).offset<0);
    for(const button of [0,9,3]){
      await page.evaluate(()=>window.dispatchEvent(new Event('gamepaddisconnected')));
      const snap=await read(page);
      assert.equal(snap.phase,'paused');
      await setPad(page,[button],1);
      await page.evaluate(()=>window.dispatchEvent(new Event('gamepadconnected')));
      await frames(200);
      assert.deepEqual(await read(page),snap);
      await setPad(page,[button]);await frames(64);
      assert.deepEqual(await read(page),snap);
      await setPad(page);await frames(64);
      assert.deepEqual(await read(page),snap);
    }
    await padPress(page,9);
    assert.equal((await read(page)).phase,'playing');
    await padPress(page,3);
    assert.ok(+(await read(page)).tick<5);
    await key('KeyP');
    await page.locator('#help').click();
    await page.locator('#close').click();
    await frames(48);
    assert.equal((await read(page)).phase,'paused');
    await page.locator('#restart').click();
    await page.keyboard.down('ArrowUp');
    for(let i=0;i<1250&&(await read(page)).phase==='playing';i++)await page.clock.fastForward(100);
    await page.keyboard.up('ArrowUp');
    const loss=await read(page);
    assert.equal(loss.phase,'lost');
    assert.equal(loss.place,'4');
    assert.equal(await saved(page),null);
    await frames(250);
    assert.deepEqual(await read(page),loss);
    await picture(page,artifacts,'defeat');
    await page.locator('#start').click();
    assert.equal((await read(page)).tick,'0');
    assert.equal((await read(page)).phase,'playing');
    await frames(400);
    const y=await read(page);
    await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    await frames(200);
    assert.deepEqual(await read(page),{...y,phase:'paused'});
    console.log('Offline loss, restart, Web Audio, blur, analog, held buttons, pagehide and reconnect passed',loss.tick);
  });

  await controlled(options,async({page,context,direct})=>{
    await install(page,context,direct);
    await page.locator('#start').tap();
    const send=await driver(page,'touch');
    await send(['right','gas']);await page.clock.runFor(470);
    assert.ok(+(await read(page)).offset>0);
    await send([],true);
    await page.clock.runFor(450);
    const coasting=await read(page);
    assert.ok(Math.abs(+coasting.lateral)<.3&&+coasting.speed<13,JSON.stringify(coasting));
    await send(['brake']);await page.clock.runFor(680);
    assert.equal(+(await read(page)).speed,0);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await send([]);
    await page.locator('#resume').tap();
    await page.clock.runFor(550);
    assert.equal(+(await read(page)).speed,0);
    await send(['gas']);await page.clock.runFor(440);
    assert.ok(+(await read(page)).speed>6);
    await send([]);
    await page.locator('#pause').tap();
    await page.locator('#exit').tap();
    assert.equal((await read(page)).phase,'grid');
    assert.equal(await saved(page),null);
    await verifyOffline(page);
    console.log('Touch multitap, cancellation and held brake passed');
  },{hasTouch:true,viewport:{width:390,height:844}});
}

export async function play(options){
  await fromCabinet(options,'need4speed2','Apex Vista',async page=>{
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(()=>Number(document.documentElement.dataset.offset)>.3);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowUp');
  });
  await lifecycle(options);
  await playCampaign(options);
  await playTrial(options);
}
