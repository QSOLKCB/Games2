// SPDX-License-Identifier: Apache-2.0
// Original pixel art. Paint the expensive sky and all terrain once per arena.
// Sky coordinates are half resolution. Only scenery uses this random stream.
const worlds = [
  // planet x, y, radius, inclination, ring width, sky, dust, cloud, sea, sunlit rim
  [326,  80,  68, -0.34, .53, '090f29', '252865', '61448c', '275ab2', '85dcf8'],
  [ 85, 240, 110,  0.26,   0, '100d2b', '47244f', '984b64', '803058', 'ffae71'],
  [160,  66,  39,  0.63, .74, '13102a', '282a54', '7d5663', '926646', 'ffe480'],
  [322, 248, 137, -0.52, .19, '0c0f29', '252159', '894180', '962e64', 'ff88b0'],
  [206, 156,  79, -0.07, .48, '190d24', '44204d', '7d3758', 'a5404e', 'ffbb8a'],
  [454, 127, 116,  0.85,   0, '070d26', '132752', '266797', '165c84', '78e8db'],
  [210,  13, 100,  0.13, .87, '0e0c2b', '312460', '714989', '76377f', 'ff99a9'],
  [ 88, 162,  61, -0.81, .66, '08132a', '143550', '327979', '306cae', 'a1f6e2'],
  [297, 109,  47,  0.42, .90, '160d24', '492345', '844362', 'b15a3d', 'ffe999'],
  [263, 128,  99, -0.31, .95, '0b0921', '331b56', '9a417c', '76318f', 'ffd5ff'],
];

function randomSource(seed) {
  let n = (seed + 1) * 919;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

function field(random) {
  const table = Float32Array.from({length: 256 ** 2}, random);
  function at(x, y) { return table[(x & 255) + (y & 255) * 256]; }
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
}

const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
const clamp = x => Math.max(0, Math.min(1, x));
function ramp(...colors) {
  const gradient = Array.from({length: 21}, (_, i) => {
    const t = (colors.length - 1) * i / 20;
    const a = colors[Math.floor(t)], b = colors[Math.ceil(t)];
    return a.map((v, j) => v + (b[j] - v) * (t % 1));
  });
  return value => gradient[Math.round(clamp(value) * 20)];
}

function cosmos(c, stage, random) {
  const [px, py, radius, tilt, belt, ...tints] = worlds[stage];
  const [dark, middle, light, ocean, rim] = tints.map(rgb);
  const sky = ramp(dark, middle, light);
  const surface = ramp(dark, middle, ocean, rim);
  const noise = field(random);
  const image = c.createImageData(480, 270);
  const u = Math.cos(tilt), v = Math.sin(tilt);
  const eclipse = stage === 9;
  for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) {
    // Folded bands of dust and gas with checker dithering at color boundaries.
    const grain = ((x + y) % 2 - .5) * .034 + (random() - .5) * .054;
    const a = x / 80, b = y / 55 + a * (stage % 2 ? -.58 : .58);
    const smoke = noise(a, b) * .6 + noise(a * 3, b * 3) * .25 +
      noise(a * 7, b * 7) * .10 + noise(a * 18, b * 18) * .05;
    const stream = Math.sin(b * 2 + stage + smoke * 4);
    let color = sky((smoke - .4) * .96 + stream * .15 + .14 + grain);
    const dx = (x - px) / radius, dy = (y - py) / radius;
    const lon = dx * u + dy * v, lat = dy * u - dx * v;
    const rr = lon * lon + lat * lat;
    let haze = 0;
    if (rr < 1) {
      const z = Math.sqrt(1 - rr);
      const band = lat - .14 * z + (noise(lon * 4, lat * 5) - .5) * .055;
      const stripes = noise(lon, band * 9) * .6 + noise(lon * 2, band * 35) * .4;
      const sun = .32 - dx * .49 - dy * .58 - z * .05;
      const shade = sun * (.63 + stripes * .38) + stripes * .11 + grain;
      // A thin high atmosphere and the dark side of the planet.
      color = eclipse ? surface(.06 + .12 * stripes) : surface(shade);
      haze = Math.pow(rr, 16) * (eclipse ? .95 : .12 + .70 * clamp(sun));
    } else if (rr < 2) {
      haze = Math.exp((1 - rr) * 6) * (eclipse ? .63 : .22);
    }
    let ring = 0;
    if (belt > 0 && (rr >= 1 || lat >= 0)) {
      const distance = Math.sqrt(lon * lon + (lat * 4.8) ** 2);
      const t = (distance - 1.29) / belt;
      if (t >= 0 && t < 1 && (t < .60 || t > .68)) {
        ring = (t < .06 || (t > .68 && t < .74)) ? .70 :
          (.12 + noise(distance * 85, 0) * .40 + grain) * (lat < 0 ? .60 : .90);
      }
    }
    const index = 4 * (x + 480 * y);
    const alpha = Math.max(ring, haze);
    for (let i = 0; i < 3; i++) {
      image.data[index + i] = color[i] * (1 - alpha) + rim[i] * alpha;
    }
    image.data[index + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  for (let i = 0; i < 720; i++) {
    const x = Math.floor(random() * 480), y = Math.floor(random() * 270);
    if ((x - px) ** 2 + (y - py) ** 2 < radius ** 2) continue;
    c.fillStyle = i % 2 ? '#afcffe' : '#e8c3ff';
    c.globalAlpha = random() * .52 + .12;
    if (i % 31 === 0) {
      c.fillRect(x - 1, y, 3, 1);
      c.fillRect(x, y - 2, 1, 5);
      c.fillStyle = '#fff';
      c.globalAlpha = .94;
    }
    c.fillRect(x, y, 1, 1);
  }
  c.globalAlpha = 1;
  moon(c, px < 240 ? 375 : 95, stage % 2 ? 83 : 171, 12 + (stage * 7) % 12, surface, random);
  moon(c, px < 240 ? 404 : 69, stage % 2 ? 57 : 192, 6, surface, random);
}

function moon(c, px, py, r, surface, random) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const rr = (x * x + y * y) / (r * r);
    if (rr > 1) continue;
    const shade = .16 - x / r * .46 - y / r * .56 + random() * .15 + (rr > .9 ? .13 : 0);
    const [red, green, blue] = surface(shade);
    c.fillStyle = 'rgb(' + [red, green, blue].join(',') + ')';
    c.fillRect(px + x, py + y, 1, 1);
  }
}

