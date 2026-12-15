// SPDX-License-Identifier: Apache-2.0
// A build order for the public campaign. Score open ground from the visible
// trails and amplifiers. No combat commands or perfect timing are needed.
import {MAPS} from '../tower-defence/src/maps.js';
import {TILE, TOWERS, cx, cy, placement, order, upgradeCost} from '../tower-defence/src/game.js';

const distance = (a,b) => Math.hypot(cx(a)-cx(b),cy(a)-cy(b))/TILE;
function site(s,kind) {
  const map = MAPS[s.stage];
  const choices = [];
  for (let cell=0; cell<map.tiles.length; cell++) {
    if (!'.+'.includes(map.tiles[cell])) continue;
    const d = distance(cell,map.goal);
    if (d > TOWERS[kind].range - 0.1) continue;
    let score = 0;
    for (let inlet of map.starts) {
      for (let p=inlet; p!==map.goal; p=s.route.next[p]) {
        if (distance(p,cell) <= TOWERS[kind].range) score++;
      }
    }
    choices.push({cell,score:(score+3)*(map.tiles[cell]==='+' ? 1.32 : 1)-d});
  }
  return choices.sort((a,b)=>b.score-a.score).find(c=>placement(s,c.cell,kind).route)?.cell;
}

const opening = {
  4:['pulse','prism','prism'],
  5:['arc','arc','prism'],
  6:['arc','prism','prism'],
  7:['prism','arc','prism'],
};
const plan = [0,1,'flak',0,1,2,'mortar',3,2,4,'prism',5,5,3,4,
  'arc',6,6,'pulse',7,7,'prism',8,8,'frost',9,9];
export function prepare(s) {
  const commands = [];
  const index = s.towers.reduce((n,t) => n+t.level,0);
  for (const item of [...(opening[s.stage] ?? ['arc','prism','frost']), ...plan].slice(index)) {
    let command;
    if (typeof item === 'string') {
      if (s.money < TOWERS[item].cost) break;
      const cell = site(s,item);
      if (cell === undefined) break;
      command = {kind:'build',tower:item,cell};
    } else {
      const tower = s.towers[item];
      if (s.money < upgradeCost(tower)) break;
      command = {kind:'upgrade',cell:tower.cell};
    }
    if (!order(s,command)) throw Error('Build plan refused');
    commands.push(command);
  }
  return commands;
}
