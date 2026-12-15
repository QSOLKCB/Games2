// SPDX-License-Identifier: Apache-2.0
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','KeyX']);
const deadZone=n=>Number.isFinite(n) && Math.abs(n)>.18 ? clamp(n,-1,1) : 0;

export function createControls({field,barrier,guide,state,launch,pause,restart}) {
  const down=new Set();
  let pilot=null, guard=null, point=null, pad=null, previous=[], blocked=false;
  let tap=false, pulse=false;
  const playing=()=>state().phase==='playing';

  function cancel() {
    down.clear();
    pilot=guard=point=null;
    tap=pulse=false;
    blocked=true;
  }

  window.addEventListener('keydown',ev=>{
    if (guide.open || ev.altKey || ev.metaKey || ev.ctrlKey) return;
    const code=ev.code;
    if (ev.target.tagName==='SELECT' && !ev.target.disabled) return;
    if (code==='Enter' && ev.target.closest('button,a')) return;
    if (code==='Space' && ev.target.tagName==='BUTTON' && ev.target.matches(':focus-visible')) return;
    if (code==='KeyP'||code==='Escape'||code==='KeyR'||code==='Enter') {
      if (!ev.repeat) {
        if (code==='KeyR') restart();
        else if (code==='Enter') launch();
        else pause();
      }
    } else if (keys.has(code) && playing()) {
      if (!ev.repeat) {
        down.add(code);
        if (code==='Space') tap=true;
        if (code==='KeyX') pulse=true;
      }
    } else return;
    ev.preventDefault();
  });
  window.addEventListener('keyup',ev=>down.delete(ev.code));

  function aim(ev) {
    const box=field.getBoundingClientRect();
    point={x:Math.round((ev.clientX-box.left)*960/box.width),y:Math.round((ev.clientY-box.top)*540/box.height)};
  }
  function press(ev) {
    if (!playing()) return;
    if (ev.button===2) { pulse=true; return; }
    if (ev.button!==0 || pilot!==null) return;
    pilot=ev.pointerId;
    field.setPointerCapture(pilot);
    field.focus({preventScroll:true});
    aim(ev);
    tap=true;
  }
  field.addEventListener('pointerdown',press);
  field.addEventListener('pointermove',ev=>{
    if (!playing()) return;
    // With another mouse button held, a press or release arrives as
    // pointermove. Only a fresh transition may rearm a cancelled trigger.
    if (ev.pointerType==='mouse') {
      if ((ev.button===2 && (ev.buttons&2)) || (ev.button===0 && (ev.buttons&1))) press(ev);
      if (ev.pointerId===pilot && !(ev.buttons&1)) pilot=null;
    }
    if (ev.pointerId===pilot || (pilot===null && ev.pointerType==='mouse')) aim(ev);
  });
  field.addEventListener('contextmenu',ev=>ev.preventDefault());
  barrier.addEventListener('pointerdown',ev=>{
    if (!playing()||guard!==null) return;
    ev.preventDefault();
    guard=ev.pointerId;
    barrier.setPointerCapture(guard);
    pulse=true;
  });
  barrier.addEventListener('click',ev=>{if (!ev.detail && playing()) pulse=true;});
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    window.addEventListener(type,ev=>{
      if (pilot===ev.pointerId) {
        pilot=null;
        if (type!=='pointerup') { tap=false; point=null; }
      }
      if (guard===ev.pointerId) {
        guard=null;
        if (type!=='pointerup') pulse=false;
      }
    });
  }

  // Poll even on menus. On a transition no held control can carry over
  // until a neutral sample, including a trigger held during disconnect.
  function poll() {
    let gamepad;
    try { gamepad=Array.from(navigator.getGamepads?.()??[]).find(g=>g?.connected&&g.mapping==='standard'); }
    catch { /* Keyboard and pointer remain available. */ }
    if (!gamepad) {
      // Disconnection is an interruption even on a paused/ready screen.
      // Only a neutral sample from a connected pad may rearm its controls.
      blocked=true;
      if (pad && playing()) pause();
      previous=[];
      pad=null;
      return;
    }
    const buttons=gamepad.buttons.map(b=>b.pressed || b.value>.45);
    const x=deadZone(gamepad.axes[0])||deadZone(gamepad.axes[2])||Number(buttons[15]||0)-Number(buttons[14]||0);
    const y=deadZone(gamepad.axes[1])||deadZone(gamepad.axes[3])||Number(buttons[13]||0)-Number(buttons[12]||0);
    pad={x,y,fire:!!(buttons[0]||buttons[7]),guard:!!(buttons[1]||buttons[6])};
    const pressed=i=>buttons[i]&&!previous[i];
    if (!x&&!y&&!buttons.some(Boolean)) blocked=false;
    if (!blocked && !guide.open && document.hasFocus() && !document.hidden) {
      if (pressed(9)) playing() ? pause() : launch();
      else if (pressed(3)) restart();
      else if (!playing() && pressed(0)) launch();
      else {
        if (pressed(0)||pressed(7)) tap=true;
        if (pressed(1)||pressed(6)) pulse=true;
      }
    } else blocked=true;
    previous=buttons;
  }
  function sample() {
    const ok=pad&&!blocked;
    const key=(a,b)=>Number(down.has(a)||down.has(b));
    const x=key('ArrowRight','KeyD')-key('ArrowLeft','KeyA') || (ok ? pad.x : 0);
    const y=key('ArrowDown','KeyS')-key('ArrowUp','KeyW') || (ok ? pad.y : 0);
    const pos=point??state().aim;
    const command={
      x:pos.x+Math.round(x*15), y:pos.y+Math.round(y*15),
      fire:!!(tap||pilot!==null||down.has('Space')||(ok&&pad.fire)),
      guard:!!(pulse||guard!==null||down.has('KeyX')||(ok&&pad.guard))
    };
    point=null;
    tap=pulse=false;
    return command;
  }
  return {poll,sample,cancel};
}
