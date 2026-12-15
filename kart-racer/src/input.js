// SPDX-License-Identifier: Apache-2.0
const binds = {ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowDown:'brake',KeyS:'brake',Space:'drift',ShiftLeft:'drift',KeyX:'item',
  Enter:'enter',KeyP:'pause',Escape:'pause',KeyR:'retry',KeyC:'cup'};
const driving = new Set(['left','right','brake','drift','item']);
const dead = .23;

export function attach(act,phase) {
  const guide=document.querySelector('dialog');
  const keys=new Set(), touches=new Map(), presses=new Map();
  let pad={},device='',armed=false,last=[],queued=false;
  function clear(){
    keys.clear();
    touches.clear();
    presses.clear();
    pad={};
    last=[];
    queued=false;
    armed=false;
  }
  function interrupt(){clear();act('suspend');}
  for(const kind of ['blur','pagehide','gamepaddisconnected'])window.addEventListener(kind,interrupt);
  window.addEventListener('gamepadconnected',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||guide.open||!Object.hasOwn(binds,e.code))return;
    if(e.target.matches?.('select,option,input,textarea'))return;
    if(e.target.matches?.('button,a')&&['Enter','Space'].includes(e.code)){
      if(e.repeat)e.preventDefault();
      return;
    }
    const action=binds[e.code];
    e.preventDefault();
    if(e.repeat||keys.has(e.code))return;
    if(phase()==='racing'&&driving.has(action)){
      keys.add(e.code);
      if(action==='item')queued=true;
    }else act(action);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));

  // Capture each finger separately. Cancelled gestures cannot cross pause
  // or restart boundaries, even when the old button becomes visible again.
  window.addEventListener('pointerdown',e=>{
    const button=e.target.closest?.('button');
    if(!button||button.disabled||e.button!==0)return;
    const key=button.dataset.drive;
    if(!key){presses.set(e.pointerId,button);return;}
    if(phase()!=='racing'||guide.open)return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,key);
  },true);
  for(const type of ['pointercancel','lostpointercapture','pointerup']){
    window.addEventListener(type,e=>{
      if(type==='pointerup'&&touches.get(e.pointerId)==='item')queued=true;
      touches.delete(e.pointerId);
      if(type==='pointercancel')presses.delete(e.pointerId);
      if(type==='pointerup'){
        const button=presses.get(e.pointerId);
        if(button&&e.target.closest?.('button')!==button)presses.delete(e.pointerId);
      }
    },true);
  }
  window.addEventListener('click',e=>{
    const button=e.target.closest?.('button');
    if(!button)return;
    if(e.detail>0&&!button.dataset.drive&&presses.get(e.pointerId)!==button){
      e.preventDefault();e.stopImmediatePropagation();
    }
    presses.delete(e.pointerId);
  },true);

  function poll(){
    if(guide.open||document.hidden||!document.hasFocus()){clear();return;}
    let controller;
    try{controller=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');}
    catch{if(device){device='';interrupt();}return;}
    const id=controller?controller.index+'-'+controller.id:'';
    if(id!==device){
      if(device)interrupt();
      else clear();
      device=id;
    }
    if(!controller)return;
    const down=controller.buttons.map(b=>b.pressed||b.value>.45);
    const x=controller.axes[0]??0;
    if(!armed){
      armed=!down.some(Boolean)&&controller.axes.every(a=>Math.abs(a)<dead);
      return;
    }
    const edge=i=>down[i]&&!last[i];
    let action;
    if(edge(9))action=phase()==='racing'?'pause':'enter';
    else if(edge(3))action='retry';
    else if(edge(0)&&phase()!=='racing')action='enter';
    else if(edge(2)&&phase()==='grid')action='cup';
    else if(edge(1)&&phase()!=='racing')action='grid';
    else if(edge(12)&&phase()==='grid')action='previousTrack';
    else if(edge(13)&&phase()==='grid')action='nextTrack';
    else if(edge(14))action='left';
    else if(edge(15))action='right';
    if(edge(2)&&phase()==='racing')queued=true;
    pad={steer:down[14]||down[15]?Number(!!down[15])-Number(!!down[14]):
      Math.abs(x)>dead?Math.sign(x)*(Math.min(1,Math.abs(x))-dead)/(1-dead):0,
      brake:!!(down[1]||down[6]),drift:!!down[0],item:!!down[2]};
    last=down;
    if(action)act(action);
  }

  function sample(){
    const held=new Set(touches.values());
    for(const code of keys)held.add(binds[code]);
    const use=queued||!!pad.item||held.has('item');
    queued=false;
    return {steer:held.has('left')||held.has('right')?
      Number(held.has('right'))-Number(held.has('left')):pad.steer||0,
      brake:!!pad.brake||held.has('brake'),drift:!!pad.drift||held.has('drift'),use};
  }
  return {clear,poll,sample};
}
