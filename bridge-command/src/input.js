// SPDX-License-Identifier: Apache-2.0
// Every bridge order is an edge. A repeat or stale release can never
// spend the next capacitor charge or confirm a new watch.
const shortcuts={
  KeyQ:'course', KeyW:'hold', KeyE:'scan', KeyF:'ping', Space:'pulse',
  KeyD:'ward', KeyH:'patch', KeyG:'goal', KeyN:'next', KeyL:'lock',
  Digit1:'focus0',Digit2:'focus1',Digit3:'focus2',Digit4:'focus3',Digit0:'equal',
  Enter:'enter',KeyP:'pause',Escape:'pause',KeyR:'retry',KeyB:'back',
  ArrowUp:'previous',ArrowDown:'following',
};
const bridge=['course','ward','scan','patch','goal','next','ping','pulse','lock','pause',
  'hold','equal','focus0','focus2','focus3','focus1'];
const menu=['enter','back',null,'retry',null,null,null,null,null,'enter',
  null,null,'previous','following'];

export function attach(act,phase){
  const guide=document.querySelector('dialog');
  let armed=false,last=[],device='';
  const downs=new Map(),keys=new Set();
  function clear(){
    armed=false;last=[];downs.clear();keys.clear();
  }
  function interrupt(){clear();act('suspend');}
  for(const type of ['blur','pagehide','gamepaddisconnected'])window.addEventListener(type,interrupt);
  window.addEventListener('gamepadconnected',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||guide.open||
      !Object.hasOwn(shortcuts,e.code)||e.target.matches?.('select,option,input,textarea'))return;
    if(e.target.matches?.('button,a')&&['Enter','Space'].includes(e.code)){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat||keys.has(e.code))return;
    keys.add(e.code);
    act(shortcuts[e.code]);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const control=e=>e.target.closest?.('button,#chart');
  window.addEventListener('pointerdown',e=>{
    const node=control(e);
    if(node&&e.button===0&&!node.disabled)downs.set(e.pointerId,{node});
    else downs.delete(e.pointerId);
  },true);
  window.addEventListener('pointercancel',e=>downs.delete(e.pointerId),true);
  window.addEventListener('pointerup',e=>{
    const id=e.pointerId, press=downs.get(id), node=press?.node;
    if(!node)return;
    if(control(e)!==node||!node.contains(document.elementFromPoint(e.clientX,e.clientY)))downs.delete(id);
    // Unpaired releases (e.g. during touch scrolling) must not accumulate.
    else setTimeout(()=>{if(downs.get(id)===press)downs.delete(id);},500);
  },true);
  window.addEventListener('click',e=>{
    const node=control(e);
    if(node&&e.detail>0&&downs.get(e.pointerId)?.node!==node){
      e.preventDefault();e.stopImmediatePropagation();
    }
    downs.delete(e.pointerId);
  },true);

  function poll(){
    if(guide.open||document.hidden||!document.hasFocus()){clear();return;}
    let pad;
    try{pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');}
    catch{if(device){device='';interrupt();}return;}
    const id=pad?pad.index+'-'+pad.id:'';
    if(device!==id){
      if(device)interrupt();else clear();
      device=id;
    }
    if(!pad)return;
    const down=pad.buttons.map(b=>b.pressed||b.value>.45);
    if(!armed){
      armed=!down.some(Boolean)&&pad.axes.every(a=>Math.abs(a)<.23);
      return;
    }
    const map=phase()==='playing'?bridge:menu;
    const edge=i=>down[i]&&!last[i];
    const index=edge(9)?9:map.findIndex((a,i)=>a&&edge(i));
    last=down;
    if(index!==-1)act(map[index]);
  }
  return {poll,clear};
}
