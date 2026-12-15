// SPDX-License-Identifier: Apache-2.0
export const WIDTH=32, HEIGHT=20, SIZE=WIDTH*HEIGHT;
export const cell=(x,y)=>y*WIDTH+x;
export const col=i=>i%WIDTH;
export const row=i=>Math.floor(i/WIDTH);
export const xy=i=>[col(i),row(i)];
export const valid=i=>Number.isInteger(i) && i>=0 && i<SIZE;
export const d2=(a,b)=>(col(a)-col(b))**2+(row(a)-row(b))**2;
export const pad=i=>[i,i+1,i+WIDTH,i+WIDTH+1];

const corners=[[2,13],[28,4],[2,4],[28,13]];
// Each ridge is a hand-placed horizontal or vertical seam of opaque basalt.
// The colony shelves remain open for all four skirmish starting positions.
function sector(name,biome,story,mission,goal,level,foes,rotation,relays,seams,veins) {
  const starts=rotation.map(i=>cell(...corners[i]));
  const beacons=relays.map(p=>cell(...p));
  const ore=[...corners.flatMap(([x,y])=>[cell(x<16?x+3:x-2,y+1),cell(x,y<10?y-2:y+3)]),
    ...veins.map(p=>cell(...p))];
  const walls=[];
  for(const [x,y,w,h] of seams) {
    for(let dx=0;dx<w;dx++) for(let dy=0;dy<h;dy++) walls.push(cell(x+dx,y+dy));
  }
  const features=[...walls,...beacons,...ore,...starts.flatMap(pad)];
  if(new Set(features).size!==features.length || !features.every(valid)) throw Error('Sector overlap '+name);
  return Object.freeze({name,biome,story,mission,goal,level,foes,starts:Object.freeze(starts),
    beacons:Object.freeze(beacons),ore:Object.freeze(ore),walls:Object.freeze(walls)});
}
export const MAPS=Object.freeze([
  sector('Quiet Orbit','violet','A buried transmitter answers our arrival. Take its uplink before the rival expedition.',
    'link',34,'cadet',1,[0,1,2,3],[[12,11]],
    [[9,3,1,5],[14,14,6,1],[20,4,1,5],[22,12,2,2]],[[14,7],[19,11]]),
  sector('Kiln Basin','ember','Fuel the evacuation launches. Only crystal returned to a Nexus counts towards the contract.',
    'freight',1000,'cadet',1,[2,3,0,1],[[14,6],[17,14]],
    [[7,9,5,1],[14,10,4,1],[20,9,5,1],[16,2,1,4],[15,14,1,4]],[[10,6],[21,13],[17,8]]),
  sector('Fern Divide','moss','Wake the garden satellites on both sides of the split ridge. A third uplink overlooks the pass.',
    'link',86,'cadet',1,[0,1,2,3],[[10,12],[16,8],[22,7]],
    [[8,3,1,6],[12,5,1,5],[17,11,5,1],[22,12,1,5],[15,1,1,3]],[[11,3],[20,15]]),
  sector('Rime Lens','ice','Trace the source of the false star. Break its Nexus before your own lens goes dark.',
    'siege',0,'cadet',1,[2,1,0,3],[[15,5],[16,14]],
    [[9,1,1,6],[22,1,1,6],[12,9,8,2],[6,12,4,1],[22,12,4,1]],[[11,4],[20,4],[15,12]]),
  sector('Glass Choir','salt','Two guilds want the same phase lattice. Finish both research tiers and transmit the pattern.',
    'science',44,'line',1,[0,1,2,3],[[11,13],[20,6]],
    [[7,6,6,1],[16,2,1,6],[15,12,1,6],[19,13,6,1],[10,9,3,1],[19,10,3,1]],[[13,10],[18,9]]),
  sector('Ternary Rift','violet','Three expeditions dispute the refuelling corridor. Keep more transmitters online than either rival.',
    'link',115,'cadet',2,[0,1,3,2],[[10,13],[16,6],[22,13]],
    [[8,6,1,5],[12,8,3,1],[17,8,3,1],[23,6,1,5],[15,12,2,5]],[[9,4],[22,4],[16,10]]),
  sector('Ash Exchange','ember','Win the outbound freight tender. A second mining crew can open the far shelves.',
    'freight',2400,'line',2,[2,3,1,0],[[9,7],[23,12],[15,9]],
    [[8,10,6,1],[18,9,6,1],[12,1,1,5],[19,14,1,5],[15,12,1,3],[16,5,1,3]],[[10,5],[21,14],[16,10]]),
  sector('Lichen Crown','moss','Two fortified colonies surround the crown. Use high flyers or thread the gaps between the spores.',
    'siege',0,'line',2,[0,2,1,3],[[10,9],[20,10]],
    [[6,8,1,4],[9,5,5,1],[13,6,1,4],[18,10,1,4],[18,14,5,1],[25,8,1,4],[15,2,3,1]],[[11,7],[20,12],[16,16]]),
  sector('Polar Echo','ice','Advance the archive to tier II in the polar night. Claim a beacon before the lattice can broadcast.',
    'science',96,'ace',2,[0,1,3,2],[[9,13],[16,5],[22,13]],
    [[8,5,4,1],[20,5,4,1],[9,9,5,1],[18,9,5,1],[15,13,2,5],[12,11,1,4],[19,11,1,4]],[[13,7],[18,7],[16,11]]),
  sector('The Dawn Array','salt','Complete the array as four flotillas converge. The central transmitter sees all four approaches.',
    'link',180,'ace',3,[0,1,3,2],[[9,13],[9,6],[16,10],[22,6],[22,13]],
    [[12,3,1,5],[19,3,1,5],[12,12,1,5],[19,12,1,5],[7,9,4,2],[21,9,4,2],[15,5,2,1],[15,14,2,1]],[[13,9],[18,10],[16,2],[16,17]]),
]);
export function objective(m) {
  if (m.mission==='siege') return 'Destroy all hostile Nexuses';
  if (m.mission==='freight') return 'Deliver '+m.goal+' crystal to your Nexus';
  return (m.mission==='science'?'Research tier II, then earn ':'Earn ')+m.goal+' signal from beacons';
}
