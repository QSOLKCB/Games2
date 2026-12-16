// SPDX-License-Identifier: Apache-2.0
// Run from Games2 root after building tacticalresponse. Diagnostic canvas costs only.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const local=path=>import(pathToFileURL(resolve(path)));
const {verifyGame}=await local('scripts/cartridge-package.mjs');
const {game}=await local('tacticalresponse/scripts/package.mjs');
const {serveSite}=await local('scripts/site-server.mjs');
const {playRoute}=await local('tests/entry-plan.mjs');
const {chromium}=createRequire(import.meta.url)('playwright');
const version=await verifyGame(game);
const manifest=createHash('sha256').update(await readFile('tacticalresponse/dist/manifest.json')).digest('hex');
const started=new Date().toISOString();
const server=await serveSite({directory:game.root+'dist'});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(server.url);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
  const result=await page.evaluate(async routes=>{
    const {draw}=await import('./src/art.js');
    const {createGame,step}=await import('./src/game.js');
    const canvas=document.createElement('canvas');
    canvas.width=960;canvas.height=540;
    const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const initial=[],replay=[];
    function capture(s,list){
      const start=performance.now();
      draw(c,s,s.tick/20,false);
      c.getImageData(480,270,1,1);
      list.push(performance.now()-start);
    }
    const trials=[];
    for(let stage=0;stage<routes.length;stage++){
      const control=createGame(stage),s=createGame(stage);
      capture(s,initial);
      const opening=canvas.toDataURL();
      for(const cmd of routes[stage]){
        step(s,cmd);step(control,cmd);
        capture(s,replay);
      }
      const unchanged=JSON.stringify(s)===JSON.stringify(control);
      draw(c,createGame(stage),0,false);
      trials.push({stage,frames:routes[stage].length,phase:s.phase,unchanged,openingIdentical:opening===canvas.toDataURL()});
    }
    function stats(t){
      t.sort((a,b)=>a-b);
      const r=v=>Number(v.toFixed(3));
      const q=f=>r(t[Math.ceil(t.length*f)-1]);
      return {count:t.length,meanMs:r(t.reduce((a,b)=>a+b,0)/t.length),p50Ms:q(.5),p95Ms:q(.95),p99Ms:q(.99),maxMs:q(1)};
    }
    return {initial:stats(initial),replay:stats(replay),trials};
  },Array.from({length:10},(_,i)=>playRoute(i).inputs));
  for(const row of result.trials){
    assert.equal(row.phase,'won');assert.ok(row.unchanged);assert.ok(row.openingIdentical);
  }
  assert.deepEqual(errors,[]);
  assert.equal(await verifyGame(game),version);
  console.log(JSON.stringify({started,version,manifest,browser:browser.version(),
    method:'Standalone package, isolated 960x540 offscreen Canvas 2D (willReadFrequently), one synchronous draw and center-pixel read per simulation tick, full effects. Replay controls from tests/entry-plan.mjs. Separate initial trial call may use the already-cached first trial. Same-session PNG equality after route versus opening. Compare each final state with no-draw twin.',
    limits:'Diagnostic wall times on one headless host. Excludes input, DOM and display compositor, includes single pixel readback. No hardware, FPS or cross-platform claim.',
    ...result},null,2));
}finally{
  await browser.close();await server.close();
}
