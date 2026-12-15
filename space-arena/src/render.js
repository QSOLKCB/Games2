// SPDX-License-Identifier: Apache-2.0
import {scenery} from './art.js';

// Mirrored across the last row. Sprites point east, aligned to the aim vector.
const ships = {
  pilot: [
    '  ###',
    '  #ww##',
    '  #bwww##',
    '   #bcwww##',
    '  ##bbccwwww##',
    ' ##wwbkkbcwwwww##',
    '#gccccwwwwwwwwwww##',
    '#wgbbbbc#kgwwbcccwww##',
    ' ###kcww#gggk#wwwwwwww#',
    '   #gbgc#kkkg#cggccwww#'
  ],
  dart: [
    ' ##',
    ' #w##',
    '  #rw##',
    '  #mrrw###',
    '   #bmmrrr###',
    '  #kkbrrrwwrr##',
    ' #orrm#yowwwrrw##',
    ' #bmmk#yoyyyorrww#'
  ],
  sentry: [
    '      ####',
    '    ##wrro##',
    '  ##wrmmbrro##',
    ' #wrrbk##bmrro#',
    '#wmbk##  #bkrm#',
    '#rkk# ###bk###',
    ' #b#m#www###',
    '  #mr#woyyo#',
    '  #kr#oywwy#'
  ],
  brute: [
    '   ############',
    '  #wwwooooorrro##',
    ' #wrrrmmmbkmmrroo#',
    '#obrkkk#####kkmmo#',
    '#mb#wrwwwrrrm####',
    ' ###bmmrrrmmm#',
    '#orrbkk###kkmr##',
    '#mrrmk#yoyo#mrro#',
    ' #bbmk#wyyy#rrrw#',
    ' #rrmk#ywwy#mrro#'
  ],
  ace: [
    '     ##',
    '     #w##',
    '      #ow###',
    '   ####rrwwr###',
    '   #wrrrmmrrrww##',
    '    #mkk###kmmrro###',
    '  ####k#   ##kmmrrrw##',
    ' #ommrwr##   ##kmmrrrwo#',
    '  ##bmmrww###  ##kmmr##',
    ' #wr##bbmmrwo##  ###',
    '#rmmrr##koorrrm##',
    '#okkmb#yywwy#mmrr##',
    ' #bbmk#wwyyyw#krrro##',
    ' #rbmk#yywwyy#kmmrrwo#'
  ],
};

function sprite(shape, flash) {
  const swatch = {
    '#': '#06091f', w: '#f7ffff', c: '#6feaff', b: '#3756a4', k: '#0a244f',
    g: '#0dffc9', m: '#a01f5e', r: '#ff476b', y: '#ffdf77', o: '#ff8355',
  };
  const tile = document.createElement('canvas');
  tile.width = Math.max(...shape.map(row => row.length));
  tile.height = shape.length * 2 - 1;
  const paint = tile.getContext('2d');
  shape.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      if (key === ' ') continue;
      paint.fillStyle = flash && key !== '#' ? '#fffde5' : swatch[key];
      paint.fillRect(x, y, 1, 1);
      paint.fillRect(x, tile.height - 1 - y, 1, 1);
    }
  });
  return tile;
}

const tau = 2 * Math.PI;
const px = value => Math.round(value / 16);
const gold = '#ffda60', aqua = '#5efff2', hot = '#ff4566';
function circle(c, x, y, r, ink, width = 0, start = 0, length = tau) {
  c.beginPath();
  c.arc(x, y, r, start, start + length);
  if (width) {
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = ink;
    c.fill();
  }
}

function tag(c, text, x, y, ink) {
  const w = 12 + text.length * 9;
  x = Math.max(w / 2, Math.min(x, 960 - w / 2));
  c.fillStyle = '#070e28';
  c.fillRect(x - w / 2, y - 10, w, 20);
  c.fillStyle = ink;
  c.font = 'bold 14px monospace';
  c.textAlign = 'center';
  c.fillText(text, x, y + 5);
}

function beacon(c, ring, number, charge, active, done, time) {
  const {x, y, r} = ring;
  if (!active) {
    circle(c, x, y, r, done ? '#76ffe5a0' : '#ffda6066', 2);
    tag(c, done ? 'OK' : String(number), x, y, done ? aqua : '#ffc56e');
    return;
  }
  circle(c, x, y, r, '#ffbd161f');
  circle(c, x, y, r, '#402544', 8);
  circle(c, x, y, r, gold, 3);
  if (charge > 0) circle(c, x, y, r, aqua, 7, -tau / 4, Math.min(charge / 60, 1) * tau);
  for (let i = 0; i < 4; i++) circle(c, x, y, r + 7, gold, 3, i * tau / 4 + time / 28, .73);
  tag(c, 'RELAY ' + number, x, y < r + 26 ? y + r + 14 : y - r - 14, gold);
}

