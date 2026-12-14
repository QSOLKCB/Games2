// SPDX-License-Identifier: Apache-2.0
// Strike Pixel packaging adapter, adapted from VANILLAJS scripts/service-worker.template.js
// at 32b4fb1ca80e854297998aa00f87a8f012398b89. Game cache namespace and build slots differ.
// Generated copies are bound to the complete allowlisted static package.
'use strict';
const VERSION=__PACKAGE_VERSION__;
const FILES=__PACKAGE_FILES__;
const PREFIX='qsol.strikepixel:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const ROOT=new URL('./',self.registration.scope).href;
const INDEX=new URL('index.html',self.registration.scope).href;
const MEMBERS=new Map(FILES.map(file=>[new URL(file.path,self.registration.scope).href,file]));
async function verified(response,file){
  if(response.status!==200||response.type==='opaque')throw Error('Unavailable offline asset: '+file.path);
  const bytes=await response.clone().arrayBuffer();
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  if(bytes.byteLength!==file.bytes||digest!==file.sha256)throw Error('Offline asset integrity failure: '+file.path);
  return response;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{
    for(let offset=0;offset<FILES.length;offset+=6){
      const results=await Promise.allSettled(FILES.slice(offset,offset+6).map(async file=>{
        const url=new URL(file.path,self.registration.scope).href;
        const response=await verified(await fetch(url,{cache:'reload'}),file);
        await cache.put(url,response);
      }));
      const failure=results.find(result=>result.status==='rejected');
      if(failure)throw failure.reason;
    }
    const index=await cache.match(INDEX);
    if(!index)throw Error('Offline entry point absent');
    await cache.put(ROOT,index);
    // Only take over once the entire package has passed integrity checks.
    await self.skipWaiting();
  }catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  // Each window decides whether its in-memory game can safely reload.
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('Range'))return;
  // A campaign fragment selects a briefing in the page. The bytes are
  // identical to the base document. Keep the exact path and query checks.
  const key=request.url.split('#',1)[0];
  const file=MEMBERS.get(key)||(key===ROOT?MEMBERS.get(INDEX):undefined);
  if(!file)return; // No remote URLs, query requests or user-authored data enter this cache.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),cached=await cache.match(key);
    if(cached){
      try{return await verified(cached,file);}
      catch{await cache.delete(key);}
    }
    try{
      const response=await verified(await fetch(request),file);
      await cache.put(key,response.clone());return response;
    }catch{return new Response('Strike Pixel: verified offline file unavailable. Reconnect and reload to repair the installation.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
  })());
});
