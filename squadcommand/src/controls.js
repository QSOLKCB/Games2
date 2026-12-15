// SPDX-License-Identifier: Apache-2.0
import {COLS, ROWS} from './charts.js';
import {CHARTS, FORMATIONS, cell} from './routes.js';
import {H, W, TILE, RATIO} from './terrain.js';

export const keyActions = {
  KeyQ: 'all', KeyF: 'form', KeyB: 'boost', KeyC: 'patch', KeyX: 'stop', KeyT: 'tow',
  KeyP: 'pause', Escape: 'pause', KeyR: 'restart', KeyV: 'rate', KeyM: 'move',
  Digit1: 'crew0', Digit2: 'crew1', Digit3: 'crew2', Digit4: 'crew3',
  Space: 'use', Enter: 'use',
};

const directions = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
};
const clamp = (x, n) => Math.max(0, Math.min(x, n - 1));
const padKeys = ['use', 'all', 'boost', 'patch', 'prev', 'next', 'form', 'move',
  'stop', 'pause', 'tow', 'rate', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

export function createControls(canvas, {game, issue, lifecycle, modal, multi, hint}) {
  const device = {cursor: null, drag: null, hover: null};
  const keys = new Set();
  let pad = new Set(), neutral = true, connected = false, repeat = 0;

  function cancelDrag() {
    const old = device.drag;
    device.drag = null;
    if (old && canvas.hasPointerCapture(old.id)) canvas.releasePointerCapture(old.id);
  }

  function cancel() {
    keys.clear();
    pad.clear();
    neutral = true;
    repeat = 0;
    device.cursor = null;
    device.hover = null;
    cancelDrag();
  }

  function select(mask, add = false) {
    const next = add ? game().mask ^ mask : mask;
    if (next) issue({kind: 'select', mask: next});
  }

  function use(point, force = false, add = false) {
    const s = game();
    const x = clamp(Math.floor(point.x / TILE), COLS), y = clamp(Math.floor(point.y / TILE), ROWS);
    if (!force) {
      const distance = p => (p.x * RATIO - point.x) ** 2 + (p.y * RATIO - point.y) ** 2;
      function pick(group, radius) {
        return group.filter(b => distance(b) <= radius ** 2).sort((a, b) => distance(a) - distance(b))[0];
      }
      const foe = pick(s.rogues, 24);
      const rescuer = pick(s.bots, 22);
      if (foe && (!rescuer || distance(foe) <= distance(rescuer))) return issue({kind: 'focus', id: foe.id});
      if (s.ferry && distance(s.ferry) < 26 ** 2) return issue({kind: 'tow'});
      if (rescuer) return select(1 << rescuer.id, add || multi());
      // The floating pennant is a second target for a small objective.
      const post = s.posts.find((p, i) => {
        if (!i && s.ferry) return false;
        const py = p.y * RATIO;
        return Math.abs(p.x * RATIO - point.x) <= 35 && Math.abs(py + (py < 64 ? 48 : -48) - point.y) < 14;
      });
      if (post) {
        const [col, row] = cell(post);
        return issue({kind: 'move', x: col, y: row});
      }
    }
    return issue({kind: 'move', x, y});
  }

  function action(name, shift = false) {
    if (modal()) return;
    const s = game();
    if (['pause', 'restart', 'rate'].includes(name)) return lifecycle(name);
    if (s.phase !== 'playing') {
      if (name === 'use') lifecycle('start');
      return;
    }
    if (name.startsWith('crew')) return select(1 << Number(name.slice(4)), shift || multi());
    if (name === 'next' || name === 'prev') {
      const n = s.mask === 15 ? (name === 'next' ? 0 : 3) :
        (Math.floor(Math.log2(s.mask)) + (name === 'next' ? 1 : 3)) % 4;
      return select(1 << n);
    }
    if (name === 'all') return select(15);
    if (name === 'form') return issue({kind: 'form', slot: (s.formation + 1) % FORMATIONS.length});
    if (name === 'use' || name === 'move') {
      const p = cursor();
      return use({x: (p.x + 0.5) * TILE, y: (p.y + 0.5) * TILE}, name === 'move', shift);
    }
    if (name === 'tow' && !s.ferry) return;
    issue({kind: name});
  }

  function cursor() {
    if (!device.cursor) {
      const [x, y] = cell(CHARTS[game().stage].marks.S);
      device.cursor = {x, y};
    }
    return device.cursor;
  }

  function nudge(key) {
    const [dx, dy] = directions[key], p = cursor();
    device.hover = null;
    p.x = clamp(p.x + dx, COLS);
    p.y = clamp(p.y + dy, ROWS);
  }

  function point(e) {
    const r = canvas.getBoundingClientRect();
    return {x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height};
  }

  // Pointer capture owns drags on the chart. Explicitly consume the touch
  // gesture here so a fast sweep cannot suppress the next native button tap.
  canvas.addEventListener('touchstart', e => {
    if (game().phase === 'playing' && e.cancelable) e.preventDefault();
  }, {passive: false});
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (game().phase !== 'playing' || modal() || ![0, 2].includes(e.button)) return;
    if (device.drag || e.isPrimary === false) return cancelDrag();
    canvas.focus({preventScroll: true});
    e.preventDefault();
    device.cursor = null;
    const from = point(e);
    device.drag = {id: e.pointerId, lens: e.pointerType === 'touch', from, to: from, force: e.button === 2, area: false, add: e.shiftKey || multi()};
    canvas.setPointerCapture(e.pointerId);
  });

  function track(e) {
    if (e.pointerType === 'mouse') device.hover = point(e);
    const drag = device.drag;
    if (drag?.id !== e.pointerId) return;
    drag.to = point(e);
    if (!drag.force && !drag.lens && Math.hypot(drag.to.x - drag.from.x, drag.to.y - drag.from.y) > 20) drag.area = true;
    return drag;
  }
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerleave', () => { device.hover = null; });
  canvas.addEventListener('pointerup', e => {
    const drag = track(e);
    if (!drag) return;
    cancelDrag();
    if (game().phase !== 'playing') return;
    const {from, to} = drag;
    if (to.x < 0 || to.x >= W || to.y < 0 || to.y >= H) return;
    if (!drag.area) return use(to, drag.force, drag.add);
    let mask = 0;
    for (const b of game().bots) {
      const x = b.x * RATIO, y = b.y * RATIO;
      if ((x - from.x) * (x - to.x) <= 0 && (y - from.y) * (y - to.y) <= 0) mask |= 1 << b.id;
    }
    if (mask) select(mask, drag.add);
    else hint('Drag around a crew member to select them.');
  });
  for (const type of ['lostpointercapture', 'pointercancel']) canvas.addEventListener(type, e => {
    if (device.drag?.id === e.pointerId) cancelDrag();
  });

  window.addEventListener('keydown', e => {
    if (modal() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target instanceof HTMLSelectElement && game().phase !== 'playing') return;
    if (['Enter', 'Space'].includes(e.code) && e.target.closest?.('button,a')) return;
    if (!Object.hasOwn(keyActions, e.code) && !Object.hasOwn(directions, e.code)) return;
    e.preventDefault();
    if (e.repeat || keys.has(e.code)) return;
    keys.add(e.code);
    if (directions[e.code]) {
      if (game().phase === 'playing') nudge(e.code);
      repeat = 0.32;
    } else action(keyActions[e.code], e.shiftKey);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));

  function lost() {
    connected = false;
    cancel();
    if (game().phase === 'playing') lifecycle('pause');
  }
  window.addEventListener('gamepaddisconnected', lost);
  function poll(dt) {
    if (document.hidden || modal()) return;
    let current;
    try { current = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected); }
    catch { /* Keyboard and pointer remain available. */ }
    if (!current && connected) return lost();
    const held = new Set();
    if (current) {
      connected = true;
      padKeys.forEach((key, i) => { if (current.buttons[i]?.pressed) held.add(key); });
      const [x, y] = current.axes;
      if (Math.abs(x) > 0.55) held.add(x > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (Math.abs(y) > 0.55) held.add(y > 0 ? 'ArrowDown' : 'ArrowUp');
    }
    if (!held.size) neutral = false;
    if (!neutral) {
      for (const key of held) if (!pad.has(key)) {
        if (directions[key]) {
          if (game().phase === 'playing') nudge(key);
          repeat = 0.32;
        } else action(key);
        if (neutral) break;
      }
      if (!neutral) pad = held;
    }
    if (game().phase !== 'playing') return;
    repeat -= dt;
    if (repeat <= 0) {
      for (const key of new Set([...keys, ...pad])) if (directions[key]) nudge(key);
      repeat = 0.115;
    }
  }
  return {device, action, cancel, poll};
}