function cargo(c, item, time, offset) {
  const x = px(item.x), y = px(item.y), r = item.r;
  const cell = item.kind === 'cell', tint = cell ? '#69ffab' : gold;
  const pulse = Math.cos(time * .25);
  c.save();
  c.translate(x + offset, y);
  circle(c, 0, 0, r + 10 + pulse * 3, tint + '26');
  circle(c, 0, 0, r + 4 + pulse, tint + '6e', 1.5);
  if (item.life < 45 && time % 8 < 4) c.globalAlpha = .62;
  if (cell) {
    c.fillStyle = '#122b36';
    c.fillRect(-r, -r, r * 2, r * 2);
    c.fillStyle = tint;
    c.fillRect(-r + 1, -3, r * 2 - 2, 6);
    c.fillRect(-3, -r + 1, 6, r * 2 - 2);
  } else {
    c.rotate(tau / 8);
    c.fillStyle = '#6e3839';
    c.fillRect(-r * .75, -r * .75, r * 1.5, r * 1.5);
    c.fillStyle = gold;
    c.fillRect(-r * .65, -r * .65, r * 1.3, r * 1.3);
    c.fillStyle = '#fffbd6';
    c.fillRect(-r * .65, -r * .65, r * .85, r * .85);
    c.fillStyle = '#ff9429';
    c.fillRect(0, 0, r * .65, r * .65);
  }
  c.restore();
}

function bolt(c, shot) {
  const x = px(shot.x), y = px(shot.y);
  const color = shot.hostile ? hot : shot.reflected ? '#7cff96' : aqua;
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(shot.vy, shot.vx));
  c.fillStyle = color + '65';
  c.fillRect(-20, -2, 20, 4);
  c.fillStyle = color;
  c.fillRect(-11, -2, 11, 4);
  const r = Math.max(shot.r, 4);
  circle(c, 0, 0, r + 4, color + '46');
  circle(c, 0, 0, r + 1, color);
  circle(c, 0, 0, r - 2, '#fffeda');
  c.restore();
}

function ship(c, unit, tiles, time, player) {
  const x = px(unit.x), y = px(unit.y), r = unit.r;
  const tile = tiles[unit.flash && (!player || unit.flash >= 6) ? 1 : 0];
  c.save();
  c.translate(x, y);
  if (player) {
    if (unit.shield > 0 || unit.guard) {
      const arc = unit.guard ? tau : unit.shield / 100 * tau;
      const radius = unit.guard ? r + 11 : r + 8;
      circle(c, 0, 0, radius, unit.guard ? '#48ffb54a' : '#4be9fd16');
      circle(c, 0, 0, radius, '#0a1838', 4);
      circle(c, 0, 0, radius, unit.guard ? '#92ffae' : '#6df8ff', unit.guard ? 5 : 2, -tau / 4, arc);
      if (unit.guard) {
        for (let i = 0; i < 6; i++) circle(c, 0, 0, radius + 5, '#5affc8', 3, i * tau / 6 + time / 9, .76);
      }
    }
    // Thruster plume follows velocity rather than the independently aimed nose.
    if (unit.thrust && (unit.vx || unit.vy)) {
      c.save();
      c.rotate(Math.atan2(unit.vy, unit.vx));
      for (const side of [-1, 1]) {
        const length = 20 + (time * (side + 6)) % 13;
        const y = 6 * side;
        c.fillStyle = '#2a74ff96';
        c.fillRect(-length - 8, y - 4, length, 8);
        c.fillRect(-length - 19, y - 2, 11, 4);
        c.fillStyle = '#4ffafe';
        c.fillRect(-length, y - 2, length - 8, 4);
        c.fillStyle = '#ebffff';
        c.fillRect(-length + 6, y - 1, length - 14, 2);
      }
      c.restore();
    }
  }
  c.rotate(unit.angle);
  if (player) {
    c.fillStyle = '#c1ffff';
    c.beginPath();
    c.moveTo(r + 21, 0);
    c.lineTo(r + 12, -5);
    c.lineTo(r + 12, 5);
    c.fill();
  } else if (unit.windup) {
    const warn = r + 4 + Math.sin(time * .65) * 2;
    circle(c, 0, 0, warn, '#ff8058', 2);
    const spread = unit.kind === 'ace' ? (unit.hp * 2 < unit.maxHp ? 2 : 1) : unit.kind === 'brute' ? 1 : 0;
    for (let i = -spread; i <= spread; i++) {
      c.save();
      c.rotate(Math.atan(i * .24));
      c.fillStyle = '#ff8058';
      c.fillRect(r + 2, -2, 24, 4);
      c.fillRect(r + 30, -2, 9, 4);
      c.fillStyle = '#ff80588f';
      c.fillRect(r + 44, -1, 12, 2);
      c.restore();
    }
    circle(c, r + 2, 0, 6, '#fff6cb');
  }
  const width = Math.round(r * (player ? 2.76 : 2.48));
  const height = Math.round(width * tile.height / tile.width);
  c.drawImage(tile, -width / 2, -height / 2, width, height);
  c.restore();
  if (!player && (unit.hp < unit.maxHp || unit.kind === 'ace')) {
    const w = r * 2, top = y < r + 13 ? y + r + 5 : y - r - 11;
    c.fillStyle = '#130b29';
    c.fillRect(x - r - 1, top, w + 2, 5);
    c.fillStyle = hot;
    c.fillRect(x - r, top + 1, Math.ceil(w * unit.hp / unit.maxHp), 3);
  }
}

