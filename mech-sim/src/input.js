// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';

const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyQ:'panL',KeyE:'panR',
  Space:'pulse',ShiftLeft:'sprint',ShiftRight:'sprint',KeyX:'ward',KeyT:'track',
  KeyV:'vent',KeyG:'nav',KeyF:'link',KeyZ:'center',KeyC:'chart',
  KeyP:'pause',Escape:'pause',KeyB:'back',KeyR:'retry',Enter:'enter'};
const buttons=['pulse','ward','link','vent','nav','sprint','track','pulse','chart','pause',
  null,'center','up','down','left','right'];
const menu=['enter','back',null,'retry',null,null,null,null,'chart','enter',
  null,null,'previous','following','lighter','heavier'];
const actions=['sprint','pulse','ward','track','nav','link','center','vent'];
const axis=x=>Number.isFinite(x)&&Math.abs(x)>.2?clamp(x,-1,1):0;

export function attach(act,phase){
  const held=new Map(),pointers=new Map(),pressed=new Map(),queue=new Set();
  const guide=document.querySelector('dialog'),stick=document.querySelector('#stick');
  let armed=false,last=[],device='',padKeys=[],x=0,y=0,pan=0;
  function clear(){
    armed=false;last=[];padKeys=[];x=y=pan=0;
    held.clear();pointers.clear();pressed.clear();queue.clear();
  }
  function cancel(){clear();act('suspend');}
  for(const type of ['blur','pagehide','gamepaddisconnected'])window.addEventListener(type,cancel);
  window.addEventListener('gamepadconnected',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  function press(key){
    if(phase()==='playing'&&key==='vent')queue.add(key);
    else if(!actions.includes(key))act(key);
  }
  window.addEventListener('keydown',e=>{
    if(!Object.hasOwn(keys,e.code)||e.isComposing||e.metaKey||e.altKey||e.ctrlKey||
      guide.open||e.target.matches?.('select,option,input,textarea'))return;
    if(e.target.matches?.('button,a')&&['Enter','Space'].includes(e.code)){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat||held.has(e.code))return;
    const key=keys[e.code];
    held.set(e.code,key);
    const select={up:'previous',down:'following',left:'lighter',right:'heavier'};
    if(phase()!=='playing'&&select[key])act(select[key]);
    else press(key);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));

  // Relative torso drag on the windshield, absolute gait on the thumb pad.
  // A pointer belongs to just one control for the duration of its hold.
  function update(point,e){
    point.xAxis=clamp((e.clientX-point.x)/point.range,-1,1);
    point.yAxis=clamp((point.y-e.clientY)/point.range,-1,1);
  }
  window.addEventListener('pointerdown',e=>{
    const node=e.target.closest?.('button,#sky,#stick');
    if(!node||e.button!==0||node.disabled)return;
    if(phase()!=='playing'||guide.open||!(node.dataset.ride||node===stick||node.id==='sky')){
      pressed.set(e.pointerId,node);
      return;
    }
    e.preventDefault();
    document.activeElement?.blur();
    node.setPointerCapture(e.pointerId);
    const key=node.dataset.ride;
    const point={key};
    pointers.set(e.pointerId,point);
    if(key)press(key);
    else{
      const r=node.getBoundingClientRect();
      const center=node===stick;
      point.cab=!center;
      point.x=center?r.left+r.width/2:e.clientX;
      point.y=center?r.top+r.height/2:e.clientY;
      point.range=center?r.width*.38:Math.min(100,r.height*.28);
      update(point,e);
    }
  },true);
  window.addEventListener('pointermove',e=>{
    const a=pointers.get(e.pointerId);
    if(a&&!a.key)update(a,e);
  });
  window.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);
    const id=e.pointerId,node=pressed.get(id);
    if(node&&!node.contains(document.elementFromPoint(e.clientX,e.clientY)))pressed.delete(id);
    else if(node)setTimeout(()=>{if(pressed.get(id)===node)pressed.delete(id);},500);
  },true);
  function abort(e){
    if(e.type==='pointercancel')pressed.delete(e.pointerId);
    if(pointers.has(e.pointerId))cancel();
  }
  for(const type of ['pointercancel','lostpointercapture'])window.addEventListener(type,abort,true);
  window.addEventListener('click',e=>{
    const button=e.target.closest?.('button');
    if(button&&e.detail>0&&pressed.get(e.pointerId)!==button){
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
      const k=menu.findIndex((action,i)=>action&&edge(i));
      last=down;
      if(k!==-1)act(menu[k]);
      return;
    }
    if(edge(9)){act('pause');return;}
    padKeys=buttons.filter((_,i)=>down[i]);
    x=axis(pad.axes[0]);y=-axis(pad.axes[1]);pan=axis(pad.axes[2]);
    for(const i of [3,8])if(edge(i))press(buttons[i]);
    last=down;
  }
  function sample(inside){
    const active=new Set([...padKeys,...held.values()]);
    let turn=x,drive=y,twist=pan,guidePad=false,manual=false;
    for(const point of pointers.values()){
      if(point.key){
        active.add(point.key);
        if(point.key==='nav')guidePad=true;
      }else if(point.cab)twist=point.xAxis;
      else{manual=true;turn=axis(point.xAxis);drive=axis(point.yAxis);}
    }
    const digital=(pos,neg,fallback)=>active.has(pos)||active.has(neg)?
      Number(active.has(pos))-Number(active.has(neg)):fallback;
    turn=digital('right','left',turn);
    drive=digital('up','down',drive);
    twist=digital('panR','panL',twist);
    // One finger can follow the route. Guide never issues a link or pulse.
    if(guidePad&&!manual&&!drive&&!inside)drive=1;
    const cmd={turn,drive,twist};
    for(const key of actions)cmd[key]=key==='vent'?queue.has(key):active.has(key);
    queue.clear();
    return cmd;
  }
  return {sample,poll,clear};
}
