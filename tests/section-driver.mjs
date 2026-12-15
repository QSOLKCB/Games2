// SPDX-License-Identifier: Apache-2.0
// A commander for simulation and browser tests. Only reads the same crew,
// objective and markers shown on the board. Every action is a player order.
import {cell, near, d2} from '../squadcommand/src/routes.js';
import {objective, liveMask} from '../squadcommand/src/mission.js';

export function commander({abilities = true, repairs = true} = {}) {
  let last = '', clearing = false;
  return s => {
    const actions = [];
    function select(mask) { actions.push({kind: 'select', mask}); }
    function move(p) { const [x, y] = cell(p); actions.push({kind: 'move', x, y}); }
    const leg = objective(s), dropped = s.chicks.find(c => c.rider === null);
    const key = [s.leg, liveMask(s), dropped?.x, dropped?.y].join('/');
    if (repairs && s.packs && s.bots.some(b => b.hp <= 31)) {
      select(15);
      actions.push({kind: 'patch'});
    }
    if (leg.kind === 'link' && s.stage >= 5 && !dropped && (clearing || key !== last)) {
      // Clear the crossing before dividing the squad. Focus one machine at a time.
      const team = s.bots.filter(b => b.hp);
      const score = r => Math.min(...team.map(b => d2(b, r)));
      const target = s.rogues.find(r => team.some(b => b.target === r.id));
      const next = [...s.rogues].sort((a, b) => score(a) - score(b))[0];
      clearing = !!next;
      if (!target && next) {
        select(15);
        actions.push({kind: 'focus', id: next.id});
      }
    }
    if (!clearing && key !== last) {
      last = key;
      if (dropped) {
        select(15);
        move(dropped);
      } else if (leg.kind === 'link') {
        const team = s.bots.filter(b => b.hp);
        s.posts.forEach((post, index) => {
          const mask = team.reduce((mask, b, i) => i % s.posts.length === index ? mask | (1 << b.id) : mask, 0);
          if (mask) {
            select(mask);
            move(post);
          }
        });
      } else {
        select(15);
        const slot = leg.kind === 'hold' ? 1 : 0;
        if (s.formation !== slot) actions.push({kind: 'form', slot});
        if (leg.kind === 'escort') actions.push({kind: 'tow'});
        else move(s.posts[0]);
      }
    }
    if (abilities && s.bots.some(b => b.hp && !b.recharge) &&
        s.rogues.some(r => s.bots.some(b => b.hp && near(r, b, 370)))) {
      select(15);
      actions.push({kind: 'boost'});
    }
    return actions;
  };
}

// Buy the least upgraded unit first, favouring range when levels tie.
export function nextRefit(log) {
  return [2, 0, 1, 3].find(id => log.parts[id] === Math.min(...log.parts));
}

export function drive(s, {step, order}, cadence = 30, sample = () => {}) {
  const plan = commander(), legs = [], log = [];
  let peak = 0;
  while (s.phase === 'playing') {
    if (s.tick % cadence === 0) {
      for (const input of plan(s)) {
        if (!order(s, input)) throw Error('unaccepted command ' + JSON.stringify(input));
        log.push({at: s.tick, ...input});
      }
    }
    const previous = s.leg;
    step(s);
    sample(s);
    if (s.leg !== previous || s.phase !== 'playing') legs.push(s.tick);
    peak = Math.max(peak, s.rogues.length);
  }
  return {legs, log, peak};
}
