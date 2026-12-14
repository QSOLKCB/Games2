// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {cp,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {game} from '../cyber-ninja/scripts/package.mjs';
import {buildGame} from '../scripts/cartridge-package.mjs';
import {serveSite} from '../scripts/site-server.mjs';

// Two real, separately hashed builds under the same URL. Never change site/.
export async function verifyUpdates(browser,root){
  const temp=await mkdtemp(join(tmpdir(),'games2-update-'));
  const directory=join(temp,'site'),source=join(temp,'source');
  const live=join(directory,game.slug),current=join(root,'site',game.slug);
  const context=await browser.newContext();
  let server;
  try{
    for(const path of [...game.files,'vendor'])await cp(join(game.root,path),join(source,path),{recursive:true});
    const index=join(source,'index.html');
    const html=await readFile(index,'utf8');
    await writeFile(index,html.replace('<title>','<title>Previous '));
    await buildGame({...game,root:source});
    await cp(join(source,'dist'),live,{recursive:true});
    server=await serveSite({directory});
    const url=server.url+game.slug+'/#campaign';
    const idle=await context.newPage(),run=await context.newPage();
    const ready=p=>p.waitForFunction(()=>document.documentElement.dataset.ready==='true'&&
      navigator.serviceWorker.controller?.state==='activated');
    await idle.goto(url);await ready(idle);
    await run.goto(url);await ready(run);
    assert.match(await idle.title(),/^Previous /);
    const cachesBefore=await idle.evaluate(()=>caches.keys());
    await run.locator('#start').click();
    await run.waitForFunction(()=>bladeCircuit.inspect().tick>5);
    await run.keyboard.press('Escape');
    const paused=await run.evaluate(()=>bladeCircuit.inspect());
    assert.equal(paused.phase,'paused');

    // Incomplete deployment. The new worker must never displace a good cache.
    await cp(current,live,{recursive:true});
    await writeFile(join(live,'index.html'),'partial deployment');
    const result=await idle.evaluate(async()=>{
      const registration=await navigator.serviceWorker.ready;
      const finished=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('No update result')),15000);
        registration.addEventListener('updatefound',()=>{
          const worker=registration.installing;
          worker.addEventListener('statechange',()=>{
            if(['redundant','activated'].includes(worker.state)){
              clearTimeout(timer);resolve(worker.state);
            }
          });
        },{once:true});
      });
      await registration.update();
      return finished;
    });
    assert.equal(result,'redundant');
    assert.deepEqual(await idle.evaluate(()=>caches.keys()),cachesBefore);
    assert.match(await idle.title(),/^Previous /);
    await writeFile(join(live,'index.html'),html);
    const reloads=[];
    idle.on('framenavigated',frame=>{if(frame===idle.mainFrame())reloads.push(frame.url());});
    await idle.evaluate(()=>window.dispatchEvent(new Event('online')));
    await idle.waitForFunction(()=>window.bladeCircuit&&!document.title.startsWith('Previous '));
    await ready(idle);
    assert.deepEqual(reloads,[url]);
    await run.waitForFunction(()=>document.querySelector('#offline').dataset.state==='update');
    assert.deepEqual(await run.evaluate(()=>bladeCircuit.inspect()),paused);
    assert.match(await run.title(),/^Previous /);
    assert.ok((await idle.evaluate(()=>caches.keys())).every(key=>!cachesBefore.includes(key)));
    await context.setOffline(true);
    await run.reload();await ready(run);
    assert.equal(await run.title(),await idle.title());
    assert.equal(await run.evaluate(()=>bladeCircuit.inspect().phase),'ready');
  }finally{
    await context.close();await server?.close();
    await rm(temp,{recursive:true,force:true});
  }
}
