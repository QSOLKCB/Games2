// SPDX-License-Identifier: Apache-2.0
import {NavigationGrid, FlowFieldSearch} from '../vendor/vanillajs/modules/navigation/index.js';
import {WIDTH, HEIGHT} from './maps.js';

const xy = i => [i % WIDTH, Math.floor(i / WIDTH)];
export function field(map, towers) {
  const blocked = towers.map(t => xy(t.cell));
  for (let i = 0; i < map.tiles.length; i++)
    if ('~#TW'.includes(map.tiles[i])) blocked.push(xy(i));
  // One reverse BFS admits every inlet, including gates unused in this wave.
  const search = new FlowFieldSearch(new NavigationGrid({width:WIDTH, height:HEIGHT, blocked}), [xy(map.goal)]);
  if (search.step(WIDTH * HEIGHT).status !== 'ready') return null;
  const next = [], dist = [];
  for (let i = 0; i < WIDTH * HEIGHT; i++) {
    const tile = search.result.sample(xy(i));
    next.push(tile.next ? tile.next[1] * WIDTH + tile.next[0] : -1);
    dist.push(tile.cost ?? -1);
  }
  return map.starts.every(i => dist[i] >= 0) ? {next, dist} : null;
}

// Units finish their committed edge before taking the new path. Neither
// endpoint can be occupied or stranded by the proposed construction.
export function canReach(route, enemies) {
  return route && enemies.every(e => e.kind === 'wing' ||
    (route.dist[e.cell] >= 0 && route.dist[e.next] >= 0));
}
