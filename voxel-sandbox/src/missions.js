// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
export const MATERIALS=['Air','Basalt','Moss','Shale','Amber','Tide','Rose','Brass','Prism','Coil','Flare','Sun core','Receiver'];
export const RECIPES={7:[4],8:[5,3],9:[4,5],10:[6,4,5]};

// Face-connected networks can take any path between the specified sockets.
// Coordinates are east, height, south. Some sockets begin buried.
function chart(name,seed,energy,story,rule,core,ends,pattern){
  const plan=pattern.map(([x,y,z,id,cover=0])=>({x,y,z,id,cover}));
  return {name,seed,energy,story,rule,core,ends,plan};
}
export const MISSIONS=[
  chart('Honey Wharf',401,10,
    'Two plates went missing from the ferry slip. Help the lantern keeper call the first boat home.',
    'Dig amber, craft two brass. Use Plan then Build for each socket.',
    [6,6,8],[[9,6,8]],[[7,6,8,7],[8,6,8,7]]),
  chart('Mirror Quarry',925,14,
    'A landslide buried the lighthouse lens. Recover the shale from its own foundations.',
    'Clear the buried sockets. Prism needs tide and shale. Scan finds the missing ingredient.',
    [8,4,5],[[8,4,9]],[[8,4,6,8,3],[8,4,7,8,3],[8,4,8,7]]),
  chart('Larkspur Lift',219,16,
    'The mail lift must climb two levels to reach a nesting colony.',
    'Stack coils vertically. The slice follows Plan, even through overhangs.',
    [5,5,8],[[8,7,8]],[[6,5,8,7],[7,5,8,7],[7,6,8,9],[7,7,8,9]]),
  chart('Split Harvest',8061,19,
    'The terraces share a single sun core. Wake both terraces without breaking the trunk.',
    'Build two branches. Receivers accept current on any face.',
    [5,5,7],[[8,5,5],[8,5,9]],
    [[6,5,7,8,3],[7,5,7,8],[8,5,7,9],[8,5,6,7],[8,5,8,7]]),
  chart('Copper Hollow',558,17,
    'One strip of the old cable rotted away. The engineers left its route up to you.',
    'Bridge unmarked gaps too. Fill the space between the brass plates with any conductor.',
    [4,4,9],[[10,4,9]],[[5,4,9,7],[7,4,9,7],[8,4,9,10,6],[9,4,9,10]]),
  chart('Deep Choir',90344,21,
    'Descend below the aquifer to restart the echo chamber. The shaft is packed with blue ore.',
    'The two markers on column 7,8 span three levels. Add the missing middle conductor.',
    [6,6,8],[[10,3,8]],[[7,6,8,9],[7,5,8,9,5],[7,3,8,8,3],[8,3,8,8,5],[9,3,8,7]]),
  chart('Glass Orchard',7851,24,
    'Suspend a growing rack between two orchards. Leave the roots open to the sky.',
    'A shared riser above the core can feed both high branches.',
    [8,5,8],[[5,7,8],[8,7,11]],
    [[8,6,8,10],[7,7,8,8],[6,7,8,8],[8,7,9,9],[8,7,10,9]]),
  chart('Furnace Bend',3391,25,
    'The kiln feeds a dye bath around the corner and a steam vent above it.',
    'Bridge two gaps. Check the column coordinates as the line turns south.',
    [4,4,6],[[8,4,10],[8,6,6]],
    [[5,4,6,9,4],[7,4,6,9],[8,4,6,10,6],[8,5,6,10],[8,4,7,8],[8,4,9,8,3]]),
  chart('Night Weave',127,27,
    'Reconnect the three market tents before the lantern festival.',
    'Each arm needs a bridge. Stretch your batches by using leftover conductors.',
    [8,6,8],[[4,6,8],[8,6,4],[12,6,8]],
    [[7,6,8,10],[5,6,8,9],[8,6,7,8,5],[8,6,5,8,3],[9,6,8,10],[11,6,8,9]]),
  chart('Crown of Day',999983,40,
    'Bring light back to the sky forge, the meadow and the old mine in one continuous circuit.',
    'Connect the central stack from level 3 to 8, then bridge the three arms.',
    [8,5,8],[[4,8,8],[8,3,12],[12,5,8]],
    [[8,3,8,10,6],[8,3,9,8,3],[8,3,11,8,5],[9,5,8,7],[11,5,8,7],
      [8,6,8,10],[8,8,8,9],[7,8,8,9],[5,8,8,10]]),
];

export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.voxel-sandbox.best.v1.'+i;
  function read(i){
    let raw;
    try{raw=storage().getItem(key(i));}catch{temporary=true;}
    return Math.max(local[i],typeof raw==='string'&&/^[1-9][0-9]{0,4}$/.test(raw)?Number(raw):0);
  }
  function save(s){
    if(s.phase!=='won'||!Number.isInteger(s.stage)||!MISSIONS[s.stage]||
      !Number.isSafeInteger(s.score)||s.score<=0||s.score>99999)return;
    local[s.stage]=Math.max(read(s.stage),s.score);
    try{storage().setItem(key(s.stage),String(local[s.stage]));}catch{temporary=true;}
  }
  return {read,save,get temporary(){return temporary;}};
}
