// SPDX-License-Identifier: Apache-2.0
import {INK, box, oval, poly} from './terrain.js';

const ivory = '#fff7d8', red = '#f65e50', core = '#472535', gold = '#ffe169';

export function label(c, word, x, y, size, fill, edge = '', align = 'center') {
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.font = '900 ' + size + 'px system-ui, sans-serif';
  if (edge) {
    c.lineWidth = 3.5;
    c.strokeStyle = edge;
    c.strokeText(word, x, y);
  }
  c.fillStyle = fill;
  c.fillText(word, x, y);
}

export function rescuer(c, b, tick, portrait = false) {
  const {color, id} = b;
  const stride = b.path.length && !portrait ? Math.sin(tick * 0.7 + id) : 0;
  const sway = Math.abs(stride) * 2;
  const blink = (tick + 41 * id) % 111 > 105;
  c.save();
  c.scale(portrait ? 1 : b.facing, 1);
  const foot = (x, dy) => box(c, '#284758', x - 5, 8 + dy, 10, 9, 4, INK, 2.3);
  foot(-7, stride * 3);
  foot(7, -stride * 3);
  c.translate(0, -sway);
  // Articulated mitts and flippers around the flotation collar.
  box(c, '#2c4558', -11, -2, 22, 16, 6, INK, 3);
  box(c, color, -9, -2, 18, 12, 4);
  box(c, ivory, -2, 0, 7, 9, 2);
  for (const sign of [-1, 1]) {
    const y = 5 - stride * 4 * sign - (sign === 1 && b.wait > b.period - 6 ? 4 : 0);
    oval(c, color, sign * 13, y, 5.7, 7, INK, 2.5);
    oval(c, '#ffffff9c', sign * 13 - 1, y - 2, 2.8, 1.5);
  }
  if (id === 0) {
    // Twin flexible radio fins.
    poly(c, color, [-13,-11,-17,-25,-11,-24,-4,-12], INK, 2.5);
    poly(c, ivory, [2,-14,7,-25,12,-24,10,-12], INK, 2.5);
  } else if (id === 1) {
    box(c, '#36536a', -21, -13, 40, 13, 4, INK, 3);
    box(c, ivory, -12, -20, 23, 12, 4, INK, 2.5);
  } else if (id === 2) {
    poly(c, color, [-10,-5,-24,-13,-17,-13,-21,-21,-6,-15], INK, 2.5);
    poly(c, color, [5,-12,17,-21,15,-9], INK, 2);
  } else {
    poly(c, '#42d997', [0,-14,-7,-19,-10,-25,-3,-24,1,-19,6,-23,12,-22,7,-16], INK, 2);
  }
  const width = id === 1 ? 18 : 16;
  box(c, color, -width, -17, width * 2, 22, id === 1 ? 6 : 10, INK, 2.8);
  box(c, '#ffffff83', -11, -15, 20, 4, 2);
  box(c, '#346378', -11, -11, 26, 14, 7, INK, 1.5);
  box(c, INK, -10, -10, 24, 11, 5);
  for (const x of [-3, 8]) box(c, '#baffec', x, blink ? -4 : -8, 3.6, blink ? 2 : 7, 1.7);
  if (id === 0) poly(c, ivory, [-6,-16,4,-16,0,-11,-4,-11]);
  if (id === 1) box(c, '#d8f4ff', -17, -16, 34, 5, 2);
  if (id === 2) {
    box(c, '#ffe565', -7, -9, 6, 9, 3);
    box(c, '#b11761', -14, 3, 19, 4, 2);
  }
  if (id === 3) {
    box(c, ivory, -6, -19, 12, 10, 3, INK, 1.5);
    box(c, '#f4464a', -4, -15, 8, 2, 0);
    box(c, '#f4464a', -1, -18, 2, 8, 0);
  }
  c.restore();
}

export function portrait(canvas, bot) {
  const c = canvas.getContext('2d');
  c.save();
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.translate(canvas.width / 2, canvas.height * 0.59);
  c.scale(canvas.width / 50, canvas.width / 50);
  c.lineJoin = 'round';
  rescuer(c, bot, 0, true);
  c.restore();
}

