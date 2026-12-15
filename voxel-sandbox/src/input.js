// SPDX-License-Identifier: Apache-2.0
// Discrete orders. A held key, touching a control through pause or plugging
// in a pad with buttons down must never spend another unit of charge.
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyQ:'lower',KeyE:'raise',
  Space:'dig',KeyC:'craft',KeyB:'build',KeyG:'next',KeyF:'scan',
  KeyZ:'prev',KeyX:'cycle',KeyV:'slice',KeyT:'turn',
  KeyP:'pause',Escape:'pause',KeyR:'retry',Enter:'enter'};
const buttons=['dig','build','craft','next','lower','raise','prev','cycle','scan','pause',
  'turn','slice','up','down','left','right'];
const menu=['enter','back',null,'retry',null,null,null,null,null,'enter',
  null,null,'previous','following'];

export function attach(act,phase,pick){
  const pointers=new Map(),held=new Set(),queue=[];
  const guide=document.querySelector('dialog');
  let armed=false,last=[],device='';
  function clear(){
    armed=false;last=[];held.clear();pointers.clear();queue.length=0;
  }
  function cancel(){clear();act('suspend');}
  for(const type of ['blur','pagehide','gamepaddisconnected'])window.addEventListener(type,cancel);
  window.addEventListener('gamepadconnected',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  function push(cmd){
    if(phase()==='playing'&&queue.length<12&&!guide.open)queue.push(cmd);
  }
  function send(op){
    if(phase()==='playing'&&buttons.includes(op)&&op!=='pause')push({op});
    else act(op);
  }
  window.addEventListener('keydown',e=>{
    const digit=/^Digit[1-9]$/.test(e.code);
    if(!(digit||Object.hasOwn(keys,e.code))||e.isComposing||e.metaKey||e.altKey||e.ctrlKey||
      guide.open||e.target.matches?.('select,option,input,textarea'))return;
    if(e.target.matches?.('button,a')&&['Enter','Space'].includes(e.code)){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat||held.has(e.code))return;
    held.add(e.code);
    if(digit)return push({op:'select',id:Number(e.code[5])+1});
    const op=keys[e.code];
    if(phase()!=='playing'&&(op==='up'||op==='down'))act(op==='up'?'previous':'following');
    else send(op);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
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
      const rect=node.getBoundingClientRect();
      const cell=pick((e.clientX-rect.left)*960/rect.width,(e.clientY-rect.top)*540/rect.height);
      if(cell)push({op:'point',...cell});
    }else if(node.dataset.op){node.blur();send(node.dataset.op);}
    else if(node.dataset.id){node.blur();push({op:'select',id:Number(node.dataset.id)});}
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
