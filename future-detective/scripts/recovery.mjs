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
import {controlled} from '../../tests/cipher-devices.mjs';
import {install, key} from '../../tests/cartridges/future-detective.mjs';
import {createGame, step} from '../src/game.js';
import {CASES} from '../src/cases.js';
import {plan} from '../../tests/cipher-plan.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const directory=fileURLToPath(new URL('../dist/',import.meta.url));
const manifestBytes=await readFile(join(directory,'manifest.json'));
const manifest=JSON.parse(manifestBytes);
assert.equal(await verifyGame(game),manifest.version);
const output=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/cipher',manifest.version);
const sha=data=>createHash('sha256').update(data).digest('hex');
const manifestSHA256=sha(manifestBytes);
const rows=manifest.files.concat([{path:'manifest.json',bytes:manifestBytes.length,sha256:manifestSHA256}]).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
const packageSHA256=sha(JSON.stringify(rows));
async function validate() {
  assert.equal(manifest.game,'future-detective');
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
  const name='qsol.future-detective:'+direct+':'+manifest.version;
  await store(page,key,'2');
  const targets=['src/cases.js','style.css'].map(path=>manifest.files.find(f=>f.path===path));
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
  assert.match(await progress(page),/2\/10/);
  await page.click('#start');
  await page.locator('#search').click();
  const s=createGame(0);
  assert.ok(step(s,{type:'search'}));
  const played=await verify(page,s);
  assert.equal(await stored(page,key),'2');
  await snapshot(page,'recovered-offline-game');
  return {entries:fixture.entries,corruptHash,misses,restored,played,savedProgressPreserved:true};
}

const stored=(page,k)=>page.evaluate(k=>localStorage.getItem(k),k);
const store=(page,k,v)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[k,v]);
const progress=page=>page.locator('#progress').textContent();
async function verify(page,s) {
  const {phase,tick,time,stage,at,checked}=s;
  const actual=await data(page);
  for(const [k,v] of Object.entries({phase,tick,time,stage,at,checked,found:s.found.join(',')})) {
    assert.equal(actual[k],String(v),k+' after '+tick+' orders');
  }
  assert.equal(actual.online,false);
  return actual;
}
async function connect(page) {
  await page.addInitScript(()=>{
    const pad={index:0,id:'Cipher Atlas standard emulation',mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    const events=window.inputs={pointer:0,keyboard:0};
    for(const t of ['pointerdown','pointerup','pointermove'])addEventListener(t,()=>events.pointer++,true);
    for(const t of ['keydown','keyup'])addEventListener(t,()=>events.keyboard++,true);
  });
}

// Present one emulated Gamepad button at a time to the unmodified page.
// Inspect DOM output and compare each result with a separate Node simulation.
async function playCase(page,stage,{capture,advance=false,persist=true}={}) {
  const pressed=[],commands=[],s=createGame(stage);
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
  async function panel(name) {
    const view=await verify(page,s);
    assert.equal(view.panel,name);
    return view;
  }
  async function travel(to) {
    const {cursor}=await panel('map');
    const dx=to%3-Number(cursor)%3;
    const dy=Math.floor(to/3)-Math.floor(Number(cursor)/3);
    for(let i=0;i<Math.abs(dx);i++)await tap(dx>0?15:14);
    if(dy)await tap(dy>0?13:12);
    assert.equal((await panel('map')).cursor,String(to));
    await tap(0);
  }
  async function report({who,events}) {
    await tap(4);
    await panel('book');
    await tap(1);
    await panel('map');
    await tap(7);
    const cast=await panel('cast');
    assert.equal(cast.who,'-1');
    for(let i=0;i<who;i++)await tap(13);
    await tap(0);
    assert.equal((await panel('cast')).who,String(who));
    await tap(1);
    await panel('map');
    await tap(6);
    const line=await panel('line');
    assert.equal(line.pins,'');
    const pins=[];
    let cursor=0;
    for(const site of events) {
      const row=CASES[stage].cards.findIndex(c=>c.id===site);
      assert.ok(row>=0);
      for(let n=0;n<Math.abs(row-cursor);n++)await tap(row>cursor?13:12);
      cursor=row;
      await tap(0);
      pins.push(site);
      assert.equal((await panel('line')).pins,pins.join(','));
    }
    await tap(1);
    await panel('map');
    await tap(8);
    const form=await panel('file');
    assert.equal(form.who,String(who));
    assert.equal(form.pins,events.join(','));
    if(capture)await snapshot(page,capture+'-report');
    await tap(0);
  }

  await set();
  await tap(0);
  await panel('map');
  for(const command of plan(stage)){
    switch(command.type) {
      case 'go':await travel(command.to);break;
      case 'search':await tap(2);break;
      case 'check':await tap(5);break;
      case 'file':await report(command);break;
      default:throw Error('Unsupported controller order '+JSON.stringify(command));
    }
    assert.ok(step(s,command));
    const browser=await verify(page,s);
    if(command.type==='go')assert.equal(browser.cursor,String(command.to));
    commands.push({command,browser});
  }
  assert.equal(s.phase,'won');
  const win=await verify(page,s);
  const line=await progress(page);
  const cleared=stage+1, last=cleared===CASES.length;
  if(last)assert.match(line,/Complete/);
  else assert.ok(line.includes(cleared+'/'+CASES.length),line);
  assert.equal(await page.locator('#advance').isVisible(),!last);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),Math.max(0,CASES.length-cleared-1));
  if(capture)await snapshot(page,capture+'-win');
  let advanced;
  if(advance) {
    await tap(0);
    advanced=await verify(page,createGame(cleared));
  }
  const inputs=await page.evaluate(()=>window.inputs);
  assert.deepEqual(inputs,{pointer:0,keyboard:0});
  if(persist)assert.equal(await stored(page,key),String(cleared));
  return {emulated:'standard',inputs,presses:pressed.length,pressed,commands,
    win,progress:line,advanced,stateSHA256:sha(JSON.stringify(s))};
}

function controller({page}) {
  return playCase(page,0,{capture:'controller',advance:true});
}

// Keep the same page and pad throughout the campaign. The first A opens
// the initial case, then the first A of each later case selects Next.
async function fullPad({page}) {
  assert.equal(CASES.length,10);
  const cases=[];
  for(let stage=0;stage<CASES.length;stage++) {
    const capture=stage===CASES.length-1?'full-pad':null;
    cases.push(await playCase(page,stage,{capture}));
  }
  const presses=cases.reduce((n,c)=>n+c.presses,0);
  const orders=cases.reduce((n,c)=>n+c.commands.length,0);
  return {cases,presses,orders};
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
  const route=await playCase(page,0,{advance:true,persist:false});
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

const tests={
  controller,cache,
  malformed:h=>storage(h,'malformed'),
  blocked:h=>storage(h,'blocked'),
  quota:h=>storage(h,'quota'),
  'full-pad':fullPad,
};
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
