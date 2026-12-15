// SPDX-License-Identifier: Apache-2.0
// Optional local-package installation. Gameplay never waits on this operation.
export async function registerOffline({canReload=()=>false,onStatus=()=>{}}={}){
  const report=(state,message)=>{try{onStatus({state,message});}catch{}};
  const local=location.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  if((location.protocol!=='https:'&&!local)||!('serviceWorker' in navigator)){
    report('unavailable','Offline installation needs HTTPS or a local HTTP server.');return null;
  }
  const base=new URL('../',import.meta.url);
  const workers=navigator.serviceWorker;
  const script=new URL('service-worker.js',base).href;
  let controller=workers.controller, pending=false, reloading=false;
  function activate(){
    const next=workers.controller;
    if(!next||next.scriptURL!==script)return;
    // The initial install claims the already-current page. Never loop on it.
    if(controller&&controller!==next)pending=true;
    controller=next;
    if(!pending||reloading)return;
    if(canReload()){
      reloading=true;
      location.reload();
    }else report('update','Update installed. Your current run can finish. Reopen to play the new version.');
  }
  workers.addEventListener('controllerchange',activate);
  let existing;
  const installed=()=>existing?.scope===base.href&&existing.active?.scriptURL===script&&existing.active.state==='activated';
  let watching;
  function watch(registration){
    if(watching===registration)return;
    watching=registration;
    let checking=false;
    async function check(){
      activate();
      if(checking||reloading||registration.installing||navigator.onLine===false)return;
      checking=true;
      try{await registration.update();}catch{/* Keep the verified installation. */}
      finally{checking=false;}
    }
    window.addEventListener('online',check);
    window.addEventListener('pageshow',event=>{if(event.persisted)check();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
    window.setInterval(()=>{if(!document.hidden)check();},15*60*1000);
    const update=()=>{
      if(pending)return;
      if(registration.installing||registration.waiting)report('installing','Verifying offline update…');
      else if(registration.active?.state==='activated')report('ready','Offline installation complete. Future visits can run without networking.');
      else report('installing','Installing verified offline files…');
    };
    const follow=()=>{
      const worker=registration.installing;
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='redundant')report('failed','Could not install the update. Reconnect to retry.');
        else update();
      });
      update();
    };
    registration.addEventListener('updatefound',follow);
    follow();
  }
  const useInstalled=()=>{report('ready','Running the installed offline package. Reconnect to check for updates.');return existing;};
  try{
    existing=await navigator.serviceWorker.getRegistration(base.href);
    if(installed())watch(existing);
    const response=await fetch(new URL('manifest.json',base),{cache:'no-store'});
    if(!response.ok){if(installed())return useInstalled();report('source','Source checkout: build the static package to enable offline installation.');return null;}
    const manifest=await response.json();
    if(manifest.schemaVersion!==1||manifest.game!=='survival-frontier'||!Array.isArray(manifest.files)||!manifest.files.some(file=>file.path==='service-worker.js'))throw Error('Invalid offline package manifest');
    const registration=await navigator.serviceWorker.register(new URL('service-worker.js',base),{scope:base.pathname,updateViaCache:'none'});
    watch(registration);
    return registration;
  }catch{if(installed())return useInstalled();report('unavailable','Offline installation unavailable; the current game can still run.');return null;}
}
