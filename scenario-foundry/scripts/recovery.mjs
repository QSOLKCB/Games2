// SPDX-License-Identifier: Apache-2.0
// Optional recovery and controller checks with the same Playwright tools as CI.
// Uses independent, disposable Chromium profiles against the built package.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {game} from './package.mjs';
import {serveSite} from '../../scripts/site-server.mjs';
import {controlled} from '../../tests/foundry-devices.mjs';
import {install, key} from '../../tests/cartridges/scenario-foundry.mjs';
import {createGame, step} from '../src/game.js';
import {plan} from '../../tests/foundry-plan.mjs';

import {MAPS} from '../src/scenarios.js';
import {SLOT} from '../src/editor.js';
import {encode,decode} from '../src/format.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const directory=fileURLToPath(new URL('../dist/',import.meta.url));
const manifestBytes=await readFile(join(directory,'manifest.json'));
const manifest=JSON.parse(manifestBytes);
assert.equal(await verifyGame(game),manifest.version);
const output=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/foundry',manifest.version);
const sha=data=>createHash('sha256').update(data).digest('hex');
const manifestSHA256=sha(manifestBytes);
const rows=manifest.files.concat([{path:'manifest.json',bytes:manifestBytes.length,sha256:manifestSHA256}]).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
const packageSHA256=sha(JSON.stringify(rows));
async function validate() {
  assert.equal(manifest.game,'scenario-foundry');
  for(const {path,bytes,sha256} of manifest.files) {
    const content=await readFile(join(directory,path));
    assert.equal(content.byteLength,bytes,path);
    assert.equal(sha(content),sha256,path);
  }
  assert.equal(sha(await readFile(join(directory,'manifest.json'))),manifestSHA256);
}
const ready=page=>page.locator('html[data-ready=true] #offline[data-state=ready]').waitFor();
const data=page=>page.evaluate(()=>({...document.documentElement.dataset,online:navigator.onLine}));
const snapshot=(page,name)=>page.screenshot({path:join(output,name+'.jpg'),fullPage:true,quality:92});

async function cache({page,context,direct}) {
  const name='qsol.scenario-foundry:'+direct+':'+manifest.version;
  const backup=encode({...MAPS[0],name:'Recovery edition'});
  await page.evaluate(([key,slot,backup])=>{localStorage.setItem(key,'2'); localStorage.setItem(slot,backup);},[key,SLOT,backup]);
  const targets=['src/scenarios.js','style.css'].map(path=>manifest.files.find(f=>f.path===path));
  // Corrupt one byte without changing length. Evict another entry entirely.
  const fixture=await page.evaluate(async ({name,targets})=>{
    const cache=await caches.open(name),keys=await caches.keys(),entries=(await cache.keys()).length;
    const url=targets[0].path, old=await cache.match(url);
    const bytes=new Uint8Array(await old.arrayBuffer());
    bytes[0]^=1;
    await cache.put(url,new Response(bytes,{headers:old.headers}));
    const removed=await cache.delete(targets[1].path);
    return {entries,keys,removed,corrupt:[...new Uint8Array(await (await cache.match(url)).arrayBuffer())]};
  },{name,targets});
  assert.deepEqual(fixture.keys,[name]);
  assert.equal(fixture.entries,manifest.files.length); // indexed root replaces worker script
  assert.ok(fixture.removed);
  assert.equal(fixture.corrupt.length,targets[0].bytes);
  const corruptHash=sha(Buffer.from(fixture.corrupt));
  assert.notEqual(corruptHash,targets[0].sha256);
  const misses=await page.evaluate(async targets=>Promise.all(targets.map(async ({path})=>{
    const response=await fetch(path,{cache:'no-store'});
    return {path,status:response.status,reason:await response.text(),absent:!(await caches.match(path))};
  })),targets);
  for(const miss of misses) {
    assert.equal(miss.status,503);
    assert.match(miss.reason,/verified offline file unavailable/);
    assert.ok(miss.absent);
  }
  await context.setOffline(false);
  await page.reload();
  await ready(page);
  const restored=await page.evaluate(async targets=>Promise.all(targets.map(async ({path})=>{
    const digest=async response=>{
      if(!response?.ok)throw Error('Not restored: '+path);
      const bytes=await response.arrayBuffer();
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    };
    return {path,cached:await digest(await caches.match(path)),served:await digest(await fetch(path))};
  })),targets);
  assert.deepEqual(restored,targets.map(({path,sha256})=>({path,cached:sha256,served:sha256})));
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct);
  await ready(page);
  await page.click('#start');
  for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const played=await data(page);
  assert.equal(played.phase,'playing');
  assert.equal(played.tick,'1');
  assert.equal(played.score,'1');
  assert.equal(played.online,false);
  assert.equal(await stored(page,SLOT),backup);
  assert.equal(await stored(page,key),'2');
  await snapshot(page,'recovered-offline-game');
  return {entries:fixture.entries,corruptHash,misses,restored,played,savedCampaignAndPlatePreserved:true};
}

