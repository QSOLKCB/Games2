// SPDX-License-Identifier: Apache-2.0
// Discrete orders. Neither reconnecting a device nor holding a key
// through pause can spend another beat without a fresh press.
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyE:'starboard',KeyQ:'port',
  KeyF:'use',KeyB:'surge',KeyX:'fire',Space:'fire',KeyM:'map',KeyC:'mend',KeyT:'wait',
  KeyP:'pause',Escape:'pause',KeyR:'retry',Enter:'enter'};
const buttons=['use','mend','fire','surge','port','starboard','map','fire','wait','pause',
  null,null,'up','down','left','right'];
const menu=['enter','back',null,'retry',null,null,null,null,null,'enter',
  null,null,'previous','following'];

export function attach(act,phase){
  const pointers=new Map(),held=new Set(),queue=[];
  const guide=document.querySelector('dialog');
  let armed=false,last=[],device='',spaceButton=null;
  function clear(){
    armed=false;last=[];spaceButton=null;held.clear();pointers.clear();queue.length=0;
  }
  function cancel(){clear();act('suspend');}
  for(const type of ['blur','pagehide','gamepaddisconnected'])window.addEventListener(type,cancel);
  window.addEventListener('gamepadconnected',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  function push(cmd){
    if(phase()==='playing'&&queue.length<4&&!guide.open)queue.push(cmd);
  }
  function send(op){
    if(phase()==='playing'&&buttons.includes(op)&&op!=='pause')push({op});
    else act(op);
  }
  window.addEventListener('keydown',e=>{
    // Native buttons dispatch a click on Space release, even if the
    // simulation was already paused when the input was cancelled.
    if(e.code==='Space'&&!e.repeat)spaceButton=e.target.closest?.('button');
    if(!Object.hasOwn(keys,e.code)||e.isComposing||e.metaKey||e.altKey||e.ctrlKey||
      guide.open||e.target.matches?.('select,option,input,textarea'))return;
    if(e.target.matches?.('button,a')&&['Enter','Space'].includes(e.code)){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat||held.has(e.code))return;
    held.add(e.code);
    const op=keys[e.code];
    if(phase()!=='playing'&&(op==='up'||op==='down'))act(op==='up'?'previous':'following');
    else send(op);
  });
  window.addEventListener('keyup',e=>{
    held.delete(e.code);
    if(e.code!=='Space')return;
    const button=e.target.closest?.('button');
    if(button&&button!==spaceButton)e.preventDefault();
    spaceButton=null;
  });
  window.addEventListener('pointerdown',e=>{
    const node=e.target.closest?.('button,#sky');
    if(!node||e.button!==0||node.disabled)return;
    pointers.set(e.pointerId,{node});
  },true);
  window.addEventListener('pointerup',e=>{
    const id=e.pointerId,press=pointers.get(id),node=press?.node;
    if(!node)return;
    if(!node.contains(document.elementFromPoint(e.clientX,e.clientY)))pointers.delete(id);
    else setTimeout(()=>{if(pointers.get(id)===press)pointers.delete(id);},500);
  },true);
  window.addEventListener('pointercancel',e=>{
    if(pointers.has(e.pointerId))cancel();
  },true);
  window.addEventListener('click',e=>{
    const node=e.target.closest?.('button,#sky');
    if(!node)return;
    const accepted=e.detail===0||pointers.get(e.pointerId)?.node===node;
    pointers.delete(e.pointerId);
    if(!accepted){e.preventDefault();e.stopImmediatePropagation();return;}
    if(phase()!=='playing'||guide.open)return;
    if(node.id==='sky'){
      // The scene itself is a large, central pulse button.
      send('fire');
    }else if(node.dataset.op){node.blur();send(node.dataset.op);}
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
    if(!armed){armed=!down.some(Boolean)&&pad.axes.every(v=>Math.abs(v)<=.2);return;}
    const [x,y]=pad.axes;
    down[12]||=y<-.55;down[13]||=y>.55;down[14]||=x<-.55;down[15]||=x>.55;
    const options=phase()==='playing'?buttons:menu;
    const k=down[9]&&!last[9]?9:options.findIndex((op,i)=>op&&down[i]&&!last[i]);
    last=down;
    if(k!==-1)send(options[k]);
  }
  return {poll,clear,sample:()=>queue.shift()??{}};
}
