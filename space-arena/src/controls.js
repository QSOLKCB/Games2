// SPDX-License-Identifier: Apache-2.0
const keys = {
  KeyA: {x: -1}, ArrowLeft: {x: -1}, KeyD: {x: 1}, ArrowRight: {x: 1},
  KeyW: {y: -1}, ArrowUp: {y: -1}, KeyS: {y: 1}, ArrowDown: {y: 1},
  Space: {fire: true}, KeyC: {brake: true},
  KeyX: {guard: true}, ShiftLeft: {guard: true}, ShiftRight: {guard: true},
};
const bounded = (n, max) => Math.max(0, Math.min(max, Math.round(n)));
const axis = n => Math.abs(n) > 0.4 ? Math.sign(n) : 0;

// Clip the ray instead of its individual coordinates, so right-stick aim
// still points in the intended direction next to the rim.
function aimFromStick(player, [dx, dy]) {
  const x = player.x / 16, y = player.y / 16;
  const t = Math.min(dx ? ((dx > 0 ? 960 : 0) - x) / dx : Infinity,
    dy ? ((dy > 0 ? 540 : 0) - y) / dy : Infinity);
  return {x: bounded(x + dx * t, 960), y: bounded(y + dy * t, 540)};
}

export function createControls({canvas, start, pause, restart, phase}) {
  const stick = document.querySelector('#stick'), knob = document.querySelector('#knob');
  const blocked = () => document.hidden || document.querySelector('dialog[open]');
  const active = () => phase() === 'playing' && !blocked();
  const held = new Map(), taps = new Map(), pointers = new Map();
  let padID = null, ready = false;

  // Retain a press shorter than one tick. A cancelled gesture loses its
  // pending edge, but leaves other sources for the same action intact.
  function press(source, input) {
    held.set(source, input);
    taps.set(source, input);
  }
  function release(el, cancel) {
    const id = pointers.get(el);
    if (id === undefined) return;
    pointers.delete(el);
    held.delete(el);
    if (cancel) taps.delete(el);
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
    delete el.dataset.held;
    if (el === stick) knob.style.transform = '';
  }
  function clear() {
    for (const el of pointers.keys()) release(el, true);
    held.clear();
    taps.clear();
    ready = false;
  }

  window.addEventListener('keydown', e => {
    if (blocked() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('select, input, textarea')) return;
    if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest?.('button, a')) return;
    const action = {KeyP: pause, Escape: pause, KeyR: restart, Enter: start}[e.code];
    if (!action && (!active() || !Object.hasOwn(keys, e.code))) return;
    e.preventDefault();
    if (e.repeat || held.has(e.code)) return;
    if (action) action();
    else press(e.code, keys[e.code]);
  });
  window.addEventListener('keyup', e => held.delete(e.code));

  function point(e) {
    const box = canvas.getBoundingClientRect();
    return {fire: true, aim: {
      x: bounded((e.clientX - box.left) * 960 / box.width, 960),
      y: bounded((e.clientY - box.top) * 540 / box.height, 540),
    }};
  }
  function steer(e) {
    const box = stick.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2, dy = e.clientY - box.top - box.height / 2;
    const radius = Math.min(box.width, box.height) / 2;
    const length = Math.hypot(dx, dy);
    const scale = Math.min(1, (radius - knob.offsetWidth / 2) / (length || 1));
    knob.style.transform = 'translate(' + dx * scale + 'px,' + dy * scale + 'px)';
    return length < radius * 0.2 ? {} : {x: axis(dx / length), y: axis(dy / length)};
  }
  function bind(el, read) {
    // Consume play gestures here so swiping does not suppress the next
    // native button tap on a touchscreen.
    el.addEventListener('touchstart', e => {
      if (active() && e.cancelable) e.preventDefault();
    }, {passive: false});
    el.addEventListener('pointerdown', e => {
      if (!active() || e.button !== 0 || pointers.has(el)) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      pointers.set(el, e.pointerId);
      el.dataset.held = 'true';
      press(el, read(e));
    });
    el.addEventListener('pointermove', e => {
      if (pointers.get(el) !== e.pointerId) return;
      held.set(el, read(e));
      if (taps.has(el)) taps.set(el, held.get(el));
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(type, e => {
        if (pointers.get(el) === e.pointerId) release(el, type !== 'pointerup');
      });
    }
  }
  bind(canvas, point);
  bind(stick, steer);
  for (const action of ['fire', 'guard', 'brake']) {
    const el = document.querySelector('#' + action);
    const input = {[action]: true};
    bind(el, () => input);
    el.addEventListener('click', e => {
      if (active() && !e.detail && !e.pointerType && !e.sourceCapabilities?.firesTouchEvents)
        taps.set(el, input);
    });
  }

  function poll() {
    if (blocked()) return;
    let pad;
    try {
      pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected && p.mapping === 'standard');
    } catch { /* Optional input API. */ }
    const id = pad ? pad.index + '-' + pad.id : null;
    if (id !== padID) {
      const lost = padID !== null;
      padID = id;
      ready = false;
      if (lost && active()) pause();
    }
    if (!pad) return;
    const down = i => !!pad.buttons[i]?.pressed;
    const [lx, ly, rx, ry] = [0, 1, 2, 3].map(i => Math.abs(pad.axes[i]) <= 1 ? pad.axes[i] : 0);
    const x = axis(lx) || down(15) - down(14), y = axis(ly) || down(13) - down(12);
    const aim = Math.hypot(rx, ry) > 0.4 ? [rx, ry] : null;
    const fire = down(0) || !!aim, brake = down(1), guard = down(2);
    if (!ready) {
      ready = !(x || y || aim || fire || brake || guard || down(9));
      return;
    }
    if (down(9) || (!active() && down(0))) {
      ready = false;
      if (phase() === 'playing' || phase() === 'paused') pause();
      else start();
      return;
    }
    if (!active()) return;
    const prev = held.get('pad');
    if (fire && !prev?.fire) taps.set('pad-fire', {fire, stickAim: aim});
    if (guard && !prev?.guard) taps.set('pad-guard', {guard});
    held.set('pad', {x, y, fire, brake, guard, stickAim: aim});
  }

  function sample(player) {
    let left = false, right = false, up = false, down = false;
    let fire = false, brake = false, guard = false, aim = null;
    for (const input of [...taps.values(), ...held.values()]) {
      left ||= input.x < 0;
      right ||= input.x > 0;
      up ||= input.y < 0;
      down ||= input.y > 0;
      fire ||= !!input.fire;
      brake ||= !!input.brake;
      if (input.aim) aim = input.aim;
      if (input.stickAim) aim = aimFromStick(player, input.stickAim);
    }
    for (const input of taps.values()) guard ||= !!input.guard;
    taps.clear();
    return {x: right - left, y: down - up, fire, brake, guard, aim};
  }
  return {sample, clear, poll};
}
