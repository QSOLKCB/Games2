// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {CASES} from '../../future-detective/src/cases.js';
import {createGame,step} from '../../future-detective/src/game.js';
import {plan} from '../cipher-plan.mjs';
import {controlled,cipherDevices} from '../cipher-devices.mjs';
import {fromCabinet} from '../play-cartridge.mjs';
export const key = 'games2.future-detective.cleared.v1';
const ready = page => page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
export const picture = (page, dir, name) =>
  page.screenshot({path:join(dir, 'cipher-' + name + '.jpg'), quality:92, fullPage:true});

export async function install(page, context, direct) {
  await page.goto(direct);
  await ready(page);
  const manifest = await page.evaluate(async () => (await fetch('manifest.json')).json());
  assert.equal(manifest.game, 'future-detective');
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

async function cell(page,i,touch=false) {
  const {x,y}=await page.locator('#board').evaluate((canvas,i)=>{
    canvas.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=canvas.getBoundingClientRect();
    return {x:r.left+(146+334*(i%3))*r.width/960,y:r.top+(133+270*Math.floor(i/3))*r.height/540};
  },i);
  if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
}
const press=(page,id,touch)=>touch?page.locator(id).tap():page.locator(id).click();
const storage=(page,k=key)=>page.evaluate(k=>localStorage.getItem(k),k);
const read=page=>page.evaluate(()=>({...document.documentElement.dataset}));

async function verify(page,s) {
  const {phase,tick,time,at,stage,checked}=s;
  const data=await read(page);
  for(const [k,v] of Object.entries({phase,tick,time,at,stage,checked,found:s.found.join(',')}))
    assert.equal(data[k],String(v),CASES[stage].name+' '+k+' after '+tick+' commands');
}

async function travel(page,s,touch) {
  const route=plan(s.stage);
  const report=route.pop();
  await verify(page,s);
  for(const cmd of route){
    if(cmd.type==='go'){
      if(!touch&&s.stage%2)await press(page,'[data-to="'+cmd.to+'"]',false);
      else await cell(page,cmd.to,touch);
    }else if(touch)await press(page,'#'+cmd.type,true);
    else await page.keyboard.press(cmd.type==='search'?'KeyX':'KeyC');
    assert.ok(step(s,cmd));
    await verify(page,s);
  }
  assert.equal(s.phase,'playing');
  return report;
}
async function prepare(page,report,touch,shots) {
  const button=id=>press(page,'#'+id,touch);
  await button('book');
  assert.equal(await page.locator('#notes b').count(),report.events.length);
  if(shots&&!touch)await picture(page,shots,'notes');
  await button('cast');
  await press(page,'button[data-who="'+report.who+'"]',touch);
  assert.equal(+(await read(page)).who,report.who);
  if(shots)await picture(page,shots,touch?'touch-cast':'cast');
  await button('line');
  for(const id of report.events)await press(page,'[data-event="'+id+'"]',touch);
  assert.equal((await read(page)).pins,report.events.join(','));
  if(shots&&!touch)await picture(page,shots,'line');
  await button('file');
  assert.equal(await page.locator('#submit').isEnabled(),true);
}
export async function playCampaign(options,touch=false) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    const version=await install(page,context,direct);
    await picture(page,artifacts,touch?'touch-brief':'brief');
    const events=touch&&await page.evaluateHandle(()=>{
      const log={touch:0,other:0,keyboard:0};
      addEventListener('pointerdown',e=>{
        if(e.isTrusted&&e.pointerType==='touch')log.touch++;
        else log.other++;
      },true);
      addEventListener('keydown',()=>log.keyboard++,true);
      return log;
    });
    for(const stage of CASES.keys()){
      const reload=!touch&&stage===1;
      if(reload){
        await page.reload();await ready(page);
        assert.equal(await page.locator('#stage-choice').inputValue(),'1');
      }
      await press(page,!stage||reload?'#start':'#advance',touch);
      const s=createGame(stage);
      if(stage===9)await picture(page,artifacts,touch?'touch-vela':'vela');
      const report=await travel(page,s,touch);
      await prepare(page,report,touch,stage===4?artifacts:null);
      await press(page,'#submit',touch);
      assert.ok(step(s,report));
      await verify(page,s);
      assert.equal(s.phase,'won');
      assert.equal(await storage(page),String(stage+1));
      assert.equal(await page.locator('#story').textContent(),s.reason);
      console.log(JSON.stringify({game:'Cipher Atlas',stage:stage+1,input:touch?'touch':'keyboard/mouse',
        offline:true,phase:s.phase,tick:s.tick,time:s.time}));
    }
    assert.ok(await page.locator('#advance').isHidden());
    await picture(page,artifacts,touch?'touch-clear':'clear');
    assert.equal(await page.locator('#start').textContent(),'Replay case');
    await press(page,'#start',touch);
    const late=createGame(9);
    await verify(page,late);
    while(late.phase==='playing'){
      const to=late.at===1?0:1;
      await cell(page,to,touch);
      assert.ok(step(late,{type:'go',to}));
      await verify(page,late);
    }
    assert.equal(late.phase,'lost');
    await press(page,'#start',touch);
    await verify(page,createGame(9));
    assert.equal(await storage(page),'10');
    const audit=touch?await events.jsonValue():undefined;
    if(touch){
      assert.ok(audit.touch>0&&!audit.keyboard&&!audit.other);
      await events.dispose();
    }
    console.log(JSON.stringify({version,offlineWins:10,deadlineLoss:late.tick,restarted:true,audit}));
  },touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{});
}