const stored=(page,k)=>page.evaluate(k=>localStorage.getItem(k),k);
const store=(page,k,v)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[k,v]);
const click=(page,id)=>page.locator('#'+id).click();
const progress=page=>page.locator('#progress').textContent();
const admission=page=>page.locator('#admission').textContent();

async function verify(page,s,stage,custom=false) {
  const {phase,tick,round,score}=s;
  const actual=await data(page);
  for (const [k,v] of Object.entries({stage,phase,tick,round,score,custom})) {
    assert.equal(actual[k],String(v),s.name+' '+k+' after '+tick+' commands');
  }
  assert.equal(actual.online,false);
  return actual;
}
async function connect(page) {
  await page.addInitScript(()=>{
    const pad={index:0,id:'Foundry standard emulation',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    const events=window.inputs={pointer:0,keyboard:0};
    for(const t of ['pointerdown','pointerup','pointermove'])addEventListener(t,()=>events.pointer++,true);
    for(const t of ['keydown','keyup'])addEventListener(t,()=>events.keyboard++,true);
  });
}
// Drive selection and cursor entirely through one input device. Compare the
// browser to the independent simulation after every accepted order.
async function playChart(page,press,map=MAPS[0],custom=false) {
  const s=createGame(map),commands=[];
  await verify(page,s,0,custom);
  for (const command of plan(0)) {
    if(command.type==='pass')await press(2);
    else {
      for(let i=0;i<3&&(await data(page)).selected!==command.role;i++)await press(1);
      const selection=await data(page);
      assert.equal(selection.selected,command.role);
      const cursor=Number(selection.cursor);
      const dx=command.cell%9-cursor%9,dy=Math.floor(command.cell/9)-Math.floor(cursor/9);
      for(let n=0;n<Math.abs(dx);n++)await press(dx>0?15:14);
      for(let n=0;n<Math.abs(dy);n++)await press(dy>0?13:12);
      assert.equal((await data(page)).cursor,String(command.cell));
      await press(0);
    }
    assert.ok(step(s,command));
    const browser=await verify(page,s,0,custom);
    commands.push({command,browser});
  }
  assert.equal(s.phase,'won');
  return {orders:commands.length,commands,win:await data(page),stateSHA256:sha(JSON.stringify(s))};
}
async function controller({page}) {
  const pressed=[];
  async function set(i=-1) {
    await page.evaluate(index=>{
      navigator.getGamepads()[0].buttons.forEach((b,j)=>{b.value=Number(index===j);b.pressed=index===j;});
    },i);
    await page.clock.runFor(34);
  }
  async function tap(i) {
    pressed.push(i);
    await set(i);await set();
  }
  await set();
  await tap(0);
  const route=await playChart(page,tap);
  assert.equal(await stored(page,key),'1');
  assert.equal(await page.locator('#advance').isVisible(),true);
  await snapshot(page,'controller-win');
  await tap(0);
  const advanced=await verify(page,createGame(MAPS[1]),1);
  const inputs=await page.evaluate(()=>window.inputs);
  assert.deepEqual(inputs,{pointer:0,keyboard:0});
  return {emulated:'standard',inputs,presses:pressed.length,pressed,...route,advanced};
}

const keyFor={0:'Enter',1:'KeyQ',2:'KeyE',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
const malformedProgress=['-1','0','3e0','3.0','11','Infinity',' 5','09','{"unlocked":10}','1\n','+1',''];
async function workshop(page,mode,backup) {
  const malformedPlates=[];
  const setName=name=>page.locator('#name').fill(name);
  const title=()=>page.locator('#name').inputValue();
  await click(page,'workshop');
  assert.equal((await data(page)).phase,'editor');
  await setName('Paper Ferry');
  await page.locator('#exchange summary').click();
  const dump=async()=>{
    await click(page,'share');
    return page.locator('#code').inputValue();
  };
  const plate=await dump();
  const map=decode(plate);
  assert.deepEqual(map,{...MAPS[0],name:'Paper Ferry'});
  if(mode==='malformed') {
    const bad={
      malformed:'{"version":1,',
      duplicate:plate.replace('{','{"goal":"stamp",'),
      future:JSON.stringify({...map,version:2}),
      empty:JSON.stringify({...map,rows:Array(7).fill('.........')}),
      oversized:plate.padEnd(1025,' '),
      nondata:JSON.stringify({...map,evaluate:'unknown'}),
    };
    for (const [label,raw] of Object.entries(bad)) {
      await store(page,SLOT,raw);
      await click(page,'load');
      const status=await admission(page);
      assert.match(status,/Draft unchanged/);
      assert.equal(await stored(page,SLOT),raw);
      assert.equal(await dump(),plate);
      malformedPlates.push({label,status});
    }
  }
  await click(page,'save');
  const saveResult=await admission(page);
  if(mode==='malformed') {
    assert.match(saveResult,/Saved in/);
    assert.equal(await stored(page,SLOT),plate);
    await setName('Work in progress');
  } else {
    assert.match(saveResult,/Could not save/);
    assert.equal(await dump(),plate);
    if(mode==='quota')assert.equal(await stored(page,SLOT),backup);
  }
  await click(page,'load');
  const loadResult=mode==='blocked'?await admission(page):await page.locator('#message').textContent();
  if(mode==='blocked') {
    assert.match(loadResult,/Draft unchanged.*Storage unavailable/);
    assert.equal(await dump(),plate);
  } else {
    assert.match(loadResult,/Saved plate restored/);
    assert.equal(await title(),mode==='quota'?decode(backup).name:map.name);
  }
  await page.locator('#code').fill(plate);
  await click(page,'ingest');
  assert.equal(await dump(),plate);
  await click(page,'test');
  const practice=await playChart(page,i=>page.keyboard.press(keyFor[i]),map,true);
  assert.equal(await page.locator('#advance').isVisible(),false);
  assert.match(await progress(page),/0\/10/);
  await click(page,'back');
  assert.equal((await data(page)).phase,'editor');
  assert.match(await admission(page),/Cleared this session/);
  assert.equal(await dump(),plate);
  await click(page,'leave');
  assert.equal((await data(page)).phase,'ready');
  assert.equal(await page.locator('#stage-choice option:disabled').count(),9);
  return {malformedPlates,saveResult,loadResult,practice,exportHash:sha(plate),campaignCredit:false};
}
async function storage({page},mode) {
  const sessionOnly=mode!=='malformed';
  const backup=encode({...MAPS[1],name:'Previous issue'});
  if(!sessionOnly) {
    for(const value of malformedProgress) {
      await store(page,key,value);
      await page.reload();
      await ready(page);
      assert.equal(await page.locator('#stage-choice').inputValue(),'0',JSON.stringify(value));
      assert.equal(await page.locator('#stage-choice option:disabled').count(),9);
      assert.ok(await page.locator('#advance').isHidden());
      assert.match(await progress(page),/0\/10/);
    }
  } else {
    if(mode==='quota')await store(page,SLOT,backup);
    await page.addInitScript(mode=>{
      if(mode==='blocked')Object.defineProperty(window,'localStorage',{get(){
        throw new DOMException('Storage blocked','SecurityError');
      }});
      else Storage.prototype.setItem=function(){throw new DOMException('No space','QuotaExceededError');};
    },mode);
    await page.reload();
    await ready(page);
    if(mode==='blocked')assert.match(await progress(page),/session only/);
  }
  const editor=await workshop(page,mode,backup);
  if(mode!=='blocked')assert.equal(await stored(page,key),mode==='quota'?null:'');
  await click(page,'start');
  const route=await playChart(page,i=>page.keyboard.press(keyFor[i]));
  const line=await progress(page);
  assert.match(line,/1\/10/);
  assert.equal(line.includes('session only'),sessionOnly);
  if(!sessionOnly)assert.equal(await stored(page,key),'1');
  if(mode==='quota')assert.equal(await stored(page,key),null);
  if(mode==='blocked')await snapshot(page,'blocked-storage-win');
  assert.equal(await page.locator('#stage-choice option:disabled').count(),8);
  await click(page,'advance');
  const advanced=await verify(page,createGame(MAPS[1]),1);
  await click(page,'back');
  assert.equal((await data(page)).stage,'1');
  await page.reload();
  await ready(page);
  const afterReload=await data(page);
  assert.equal(afterReload.stage,sessionOnly?'0':'1');
  assert.equal(afterReload.online,false);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),sessionOnly?9:8);
  if(mode==='quota')assert.equal(await stored(page,SLOT),backup);
  if(!sessionOnly)assert.equal(sha(await stored(page,SLOT)),editor.exportHash);
  return {malformed:sessionOnly?undefined:malformedProgress,editor,route,progress:line,advanced,afterReload};
}

const tests={controller,cache,malformed:h=>storage(h,'malformed'),blocked:h=>storage(h,'blocked'),quota:h=>storage(h,'quota')};
const requested=process.argv.slice(2);
await validate();
await mkdir(output,{recursive:true});
const site=await serveSite({directory});
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
  for(const test of requested.length?requested:Object.keys(tests)) {
    assert.ok(Object.hasOwn(tests,test));
    const summary={test,version:manifest.version,manifestSHA256,packageSHA256,chromium:browser.version(),started:new Date().toISOString()};
    try {
      await controlled({browser,direct:site.url,artifacts:output},async harness=>{
        if(test==='controller')await connect(harness.page);
        assert.equal(await install(harness.page,harness.context,harness.direct),manifest.version);
        summary.result=await tests[test](harness);
      });
      await validate();
      summary.pass=true;
    } catch(error) {
      summary.pass=false;
      summary.error=error.stack;
      process.exitCode=1;
    }
    const file=test+(summary.pass?'':'.failed-'+Date.now())+'.json';
    await writeFile(join(output,file),JSON.stringify(summary,null,2)+'\n');
    console.log(JSON.stringify({...summary,result:undefined}));
  }
} finally {
  await browser?.close();
  await site.close();
}
