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
import {controlled} from '../../tests/worldlines-devices.mjs';
import {install, key} from '../../tests/cartridges/worldconquest.mjs';
import {createGame, step} from '../src/game.js';
import {plan} from '../../tests/worldlines-plan.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const directory=fileURLToPath(new URL('../dist/',import.meta.url));
const manifestBytes=await readFile(join(directory,'manifest.json'));
const manifest=JSON.parse(manifestBytes);
assert.equal(await verifyGame(game),manifest.version);
const output=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/worldlines',manifest.version);
const sha=data=>createHash('sha256').update(data).digest('hex');
const manifestSHA256=sha(manifestBytes);
const rows=manifest.files.concat([{path:'manifest.json',bytes:manifestBytes.length,sha256:manifestSHA256}]).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
const packageSHA256=sha(JSON.stringify(rows));
async function validate() {
  assert.equal(manifest.game,'worldconquest');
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
  const name='qsol.worldconquest:'+direct+':'+manifest.version;
  await store(page,key,'2');
  const targets=['src/maps.js','style.css'].map(path=>manifest.files.find(f=>f.path===path));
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

  await page.locator('#recruit').click();
  const s=createGame(0);
  assert.ok(step(s,{type:'recruit',at:6}));
  const played=await verify(page,s);
  assert.equal(await stored(page,key),'2');
  await snapshot(page,'recovered-offline-game');
  return {entries:fixture.entries,corruptHash,misses,restored,played,savedProgressPreserved:true};
}

const stored=(page,k)=>page.evaluate(k=>localStorage.getItem(k),k);
const store=(page,k,v)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[k,v]);
const progress=page=>page.locator('#progress').textContent();
async function verify(page,s) {
  const {phase,tick,round,stage}=s;
  const {gold,grain,actions}=s.teams[0];
  const actual=await data(page);
  for(const [k,v] of Object.entries({phase,tick,round,stage,gold,grain,actions})) {
    assert.equal(actual[k],String(v),k+' after '+tick+' orders');
  }
  assert.equal(actual.online,false);
  return actual;
}
async function connect(page) {
  await page.addInitScript(()=>{
    const pad={index:0,id:'Worldlines standard emulation',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    const events=window.inputs={pointer:0,keyboard:0};
    for(const t of ['pointerdown','pointerup','pointermove'])addEventListener(t,()=>events.pointer++,true);
    for(const t of ['keydown','keyup'])addEventListener(t,()=>events.keyboard++,true);
  });
}

// Present one emulated Gamepad button at a time to the unmodified page.
// Inspect DOM output and compare each result with a separate Node simulation.
async function controller({page},capture=true) {
  const pressed=[],commands=[],s=createGame(0);
  async function set(button=-1) {
    await page.evaluate(index=>{
      navigator.getGamepads()[0].buttons.forEach((b,i)=>{
        b.value=Number(i===index);
        b.pressed=i===index;
      });
    },button);
    await page.clock.runFor(34);
  }
  async function tap(button) {
    pressed.push(button);
    await set(button);
    await set();
  }
  async function select(cell) {
    for(let n=0;n<s.lands.length;n++){
      if((await data(page)).selected===String(cell))return;
      await tap(7);
    }
    throw Error('Gamepad cannot select province '+cell);
  }
  async function aim(to) {
    const from=Number((await data(page)).cursor);
    const dx=to%6-from%6,dy=Math.floor(to/6)-Math.floor(from/6);
    for(let i=0;i<Math.abs(dx);i++)await tap(dx>0?15:14);
    for(let i=0;i<Math.abs(dy);i++)await tap(dy>0?13:12);
    assert.equal((await data(page)).cursor,String(to));
  }
  await set();
  await tap(0);
  await verify(page,s);
  for(const command of plan(0)){
    if(command.type==='move'){
      await select(command.from);
      if(s.lands[command.to].owner===0)await tap(8);
      await aim(command.to);
      await tap(0);
      const preview=await verify(page,s);
      assert.equal(preview.target,String(command.to));
      assert.equal(preview.n,String(command.n));
      await tap(0);
    }else if(command.type==='pass')await tap(2);
    else{
      const button={recruit:4,market:5,fort:6}[command.type];
      assert.ok(Number.isInteger(button),'Unsupported controller command '+command.type);
      await select(command.at);
      await tap(button);
    }
    assert.ok(step(s,command));
    commands.push({command,browser:await verify(page,s)});
  }
  assert.equal(s.phase,'won');
  const win=await verify(page,s);
  const line=await progress(page);
  assert.match(line,/1\/10/);
  assert.equal(await page.locator('#advance').isVisible(),true);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),8);
  if(capture)await snapshot(page,'controller-win');
  await tap(0);
  const advanced=await verify(page,createGame(1));
  const inputs=await page.evaluate(()=>window.inputs);
  assert.deepEqual(inputs,{pointer:0,keyboard:0});
  if(capture)assert.equal(await stored(page,key),'1');
  return {emulated:'standard',inputs,presses:pressed.length,pressed,commands,
    win,progress:line,advanced,stateSHA256:sha(JSON.stringify(s))};
}

const malformedProgress=['-1','0','3e0','3.0','11','Infinity',' 5','09','{"unlocked":10}','1\n','+1',''];
async function storage({page},mode) {
  const sessionOnly=mode!=='malformed';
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
  const route=await controller({page},false);
  assert.equal(route.progress.includes('session only'),sessionOnly);
  if(!sessionOnly)assert.equal(await stored(page,key),'1');
  if(mode==='quota')assert.equal(await stored(page,key),null);
  if(mode==='blocked')await snapshot(page,'blocked-storage-advance');
  await page.locator('#back').click();
  assert.equal((await data(page)).stage,'1');
  await page.reload();
  await ready(page);
  const afterReload=await data(page);
  assert.equal(afterReload.stage,sessionOnly?'0':'1');
  assert.equal(afterReload.online,false);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),sessionOnly?9:8);
  return {malformed:sessionOnly?undefined:malformedProgress,route,afterReload};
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
        if(test!=='cache')await connect(harness.page);
        assert.equal(await install(harness.page,harness.context,harness.direct),manifest.version);
        summary.result=await tests[test](harness);
      });
      await validate();
      assert.equal(await verifyGame(game),manifest.version);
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