export async function playTheory(options) {
  await controlled(options,async({page,context,direct,artifacts})=>{
    await install(page,context,direct);
    const button=id=>press(page,'#'+id,false);
    await button('start');
    const s=createGame(0);
    await page.keyboard.press('ArrowRight');
    const point=await page.locator('#board').evaluate(canvas=>{
      const r=canvas.getBoundingClientRect();
      return {x:r.x+146*r.width/960,y:r.y+403*r.height/540};
    });
    await page.mouse.move(point.x,point.y);
    assert.match(await page.locator('#position').textContent(),/Echo Hall/);
    await page.keyboard.press('Enter');
    assert.equal((await read(page)).at,'3','Enter must take the route displayed under the map');
    await button('restart');
    await button('file');
    for(const id of ['submit','review'])assert.ok(await page.locator('#'+id).isDisabled());
    await page.keyboard.press('Enter');
    await verify(page,s);
    await button('map');
    await cell(page,2);
    await verify(page,s);
    const correct=await travel(page,s,false);
    const bad={...correct,who:0,events:correct.events.slice().reverse()};
    await prepare(page,bad,false);
    await button('review');
    assert.ok(step(s,{...bad,type:'review'}));
    await verify(page,s);
    assert.match(await page.locator('#opinion').textContent(),/conflicts/);
    await button('cast');
    await button('cross');
    await press(page,'button[data-who="0"]',false);
    assert.equal((await read(page)).who,'-1');
    assert.ok(await page.locator('button[data-who="0"].out').isVisible());
    await button('cross');
    await press(page,'button[data-who="'+correct.who+'"]',false);
    await button('file');
    assert.equal(await page.locator('#opinion').textContent(),'');
    const mistimed={...bad,who:correct.who};
    await button('review');
    assert.ok(step(s,{...mistimed,type:'review'}));
    await verify(page,s);
    assert.match(await page.locator('#opinion').textContent(),/Timeline/);
    await button('line');
    await button('undo');
    assert.equal((await read(page)).pins,mistimed.events.slice(0,-1).join(','));
    await button('file');
    assert.ok(await page.locator('#submit').isDisabled());
    await button('line');
    await press(page,'[data-event="'+mistimed.events.at(-1)+'"]',false);
    await button('file');
    await button('submit');
    assert.ok(step(s,mistimed));
    await verify(page,s);
    assert.equal(s.phase,'lost');
    await picture(page,artifacts,'conflict');
    assert.equal(await storage(page),null);
    await button('start');
    const last=createGame(0);
    await travel(page,last,false);
    await prepare(page,correct,false);
    while(last.time){
      await button('review');
      assert.ok(step(last,{...correct,type:'review'}));
      await verify(page,last);
    }
    assert.ok(await page.locator('#review').isDisabled());
    assert.match(await page.locator('#opinion').textContent(),/fits every record/);
    await button('submit');
    assert.ok(step(last,correct));
    await verify(page,last);
    assert.equal(last.phase,'won');
    assert.equal(await storage(page),'1');
  });
  console.log('Invalid route, incomplete, contradicted and zero-hour reports, incorrect timeline, reset and review passed');
}
export async function play(options) {
  await fromCabinet(options,'future-detective','Cipher Atlas',async page=>{
    await page.keyboard.press('KeyX');
    assert.equal((await read(page)).found,'0');
  });
  await cipherDevices(options);
  await playCampaign(options);
  await playTheory(options);
}
