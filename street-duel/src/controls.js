// SPDX-License-Identifier: Apache-2.0
import {KEY} from './duel.js';

const layouts = [
  ['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','KeyR','KeyT'],
  ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','KeyU','KeyI'],
];
export const actions=['left','right','up','down','palm','kick','cast','counter','burst'];
const padButtons=[14,15,12,13,0,2,3,1,5];

export function padMask(pad) {
  if (!pad || !pad.connected || pad.mapping!=='standard') return null;
  const axis=pad.axes?.[0] ?? 0, vertical=pad.axes?.[1] ?? 0;
  if (![axis,vertical].every(a=>Number.isFinite(a)&&Math.abs(a)<=1)) return null;
  let mask=axis<-.42 ? KEY.left : axis>.42 ? KEY.right : 0;
  mask|=vertical<-.48 ? KEY.up : vertical>.48 ? KEY.down : 0;
  padButtons.forEach((number,i)=>{
    if (pad.buttons?.[number]?.pressed) mask|=KEY[actions[i]];
  });
  return mask;
}

// Device sources are separate, even on the same button. An up before the next
// fixed tick retains a one-tick tap. Cancellation discards the pending edge too.
export class Buttons {
  held=new Map();
  taps=new Map();
  press(source, side, mask) {
    this.held.set(source,{side,mask});
    this.taps.set(source,{side,mask});
  }
  release(source) { this.held.delete(source); }
  cancel(source) { this.release(source);this.taps.delete(source); }
  clear() { this.held.clear();this.taps.clear(); }
  read() {
    const out=[0,0];
    for (const {side,mask} of this.held.values()) out[side]|=mask;
    for (const {side,mask} of this.taps.values()) out[side]|=mask;
    this.taps.clear();
    return out;
  }
}

export function controls({state, menu, next, padSeat, connected}) {
  const buttons=new Buttons(), pads=[null,null];
  const touch=[...document.querySelectorAll('[data-control]')];
  const active=()=>state().phase==='playing';
  const seat=bank=>state().mode==='versus'?bank:0;
  function clear() {
    buttons.clear();
    for (const p of pads) if (p) p.ready=false;
    for (const button of touch) button.classList.remove('held');
  }
  window.addEventListener('keydown',e=>{
    if (e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('dialog')) return;
    if (e.code==='Enter' && !active() && !e.target.closest?.('select,button,a,input')) {
      if (!e.repeat) menu();
      return;
    }
    if (e.code==='KeyP'||e.code==='Escape') {
      if (!e.repeat && ['playing','paused'].includes(state().phase)) {e.preventDefault();menu();}
      return;
    }
    if (!active()||e.target.closest?.('select, input')) return;
    for (const [bank,codes] of layouts.entries()) {
      const index=codes.indexOf(e.code);
      if (index<0) continue;
      e.preventDefault();
      if (!e.repeat) buttons.press(e.code,seat(bank),KEY[actions[index]]);
    }
  });
  window.addEventListener('keyup',e=>buttons.release(e.code));
  for(const button of touch) {
    const side=Number(button.dataset.side), mask=KEY[button.dataset.control];
    const press=id=>buttons.press(id,side,mask);
    button.addEventListener('pointerdown',e=>{
      if (e.button!==0 || !active() || (side && state().mode!=='versus')) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press(e.pointerId);
    });
    button.addEventListener('pointerup',e=>buttons.release(e.pointerId));
    button.addEventListener('pointercancel',e=>buttons.cancel(e.pointerId));
    button.addEventListener('lostpointercapture',e=>{
      if (buttons.held.has(e.pointerId)) buttons.cancel(e.pointerId);
    });
    // Assistive activation only. Older touch-generated clicks can also report
    // detail 0 after pointerup, so require a genuinely keyboard-like click.
    button.addEventListener('click',e=>{
      if (active() && !e.detail && !e.pointerType && !e.sourceCapabilities?.firesTouchEvents) {
        press(button);buttons.release(button);
      }
    });
  }

  let count=-1;
  function poll() {
    let list=[];
    try { list=Array.from(navigator.getGamepads?.() ?? []); } catch { /* optional device API */ }
    const standard=list.filter(p=>padMask(p)!==null).slice(0,2);
    if (count!==standard.length) {count=standard.length;connected(count);}
    for(let i=0;i<2;i++) {
      const pad=standard[i], slot='pad'+i;
      const id=pad ? pad.index+'-'+pad.id : null;
      const side=state().mode==='versus' && count===1 ? padSeat() : i;
      if (id!==(pads[i]?.id ?? null) || (pads[i] && pads[i].side!==side)) {
        if (pads[i] && active() && (i===0 || state().mode==='versus')) menu();
        buttons.cancel(slot);
        pads[i]=pad ? {id, side, ready:false, start:false, last:0} : null;
      }
      if (!pad || (i && state().mode!=='versus')) continue;
      const p=pads[i], keys=padMask(pad), start=!!pad.buttons?.[9]?.pressed;
      if (!p.ready) {
        if (!keys && !start) {p.ready=true;p.start=false;p.last=0;}
        continue;
      }
      if (start && !p.start) {
        p.start=true;
        menu();
        continue;
      }
      p.start=start;
      if (keys===p.last) continue;
      if (active()) {
        if (keys) buttons.press(slot,side,keys);
        else buttons.release(slot);
      } else if (state().phase==='ready' && !p.last && (keys&(KEY.left|KEY.right))) {
        next(side,keys&KEY.right?1:-1);
      }
      p.last=keys;
    }
  }
  window.addEventListener('gamepaddisconnected',e=>{
    const index=pads.findIndex(p=>p && p.id===e.gamepad.index+'-'+e.gamepad.id);
    if (index<0) return;
    if (active() && (!index || state().mode==='versus')) menu();
    buttons.cancel('pad'+index);
    pads[index]=null;
  });
  return {
    clear, poll,
    sample() {
      const keys=buttons.read();
      for (const b of touch) {
        const held=!!(keys[Number(b.dataset.side)] & KEY[b.dataset.control]);
        b.classList.toggle('held',held);
      }
      return keys;
    },
  };
}
