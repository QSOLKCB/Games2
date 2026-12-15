// SPDX-License-Identifier: Apache-2.0
import {COLS, ROWS, UNIT} from './charts.js';
import {CHARTS} from './routes.js';

export const TILE = 50, W = COLS * TILE, H = ROWS * TILE, RATIO = TILE / UNIT;
export const INK = '#102c38';
export const PALETTES = [
  // Ocean, shoal, beach, field, field light, leaves, foliage light, stone, ridge.
  ['#08778e','#28cfca','#ffe395','#91ce6a','#b9e978','#19866a','#8ce35a','#465d69','#9bb0a1'],
  ['#155975','#32ae9c','#f9bc6b','#7cb957','#a5d964','#146454','#9fdb4c','#34495c','#81938c'],
  ['#185c88','#51c5df','#ffdb91','#e39658','#f9bd68','#9d492a','#eb7a38','#744644','#d28259'],
  ['#46558e','#47b6ce','#ffd9b9','#edac85','#ffd1a1','#af4f68','#ff9575','#634965','#c18e94'],
  ['#195277','#6ad0e3','#f5f7ff','#b7ddec','#e4f7f8','#358aa9','#d2ffff','#35577b','#83a9cb'],
  ['#3480a7','#7ce7e4','#fff6c1','#edc06d','#fff7ad','#39867e','#a0e9a6','#866253','#d59b72'],
  ['#9e354a','#ff853e','#ffd16f','#926762','#cc8561','#783d4c','#ff864f','#4a3346','#98616a'],
  ['#1b5c6b','#37beb3','#f7d67f','#57ac7a','#96d87b','#11565d','#4dcc74','#355469','#7d9991'],
  ['#193464','#397fb1','#b9f3ff','#728fb8','#a9d0d3','#29558b','#73cfe0','#263760','#7985b3'],
  ['#363770','#b26589','#feba74','#bd8067','#f9bb70','#59435b','#fd7964','#3b304f','#a16778'],
];

export function poly(c, color, coords, stroke = '', width = 2) {
  c.beginPath();
  c.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

export function oval(c, color, x, y, w, h = w, edge = '', line = 2) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = line; c.stroke(); }
}

export function box(c, color, x, y, w, h, r, edge = '', line = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = line; c.stroke(); }
}

function gradient(c, a, b) {
  const g = c.createLinearGradient(0, 0, W * 0.55, H);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

// Follow the exposed edges with land on the right. Prefer a right turn at
// diagonal contacts, keeping two separate inlets. Curve every corner.
function coastline(rows) {
  const coast = new Path2D(), edges = [];
  const land = (i, j) => rows[j]?.[i] && rows[j][i] !== '~';
  const directions = [[1,0],[0,1],[-1,0],[0,-1]];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    if (!land(i, j)) continue;
    if (!land(i, j - 1)) edges.push([i, j, 0]);
    if (!land(i + 1, j)) edges.push([i + 1, j, 1]);
    if (!land(i, j + 1)) edges.push([i + 1, j + 1, 2]);
    if (!land(i - 1, j)) edges.push([i, j + 1, 3]);
  }
  while (edges.length) {
    const [sx, sy, first] = edges.pop();
    let x = sx, y = sy, d = first;
    const [u, v] = directions[d];
    coast.moveTo((x + u / 2) * TILE, (y + v / 2) * TILE);
    do {
      x += directions[d][0];
      y += directions[d][1];
      if (x === sx && y === sy) d = first;
      else for (const turn of [1, 0, 3]) {
        const found = edges.findIndex(e => e[0] === x && e[1] === y && e[2] === (d + turn) % 4);
        if (found >= 0) { d = edges.splice(found, 1)[0][2]; break; }
      }
      const [dx, dy] = directions[d];
      coast.quadraticCurveTo(x * TILE, y * TILE, (x + dx / 2) * TILE, (y + dy / 2) * TILE);
    } while (x !== sx || y !== sy);
    coast.closePath();
  }
  return coast;
}

function rock(c, p, n, stage) {
  const high = n < 0.5 ? 6 : 0;
  oval(c, '#15343c55', 3, 12, 25, 13);
  poly(c, p[7], [-21,8,-19,-11,-10,-22-high,9,-21-high,20,-11,23,10,10,19,-11,17], INK, 2.6);
  poly(c, '#10182945', [8,-15,20,-10,22,10,10,18]);
  poly(c, p[8], [-19,-11,-10,-21-high,9,-20-high,20,-10,9,-3,-10,-4]);
  poly(c, '#fff3c34c', [-19,-11,-10,-21-high,9,-20-high,-2,-17,-11,-7]);
  poly(c, '#ffefc02e', [-19,-10,-11,-3,-11,15,-20,8]);
  poly(c, INK, [4,-3,2,8,6,4,3,14,7,3,4,5]);
  if (stage === 4 || stage === 8 || stage === 6) {
    poly(c, stage === 6 ? '#ffac4e' : '#e5ffff', [-16,-10,-7,-20-high,9,-20-high,17,-11,11,-9,6,-11,0,-6,-6,-10,-9,-8]);
  } else {
    oval(c, p[5], -11, 12, 8, 5);
    oval(c, p[6], -14, 9, 5, 3);
    oval(c, p[6], -7, 11, 3);
  }
}

