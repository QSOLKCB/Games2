// SPDX-License-Identifier: Apache-2.0
export const HZ = 120;
export const SAVE_TICKS = HZ * 5, NUDGE_TICKS = HZ * 2;
export const skillCharge = value => value >= 42 && value <= 62;
export const WIDTH = 360, HEIGHT = 494, RADIUS = 6;
export const BUMPERS = [
  {x: 102, y: 133, r: 23, label: 'I'},
  {x: 210, y: 103, r: 23, label: 'II'},
  {x: 182, y: 212, r: 24, label: 'III'},
];
// The lower returns extend over the flipper pivots so the rubber cannot form a pocket.
export const RAILS = [
  [12, 128, 24, 69], [24, 69, 64, 32], [64, 32, 124, 18], [124, 18, 266, 18],
  [266, 18, 309, 29], [309, 29, 350, 70], [350, 70, 350, 477],
  [12, 128, 12, 338], [12, 338, 40, 393], [40, 393, 111, 415],
  [309, 112, 309, 477], [309, 340, 283, 392], [283, 392, 230, 414],
  [30, 289, 79, 351], [79, 351, 43, 331], [43, 331, 30, 289],
  [285, 287, 248, 353], [248, 353, 281, 328], [281, 328, 285, 287],
];
const PIVOTS = [96, 246], FLIP_Y = 415, LENGTH = 65, RUBBER = 6;
const SUBSTEPS = 3, DT = 1 / SUBSTEPS;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function flipper(side, lift) {
  const direction = side === 0 ? 1 : -1;
  const angle = .46 - lift * 1.03;
  return [PIVOTS[side], FLIP_Y, PIVOTS[side] + direction * LENGTH * Math.cos(angle), FLIP_Y + LENGTH * Math.sin(angle)];
}

function table(name, goal, gravity, positions) {
  const bumpers = positions.map(([x,y,r],i)=>({x,y,r,label:['I','II','III','IV','V'][i]}));
  return {name,goal,gravity,bumpers};
}
export const STAGES = [
  {name:'Asterion', goal:2000, gravity:.033, bumpers:BUMPERS},
  table('Gemini', 3500, .032, [[90,110,21],[222,110,21],[90,220,21],[222,220,21]]),
  table('Slingshot', 4500, .034, [[80,103,22],[161,174,26],[240,244,22]]),
  table('North star', 5500, .031, [[160,86,20],[76,163,22],[244,163,22],[160,244,23]]),
  table('Sapphire', 7000, .036, [[109,102,22],[212,102,22],[160,175,18],[104,244,22],[216,244,22]]),
  table('Moonrise', 8000, .030, [[72,125,18],[106,217,22],[192,250,21],[248,151,26]]),
  table('Solar wind', 9000, .035, [[83,118,21],[166,91,19],[241,156,21],[142,198,23],[205,263,19]]),
  table('Eclipse', 10500, .036, [[160,111,29],[72,192,22],[245,192,22],[160,255,20]]),
  table('Zenith', 12000, .032, [[80,100,19],[231,90,20],[158,175,25],[75,245,20],[236,235,22]]),
  table('Supernova', 15000, .037, [[97,102,24],[223,114,24],[162,177,19],[89,252,21],[229,245,21]]),
];

export function newRun(stage = 0) {
  if (!Number.isInteger(stage) || !STAGES[stage]) throw new RangeError('Unknown table');
  return {stage, phase: 'playing', tick: 0, ball: {x: 331, y: 455, vx: 0, vy: 0},
    serving: true, charge: 0, charging: false, inShooter: true,
    stock: 3, score: 0, bank: 0, banks: 0, lifts: [0, 0], lastHits: STAGES[stage].bumpers.map(() => -100),
    saveAvailable: true, saveTicks: 0, armedShot: false, skills: 0,
    nudgeWait: 0, nudgeHeld: false, nudges: 0, launches: 0, flips: 0, event: '', notice: 'Hold launch, then release', noticeTime: 240};
}

function signal(s, name, message) {
  s.event = name;
  s.notice = message;
  s.noticeTime = 115;
}

function rebound(ball, nx, ny, restitution, surfaceX = 0, surfaceY = 0) {
  const approach = (ball.vx - surfaceX) * nx + (ball.vy - surfaceY) * ny;
  if (approach >= 0) return false;
  ball.vx -= (1 + restitution) * approach * nx;
  ball.vy -= (1 + restitution) * approach * ny;
  return true;
}

