// SPDX-License-Identifier: Apache-2.0
import {defineAttack2D} from '../vendor/vanillajs/modules/combat2d/index.js';

export const HZ = 60, LIMIT = HZ * 50, SESSION = HZ * 60 * 30;
export const UNIT = 8, WIDTH = 480, HEIGHT = 252, FLOOR = 211;
export const BAR = 30, MAX = 3 * BAR, MAX_RINGS = 12;
export const TRACK = Object.freeze({minX:24*UNIT, maxX:456*UNIT, minY:0, maxY:123*UNIT});
export const MODES = Object.freeze(['arcade', 'versus', 'practice']);
export const PARTNERS = Object.freeze(['Stand', 'High guard', 'Low guard', 'Cast', 'Approach', 'Spar']);

// Four-colour jacket, trim and scarf. The head atlas has separate hand-drawn palettes.
function courier(name, kind, technique, cast, tip, colors, hp, run, leap, range, tempo, force, speed, recharge) {
  const moves = {};
  // All times are active simulation ticks. Rank sets the allowed cancel path.
  function strike(id, title, level, rank, startup, active, recovery, reach, height, half, damage, stun, push, lift=0) {
    const spec = defineAttack2D({
      windup:Math.max(3,startup+tempo), active, recovery, reach:(reach+range)*UNIT,
      offset:height*UNIT, halfWidth:half*UNIT, damage:damage+force,
      stun, knockback:push, invulnerability:0, interruptible:true,
    });
    moves[id] = Object.freeze({id,title,level,rank,spec,lift});
  }
  strike('palm', 'Palm', 'mid',1, 4,3,10, 40,37,8, 7,14, 21);
  strike('step', 'Step palm', 'mid',1, 7,4,13, 42,32,11, 8,15, 21);
  strike('low', 'Ankle tap', 'low',1, 5,3,12, 45,9,8, 6,14, 24);
  strike('rise', 'Sky hook', 'mid',2, 7,7,20, 36,54,27, 12,23, 15,54);
  strike('kick', 'Side kick', 'mid',2, 9,5,16, 57,32,9, 13,18, 30);
  strike('axe', 'Heel drop', 'high',2, 15,5,18, 52,27,14, 17,21, 26);
  strike('sweep', 'Low sweep', 'low',2, 10,5,20, 60,9,8, 12,21, 40,18);
  strike('air', 'Air palm', 'high',1, 4,6,9, 39,24,13, 8,16, 12);
  strike('fly', 'Sail kick', 'high',2, 6,8,13, 54,21,18, 12,20, 27);
  strike('dive', 'Heel dive', 'high',2, 7,10,15, 36,8,16, 15,20, 21);
  return Object.freeze({name, kind, technique, cast, tip, colors:Object.freeze(colors), hp, run, leap, range,
    tempo, force, speed, recharge, moves:Object.freeze(moves)});
}

// Health, speed, leap, reach, timing, damage and ring properties are independent.
export const CREW = Object.freeze([
  courier('Mica','Hare','Hopscotch','skip','A bouncing ring clears low guards.',
    ['#146980','#21d6d0','#bcfff2','#ff525a'],202,23,81,0,0,0,43,61),
  courier('Saff','Raccoon','Sun post','line','A quick, level ring. Duck under it.',
    ['#b53b24','#ff8a35','#ffe997','#7dfab1'],210,21,75,1,0,0,48,54),
  courier('Kite','Kingfisher','Seam line','skim','A low disc skims the entire court.',
    ['#2857bb','#5caaff','#acf7ff','#ffda5c'],192,26,85,-3,-1,-1,53,66),
  courier('Nix','Bat','Night ferry','wave','A wavering flight path catches jumps.',
    ['#743698','#d263f3','#ffc2f9','#aff967'],199,24,87,-1,0,0,41,58),
  courier('Loam','Armadillo','Vault','arc','A heavy arc falls over distant guards.',
    ['#9c4227','#d68844','#ffdc75','#36ffcc'],230,16,70,4,2,3,42,78),
  courier('Tama','Red panda','Duet','pair','A second ring follows the first.',
    ['#a42050','#fb426c','#ffc5ad','#65d4ff'],204,23,77,0,-1,-1,42,82),
  courier('Iris','Mantis','Green flash','surge','A slow seed accelerates across the court.',
    ['#21783c','#8bdb3a','#edff86','#f374ce'],201,22,82,7,1,0,23,68),
  courier('Koa','Oryx','Afterglow','delay','A hovering ring waits before racing ahead.',
    ['#7546ba','#986eff','#e0dbff','#ffc633'],219,18,74,4,1,2,60,74),
  courier('Pip','Tree frog','Upstream','seek','The ring bends towards airborne rivals.',
    ['#16618a','#36bbed','#baeeff','#ff8054'],188,27,89,-4,-1,-1,39,67),
  courier('Vesper','Osprey','Eclipse','cut','A dense crescent cuts through a light ring.',
    ['#334182','#485cba','#ceeeff','#ff516e'],215,22,80,3,0,1,47,75),
]);

