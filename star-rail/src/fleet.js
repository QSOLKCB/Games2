// SPDX-License-Identifier: Apache-2.0
// Local coordinates measure hundredths of a silhouette radius. +Z faces the pilot.
const steel = ['#28314c', '#485771', '#72869a', '#bed2dc'];
const ivory = ['#5c6982', '#99abc1', '#e2dfd9', '#fff6e1'];
const dark = ['#0d1025', '#1a2039', '#343950', '#616380'];
const red = ['#791e46', '#bc2449', '#f64654', '#ff9064'];
const seam = '#11132b', lamp = '#ff4a41', heat = '#ffac69', hot = '#ffffca';
const octagon = (x, y, w, h, cut) => [
  [x - w + cut, y - h], [x + w - cut, y - h], [x + w, y - h + cut], [x + w, y + h - cut],
  [x + w - cut, y + h], [x - w + cut, y + h], [x - w, y + h - cut], [x - w, y - h + cut]
];

function makeHull(kind, stage) {
  const faces = [], vertices = [], beacons = [];
  let side = 1, angle = 0, hinge = 0, section = 0;
  function point(x, y, z) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return vertices.push({x: side * (c * x - s * y), y: s * x + c * y, z, hinge}) - 1;
  }
  function face(indices, color, detail = false) {
    faces.push({indices, color, detail, section});
  }
  function plate(shape, z, thickness, color, taper = .8) {
    // Loft a beveled shell from two profiles. Keep outward winding on both wings.
    let cx = 0, cy = 0, area = 0;
    for (let i = 0; i < shape.length; i++) {
      const [x, y] = shape[i], [nx, ny] = shape[(i + 1) % shape.length];
      cx += x;
      cy += y;
      area += x * ny - y * nx;
    }
    cx /= shape.length;
    cy /= shape.length;
    if (side * area < 0) shape = shape.slice().reverse();
    const back = shape.map(([x, y]) => point(x, y, z - thickness));
    const front = shape.map(([x, y]) => point(cx + (x - cx) * taper, cy + (y - cy) * taper, z));
    for (let i = 0; i < shape.length; i++) {
      const j = (i + 1) % shape.length;
      face([back[i], back[j], front[j], front[i]], color);
    }
    // Concave panels can start at a reflex vertex. Only bevels need normal culling.
    face(front, color[2]);
  }
  function panel(shape, z, color, detail = false) {
    face(shape.map(([x, y]) => point(x, y, z)), color, detail);
  }
  function strip(x, y, w, h, z, color) {
    panel([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], z, color, h <= 2);
  }
  function eye(x, y, z, size) {
    plate(octagon(x, y, size, size, size * .58), z, 8, dark, .78);
    panel(octagon(x, y, size * .68, size * .68, size * .4), z + 1, lamp);
    panel(octagon(x, y, size * .43, size * .43, size * .28), z + 2, hot);
    beacons.push({vertex: point(x, y, z + 3), size, section});
  }
  function vents(x, y, z, count) {
    for (let n = 0; n < count; n++) strip(x + n * 5, y, 2, 6, z, seam);
  }

  if (kind === 'drone' || (kind === 'boss' && stage === 5)) {
    // The small rotor has three vanes. The array carries an articulated outer ring.
    const heavy = kind === 'boss';
    for (let n = 0; n < (heavy ? 6 : 3); n++) {
      section = heavy ? n % 3 + 1 : 0;
      angle = 2 * Math.PI * n / (heavy ? 6 : 3);
      hinge = 2;
      plate([[20, -9], [71, -14], [83, 2], [69, 12], [19, 12]], -3, 13, dark);
      plate([[49, -17], [67, -37], [94, -17], [86, 18], [58, 29]], 7, 16, heavy ? ivory : red);
      panel([[54, -16], [67, -30], [87, -16], [79, -11]], 8, heavy ? red[2] : heat);
      if (!heavy) panel([[58, 15], [80, 7], [79, 15], [62, 23]], 8, red[0]);
      strip(62, -3, 20, 7, 9, seam);
      strip(66, -2, 14, 4, 10, lamp);
      if (heavy) {
        vents(62, 8, 9, 4);
        plate([[34, -9], [50, -16], [57, 14], [33, 16]], 14, 12, red);
      }
    }
    angle = hinge = section = 0;
    if (heavy) plate(octagon(0, 0, 57, 57, 33), -20, 18, steel);
    plate(octagon(0, 0, 43, 43, 25), 14, 36, heavy ? steel : ivory);
    eye(0, 0, 29, heavy ? 28 : 31);
  } else if (kind === 'fighter') {
    for (side of [-1, 1]) {
      hinge = side;
      plate([[6, -14], [27, -42], [72, -27], [99, 23], [70, 5], [20, 7]], -5, 28, red);
      plate([[14, -6], [54, -19], [80, 1], [57, 44], [56, 17], [14, 14]], 6, 24, ivory);
      panel([[18, -2], [53, -13], [73, 0], [53, -3], [19, 7]], 7, seam);
      panel([[24, -23], [28, -37], [57, -27]], -4, red[3]);
      panel([[69, -21], [89, 15], [75, 6]], -4, ivory[3]);
      strip(36, -4, 19, 4, 8, lamp);
      strip(38, -4, 14, 2, 9, hot);
      vents(28, 6, 9, 4);
    }
    side = 1;
    hinge = 0;
    plate([[0, -37], [32, -10], [22, 23], [0, 40], [-22, 23], [-32, -10]], 20, 33, dark);
    plate([[-29, -12], [0, -31], [29, -12], [0, -4]], 25, 8, red);
    panel([[0, -26], [13, -16], [0, -12]], 26, red[3]);
    eye(0, 5, 34, 17);
  } else if (kind === 'turret') {
    plate([[-56, 17], [56, 17], [87, 62], [57, 76], [-57, 76], [-87, 62]], -1, 25, steel);
    plate(octagon(0, 8, 49, 53, 18), 15, 35, dark);
    plate([[-57, -23], [-36, -60], [36, -60], [57, -23]], 20, 17, ivory);
    strip(-27, -37, 54, 8, 21, seam);
    for (let n = -2; n <= 2; n++) strip(n * 8 - 2, -49, 4, 8, 21, steel[1]);
    for (let n = -1; n <= 1; n++) strip(-15, 32 + n * 6, 30, 3, 16, dark[0]);
    strip(-19, -35, 38, 4, 22, lamp);
    for (side of [-1, 1]) {
      plate(octagon(55, 3, 30, 44, 15), 24, 42, red);
      eye(52, 4, 42, 21);
      vents(43, 26, 25, 5);
      strip(28, 53, 36, 5, 1, heat);
    }
    side = 1;
    eye(0, 7, 27, 12);
  } else {
    const carrier = kind === 'capital';
    const spires = !carrier && stage === 8;
    const flagship = !carrier && stage === 9;
    for (side of [-1, 1]) {
      hinge = side;
      section = carrier ? 0 : side < 0 ? 1 : 2;
      if (carrier) {
        plate([[23, -22], [31, -49], [50, -56], [46, -14]], -21, 21, red);
        strip(36, -44, 5, 18, -20, lamp);
        plate([[4, -4], [49, -33], [73, -33], [102, -1], [84, 17], [6, 19]], -6, 23, steel);
        plate([[21, -12], [62, -21], [84, -2], [60, 30], [20, 25]], 4, 14, ivory);
      } else if (spires) {
        plate([[10, 36], [20, -54], [45, -92], [63, -58], [63, 62], [40, 79]], -6, 25, ivory);
        plate([[31, -46], [45, -80], [55, -48], [47, 62], [37, 60]], 6, 14, red);
        strip(41, -54, 4, 94, 7, seam);
        strip(42, -52, 2, 58, 8, heat);
        for (const y of [-39, -34, -29, 31, 36, 41]) strip(31, y, 22, 3, 9, dark[1]);
        panel([[24, -44], [38, -75], [39, -60], [28, -35]], -5, steel[0]);
        strip(28, 48, 20, 5, 9, seam);
        strip(31, 49, 14, 3, 10, heat);
        plate([[51, -16], [87, -47], [75, 22], [57, 42]], -7, 20, steel);
      } else {
        // Forward forks retract as the hull sheds armor. The flagship has a second tier.
        plate([[4, -16], [41, -48], [85, -38], [95, -18], [78, 27], [30, 31], [8, 14]], -8, 27, steel);
        plate([[42, -33], [83, -34], [89, 5], [66, 45], [51, 75], [54, 20]], 6, 20, red);
        panel([[62, -22], [79, -25], [80, -6], [61, 36]], 8, ivory[2]);
        strip(56, -24, 3, 34, 9, seam);
        panel([[62, -7], [79, -14], [74, 0], [62, 7]], 10, dark[1]);
        strip(66, -6, 8, 4, 11, lamp);
        strip(58, 19, 3, 19, 10, red[0]);
        strip(29, -27, 12, 3, -6, lamp);
        if (flagship) {
          plate([[14, -19], [23, -72], [82, -60], [61, -36]], 7, 23, ivory);
          panel([[27, -61], [68, -56], [38, -51]], 8, red[2]);
          vents(34, -49, 9, 5);
          plate([[6, 18], [49, 13], [38, 54], [18, 81]], 3, 18, steel);
          strip(25, 41, 3, 17, 4, lamp);
        }
      }
      plate(octagon(42, 1, 22, 19, 9), 12, 16, dark);
      strip(25, -7, 34, 7, 13, lamp);
      strip(29, -6, 25, 2, 14, hot);
      vents(31, 5, 13, 5);
      if (!carrier) eye(44, 0, 18, 12);
    }
    side = 1;
    hinge = section = 0;
    plate(octagon(0, 1, 30, 33, 17), 19, 31, ivory);
    plate([[0, -51], [24, -21], [0, -9], [-24, -21]], 27, 20, red);
    plate([[-19, 13], [19, 13], [11, 33], [0, 48], [-11, 33]], 24, 13, steel);
    panel([[0, -42], [16, -21], [0, -18]], 28, red[3]);
    strip(-3, 23, 6, 12, 25, dark[1]);
    eye(0, 0, 35, carrier ? 14 : 22);
  }
  return {vertices, faces, beacons};
}