function capsule(ball, [x, y, tx, ty], thickness, previous) {
  const dx = tx - x, dy = ty - y;
  const t = clamp(((ball.x - x) * dx + (ball.y - y) * dy) / (dx*dx + dy*dy), 0, 1);
  const rx = ball.x - (x + t*dx), ry = ball.y - (y + t*dy);
  const distance = Math.hypot(rx, ry), reach = RADIUS + thickness;
  if (distance >= reach) return false;
  const nx = distance ? rx / distance : 0, ny = distance ? ry / distance : -1;
  ball.x += nx * (reach - distance);
  ball.y += ny * (reach - distance);
  const surfaceX = previous ? t * (tx - previous[2]) / DT : 0;
  const surfaceY = previous ? t * (ty - previous[3]) / DT : 0;
  return rebound(ball, nx, ny, previous ? .69 : .81, surfaceX, surfaceY);
}

function bumper(s, post, i) {
  const b = s.ball;
  const dx = b.x - post.x, dy = b.y - post.y, d = Math.hypot(dx, dy), limit = RADIUS + post.r;
  if (d >= limit) return;
  const nx = d ? dx / d : 0, ny = d ? dy / d : -1;
  b.x = post.x + nx * limit;
  b.y = post.y + ny * limit;
  if (!rebound(b, nx, ny, 1) || s.tick - s.lastHits[i] < 8) return;
  b.vx += nx * 2.2;
  b.vy += ny * 2.2;
  s.lastHits[i] = s.tick;
  s.score += 100;
  s.bank |= 1 << i;
  signal(s, 'bumper', 'Beacon ' + post.label);
  if (s.bank === (1 << STAGES[s.stage].bumpers.length) - 1) {
    s.bank = 0;
    s.banks++;
    s.score += 750;
    signal(s, 'bank', 'Relay online · +750');
  }
}

function drain(s) {
  const saved = s.saveAvailable && s.saveTicks > 0;
  if (saved) s.saveAvailable = false;
  else s.stock--;
  s.saveTicks = 0;
  s.armedShot = false;
  s.phase = s.stock ? 'playing' : 'over';
  s.serving = Boolean(s.stock);
  s.inShooter = true;
  s.charging = false;
  s.charge = 0;
  s.ball = {x: 331, y: 455, vx: 0, vy: 0};
  if (saved) signal(s, 'save', 'Ball save · relaunch');
  else signal(s, 'drain', s.stock ? 'Ball drained · serve again' : 'Out of balls');
}

export function step(s, {left = false, right = false, launch = false, nudge = false} = {}) {
  if (s.phase !== 'playing') return;
  s.tick++;
  s.event = '';
  if (s.noticeTime) s.noticeTime--;
  if (s.saveTicks) s.saveTicks--;
  if (s.nudgeWait) s.nudgeWait--;
  if (nudge && !s.nudgeHeld && !s.nudgeWait && !s.serving && !s.inShooter) {
    s.ball.vx += s.ball.x < WIDTH / 2 ? 1.9 : -1.9;
    s.ball.vy -= 2.5;
    s.nudgeWait = NUDGE_TICKS;
    s.nudges++;
    signal(s, 'nudge', 'Table nudged');
  }
  s.nudgeHeld = Boolean(nudge);
  if (s.serving) {
    if (launch) { s.charge = Math.min(100, s.charge + 2); s.charging = true; }
    else if (s.charging) {
      s.ball.vy = -6.6 - .035*s.charge;
      s.armedShot = skillCharge(s.charge);
      s.saveTicks = s.saveAvailable ? SAVE_TICKS : 0;
      s.serving = false;
      s.charging = false;
      s.charge = 0;
      s.launches++;
      signal(s, 'launch', 'Probe launched');
    }
  }
  const b = s.ball;
  for (let n = 0; n < SUBSTEPS; n++) {
    if (!s.serving) {
      b.vy += STAGES[s.stage].gravity * DT;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      for (const rail of RAILS) capsule(b, rail, 2);
      if (s.inShooter && b.x < 299) {
        s.inShooter = false;
        if (s.armedShot) {
          s.skills++;
          s.score += 250;
          signal(s, 'skill', 'Skill shot · +250');
        }
        s.armedShot = false;
      }
      if (!s.inShooter) capsule(b, [309, 29, 309, 112], 1);
      const BUMPERS = STAGES[s.stage].bumpers;
      for (let i = 0; i < BUMPERS.length; i++) bumper(s, BUMPERS[i], i);
    }
    for (let i = 0; i < 2; i++) {
      const old = s.lifts[i], held = i === 0 ? left : right;
      if (held && old === 0) s.flips++;
      s.lifts[i] = clamp(old + (held ? .18 : -.085)*DT, 0, 1);
      if (!s.serving) capsule(b, flipper(i, s.lifts[i]), RUBBER, flipper(i, old));
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 11) { b.vx *= 11/speed; b.vy *= 11/speed; }
    if (!s.serving && b.y > HEIGHT + RADIUS) { drain(s); break; }
  }
}
