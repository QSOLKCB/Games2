// SPDX-License-Identifier: Apache-2.0
import {MISSIONS} from './charts.js';
import {CHARTS} from './routes.js';
import {objective, RADII} from './mission.js';
import {DOME, POOL, TYPES, covered} from './drones.js';
import {terrain, INK, TILE, W, H, RATIO as R, box, oval, poly} from './terrain.js';
import {label, rescuer, rogue, chick} from './sprites.js';

const gold = '#ffcc4c', foam = '#acffe5', white = '#fffcdf', hot = '#ff604d';

function ring(c, x, y, radius, color, line = 2, progress = 1) {
  c.strokeStyle = color;
  c.lineWidth = line;
  c.beginPath();
  c.arc(x, y, radius, -Math.PI / 2, (2 * progress - 0.5) * Math.PI);
  c.stroke();
}

function marker(c, x, y, text, color, size = 13) {
  const w = text.length * (size * 0.7) + 20;
  x = Math.max(w / 2 + 3, Math.min(W - w / 2 - 3, x));
  y = Math.max(14, Math.min(H - 14, y));
  box(c, INK, x - w / 2, y - 12, w, 24, 7, color, 2);
  label(c, text, x, y, size, color);
}

function routeLine(c, b) {
  c.beginPath();
  c.moveTo(b.x * R, b.y * R);
  for (const p of b.path) c.lineTo(p.x * R, p.y * R);
  c.strokeStyle = INK + '80';
  c.lineWidth = 5;
  c.stroke();
  c.setLineDash([6, 6]);
  c.strokeStyle = b.color ?? white;
  c.lineWidth = 2.8;
  c.stroke();
  c.setLineDash([]);
  const end = b.path.at(-1);
  if (end) oval(c, b.color ?? white, end.x * R, end.y * R, 5.5, 5.5, INK);
}

function symbol(c, kind, t) {
  if (kind === 'rescue') {
    c.translate(0, Math.sin(t / 8) * 2);
    chick(c);
  } else if (kind === 'scan') {
    oval(c, INK, 0, 6, 17, 9);
    box(c, gold, -7, -11, 14, 18, 3, INK, 3);
    oval(c, '#306989', 0, -8, 13, 10, INK, 3);
    ring(c, 0, -8, 7, foam, 2);
    poly(c, foam, [0,-8,10*Math.cos(t/10),-8+8*Math.sin(t/10),0,-6]);
  } else if (kind === 'hold') {
    oval(c, INK, 0, 7, 19, 10);
    box(c, '#f87446', -12, -12, 24, 22, 6, INK, 3);
    box(c, white, -11, -4, 22, 7, 2);
    box(c, gold, -7, -21, 14, 12, 4, INK, 3);
    oval(c, white, 0, -15, 4);
  } else if (kind === 'link') {
    poly(c, '#785239', [-16,-9,0,-17,16,-9,16,8,0,17,-16,8], INK, 3);
    poly(c, gold, [-16,-9,0,-17,16,-9,16,3,0,11,-16,3], INK, 2);
    poly(c, INK, [2,-13,-7,-3,0,-3,-3,7,8,-6,1,-6]);
  } else if (kind === 'escort') {
    poly(c, '#fe8052', [-20,-4,5,-11,22,-4,11,11,-12,12], INK, 3);
    box(c, white, -10, -15, 19, 15, 4, INK, 3);
    box(c, '#198e9c', -5, -12, 11, 7, 2);
    box(c, gold, -15, -22, 5, 17, 2, INK);
  }
}

