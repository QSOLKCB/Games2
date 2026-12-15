// SPDX-License-Identifier: Apache-2.0
import {WIDTH,HEIGHT} from './maps.js';

const keys = {
  ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down',
  Enter:'use', Space:'wave', KeyP:'pause', KeyR:'restart', KeyT:'priority',
  KeyU:'upgrade', KeyX:'sell', KeyF:'speed', Escape:'clear',
};
const padKeys = ['use','clear','wave','restart','previous','next','priority','sell',
  null,'pause',null,'speed','up','down','left','right'];
const moves = ['left','right','up','down'];

export function controls(board,guide,act) {
  let pointer, armed=false, previous='', direction, delay=0;
  function cancel() {
    pointer=null;
    armed=false;
    direction=null;
    previous='';
  }
  function interrupt() {
    cancel();
    act('suspend');
  }
  window.addEventListener('blur',interrupt);
  window.addEventListener('pagehide',interrupt);
  window.addEventListener('gamepaddisconnected',interrupt);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) interrupt(); });
  window.addEventListener('keydown',e=>{
    if (guide.open || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    if (e.target.matches?.('select,option') ||
        (e.target.matches?.('button,a') && ['Space','Enter'].includes(e.code))) return;
    const action = keys[e.code] ?? (/^Digit[1-6]$/.test(e.code) ? 'tool' : null);
    if (!action) return;
    e.preventDefault();
    if (!e.repeat || moves.includes(action)) act(action, Number(e.code.at(-1))-1);
  });

  function location(e) {
    const r=board.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.x)*WIDTH/r.width), y=Math.floor((e.clientY-r.y)*HEIGHT/r.height);
    return x<0 || y<0 || x>=WIDTH || y>=HEIGHT ? -1 : x+y*WIDTH;
  }
  board.addEventListener('pointermove',e=>{
    if (!pointer && e.pointerType==='mouse') act('hover',location(e));
  });
  board.addEventListener('pointerleave',()=>{ if (!pointer) act('hover',-1); });
  board.addEventListener('pointerdown',e=>{
    if (pointer || e.button!==0 || !e.isPrimary) {pointer=null; return;}
    pointer={id:e.pointerId,cell:location(e)};
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointerup',e=>{
    if (e.pointerId!==pointer?.id) return;
    const cell=pointer.cell;
    pointer=null;
    if (cell!==-1 && cell===location(e)) act('tap',cell);
  });
  for (const name of ['pointercancel','lostpointercapture']) board.addEventListener(name,e=>{
    if (pointer?.id===e.pointerId) pointer=null;
  });

  // Require one full neutral poll after every change of controller or focus.
  let device='';
  function poll(now) {
    if (guide.open || document.hidden || !document.hasFocus()) { cancel(); return; }
    let pad;
    try { pad=Array.from(navigator.getGamepads?.() ?? []).find(p=>p?.connected && p.mapping==='standard'); }
    catch { if (device) {device=''; interrupt();} return; }
    const id=pad ? pad.index+'-'+pad.id : '';
    if (device!==id) {
      if (device) interrupt();
      else cancel();
      device=id;
    }
    if (!pad) return;
    const pressed=pad.buttons.map(b=>b.pressed || b.value>0.45);
    const buttons=pressed.map(on=>on?'1':'0').join('');
    if (!armed) {
      armed=!pressed.some(Boolean) && pad.axes.every(n=>Math.abs(n)<0.28);
      return;
    }
    const [x,y]=pad.axes;
    let move=moves.find(name=>pressed[padKeys.indexOf(name)]);
    if (!move && Math.max(Math.abs(x),Math.abs(y))>0.55)
      move=Math.abs(x)>Math.abs(y) ? (x<0?'left':'right') : (y<0?'up':'down');
    const key=padKeys.find((name,i)=>name && !moves.includes(name) && pressed[i] && previous[i]!=='1');
    previous=buttons;
    if (key) {act(key); return;}
    if (move && (move!==direction || now>=delay)) {
      delay=now+(move!==direction ? 320 : 105);
      act(move);
    }
    direction=move;
  }
  return {poll,cancel};
}