// Reaction interval in ticks, preferred distance in pixels, defence, cast and leap
// tendency. A court's law applies to both seats, even in local play.
function stop(name, rival, law, hint, react, spacing, guard, cast, jump, colors) {
  return Object.freeze({name,rival,law,hint,react,spacing,guard,cast,jump,colors:Object.freeze(colors)});
}
export const COURTS = Object.freeze([
  stop('Ferry Lights',1,'Open court','Duck a high ring. Close the gap with a step palm.',
    26,74,8,42,10,['#292371','#dd4280','#ffb34a','#76285f','#361a52','#17132e']),
  stop('Jetty Nine',2,'Long dash','Double-tap a direction. Jump over Kite’s low skimmer.',
    24,40,14,30,19,['#163b68','#0f919f','#ffe3a0','#177e87','#12455f','#111e3d']),
  stop('Cloud Cinema',3,'High jump','Higher jumps open a path above Nix’s wave. Steer in the air.',
    22,126,22,55,46,['#302360','#8063ca','#faa6c3','#754889','#3f376b','#201739']),
  stop('Copper Yard',4,'Heavy landings','Air attacks hit harder. Step under Loam’s slow arch.',
    20,42,30,41,30,['#6c254b','#ec592d','#ffce58','#b24535','#692835','#24162d']),
  stop('Lantern Arcade',5,'Chain bonus','Earn extra charge on every linked hit. Counter the double cast.',
    18,57,36,53,26,['#16356a','#5855b5','#ff8388','#7e397c','#3d235d','#1f143f']),
  stop('Mirror Lake',6,'Mirror bonus','Reflections fill a whole bar. Counter right before contact.',
    16,137,44,70,23,['#122d47','#0c8a98','#b4ffd4','#186e76','#16445d','#0a223c']),
  stop('Pulse Garden',7,'Centre pad','Stand on the luminous pad for charge. Watch Koa’s delayed ring.',
    14,86,46,47,28,['#153454','#b04796','#ff9670','#83418b','#502960','#261541']),
  stop('Express Line',8,'Air dash','Double-tap once in flight. Pip’s ring follows your height.',
    12,55,54,42,52,['#242664','#354dbc','#75cafc','#404891','#302d72','#121536']),
  stop('Solar Steps',0,'Full charge','Both couriers start fully charged. Deflect the opening Nova.',
    10,69,62,61,34,['#49225d','#ea4380','#ffd168','#9e3662','#52274c','#241531']),
  stop('Midnight Crown',9,'Relay final','Every 12 seconds the law changes. Look for the next signal.',
    8,99,71,67,40,['#151333','#383488','#bf57a5','#4f347f','#281e5d','#100f2e']),
]);

export function law(s) {
  if (s.stage !== 9) return COURTS[s.stage].law;
  return ['Long dash','Mirror bonus','High jump','Air dash'][Math.floor(s.beat/(12*HZ))%4];
}
export const kit = f => CREW[f.id];