function field(c, s, t) {
  const leg = objective(s), chart = CHARTS[s.stage];
  // The landing pad and supply case are always discoverable.
  c.save();
  c.translate(chart.marks.X.x * R, chart.marks.X.y * R);
  oval(c, '#2b8ac8', 0, 0, 24, 21, INK, 3);
  c.setLineDash([7, 4]);
  ring(c, 0, 0, 17, '#b2fbff', 2);
  c.setLineDash([]);
  poly(c, white, [-11,0,0,-12,11,0,5,0,5,10,-5,10,-5,0], INK, 1.5);
  c.restore();
  if (!s.cargo) {
    c.save();
    c.translate(chart.marks.$.x * R, chart.marks.$.y * R);
    oval(c, '#18313760', 0, 10, 20, 8);
    box(c, gold, -15, -12, 30, 26, 4, INK, 3);
    box(c, '#d3892e', -13, -2, 26, 11, 2);
    box(c, '#ffed99', -12, -10, 24, 5, 3);
    box(c, INK, -8, -1, 16, 4, 1);
    box(c, INK, -2, -7, 4, 16, 1);
    c.restore();
  }
  for (const spec of MISSIONS[s.stage].steps.slice(s.leg + 1)) {
    if (spec.kind === 'evac') continue;
    for (const tag of spec.marks) {
      const p = chart.marks[tag];
      oval(c, INK + '93', p.x * R, p.y * R, 11, 11, '#fffbd881');
      label(c, tag, p.x * R, p.y * R, 13, white);
    }
  }
  if (s.ferry) routeLine(c, s.ferry);
  for (const [i, post] of s.posts.entries()) {
    const p = s.ferry && i === 0 ? s.ferry : post;
    const x = p.x * R, y = p.y * R;
    const size = s.ferry && i ? 26 : RADII[leg.kind] * R;
    const color = post.lit ? foam : gold;
    oval(c, color + '32', x, y, size, size);
    c.setLineDash([10, 5]);
    c.lineDashOffset = -t / 3;
    ring(c, x, y, size, INK + '88', 5);
    ring(c, x, y, size, color, 3);
    c.setLineDash([]);
    if (s.progress && leg.ticks) ring(c, x, y, size - 6, '#fffed7', 5, s.progress / leg.ticks);
    c.save();
    c.translate(x, y);
    if (!s.ferry || !i) symbol(c, leg.kind, t);
    else {
      box(c, INK, -7, -14, 3, 27, 1);
      poly(c, gold, [-5,-15,13,-10,-5,-3], INK);
    }
    c.restore();
  }
  for (const ch of s.chicks) {
    c.save();
    c.translate(ch.x * R, ch.y * R);
    if (ch.rider === null) {
      ring(c, 0, 0, 25, hot, 4);
      chick(c);
    }
    c.restore();
  }
  for (const item of s.incoming) {
    const x = item.x * R, y = item.y * R;
    ring(c, x, y, 8 + (item.tick - s.tick) * 0.5, hot, 3);
    label(c, '!', x, y, 23, hot, INK);
  }
}

function hints(c, s, t) {
  const kind = objective(s).kind;
  const title = {scan: 'SURVEY', rescue: 'RESCUE', hold: 'DEFEND', link: 'LINK', escort: 'TOW', evac: 'BOARD'};
  for (const [i, post] of s.posts.entries()) {
    const spot = s.ferry && !i ? s.ferry : post;
    const x = spot.x * R, y = spot.y * R;
    const dy = y < 64 ? 48 : -48;
    let text = title[kind];
    if (s.relay?.active) text = s.relay.hp + '%';
    if (kind === 'link') text += ' ' + post.mark;
    if (kind === 'escort' && i) text = 'DOCK';
    const color = post.lit ? foam : gold;
    marker(c, x, y + dy + 2 * Math.sin(t / 10), text, color);
    const v = Math.sign(dy);
    poly(c, color, [x-7,y+v*36,x+7,y+v*36,x,y+v*27], INK);
  }
  for (const ch of s.chicks) if (ch.rider === null) marker(c, ch.x * R, ch.y * R - 35, 'SOS', gold);
}

function units(c, s, t) {
  const chart = CHARTS[s.stage], sol = s.bots[1];
  if (sol.boost && sol.hp) {
    oval(c, '#3da9ff3a', sol.x * R, sol.y * R, DOME * R);
    ring(c, sol.x * R, sol.y * R, DOME * R, '#c4ffff', 3);
  }
  for (const b of s.bots) if (b.path.length && s.mask & (1 << b.id)) routeLine(c, b);
  for (const e of s.rogues) {
    if (!e.wind) continue;
    const lock = e.type === 'g' ? e.lock : s.bots[e.lock.id];
    c.setLineDash([4, 5]);
    c.strokeStyle = hot;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(e.x * R, e.y * R);
    c.lineTo(lock.x * R, lock.y * R);
    c.stroke();
    c.setLineDash([]);
    if (e.type === 'g') {
      oval(c, '#ff3b334a', lock.x * R, lock.y * R, POOL * R);
      ring(c, lock.x * R, lock.y * R, POOL * R, hot, 4);
      ring(c, lock.x * R, lock.y * R, POOL * R * e.wind / TYPES.g.wind, white, 2);
    }
  }
  for (const b of [...s.rogues, ...s.bots]) {
    c.save();
    c.translate(b.x * R, b.y * R);
    const friend = !b.type;
    oval(c, '#152e4080', 1, 12, 20, 9);
    if (friend && s.mask & (1 << b.id)) {
      ring(c, 0, 2, 23, INK, 5);
      ring(c, 0, 2, 23, b.hp ? '#f7ffe4' : hot, 3);
    }
    if (friend && !b.hp) {
      box(c, INK, -16, -5, 32, 20, 8);
      box(c, b.color, -11, -8, 22, 13, 4, INK, 2.5);
      label(c, '×', 0, 0, 17, INK);
    } else if (friend) {
      if (b.boost) ring(c, 0, -1, 26, b.color, 4);
      rescuer(c, b, t);
      let i = 0;
      for (const ch of s.chicks) if (ch.rider === b.id) {
        c.save();
        c.translate(i++ ? -14 : 15, -13);
        c.scale(0.62, 0.62);
        chick(c);
        c.restore();
      }
    } else {
      if (s.bots.some(bot => bot.target === b.id)) ring(c, 0, 0, 24, hot, 4);
      rogue(c, b, t);
      if (b.wind) ring(c, 0, 0, 21, hot, 3, 1 - b.wind / TYPES[b.type].wind);
    }
    if (b.flash) ring(c, 0, 0, 13 + b.flash, white, 2);
    if (friend || b.hp < b.max) {
      box(c, INK, -15, 17, 30, 6, 2);
      if (b.hp) box(c, friend ? b.hp * 3 < b.max ? hot : foam : hot, -13, 18.5, 26 * b.hp / b.max, 3, 1);
    }
    if (friend) {
      oval(c, b.color, -17, -13, 9.5, 9.5, INK);
      label(c, String(b.id + 1), -17, -13, 13, INK);
      if (b.jam) label(c, 'Z', 17, -17, 15, hot, INK);
      else if (b.hp && covered(chart, b)) poly(c, foam, [11,-20,17,-22,23,-20,22,-13,17,-9,12,-13], INK);
    }
    c.restore();
  }
}

