// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';

const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'port',KeyD:'starboard',KeyQ:'left',KeyE:'right',
  Space:'fire',KeyF:'scan',KeyX:'boost',KeyC:'guard',KeyM:'map',
  KeyP:'pause',Escape:'pause',KeyR:'retry',Enter:'enter'};
const buttons=['fire','scan','guard','boost','port','starboard','map','fire','map','pause',
  null,null,'up','down','left','right'];
const menu=['enter','back',null,'retry',null,null,null,null,null,'enter',
  null,null,'previous','following'];
const axis=v=>Number.isFinite(v)&&Math.abs(v)>.2?clamp(v,-1,1):0;
const impulses=['scan','guard'];
export function attach(act,phase){
  const held=new Map(),pointers=new Map(),pressed=new Map(),queue=new Set();
  const guide=document.querySelector('dialog');
  let armed=false,last=[],device='',padKeys=[],x=0,y=0,pan=0,spaceButton=null;
  function clear(){
    armed=false;last=[];padKeys=[];x=y=pan=0;spaceButton=null;
    held.clear();pointers.clear();pressed.clear();queue.clear();
  }
  function cancel(){clear();act('suspend');}
  for(const type of ['blur','pagehide','gamepaddisconnected'])window.addEventListener(type,cancel);
  window.addEventListener('gamepadconnected',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  function press(key){
    if(phase()==='playing'&&key!=='pause'){
      if(impulses.includes(key)||key==='fire')queue.add(key);
    }else act(key);
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!e.repeat)spaceButton=e.target.closest?.('button');
    if(!Object.hasOwn(keys,e.code)||e.isComposing||e.metaKey||e.altKey||e.ctrlKey||
      guide.open||e.target.matches?.('select,option,input,textarea'))return;
    const ride=e.target.dataset?.ride;
    if(e.target.matches?.('button,a')&&['Enter','Space'].includes(e.code)&&!ride){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat||held.has(e.code))return;
    const key=ride&&['Enter','Space'].includes(e.code)?ride:keys[e.code];
    held.set(e.code,key);
    if(phase()!=='playing'&&(key==='up'||key==='down'))act(key==='up'?'previous':'following');
    else press(key);
  });
  window.addEventListener('keyup',e=>{
    held.delete(e.code);
    if(e.code!=='Space')return;
    const button=e.target.closest?.('button');
    if(button&&button!==spaceButton)e.preventDefault();
    spaceButton=null;
  });

  // Each finger keeps its starting button. On the windscreen, pulling
  // sideways from the initial contact steers while the emitter is held.
  window.addEventListener('pointerdown',e=>{
    const node=e.target.closest?.('button,#sky');
    if(!node||e.button!==0||node.disabled)return;
    const ride=node.dataset.ride;
    if(phase()!=='playing'||guide.open||!(ride||node.id==='sky')){
      pressed.set(e.pointerId,{node});
      return;
    }
    e.preventDefault();
    document.activeElement?.blur();
    node.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{key:ride??'fire',look:!ride,start:e.clientX,turn:0,
      range:clamp(node.getBoundingClientRect().width*.18,42,110)});
    press(ride??'fire');
  },true);
  window.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);
    if(p?.look)p.turn=clamp((e.clientX-p.start)/p.range,-1,1);
  });
  window.addEventListener('pointerup',e=>{
    const id=e.pointerId,entry=pressed.get(id);
    pointers.delete(id);
    if(!entry)return;
    if(!entry.node.contains(document.elementFromPoint(e.clientX,e.clientY)))pressed.delete(id);
    else setTimeout(()=>{if(pressed.get(id)===entry)pressed.delete(id);},500);
  },true);
  function abort(e){
    if(pointers.has(e.pointerId)||e.type==='pointercancel'&&pressed.has(e.pointerId))cancel();
  }
  for(const type of ['pointercancel','lostpointercapture'])window.addEventListener(type,abort,true);
  window.addEventListener('click',e=>{
    const button=e.target.closest?.('button');
    if(button&&e.detail>0&&pressed.get(e.pointerId)?.node!==button){
      e.preventDefault();e.stopImmediatePropagation();
    }
    pressed.delete(e.pointerId);
  },true);
  function poll(){
    if(guide.open)return;
    if(document.hidden||!document.hasFocus()){clear();return;}
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()??[]).find(a=>a?.connected&&a.mapping==='standard');}
    catch{if(device){device='';cancel();}return;}
    const id=pad?pad.index+'-'+pad.id:'';
    if(id!==device){
      if(device)cancel();
      else clear();
      device=id;
    }
    if(!pad)return;
    const down=pad.buttons.map(b=>b.pressed||b.value>.45);
    if(!armed){
      armed=!down.some(Boolean)&&pad.axes.every(v=>Math.abs(v)<=.2);
      return;
    }
    const edge=i=>down[i]&&!last[i];
    if(phase()!=='playing'){
      const k=menu.findIndex((name,i)=>name&&edge(i));
      last=down;
      if(k!==-1)act(menu[k]);
      return;
    }
    if(edge(9)){act('pause');return;}
    padKeys=buttons.filter((_,i)=>down[i]);
    x=axis(pad.axes[0]);y=-axis(pad.axes[1]);pan=axis(pad.axes[2]);
    for(const i of [0,1,2,3,7])if(edge(i))press(buttons[i]);
    last=down;
  }
  function sample(){
    const active=new Set([...padKeys,...held.values()]);
    let look=pan;
    for(const p of pointers.values()){
      active.add(p.key);
      if(p.look)look=p.turn;
    }
    const digital=(pos,neg,fallback)=>active.has(pos)||active.has(neg)?
      Number(active.has(pos))-Number(active.has(neg)):fallback;
    const cmd={drive:digital('up','down',y),strafe:digital('starboard','port',x),
      turn:digital('right','left',look),fire:active.has('fire')||queue.has('fire'),map:active.has('map'),boost:active.has('boost')};
    for(const key of impulses)cmd[key]=queue.has(key);
    queue.clear();
    return cmd;
  }
  return {sample,poll,clear};
}
