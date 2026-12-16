// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
const scale=2.5;
const point=([x,z])=>({x:x*scale,z:z*scale});
const M='mint',G='gold';

// Coordinates on the architect's 2.5 m grid. Partitions are drawn
// between endpoints. A number in place of a tint is a prism toll.
function district(name,seconds,story,rule,size,start,exit,prisms,partitions,patrols,packs){
  const width=size[0]*scale,depth=size[1]*scale;
  const walls=partitions.map(([x,z,u,v,material='block',h=3.6])=>{
    const left=Math.max(0,scale*x-.5),near=Math.max(0,scale*z-.5);
    const right=Math.min(width,scale*u+.5),far=Math.min(depth,scale*v+.5);
    const lock=typeof material==='number';
    return {x:left,z:near,w:right-left,d:far-near,h,kind:lock?'lock':material,need:lock?material:0};
  });
  const nodes=prisms.map(([x,z,channel],i)=>({...point([x,z]),channel,id:i+1,progress:0}));
  return {name,story,rule,width,depth,limit:seconds*HZ,start:point(start),exit:point(exit),
    walls,nodes,packs:packs.map(point),patrols:patrols.map(([kind,x,z,u=x,v=z])=>({
      kind,from:point([x,z]),to:point([u,v]),
    }))};
}
export const MISSIONS=[
  district('Morning Lease',90,
    'Vanta rents the sunrise by the minute. Carry the first two fragments of daylight back to the roof gardens.',
    'Stay close to a matching prism for a moment. Shift to gold at the curtain. Reach the violet lift.',
    [12,14],[6,1],[9,13],[[6,3,M],[9,9,G]],[
      [2,2,3,5,'block',5],[9,2,10,4],[1,6,11,6,G],[3,8,5,11,'block',6],[8,11,11,11,2],
    ],[['eye',6,5],['skate',7,10,11,10]],[[2,9]]),
  district('Lime Arcade',95,
    'A row of shuttered stalls keeps the old fruit market in shadow. Return the vendors’ share.',
    'The north gate lifts after two prisms. Hold Map for lanes. Try a decoy to draw drones away.',
    [14,16],[7,1],[3,15],[[3,4,M],[11,5,G],[7,13,M]],[
      [5,2,5,6,M],[9,2,9,6,G],[6,5,8,6,'block',5],
      [0,8,14,8,2],[4,10,5,14],[9,10,10,14,'block',7],[6,11,8,11,M],
    ],[['eye',3,6],['skate',11,7,13,7],['eye',7,15]],[[1,4],[12,11]]),
  district('Reversal',100,
    'The tower clinic needs an unfiltered dawn. Circle the tram spine and come back to the south landing.',
    'Cut past the moving skates. Slow gives you three seconds of faster reactions while the job clock runs.',
    [14,17],[3,1],[11,1],[[3,9,G],[7,15,M],[11,8,G]],[
      [0,6,6,6,G],[6,0,8,12,'block',8],[8,6,14,6,G],[1,13,6,13,M],[8,13,13,13,2],
      [1,8,1,12],[12,10,13,12],[9,4,14,4,3],
    ],[['skate',2,5,5,5],['eye',3,11],['choir',10,15],['skate',9,7,13,7]],[[4,15],[13,2]]),
  district('Mirror Court',105,
    'The tax court split the city into four colors of debt. Its witness lights still remember the original sky.',
    'Cross the central atrium twice. A choir fires a three-way fan. Try circling behind the columns.',
    [16,16],[8,1],[8,15],[[3,4,G],[13,4,M],[13,12,G],[3,12,M]],[
      [5,0,5,7,G],[11,0,11,7,M],[7,5,9,7,'block',7],[1,8,6,8,2],[10,8,15,8,2],
      [5,9,5,15,M],[11,9,11,15,G],[7,9,9,11,'block',6],[6,14,10,14,4],
    ],[['eye',3,6],['eye',13,6],['skate',1,9,4,9],['choir',14,11],['eye',8,13]],[[8,4],[1,14]]),
  district('Lattice Line',110,
    'Catch the solar train before it crosses the canal. Four lights hang between the rails.',
    'Successive curtains share a roof. Leave each one fully before shifting. A blocked shift costs no energy.',
    [16,18],[2,1],[14,17],[[2,4,M],[13,6,G],[3,11,M],[14,15,G]],[
      [0,5,11,5,G],[5,1,7,3],[10,2,10,4,M],[5,8,16,8,2],[6,10,9,10,'block',7],
      [4,9,4,13,M],[0,13,10,13,3],[12,9,12,14,G],[5,15,10,16,'block',4],
    ],[['skate',2,7,10,7],['eye',14,6],['choir',3,9],['eye',8,12],
      ['skate',11,16,15,16],['eye',14,10]],[[13,3],[2,15]]),
  district('The Dividend',115,
    'The board holds a garden party under an artificial sun. Take its light back to street level.',
    'The Crown anchors the lift. Its twin flashes are staggered. Silence it before leaving.',
    [16,19],[8,1],[8,18],[[8,5,G],[3,10,M],[13,10,G],[8,15,M]],[
      [4,3,12,3,G],[4,4,5,7],[11,4,12,7,'block',6],[0,8,6,8,M],[10,8,16,8,G],
      [6,9,10,9,1],[6,11,10,12,'block',8],[0,13,16,13,3],[5,14,5,18],[11,14,11,18],
    ],[['eye',8,7],['skate',1,5,3,5],['choir',13,11],['eye',2,11],['crown',8,17]],[[5,10],[11,10]]),
  district('Blue Hour',120,
    'A co-op has opened the old ship lifts along the eastern facade. Connect both sides of the skyline.',
    'The exit is behind you. Distract the choir on the crossing or take the longer return lane.',
    [18,18],[3,1],[15,1],[[3,6,M],[5,15,G],[9,9,M],[14,15,G],[15,5,M]],[
      [6,0,7,12,'block',8],[11,0,12,12,'block',6],[0,9,6,9,G],[12,9,18,9,M],
      [7,12,11,12,M],[7,7,11,7,3],[8,3,10,4],[3,13,5,13,1],
      [12,13,17,13,4],[8,16,10,17],[14,3,18,3,5],
    ],[['skate',2,8,5,8],['eye',3,12],['choir',9,14],['eye',9,11],['skate',14,14,17,14],
      ['choir',15,7],['eye',13,4]],[[1,15],[9,5.5],[17,12]]),
  district('Pension Sky',125,
    'Thousands of seconds of light sit in a pension office above the cloudline. Return them before closing.',
    'The central court opens at three. Keep energy for the Crown beyond the west curtain.',
    [18,20],[9,1],[2,19],[[15,4,G],[3,5,M],[15,12,G],[9,11,M],[3,16,G]],[
      [6,2,6,7,M],[12,2,12,7,G],[8,5,10,7,'block',7],[0,8,18,8,2],
      [5,10,5,14,3],[7,9,11,9,3],[12,9,12,14,M],[4,15,15,15,G],
      [6,12,10,13,'block',7],[6,17,16,18],[1,13,4,13,G],
    ],[['choir',16,6],['skate',2,6,5,6],['skate',7,4,11,4],['eye',15,14],
      ['choir',8,10],['eye',3,10],['crown',3,18]],[[9,3],[17,13],[3,12]]),
  district('Six Windows',132,
    'A power cut leaves six apartment blocks on emergency light. Carry enough for every window.',
    'Move in a spiral. Three separate tolls open the return route. Skates cover the long east wall.',
    [20,20],[2,1],[10,10],[[3,6,M],[3,16,G],[10,18,M],[17,15,G],[17,4,M],[10,4,G]],[
      [0,9,6,9,G],[6,1,6,14,'block',7],[6,14,14,14,4],[14,6,14,14,'block',6],
      [7,14,7,20,2],[13,14,13,20,G],[14,12,20,12,3],[14,8,20,8,M],
      [12,0,12,6,G],[6,6,14,6,6],[8,8,8,12],[12,8,12,12],[1,12,2,13],[18,6,19,7],
    ],[['eye',3,8],['choir',4,14],['eye',6,17],['skate',11,16,11,19],
      ['choir',17,18],['skate',16,9,19,9],['eye',17,6],['eye',8,4],['choir',10,12]],[[2,17],[18,13],[15,3]]),
  district('Common Light',145,
    'Two Crowns keep the sun in escrow. Recover the last six shares and light every roof in the city.',
    'Break both Crown anchors. Swap lanes at the atrium, catch the last prism and meet the sunrise.',
    [20,22],[10,1],[10,21],[[4,5,G],[16,5,M],[10,10,G],[3,15,M],[17,15,G],[10,18,M]],[
      [7,0,7,7,G],[13,0,13,7,M],[8,6,12,6,2],[0,8,6,8,2],[14,8,20,8,2],
      [5,9,6,12,'block',7],[14,9,15,12,'block',8],[7,12,13,12,3],
      [0,13,6,13,M],[14,13,20,13,G],[5,14,7,16],[13,14,15,16],
      [0,17,20,17,5],[6,18,7,21,'block',5],[13,18,14,21,'block',5],[8,20,12,20,6],
    ],[['eye',4,7],['choir',16,7],['skate',8,4,12,4],['crown',10,11],
      ['skate',1,10,4,10],['skate',16,11,19,11],['choir',3,16],['eye',17,16],
      ['skate',8,15,12,15],['crown',10,19]],[[10,5],[1,15],[19,14],[9,18]]),
];
export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.cyber-fps.best.v1.'+i;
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