function effects(c, s, reduced) {
  for (const e of s.events) {
    const age = s.tick - e.tick, x = e.x * R, y = e.y * R;
    const color = e.hue || (e.type === 'sting' || e.type === 'down' ? hot : white);
    c.globalAlpha = 1 - age / 20;
    if (e.type === 'pulse' || e.type === 'sting') {
      if (age >= 7) continue;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(e.tx * R, e.ty * R);
      c.lineWidth = 6 - age * 0.5;
      c.strokeStyle = color;
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = white;
      c.stroke();
    } else if (e.type === 'heal') {
      label(c, '+', x, y - 17 - (reduced ? 0 : age), 20, foam, INK);
    } else if (e.type === 'pool') {
      ring(c, x, y, POOL * R, hot, 6);
    } else if (!reduced) {
      ring(c, x, y, 9 + 1.5 * age, color, 3);
      if (e.type === 'pop' || e.type === 'complete') {
        for (let k = 0; k < 7; k++) oval(c, gold, x + Math.cos(k * 2.7) * age * 2, y + Math.sin(k * 2.7) * age * 2, 4);
      }
    }
  }
  c.globalAlpha = 1;
}

function cursor(c, device) {
  const drag = device.drag;
  if (drag?.lens) {
    const {x, y} = drag.to;
    const r = Math.max(55, Math.min(128, W * 44 / c.canvas.clientWidth));
    const cx = x < W / 2 ? W - r - 22 : r + 22, cy = r + 22;
    const scale = c.canvas.width / W;
    c.save();
    oval(c, INK, cx, cy, r, r);
    c.clip();
    c.drawImage(c.canvas, (x - 62) * scale, (y - 62) * scale, 124 * scale, 124 * scale,
      cx - r, cy - r, 2 * r, 2 * r);
    c.restore();
    ring(c, cx, cy, r, INK, 10);
    ring(c, cx, cy, r, gold, 5);
    ring(c, cx, cy, 12, INK, 6);
    ring(c, cx, cy, 12, white, 3);
  } else if (drag?.area) {
    const x = Math.min(drag.from.x, drag.to.x), y = Math.min(drag.from.y, drag.to.y);
    c.fillStyle = '#7efce247';
    c.fillRect(x, y, Math.abs(drag.from.x - drag.to.x), Math.abs(drag.from.y - drag.to.y));
    c.lineWidth = 2;
    c.strokeStyle = white;
    c.strokeRect(x, y, Math.abs(drag.from.x - drag.to.x), Math.abs(drag.from.y - drag.to.y));
  } else if (device.cursor) {
    const {x, y} = device.cursor;
    c.lineWidth = 5;
    c.strokeStyle = INK;
    c.strokeRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    c.lineWidth = 2;
    c.strokeStyle = white;
    c.strokeRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
  }
}

export function createDisplay(canvas) {
  const c = canvas.getContext('2d', {alpha: false});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  c.scale(canvas.width / W, canvas.height / H);
  c.lineJoin = c.lineCap = 'round';
  let chart = null, stage = -1;
  return (s, device) => {
    if (stage !== s.stage) {
      stage = s.stage;
      chart = terrain(stage);
    }
    const t = reduced.matches ? 0 : s.tick;
    c.drawImage(chart, 0, 0, W, H);
    if (!reduced.matches) for (let i = 0; i < 65; ++i) {
      const x = (i * 149 + t * 0.28) % W, y = (i * 89 + 7) % H;
      if (CHARTS[stage].rows[Math.floor(y / TILE)][Math.floor(x / TILE)] !== '~') continue;
      const size = Math.sin(t * 0.05 + i) + 1;
      oval(c, '#d9fff1ad', x, y, 5 * size, size * 0.7);
    }
    field(c, s, t);
    units(c, s, t);
    effects(c, s, reduced.matches);
    hints(c, s, t);
    if (s.phase === 'playing') cursor(c, device);
  };
}