// Armored cargo hulks. Hard, bright outside edges mark the solid rectangle.
function hulk(c, {x, y, w, h}, random) {
  c.save();
  c.translate(x, y);
  if (h > w) {
    c.translate(w, 0);
    c.rotate(Math.PI / 2);
    [w, h] = [h, w];
  }
  function rect(color, x, y, width, height) {
    c.fillStyle = color;
    c.fillRect(x, y, width, height);
  }
  rect('#080e24', -2, -2, w + 4, h + 4);
  rect('#6d7eb6', 0, 0, w, h);
  rect('#263259', 2, 2, w - 4, h - 4);
  rect('#899ed7', 2, 0, w - 4, 2);
  rect('#10172f', 4, 6, w - 8, h - 12);
  const n = Math.max(1, Math.floor(w / 31)), m = Math.max(1, Math.floor(h / 31));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const bx = 6 + Math.floor(i * (w - 12) / n), by = 6 + Math.floor(j * (h - 12) / m);
    const bw = Math.floor((w - 12) / n) - 2, bh = Math.floor((h - 12) / m) - 2;
    rect('#45517e', bx, by, bw, bh);
    rect('#293357', bx + 2, by + 2, bw - 2, bh - 2);
    if (random() < .48) {
      rect('#131b36', bx + 3, by + 3, bw - 6, bh - 6);
      for (let k = 4; k < bw - 6; k += 5) rect('#37416a', bx + k, by + 4, 3, bh - 8);
    } else {
      rect('#39446a', bx + 3, by + 3, bw - 6, bh - 6);
      rect('#131b36', bx + 4, by + 4, bw - 8, 3);
      rect('#91a1c7', bx + 5, by + 4, 4, 2);
      rect('#192442', bx + 4, by + bh - 7, bw - 8, 3);
      if (bw > 16 && bh > 16) {
        rect('#4d5c89', bx + 4, by + 8, bw - 8, bh - 16);
        for (let k = 5; k < bw - 6; k += 6) rect('#798eba', bx + k, by + bh - 7, 3, 1);
      }
    }
  }
  for (const x of [0, w - 8]) for (const y of [0, h - 8]) {
    rect('#1a254a', x, y, 8, 8);
    rect('#9ba6d7', x, y, 6, 6);
    rect('#505c8a', x + 2, y + 2, 4, 4);
  }
  for (let i = 12; i < w - 15; i += 7) {
    rect('#202b4c', i, 1, 3, 3);
    rect('#111c39', i, h - 4, 3, 3);
    rect('#6e8fb9', i - 2, h - 4, 2, 2);
  }
  for (const offset of [0, w - 6]) {
    rect('#1c2241', offset, 9, 6, h - 18);
    for (let k = 10; k <= h - 14; k += 6) {
      rect('#6a6c9c', offset, k, 3, 3);
      rect('#8583a9', offset + 3, k + 2, 3, 3);
    }
  }
  c.restore();
}

export function scenery(stage, arena) {
  const random = randomSource(stage);
  const sky = document.createElement('canvas');
  sky.width = 480;
  sky.height = 270;
  cosmos(sky.getContext('2d'), stage, random);
  const layer = document.createElement('canvas');
  layer.width = 960;
  layer.height = 540;
  const c = layer.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(sky, 0, 0, 960, 540);
  for (const rock of arena.rocks) hulk(c, rock, random);
  return layer;
}