const colors = {blast: '#ff884c', spark: '#ffeb98', collect: gold, reflect: '#70ffb8', hit: hot, clear: aqua};
function burst(c, event, age) {
  const {x, y, kind} = event;
  const big = kind === 'blast' || kind === 'clear';
  const color = colors[kind];
  c.globalAlpha = 1 - age / 14;
  if (big || kind === 'reflect') circle(c, x, y, 6 + age * 3, color, 3);
  if (big && age < 6) circle(c, x, y, 13 - age, '#fff7b0');
  for (let i = 0; i < (big ? 18 : 6); i++) {
    const a = i * 2.4, radius = 3 + age * (1 + (i % 5) * .77);
    c.fillStyle = i % 3 ? color : '#fffde1';
    const side = i % 4 + 2;
    c.fillRect(Math.round(x + Math.sin(a) * radius), Math.round(y + Math.cos(a) * radius), side, side);
  }
  c.globalAlpha = 1;
}

// Distant debris drifts slightly as the ship crosses the field. The larger
// fragments stay near the edge so they never resemble the solid cargo hulks.
function depth(c, ship, time) {
  const dx = px(ship.x) - 480, dy = px(ship.y) - 270;
  for (let i = 0; i < 64; i++) {
    const z = (i % 3 + 1) * .017;
    const x = Math.floor(((i * 1371 + 1011) % 960) - dx * z);
    const y = Math.floor(((i * 67 + i * i) % 540) - dy * z);
    if (x < 75 || x > 885 || y < 60 || y > 480) {
      const size = 3 + i % 7;
      c.fillStyle = '#080f29c7';
      c.fillRect(x - 2, y + 1, size + 3, size - 2);
      c.fillRect(x, y, size - 2, size);
      c.fillStyle = '#536798a3';
      c.fillRect(x, y, size - 3, 1);
      c.fillRect(x - 2, y + 1, 2, 2);
    } else {
      c.fillStyle = (i * 7 + time) % 55 < 6 ? '#f6eeffbf' : '#9ec5fa8c';
      c.fillRect(x, y, 2, 2);
    }
  }
}

export function createRenderer(canvas, reducedMotion) {
  const c = canvas.getContext('2d', {alpha: false});
  c.imageSmoothingEnabled = false;
  const fleet = Object.fromEntries(Object.entries(ships).map(([kind, rows]) =>
    [kind, [sprite(rows, false), sprite(rows, true)]]));
  let stage, layer, lastTick = -1, effects = [];
  return function draw(s, arena) {
    if (s.stage !== stage) {
      layer = scenery(s.stage, arena);
      stage = s.stage;
      lastTick = -1;
    }
    if (lastTick < 0 || s.tick < lastTick || s.tick === 0) effects = [];
    if (s.tick !== lastTick && !reducedMotion) {
      effects = effects.filter(effect => s.tick - effect.tick < 14);
      for (const e of s.events) if (Object.hasOwn(colors, e.kind)) {
        effects.push({x: px(e.x), y: px(e.y), kind: e.kind, tick: s.tick});
      }
      if (effects.length > 40) effects.splice(0, effects.length - 40);
    }
    lastTick = s.tick;
    const time = reducedMotion ? 0 : s.tick;
    c.drawImage(layer, 0, 0);
    if (!reducedMotion) depth(c, s.player, time);
    arena.relays.forEach((ring, i) => beacon(c, ring, i + 1, s.charge, s.target === i,
      s.target === -1 || i < s.target, time));
    // A third kill may yield a shard and a cell with the same position.
    for (let i = 0; i < s.pickups.length; i++) {
      const item = s.pickups[i], pair = s.pickups[item.kind === 'cell' ? i - 1 : i + 1];
      const stacked = pair && pair.kind !== item.kind && pair.x === item.x && pair.y === item.y;
      cargo(c, item, time, stacked ? (item.kind === 'cell' ? 9 : -9) : 0);
    }
    for (const effect of effects) burst(c, effect, s.tick - effect.tick);
    for (const enemy of s.enemies) ship(c, enemy, fleet[enemy.kind], time, false);
    if (s.player.hull > 0) ship(c, s.player, fleet.pilot, time, true);
    for (const shot of s.shots) bolt(c, shot);
    if (s.phase === 'ready' || (s.tick < 45 && s.phase === 'playing')) {
      const x = px(s.player.x), y = px(s.player.y);
      tag(c, 'YOU', x, y < 56 ? y + 46 : y - 46, aqua);
    }
  };
}