const hulls = {
  fighter: makeHull('fighter'),
  capital: makeHull('capital'),
  drone: makeHull('drone'),
  turret: makeHull('turret'),
  boss: makeHull('boss', 2),
  array: makeHull('boss', 5),
  spires: makeHull('boss', 8),
  flagship: makeHull('boss', 9)
};

// Each facet sees the same upper-left key light, including during a roll.
function light(indices, points, material) {
  const a = points[indices[0]], b = points[indices[1]], c = points[indices[2]];
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nz <= 0) return null;
  const l = (-.45 * nx - .75 * ny + .48 * nz) / Math.sqrt(nx * nx + ny * ny + nz * nz);
  return material[l < -.18 ? 0 : l < .28 ? 1 : l < .68 ? 2 : 3];
}

// Keep the silhouettes legible through sustained hits. Only light the armor.
function flare(paint) {
  if (paint === steel[2] || paint === red[2]) return '#ffc083';
  if (paint === dark[2]) return '#b7454e';
  return paint;
}

function scorch(paint) {
  if (paint === hot) return '#e55e31';
  if (paint === ivory[2] || paint === red[2]) return steel[1];
  return paint === steel[2] ? dark[2] : dark[1];
}

function glow(ctx, x, y, size, tick) {
  const r = size * (1.8 + .12 * Math.sin(tick * .4));
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
  halo.addColorStop(0, '#fffdbcaa');
  halo.addColorStop(.32, '#ff472a88');
  halo.addColorStop(1, '#ff175000');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = hot;
  ctx.fillRect(x - size * .56, y - size * .08, size * 1.12, size * .16);
}

