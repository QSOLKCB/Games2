// SPDX-License-Identifier: Apache-2.0
import {at,X,Y,W,H} from './maps.js';

const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
  KeyA:'rally',KeyR:'restart',KeyP:'pause',KeyF:'speed',Escape:'clear',Enter:'use',
  KeyM:'march',KeyE:'rush',KeyH:'hold',KeyV:'vent',KeyX:'cancel',
  KeyT:'tap',KeyB:'bay',KeyS:'prism',KeyD:'aegis',KeyQ:'train',KeyW:'factory',
  KeyZ:'frame',KeyC:'kit',KeyN:'mod',KeyU:'refit',Digit1:'wing0',Digit2:'wing1'};
const controls=['use','clear','rally','restart','previous','next','speed','action',
  'vent','pause',null,null,'up','down','left','right'];
const directions=['left','right','up','down'];
export const point=i=>({cell:i,x:X(i)*60+30,y:Y(i)*52+45});

export function attach(board,guide,act) {
  let drag=null,device='',armed=false,previous='',direction,delay=0;
  function cancelDrag() {
    const started=!!drag;
    drag=null;
    if(started)act('box',null);
  }
  function cancel() {
    cancelDrag();
    armed=false;
    previous='';
    direction=null;
  }
  function interrupt() {
    cancel();
    act('suspend');
  }
  window.addEventListener('blur',interrupt);
  window.addEventListener('gamepaddisconnected',interrupt);
  window.addEventListener('gamepadconnected',cancel);
  window.addEventListener('pagehide',interrupt);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) interrupt(); });
  window.addEventListener('keydown',e=>{
    if (guide.open || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    if (e.target.matches?.('select,option') ||
        (e.target.matches?.('button,a') && ['Space','Enter'].includes(e.code))) return;
    const action=keys[e.code];
    if (!action) return;
    e.preventDefault();
    if (!e.repeat || directions.includes(action)) act(action,e.shiftKey);
  });

  function position(e) {
    const r=board.getBoundingClientRect();
    const x=(e.clientX-r.x)*1140/r.width,y=(e.clientY-r.y)*630/r.height;
    if(x<0||x>=W*60||y<19||y>=19+H*52) return null;
    return {x,y,cell:at(Math.floor(x/60),Math.floor((y-19)/52))};
  }
  board.addEventListener('contextmenu',e=>e.preventDefault());
  board.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || drag || ![0,2].includes(e.button)) {
      drag=null;act('box',null);return;
    }
    const a=position(e);
    if (!a) return;
    board.focus({preventScroll:true});
    drag={a,id:e.pointerId,alternate:e.button===2,add:e.shiftKey};
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove',e=>{
    const p=position(e);
    if (!p) return;
    if(drag && drag.id===e.pointerId && !drag.alternate) act('box',{a:drag.a,b:p});
    else if (!drag && e.pointerType==='mouse') act('hover',p.cell);
  });
  board.addEventListener('pointerup',e=>{
    if (drag?.id!==e.pointerId) return;
    const {a,alternate,add}=drag, b=position(e);
    drag=null;
    act('box',null);
    if (!b) return;
    if (!alternate && Math.hypot(a.x-b.x,a.y-b.y)>13) act('group',{a,b,add});
    else act('tap',{...b,alternate,add});
  });
  for (const type of ['pointercancel','lostpointercapture']) board.addEventListener(type,e=>{
    if (e.pointerId===drag?.id) {drag=null;act('box',null);}
  });

  function poll(now) {
    if (guide.open || document.hidden || !document.hasFocus()) {cancel();return;}
    let pad;
    try { pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected && p.mapping==='standard'); }
    catch {if(device) {device='';interrupt();} return;}
    const id=pad?pad.index+'-'+pad.id:'';
    if (id!==device) {
      if (device) interrupt();
      else cancel();
      device=id;
    }
    if (!pad) return;
    const pressed=pad.buttons.map(b=>b.pressed || b.value>0.45);
    if(!armed) {
      armed=!pressed.some(Boolean) && pad.axes.every(v=>Math.abs(v)<0.28);
      return;
    }
    const [x,y]=pad.axes;
    let move=directions.find(name=>pressed[controls.indexOf(name)]);
    if (!move && Math.max(Math.abs(x),Math.abs(y))>0.55)
      move=Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
    const key=controls.find((name,i)=>name && !directions.includes(name) && pressed[i] && !previous[i]);
    previous=pressed;
    if (key) {act(key);return;}
    if (move && (move!==direction || now>=delay)) {
      delay=now+(move===direction?82:260);
      act(move);
    }
    direction=move;
  }
  return {poll,cancel,cancelDrag};
}
