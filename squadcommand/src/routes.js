// SPDX-License-Identifier: Apache-2.0
import {NavigationGrid, findPath, formationSlots} from '../vendor/vanillajs/modules/navigation/index.js';
import {sweepContact2D} from '../vendor/vanillajs/modules/combat2d/index.js';
import {COLS, ROWS, UNIT, MISSIONS} from './charts.js';

export const cell = p => [Math.floor(p.x / UNIT), Math.floor(p.y / UNIT)];
export const centre = ([i, j]) => ({x: i * UNIT + UNIT / 2, y: j * UNIT + UNIT / 2});
export const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const near = (a, b, radius) => d2(a, b) <= radius ** 2;
export const tile = (chart, p) => chart.rows[Math.floor(p.y / UNIT)][Math.floor(p.x / UNIT)];
const match = ([x, y], [i, j]) => x === i && y === j;
const budget = {maxExpanded: COLS * ROWS};

function compile({rows, steps}) {
  const blocked = [], walls = [], starts = [], marks = {};
  if (rows.length !== ROWS) throw RangeError('chart height');
  rows.forEach((row, y) => {
    if (row.length !== COLS || /[^~#.:+$SXA-Ha-ckmojg]/.test(row)) throw RangeError('chart row');
    [...row].forEach((key, x) => {
      if ('~#'.includes(key)) blocked.push([x, y]);
      if (key === '#') walls.push({
        minX: x * UNIT, minY: y * UNIT, maxX: (x + 1) * UNIT, maxY: (y + 1) * UNIT,
      });
      if ('kmojg'.includes(key)) starts.push({type: key, ...centre([x, y])});
      if ('SXABCDEFGH$abc'.includes(key)) {
        if (marks[key]) throw Error('duplicate mark ' + key);
        marks[key] = centre([x, y]);
      }
    });
  });
  const grid = new NavigationGrid({width: COLS, height: ROWS, blocked});
  const from = cell(marks.S);
  for (const tag of 'SX$' + steps.map(s => s.marks + s.waves.map(w => w[1]).join('')).join('')) {
    if (!marks[tag] || findPath(grid, from, cell(marks[tag]), budget).status !== 'found')
      throw Error('unreachable mark ' + tag);
  }
  return {grid, rows, walls, starts, marks};
}

export const CHARTS = MISSIONS.map(compile);

// Reeds absorb some charge. Basalt breaks a pulse completely, even on a
// closed corner. Skip distant boxes before invoking the exact segment test.
export function clear(chart, a, b) {
  const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y);
  for (const box of chart.walls) {
    if (box.maxX < minX || box.minX > maxX || box.maxY < minY || box.minY > maxY) continue;
    if (sweepContact2D({x: a.x, y: a.y, dx: b.x - a.x, dy: b.y - a.y}, box)) return false;
  }
  return true;
}

export const FORMATIONS = ['Wedge', 'Line', 'File'];
const offsets = [
  [[0, 0], [-1, 1], [1, 1], [0, 2]],
  [[0, 0], [-1, 0], [1, 0], [-2, 0]],
  [[0, 0], [0, 1], [0, -1], [0, 2]],
];

// Reserve idle destinations of the other team first. When an offset falls in
// water, snap to the nearest *reachable* free berth in the donor's BFS order.
export function slots(chart, anchor, count, formation, reserve = []) {
  const base = cell(anchor);
  const options = formationSlots(chart.grid, base, 32, {...budget, exclude: reserve.map(cell)}).slots;
  if (options.length < count) return [];
  return offsets[formation].slice(0, count).map(([ox, oy]) => {
    const ideal = centre([base[0] + ox, base[1] + oy]);
    const score = c => d2(centre(c), ideal) + Math.max(0, d2(centre(c), anchor) - (2 * UNIT) ** 2) * 10;
    let pick = 0;
    for (let i = 1; i < options.length; ++i) if (score(options[i]) < score(options[pick])) pick = i;
    return centre(options.splice(pick, 1)[0]);
  });
}

// A new order in mid-stride starts at the next centre, never on a diagonal
// through a wall. An unreachable destination cannot cancel an accepted route.
export function route(chart, bot, goal) {
  const next = bot.path[0];
  const midway = bot.x % UNIT !== UNIT / 2 || bot.y % UNIT !== UNIT / 2;
  const start = cell(midway && next ? next : bot);
  const result = findPath(chart.grid, start, cell(goal), budget);
  if (result.status !== 'found') return null;
  return result.path.slice(midway ? 0 : 1).map(centre);
}

export function stop(bot) {
  const at = centre(cell(bot));
  bot.path = bot.x === at.x && bot.y === at.y ? [] : [at];
}

export function pursue(chart, bot, target) {
  const end = bot.path.at(-1) ?? bot;
  if (!match(cell(end), cell(target))) bot.path = route(chart, bot, target) ?? [];
}

export function walk(chart, bot, speed) {
  if (!bot.path.length) return;
  const p = bot.path[0];
  const amount = tile(chart, bot) === ':' ? Math.max(1, speed >> 1) : speed;
  const delta = d => Math.max(-amount, Math.min(amount, d));
  const dx = delta(p.x - bot.x), dy = delta(p.y - bot.y);
  if (dx) bot.facing = Math.sign(dx);
  bot.x += dx;
  bot.y += dy;
  if (bot.x === p.x && bot.y === p.y) bot.path.shift();
}