export function rogue(c, b, tick) {
  const {type} = b;
  const flap = Math.sin(tick * 0.45 + b.id), wide = type === 'g';
  const steel = b.wind && (tick >> 2) % 2 ? gold : red;
  c.save();
  c.scale(b.facing, 1);
  if (wide) {
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      for (let i = 0; i < 3; i++) {
        const h = 8 + 5 * i;
        poly(c, '#c04748', [9,h-11,19,h-8,22,h,13,h-5,6,h-1], core, 2);
      }
      c.translate(18, -6 - (b.wind ? 5 : flap));
      poly(c, steel, [-6,-3,-1,-13,1,-5,7,-12,8,-2,3,5,-3,4], core, 2.5);
      c.restore();
    }
    box(c, '#a03647', -16, -10, 32, 24, 8, core, 2.8);
    box(c, steel, -14, -13, 28, 19, 6, core, 2.5);
    box(c, gold, -7, -11, 12, 4, 2);
  } else if (type === 'o') {
    oval(c, core, 0, 9, 19, 10);
    oval(c, red, 0, 6, 16, 8, core, 2.5);
    box(c, '#9b3b4b', -9, -5, 18, 14, 2, core, 2);
    c.save();
    c.translate(0, -7);
    c.rotate(tick / 60);
    for (let i = 0; i < 4; i++) {
      poly(c, steel, [-8,-7,0,-18,6,-16,9,-4], core, 2.4);
      c.rotate(Math.PI / 2);
    }
    c.restore();
    oval(c, core, 0, -6, 12);
  } else if (type === 'j') {
    c.translate(0, flap * 2 - 2);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.rotate(flap * 0.22);
      poly(c, '#be4c99', [1,-5,21,-15,17,-3,12,1,16,12,6,8], core, 2.5);
      oval(c, '#ffe27c', 14, -5, 3);
      c.restore();
    }
    oval(c, '#d971bc', 0, 0, 10, 14, core, 2.7);
  } else if (type === 'm') {
    c.translate(0, flap * 1.6);
    poly(c, steel, [-20,-14,0,-6,20,-14,15,6,0,15,-15,6], core, 2.7);
    poly(c, '#923b57', [-16,-6,0,2,16,-6,0,13]);
    poly(c, gold, [-8,-7,0,-14,8,-7,0,4], core, 2);
  } else {
    const stride = b.path.length ? flap * 2.5 : 0;
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      poly(c, '#ce4850', [7,-6,15,-8,18,-3,11,3,17,9+sign*stride,9,11,5,6], core, 2.4);
      c.restore();
    }
    oval(c, steel, 0, 0, 12, 13, core, 2.5);
    poly(c, gold, [-6,-8,0,-15,5,-7,0,-4]);
  }
  box(c, core, -10, type === 'o' ? -10 : -5, 21, 11, 5);
  const y = type === 'o' ? -4 : 0;
  if (type === 'j' || type === 'o') {
    oval(c, '#ffdf87', 0, y, 6, 6, core, 2);
    oval(c, '#ff5233', 1, y, 3.5);
  } else {
    poly(c, gold, [-7,y-3,-1,y,-2,y+3,-7,y+2]);
    poly(c, gold, [8,y-3,8,y+2,3,y+3,2,y]);
  }
  c.restore();
}

export function chick(c) {
  oval(c, '#fc9b31', 0, 5, 13, 8, INK, 2.5);
  oval(c, '#ffde4d', 0, -3, 11, 11, INK, 2.5);
  poly(c, '#ffcc35', [-5,-13,-7,-19,1,-15,6,-17,4,-12], INK);
  oval(c, INK, -5, -4, 1.9, 3);
  oval(c, INK, 5, -4, 1.9, 3);
  poly(c, '#f17828', [-4,1,0,-1,5,1,0,5], INK, 1.4);
  oval(c, '#ffea87', -10, 6, 5, 3, INK, 1.5);
}
