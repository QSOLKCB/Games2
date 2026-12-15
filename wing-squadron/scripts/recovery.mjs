// SPDX-License-Identifier: Apache-2.0
// Optional installation and storage checks with the same Playwright tools as CI.
// Uses independent, disposable Chromium profiles against the built package.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {basename,join,resolve} from 'node:path';
import {verifyGame} from '../../scripts/cartridge-package.mjs';
import {game} from './package.mjs';
import {serveSite} from '../../scripts/site-server.mjs';
import {controlled} from '../../tests/wing-devices.mjs';
import {install, key, fly} from '../../tests/cartridges/wing-squadron.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const directory=fileURLToPath(new URL('../dist/',import.meta.url));
const manifestBytes=await readFile(join(directory,'manifest.json'));
const manifest=JSON.parse(manifestBytes);
assert.equal(await verifyGame(game),manifest.version);
const output=resolve(process.env.GAMES2_ARTIFACT_DIR??'browser-artifacts/wing-squadron',manifest.version);
const sha=data=>createHash('sha256').update(data).digest('hex');
const manifestSHA256=sha(manifestBytes);
const rows=manifest.files.concat([{path:'manifest.json',bytes:manifestBytes.length,sha256:manifestSHA256}]).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
const packageSHA256=sha(JSON.stringify(rows));
async function validate() {
  assert.equal(manifest.game,'wing-squadron');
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

const firstRoute='games2.wing-squadron.route.v1.0';
const logbook=page=>page.locator('#record').textContent();

async function cache({page,context,direct}) {
  const name='qsol.wing-squadron:'+direct+':'+manifest.version;
  await store(page,key,'2');
  // A Dawn clearance must add to an existing Dusk record.
  await store(page,firstRoute,'2');
  const targets=['src/missions.js','style.css'].map(path=>manifest.files.find(f=>f.path===path));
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
  assert.match(await logbook(page),/Dusk logged/);
  assert.doesNotMatch(await logbook(page),/Dawn logged/);
  const played=await win(page,false);
  assert.equal(await stored(page,key),'2');
  const routes=await stored(page,firstRoute);
  assert.equal(routes,'3');
  assert.match(await logbook(page),/Dusk logged/);
  assert.match(await logbook(page),/Dawn logged/);
  await snapshot(page,'recovered-offline-game');
  return {entries:fixture.entries,corruptHash,misses,restored,played,routes,savedProgressPreserved:true};
}

const stored=(page,k)=>page.evaluate(k=>localStorage.getItem(k),k);
const store=(page,k,v)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[k,v]);
const progress=page=>page.locator('#progress').textContent();

async function win(page,online) {
  const start=await data(page);
  assert.equal(start.phase,'briefing');
  assert.equal(start.stage,'0');
  assert.equal(start.online,online);
  const played=await fly(page);
  assert.equal(played.phase,'won');
  assert.equal(played.stage,'0');
  assert.ok(Number(played.tick)>0);
  assert.ok(Number(played.score)>0);
  assert.equal((await data(page)).online,online);
  return played;
}

// A first visit without a worker must still allow a complete mission. Restore
// just the missing file on the same loopback origin, then revisit offline.
async function missingWorker({page,context,direct},fixture) {
  const script=direct+'service-worker.js';
  const initial=await context.request.get(script);
  assert.equal(initial.status(),404);
  await page.goto(direct);
  await page.locator('html[data-ready=true] #offline[data-state=unavailable]').waitFor();
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller),null);
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[]);
  const played=await win(page,true);
  assert.equal(await stored(page,key),'1');
  assert.equal(await stored(page,firstRoute),'1');
  assert.match(await logbook(page),/Dawn logged/);
  await cp(join(directory,'service-worker.js'),join(fixture,'service-worker.js'));
  await page.reload();
  await ready(page);
  await context.setOffline(true);
  await page.goto('about:blank');
  await page.goto(direct+'#campaign');
  await ready(page);
  const next=await data(page);
  assert.equal(next.phase,'briefing');
  assert.equal(next.stage,'1');
  assert.equal(next.online,false);
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),script);
  assert.equal(await stored(page,key),'1');
  assert.equal(await stored(page,firstRoute),'1');
  await snapshot(page,'restored-worker');
  return {initialStatus:initial.status(),played,next};
}

