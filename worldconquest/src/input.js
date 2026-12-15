// SPDX-License-Identifier: Apache-2.0
import {hit} from './render.js';

const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
  KeyQ:'recruit',KeyF:'fort',KeyM:'market',KeyN:'next',KeyR:'restart',KeyP:'pause',KeyE:'pass',
  KeyB:'buy',KeyS:'sell',KeyT:'transfer',Escape:'cancel',Enter:'use',Minus:'minus',Equal:'plus',
  Digit1:'pact1',Digit2:'pact2',Digit3:'pact3'};
const controls=['use','cancel','pass','restart','recruit','market','fort','next',null,'pause','minus','plus',
  'up','down','left','right'];
const trade={use:'buy',pass:'sell',recruit:'pact1',market:'pact2',fort:'pact3'};
export const offsets={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};

export function attach(board,guide,act) {
  let pending=null,device='',armed=false,previous=[],direction,delay=0,chord=false;
  let control=null;
  function release() {
    pending=null;
    control=null;
  }
  function cancel() {
    release();
    armed=false;
    previous=[];
    chord=false;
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
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  window.addEventListener('keydown',e=>{
    if(guide.open||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||
       e.target.matches?.('select,option,input,textarea'))return;
    if(e.target.matches?.('button,a,summary')&&['Space','Enter'].includes(e.code)){
      if(e.repeat)e.preventDefault();
      return;
    }
    const action=keys[e.code];
    if(!action)return;
    e.preventDefault();
    if(!e.repeat||Object.hasOwn(offsets,action))act(action);
  });

  function point(e) {
    const r=board.getBoundingClientRect();
    return hit((e.clientX-r.x)*board.width/r.width,(e.clientY-r.y)*board.height/r.height);
  }
  // A button can receive a native click after it disappears during pause
  // and returns on resume. Require the same uninterrupted pointer gesture.
  // Keyboard, assistive and programmatic activation have zero click count.
  const button=e=>e.target.closest?.('button');
  window.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0){release();return;}
    if(e.target!==board)pending=null;
    const node=button(e);
    control=node&&!node.disabled?{node,id:e.pointerId}:null;
  },true);
  window.addEventListener('pointercancel',release,true);
  window.addEventListener('click',e=>{
    const node=button(e);
    if(!node)return;
    if(e.detail>0&&(control?.node!==node||
       (e.pointerType&&control.id!==e.pointerId))){
      e.stopImmediatePropagation();
      e.preventDefault();
    }
    release();
  },true);
  board.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||pending||e.button!==0){pending=null;return;}
    const cell=point(e);
    if(cell<0)return;
    board.focus({preventScroll:true});
    pending={cell,id:e.pointerId};
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove',e=>{
    const cell=point(e);
    if(pending?.id===e.pointerId&&pending.cell!==cell)pending=null;
    if(!pending&&e.pointerType==='mouse'&&!e.buttons)act('hover',cell);
  });
  board.addEventListener('pointerleave',()=>act('hover',-1));
  board.addEventListener('pointerup',e=>{
    if(pending?.id!==e.pointerId)return;
    const {cell}=pending;
    pending=null;
    if(cell===point(e))act('tap',cell);
  });
  for(const type of ['pointercancel','lostpointercapture'])board.addEventListener(type,e=>{
    if(pending?.id===e.pointerId)pending=null;
  });

  function poll(now) {
    if(guide.open||document.hidden||!document.hasFocus()){cancel();return;}
    let pad;
    try {pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');}
    catch {if(device){device='';interrupt();}return;}
    const id=pad?pad.index+'-'+pad.id:'';
    if(id!==device){
      if(device)interrupt();
      else cancel();
      device=id;
    }
    if(!pad)return;
    const pressed=pad.buttons.map(b=>b.pressed||b.value>.45);
    if(!armed){
      armed=!pressed.some(Boolean)&&pad.axes.every(v=>Math.abs(v)<.28);
      return;
    }
    const [x,y]=pad.axes;
    let move=Object.keys(offsets).find(name=>pressed[controls.indexOf(name)]);
    if(!move&&Math.max(Math.abs(x),Math.abs(y))>.55)
      move=Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
    const key=controls.find((name,i)=>name&&!Object.hasOwn(offsets,name)&&pressed[i]&&!previous[i]);
    const viewReleased=previous[8]&&!pressed[8]&&!chord;
    previous=pressed;
    if(!pressed[8])chord=false;
    if(key){
      if(pressed[8])chord=true;
      act(pressed[8]?(trade[key]??key):key);
      return;
    }
    if(viewReleased){act('transfer');return;}
    if(move&&(move!==direction||now>=delay)){
      delay=now+(move===direction?120:300);
      act(move);
    }
    direction=move;
  }
  return {poll,cancel,release};
}