// Rotate each wing or rotor about the keel, then yaw, pitch, bank and project.
// The supplied radius already includes distance along the main flight path.
export function drawShip(ctx, kind, x, y, r, tick, bank = 0, flash = false, phase = 0, stage = 0) {
  if (r < .5) return;
  const model = kind === 'boss' ? ({5: 'array', 8: 'spires', 9: 'flagship'}[stage] || 'boss') : kind;
  const {vertices, faces, beacons} = hulls[model];
  const yaw = Math.max(-.32, Math.min(.32, (480 - x) / 1150 + Math.sin(tick * .056) * .09));
  const pitch = Math.max(-.29, Math.min(.29, (270 - y) / 1100 + Math.sin(tick * .039) * .09));
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(bank), sr = Math.sin(bank);
  const swing = model === 'drone' || model === 'array' ? tick * (model === 'drone' ? .074 : .014 + phase * .006)
    : Math.sin(tick * .057) * .085 + (kind === 'boss' ? phase * .12 : 0);
  const ca = Math.cos(swing), sa = Math.sin(swing);
  const points = vertices.map(({x, y, z, hinge}) => {
    if (hinge) {
      const s = hinge < 0 ? -sa : sa;
      [x, y] = [x * ca - y * s, x * s + y * ca];
    }
    const u = x * cy + z * sy, depth = z * cy - x * sy;
    const v = y * cp + depth * sp, w = depth * cp - y * sp;
    const scale = 340 / (340 - w);
    return {x: (u * cr - v * sr) * scale, y: (u * sr + v * cr) * scale, z: w};
  });

  const visible = [];
  const broken = section => section > 0 && section <= phase;
  for (const face of faces) {
    if (face.detail && r < 40) continue;
    const ruined = broken(face.section);
    if (model === 'array' && ruined) continue;
    const {indices, color} = face;
    const paint = Array.isArray(color) ? light(indices, points, color) : color;
    if (!paint) continue;
    let z = 0;
    // Bias towards model depth so the bevel of a pitched plate cannot bury its own markings.
    for (const i of indices) z += vertices[i].z * .85 + points[i].z * .15;
    visible.push({indices, paint: ruined ? scorch(paint) : paint, depth: z / indices.length});
  }
  visible.sort((a, b) => a.depth - b.depth);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 100, r / 100);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = flash ? '#b34232' : '#0e142ec4';
  for (const {indices, paint} of visible) {
    ctx.beginPath();
    for (const i of indices) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fillStyle = flash ? flare(paint) : paint;
    ctx.fill();
    if (r >= 36 && paint !== lamp && paint !== hot) ctx.stroke();
  }
  for (const {vertex, size, section} of beacons) {
    if (broken(section)) continue;
    const p = points[vertex];
    glow(ctx, p.x, p.y, size, tick);
  }
  ctx.restore();
}
