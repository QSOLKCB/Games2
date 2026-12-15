// SPDX-License-Identifier: Apache-2.0
import {defineAttack2D} from '../vendor/vanillajs/modules/combat2d/index.js';

// 4 subunits per drawing pixel. Clock, reach, stun and priority never depend on a pose.
export const HZ = 60;
export const SCALE = 4;
export const WIDTH = 1024 * SCALE;
export const ROUND = 45 * HZ;
export const GRIP = 100;
export const SLIP_TIME = 54;

function move(priority, windup, active, recovery, reach, damage, stun, force, extra = {}) {
  const spec = defineAttack2D({
    windup, active, recovery, reach: reach * SCALE, damage, knockback: force,
    offset: 98 * SCALE, halfWidth: 32 * SCALE, stun, invulnerability: 0, interruptible: true,
  });
  return Object.freeze({spec, priority, heat: 0, ...extra});
}

// Speed, radius and impulses in integer subunits. A distinct chassis also sets the
// basic moves, so a pilot's identity still matters while the drive recharges.
function athlete(id, name, style, colors, hull, speed, radius, jab, smash, grip, technique) {
  const [title, hint, recharge, params, extra] = technique;
  return Object.freeze({
    id, name, style, colors: Object.freeze(colors), hull, speed, radius: radius * SCALE,
    title, hint, recharge,
    light: move(2, jab[0], 3, jab[1], jab[2], jab[3], 10, 25, {heat: 19}),
    heavy: move(3, smash[0], 5, smash[1], smash[2], smash[3], 21, 37, {heat: 44}),
    grab: move(1, 7, 3, 26, grip[0], grip[1], 25, 42, {throw: true}),
    special: move(4, ...params, {heat: 55, ...extra}),
  });
}

// Light and heavy tuples are [startup, recovery, reach in px, damage].
// The last tuple is the complete special window [startup, active, recovery,
// reach, damage, stun, knockback] with its own game-owned behaviour.
export const FIGHTERS = Object.freeze([
  athlete('rivet', 'Rivet', 'Rushdown', ['#ff6031','#ffb335','#a73024'], 162, 21, 32,
    [5,10,96,8], [14,20,127,18], [63,16],
    ['Redline', 'Dash in behind a piston punch.', 245, [10,9,23,115,20,22,40], {drive: 49}]),
  athlete('trawl', 'Trawl', 'Grappler', ['#22c6c1','#91fff0','#147587'], 180, 15, 37,
    [7,12,93,9], [17,21,123,21], [78,22],
    ['Undertow', 'Catch a distant guard and switch sides.', 290, [13,5,28,117,25,26,36], {throw: true}]),
  athlete('zip', 'Zip', 'Evader', ['#f04c8a','#ffc8ca','#962c63'], 141, 26, 27,
    [4,9,91,7], [12,16,112,15], [59,14],
    ['Skip beat', 'Slip through a strike, then hit on the return.', 220, [12,4,17,112,16,16,16], {slip: 10, drive: 18}]),
  athlete('rime', 'Rime', 'Wall specialist', ['#77caff','#e5fbff','#4868b3'], 162, 19, 32,
    [6,10,99,8], [15,19,131,17], [63,17],
    ['Ice shelf', 'Skate forward and launch rivals into the rail.', 265, [16,6,24,136,18,30,78], {drive: 28}]),
  athlete('kiln', 'Kiln', 'Guard breaker', ['#ee3533','#ffcb55','#9a233e'], 171, 17, 35,
    [6,12,97,9], [16,23,130,20], [66,18],
    ['Flashover', 'Overheat an ordinary block in one hit.', 290, [19,6,28,145,23,21,30], {heat: 100}]),
  athlete('briar', 'Briar', 'Restorer', ['#7ed341','#e5fb70','#23755e'], 156, 21, 29,
    [5,11,101,8], [15,19,136,16], [64,15],
    ['Root tap', 'Recover 10 hull on a clean connection.', 345, [14,4,20,137,14,19,19], {heal: 10}]),
  athlete('prism', 'Prism', 'Outfighter', ['#b38aff','#ffc4fe','#5b4ab0'], 144, 20, 28,
    [6,12,115,8], [18,24,156,19], [58,15],
    ['Long exposure', 'Extend a telescoping arm across the gap.', 310, [21,6,30,248,21,22,25], {}]),
  athlete('pylon', 'Pylon', 'Anchor', ['#ffbf19','#ffed9e','#c16c25'], 196, 13, 39,
    [8,14,104,11], [21,25,145,25], [72,21],
    ['Pile driver', 'Brace through one strike before the slam.', 350, [24,7,27,152,26,28,49], {armor: true, drive: 16}]),
  athlete('vane', 'Vane', 'Whirlwind', ['#1378f4','#8bfaf8','#264087'], 150, 24, 29,
    [5,9,90,7], [13,17,128,16], [63,16],
    ['Backdraft', 'Pull the rival in for a close follow-up.', 240, [11,6,13,174,13,26,0], {pull: true}]),
  athlete('regent', 'Regent', 'Sentinel', ['#8854bd','#ffd961','#493b78'], 167, 19, 34,
    [6,11,106,9], [16,20,139,19], [68,18],
    ['Royal veto', 'Parry a strike during startup for an instant riposte.', 305, [18,6,25,134,19,22,35], {parry: true}]),
]);

