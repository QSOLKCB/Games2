// SPDX-License-Identifier: Apache-2.0
import {W,H} from './format.js';

const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
  KeyQ:'next',KeyR:'restart',KeyP:'pause',KeyE:'pass',KeyD:'threat',Enter:'use',
  Digit1:'H',Digit2:'S',Digit3:'B'};
const controls=['use','next','pass','restart','threat',null,null,null,null,'pause',null,null,
  'up','down','left','right'];
export const offsets={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};

export function attach(board,guide,act) {
  let pending=null,device='',armed=false,previous=[],direction,delay=0;
  function cancel() {
    pending=null;
    armed=false;
    previous=[];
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
    const x=Math.floor(((e.clientX-r.x)*960/r.width-30)/100);
    const y=Math.floor(((e.clientY-r.y)*760/r.height-30)/100);
    return x>=0&&x<W&&y>=0&&y<H?x+y*W:-1;
  }
  // A second contact can be over the toolbar or outside the playfield.
  window.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||pending&&e.target!==board)pending=null;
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
    previous=pressed;
    if(key){act(key);return;}
    if(move&&(move!==direction||now>=delay)){
      delay=now+(move===direction?120:300);
      act(move);
    }
    direction=move;
  }
  return {poll,cancel,release(){pending=null;}};
}