const malformedProgress=['-1','0','3e0','3.0','11','Infinity',' 5','09','{"unlocked":10}','1\n','+1',''];
const malformedRoutes=['0','01','-2','4','Infinity',' 1','1:1','1e0','1\n','+1','1.0',''];
async function storage({page},mode) {
  const sessionOnly=mode!=='malformed';
  if(!sessionOnly) {
    assert.equal(malformedRoutes.length,malformedProgress.length);
    for(const [index,value] of malformedProgress.entries()) {
      await store(page,key,value);
      await store(page,firstRoute,malformedRoutes[index]);
      await page.reload();
      await ready(page);
      assert.doesNotMatch(await logbook(page),/(?:Dawn|Dusk) logged/);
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
  const played=await win(page,false);
  const record=await logbook(page);
  assert.match(record,/Dawn logged/);
  assert.doesNotMatch(record,/Dusk logged/);
  assert.equal(record.includes('session only'),sessionOnly);
  if(!sessionOnly)assert.equal(await stored(page,firstRoute),'1');
  if(mode==='quota')assert.equal(await stored(page,firstRoute),null);
  const line=await progress(page);
  assert.match(line,/1\/10/);
  assert.equal(line.includes('session only'),sessionOnly);
  if(!sessionOnly)assert.equal(await stored(page,key),'1');
  if(mode==='quota')assert.equal(await stored(page,key),null);
  await page.locator('#advance').click();
  const advanced=await data(page);
  assert.equal(advanced.stage,'1');
  assert.equal(advanced.phase,'briefing');
  assert.equal(await page.locator('#stage-choice option:disabled').count(),8);
  if(mode==='blocked')await snapshot(page,'blocked-storage-advance');
  // Revisit the first briefing within the session before testing reload.
  await page.selectOption('#stage-choice','0');
  assert.equal(await logbook(page),record);
  await page.reload();
  await ready(page);
  const afterReload=await data(page);
  assert.equal(afterReload.phase,'briefing');
  assert.equal(afterReload.stage,sessionOnly?'0':'1');
  assert.equal(afterReload.online,false);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),sessionOnly?9:8);
  if(!sessionOnly)await page.selectOption('#stage-choice','0');
  const restoredRecord=await logbook(page);
  if(sessionOnly)assert.doesNotMatch(restoredRecord,/(?:Dawn|Dusk) logged/);
  else assert.equal(restoredRecord,record);
  return {malformed:sessionOnly?undefined:malformedProgress,malformedRoutes:sessionOnly?undefined:malformedRoutes,
    played,line,advanced,afterReload,record,restoredRecord};
}

async function picker({page}) {
  async function locked(stage) {
    // Playwright's isDisabled() retargets to the enclosing label's select.
    // Check each option's native property and CSS state independently.
    const states=await page.locator('#stage-choice option').evaluateAll(options=>
      options.map(el=>[el.value,el.disabled,el.matches(':disabled')]));
    assert.deepEqual(states,Array.from({length:10},(_,i)=>[String(i),i>stage,i>stage]));
    // Try to force a change event past a locked option. The load callback
    // must also check the unlock count before replacing the active mission.
    const before=await data(page);
    await page.locator('#stage-choice').evaluate(el=>{
      el.selectedIndex=9;
      el.dispatchEvent(new Event('change',{bubbles:true}));
    });
    assert.deepEqual(await data(page),before);
    assert.equal(before.stage,String(stage));
  }
  await locked(0);
  await store(page,key,'3');
  await page.reload();
  await ready(page);
  assert.equal(await page.locator('#stage-choice option:disabled').count(),6);
  await locked(3);
  await page.selectOption('#stage-choice','1');
  const selected=await data(page);
  assert.equal(selected.stage,'1');
  assert.equal(selected.phase,'briefing');
  assert.equal(await stored(page,key),'3');
  return {blocked:[0,3],selected};
}

const tests={
  cache, picker, 'missing-worker':missingWorker,
  malformed:h=>storage(h,'malformed'),
  blocked:h=>storage(h,'blocked'),
  quota:h=>storage(h,'quota'),
};
const requested=process.argv.slice(2);
await validate();
await mkdir(output,{recursive:true});
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
  for(const test of requested.length?requested:Object.keys(tests)) {
    assert.ok(Object.hasOwn(tests,test));
    const summary={test,version:manifest.version,manifestSHA256,packageSHA256,chromium:browser.version(),started:new Date().toISOString()};
    const missing=test==='missing-worker';
    let site,fixture;
    try {
      if(missing){
        fixture=await mkdtemp(join(tmpdir(),'games2-wing-missing-'));
        await cp(directory,fixture,{recursive:true,filter:path=>basename(path)!=='service-worker.js'});
      }
      site=await serveSite({directory:fixture??directory});
      await controlled({browser,direct:site.url,artifacts:output},async harness=>{
        if(!missing)assert.equal(await install(harness.page,harness.context,harness.direct),manifest.version);
        summary.result=await tests[test](harness,fixture);
      });
      await validate();
      assert.equal(await verifyGame(game),manifest.version);
      summary.pass=true;
    } catch(error) {
      summary.pass=false;
      summary.error=error.stack;
      process.exitCode=1;
    } finally {
      await site?.close();
      if(fixture)await rm(fixture,{recursive:true,force:true});
    }
    const file=test+(summary.pass?'':'.failed-'+Date.now())+'.json';
    await writeFile(join(output,file),JSON.stringify(summary,null,2)+'\n');
    console.log(JSON.stringify({...summary,result:undefined}));
  }
} finally {
  await browser?.close();
}
