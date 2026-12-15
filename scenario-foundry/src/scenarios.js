// SPDX-License-Identifier: Apache-2.0
import {validate} from './format.js';

function plate(name,goal,rounds,rows,event='calm',period=2,quota=1) {
  return validate({version:1,name,goal,rounds,quota,event,period,rows});
}

// The harbour newspaper travels with the flood. Each chart restores one
// part of the printing process, from the first colour to the final post.
export const MAPS=Object.freeze([
  plate('First Impression','stamp',6,[
    '...~~..#.',
    '.#..o...o',
    '..#..~M..',
    '.H..o....',
    '..~.#..#.',
    '.S..~.M..',
    '..#....o.',
  ]),
  plate('Lockkeeper','stamp',9,[
    '..o.#..Mo',
    '.#..#..#.',
    '.H.~=..~.',
    '.#..#M.o.',
    'BS#.#.##.',
    '...M#..M.',
    '+..o=...o',
  ],'gust',3),
  plate('Wet Edition','hold',7,[
    '...#..M..',
    '.S..o.~..',
    '.##..~#..',
    '...o~o..M',
    '.##.~~#..',
    '.B..o..o.',
    '...#..M..',
  ],'flood',2,3),
  plate('The Lost Letters','parcel',10,[
    '..~..#..>',
    '.H$..#.M.',
    '.#..~....',
    '...##.##.',
    '.#.M~..#.',
    '.BS.#.$M.',
    '....#....',
  ],'hatch',3),
  plate('Blue Quarry','stamp',10,[
    'o.#.o.M.o',
    '~.#.#.#..',
    'M.=..~###',
    '.##.S.=.o',
    '..#H..#..',
    'o.=.B.#M.',
    '.M#..+.o.',
  ],'flood',2),
  plate('Four Corners','hold',10,[
    'o..M#.M.o',
    '.#..=..#.',
    '..~.#.~..',
    'M#So+oB#M',
    '..~.#.~..',
    '.#..=..#.',
    'o..M#.M.o',
  ],'hatch',2,4),
  plate('Long Post','parcel',13,[
    '$..~#...>',
    'M#..=.##.',
    '...+#..M.',
    '.##~###=.',
    'S...#.$..',
    'H#.M#..#M',
    'B$..=~...',
  ],'gust',2),
  plate('The Ebb Almanac','stamp',11,[
    '.o.M#M..o',
    '.##~=.##.',
    'o..~#..Mo',
    '.#~H+#.#.',
    'o..##~~.o',
    'M#.B~S.#M',
    '.o..#..o.',
  ],'hatch',2),
  plate('Moth Parliament','hold',11,[
    'M.o#o#o.M',
    '.#.=.=.#.',
    'o.M#.#M.o',
    'M~..+..~M',
    '.#.o#o.#.',
    '.H#.~.#S.',
    '.Mo.B.oM.',
  ],'gust',2,5),
  plate('The Tide Press','parcel',15,[
    '$..=#=..$',
    '.#M.#.M#.',
    'M..~>~..M',
    '###===###',
    '$M..#..M$',
    '.#~.+.~#.',
    '..HS.B...',
  ],'hatch',2),
]);

export const STORIES=[
  'The flood erased our harbour chart. Move Hare onto the first gold seal. Send Squid south, then end the round.',
  'Open the sluice with the brass key. A tailwind helps the moths every third round.',
  'Guard the colour plates. Squid can reach across gaps, but watch the pools when the tide rises.',
  'Two unsent letters surfaced. Collect one per printer and carry both to the striped post.',
  'Rescue the lithographs from the quarry. Bear crosses flooded ground without slowing.',
  'Keep four of the six plates teal. Repaint the old nests to stop the next brood.',
  'The letters are scattered on both banks. Open the lock to the post, then make room for the next courier.',
  'Complete the almanac before its pages drift apart. Work down both edges and mind the middle crossing.',
  'Hold five plates through five moth turns. The centre key opens shortcuts for both sides.',
  'Deliver all four corners of the atlas to the centre. Every printer can carry mail. Bring the press home.',
];

export function objective(map) {
  const n=map.rows.join('').split('o').length-1;
  if(map.goal==='stamp')return 'Land on all '+n+' gold seals.';
  if(map.goal==='hold')return 'Keep '+(Math.floor(n/2)+1)+' of '+n+' seals teal after '+map.quota+' moth turns in total.';
  return 'Land on each parcel, then on the post. Deliver all '+(map.rows.join('').split('$').length-1)+'.';
}