function bout(name, rival, rule, brief, pace, guard, grab, drive, colors) {
  return Object.freeze({name, rival, rule, brief, pace, guard, grab, drive, colors: Object.freeze(colors)});
}

// pace = decision interval in ticks. Other weights are percentages checked
// against seeded draws, never a damage/health handicap or access to player input.
export const STAGES = Object.freeze([
  bout('Copper Quay', 1, 'quay', 'Stay outside Trawl’s grab. Heavy hits can slam a rival into the rail.',
    27, 9, 60, 18, ['#534277','#f58d66','#ffdf90','#a5555d','#503354']),
  bout('Parcel Run', 2, 'belt', 'The conveyor reverses every four seconds. Catch Zip after a dodge.',
    24, 19, 15, 32, ['#24478a','#68bcef','#ffe4a5','#5782b7','#27456d']),
  bout('Blue Cache', 3, 'ice', 'The frozen deck doubles knockback. Stay clear of the edges.',
    21, 23, 12, 40, ['#202f68','#46a1bc','#baffed','#588ac1','#293f70']),
  bout('Bell Foundry', 4, 'hot', 'Blocks run hotter here. Dodge Kiln’s overhead or interrupt it.',
    19, 24, 35, 45, ['#381e49','#cf3a3a','#ffb249','#95303f','#43243d']),
  bout('Sky Orchard', 5, 'spring', 'The centre vent cools guard heat. Contest it to deny Briar shelter.',
    17, 46, 25, 47, ['#196e88','#86ceba','#fff1a3','#529d85','#225772']),
  bout('Glass Exchange', 6, 'coil', 'The induction floor halves special recharge. Close on Prism quickly.',
    15, 38, 17, 72, ['#171753','#815ac0','#f990a1','#6c498f','#2f2b66']),
  bout('Vice Works', 7, 'vice', 'Rails close in for 20 seconds. A throw beats Pylon’s brace.',
    13, 45, 51, 49, ['#45436e','#c0827a','#f5ca78','#966568','#463a57']),
  bout('Gale Bridge', 8, 'gale', 'Watch the gust timer. Block to anchor against a gust every three seconds.',
    11, 51, 34, 60, ['#23397a','#ed7786','#ffc6a2','#805493','#342e68']),
  bout('The Red Mile', 0, 'rush', 'Double damage at one-third hull or 15 seconds. Stop Rivet’s dash.',
    9, 55, 42, 60, ['#39134c','#de4165','#ffba53','#983552','#402242']),
  bout('Crown Dynamo', 9, 'crown', 'The ring contracts, heats up, then surges. Throw Regent during Royal veto.',
    7, 64, 52, 67, ['#131c45','#594895','#efa271','#594084','#251d4e']),
]);
