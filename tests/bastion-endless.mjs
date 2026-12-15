// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {TOWERS,order,upgradeCost} from '../tower-defence/src/game.js';

// Sunwake Bay on Calm, starting with the normal treasury. Invest in each
// emplacement to level three before moving on. The layout leaves both
// ground entrances open and the air corridor covered as the convoy grows.
const plan = [
  ['prism',74], ['frost',92], ['arc',77], ['mortar',107], ['flak',44], ['prism',73],
  ['prism',56], ['prism',108], ['frost',90], ['arc',93], ['prism',106], ['flak',43],
  ['frost',78], ['arc',62], ['mortar',105], ['prism',109], ['mortar',61], ['prism',76],
  ['flak',45], ['prism',88], ['frost',40], ['arc',84], ['prism',71], ['prism',55],
  ['flak',26], ['frost',100], ['mortar',118], ['arc',82], ['prism',37], ['mortar',23],
  ['flak',27], ['arc',111], ['arc',79], ['prism',46], ['prism',89], ['flak',25],
  ['frost',39], ['prism',52], ['prism',36], ['arc',22], ['prism',67], ['pulse',24],
  ['prism',98], ['arc',50], ['arc',66], ['flak',10], ['prism',121], ['mortar',123],
];

export function invest(s) {
  const commands = [];
  function send(kind, cell, tower) {
    const command = {kind, cell, tower};
    assert.ok(order(s,command),kind+' at '+cell);
    commands.push(command);
  }
  for (const [tower, cell] of plan) {
    let t = s.towers.find(item => item.cell === cell);
    if (!t) {
      if (s.money < TOWERS[tower].cost) return commands;
      send('build', cell, tower);
      t = s.towers.at(-1);
    }
    while (t.level < 3) {
      if (s.money < upgradeCost(t)) return commands;
      send('upgrade', cell);
    }
  }
  return commands;
}