function tuft(c, dark, light, size, tilt) {
  c.save();
  c.rotate(tilt);
  c.scale(size, size);
  poly(c, dark, [-13,-6,-7,-5,-3,0,-4,-11,0,-15,4,-4,12,-9,9,0,2,5,-6,4], '#13374755', 1.4);
  poly(c, light, [-12,-6,-8,-5,-2,1,-8,-1]);
  poly(c, light, [-4,-10,0,-15,0,-3]);
  poly(c, light, [12,-9,9,-3,4,0]);
  c.restore();
}

function cover(c, p) {
  oval(c, '#15473c80', 0, 9, 24, 12);
  for (const [x, y, tilt] of [[0,-7,0],[-11,-4,-0.45],[11,-4,0.45],[-7,7,-0.2],[7,7,0.5]]) {
    c.save();
    c.translate(x, y);
    tuft(c, p[5], p[6], 1.08, tilt);
    c.restore();
  }
  // A small shield remains visible when the reeds are occupied.
  poly(c, '#194843', [-8,8,0,5,8,8,7,16,0,21,-7,16], '#f6ffd4');
  poly(c, '#a3f49c', [0,8,5,10,4,15,0,18]);
}

export function terrain(stage) {
  const p = PALETTES[stage], rows = CHARTS[stage].rows;
  const sheet = document.createElement('canvas');
  sheet.width = W * 1.5;
  sheet.height = H * 1.5;
  const c = sheet.getContext('2d');
  c.scale(1.5, 1.5);
  c.lineJoin = 'round';
  let seed = 119 + stage * 907;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  c.fillStyle = gradient(c, p[0], p[1]);
  c.fillRect(0, 0, W, H);
  const coast = coastline(rows);
  function layer(y, color, width) {
    c.save();
    c.translate(0, y);
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(coast);
    c.fill(coast);
    c.restore();
  }
  layer(0, p[1] + '88', 65);
  layer(2, p[1], 38);
  for (let i = 0; i < 900; i++) {
    const x = random() * W, y = random() * H, w = random() * 22;
    poly(c, i % 2 ? '#fbffd82d' : '#0736611c', [x,y,x+w,y-1,x+3,y+2]);
  }
  layer(9, '#112e4040', 20);
  layer(6, '#e1fff5', 15);
  layer(6, '#224452', 10);
  layer(3, p[7], 9);
  layer(0, p[8], 8);
  layer(-1, p[2], 6);
  c.save();
  c.clip(coast);
  c.fillStyle = gradient(c, p[4], p[3]);
  c.fill(coast);
  for (let n = 0; n < 200; n++) {
    const x = random() * W, y = random() * H, a = 20 + random() * 80;
    poly(c, n % 2 ? '#fff6aa24' : '#075f5c0d', [x,y,x+a,y-21,x+a*1.2,y+12,x+a*0.55,y+21,x-5,y+18]);
  }
  c.lineWidth = 8;
  c.strokeStyle = p[2];
  c.stroke(coast);
  for (let n = 0; n < 1500; n++) {
    const x = random() * W, y = random() * H;
    oval(c, n % 3 === 0 ? '#fffde77a' : '#11403528', x, y, random() * 3 + 0.5, 1.3);
  }
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const x = i * TILE, y = j * TILE;
    c.fillStyle = '#204d482d';
    c.fillRect(x - 3, y - 1, 6, 2);
    c.fillRect(x - 1, y - 3, 2, 6);
    if (random() > 0.62) {
      c.save();
      c.translate(x + random() * 10, y + random() * 6);
      tuft(c, p[5], p[6], random() * 0.5 + 0.4, random() - 0.5);
      if (random() < 0.45) {
        oval(c, '#f47954', 3, -5, 3.8);
        oval(c, '#fff1a4', -4, -3, 2.8);
      }
      c.restore();
    }
  }
  c.restore();
  rows.forEach((row, j) => [...row].forEach((mark, i) => {
    c.save();
    c.translate((i + 0.5) * TILE, (j + 0.5) * TILE);
    if (mark === '#') rock(c, p, random(), stage);
    if (mark === '+') cover(c, p);
    if (mark === ':') {
      box(c, '#78492f4d', -25, -25, 50, 50, 7);
      for (let n = 0; n < 4; n++) {
        const y = n * 11 - 17, x = random() * 14 - 18;
        poly(c, '#573e3b7a', [x,y,x+10,y-2,x+16,y+1,x+24,y-1,x+16,y+4,x+9,y+1]);
      }
    }
    c.restore();
  }));
  return sheet;
}
