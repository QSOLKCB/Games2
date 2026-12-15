// SPDX-License-Identifier: Apache-2.0
export const HZ=20,CELL=24,SIDE=15;
export const KITS=[
  {name:'Delta',speed:15,turn:1.56,power:26,draw:11,warm:19,cool:9,charge:10,armour:1,
    note:'Twin coils · steady gait and pulse. A balanced first run.'},
  {name:'Kite',speed:18,turn:1.85,power:21,draw:8,warm:14,cool:12,charge:12,armour:1.15,
    note:'Light frame · faster feet, lighter pulse and armour. Cool on the move.'},
  {name:'Mesa',speed:12,turn:1.34,power:38,draw:15,warm:26,cool:8,charge:9,armour:.75,
    note:'Foundry frame · heavy pulse and armour. Allow more time for each turn.'},
];
export const MACHINES={
  skimmer:{hp:42,speed:9,reach:94,damage:9,delay:42},
  walker:{hp:76,speed:6,reach:110,damage:13,delay:50},
  warden:{hp:92,speed:0,reach:126,damage:14,delay:46},
  colossus:{hp:172,speed:4.5,reach:132,damage:19,delay:52},
};
const types={R:'relay',S:'rescue',C:'core',X:'exit'};
function layout(name,weather,limit,brief,rule,start,blocks,patches,tasks,bots,depots){
  return {name,weather,limit:limit*HZ,brief,rule,start,blocks,patches,
    tasks:tasks.map(([k,x,z,title])=>({kind:types[k],x,z,name:title})),bots,depots};
}

// Coordinates are cells in a 13 by 13 playable district bordered by a seawall.
// Buildings use [x,z,width,depth,style]. Flats use the same format, with
// negative width for hot slag. Every patrol starts on an open tile.
export const MISSIONS=[
  layout('Salt Pier','fair',110,
    'The tide gates have gone silent. Walk Delta to the harbour mast, send a test signal and return to the west slip.',
    'Hold Guide and Forward to follow the dashed route. Stop in the ring and hold Link. Track a hostile and pulse when locked.',
    [7,13],[[2,9,3,2],[10,8,2,5],[1,4,5,2],[9,2,3,3],[4,1,2,1]],[[6,7,3,1]],
    [['R',7,6,'Harbour mast'],['X',2,7,'West slip']],
    [['skimmer',8,5],['walker',2,3]],[[5,8]]),
  layout('Caisson Row','flood',125,
    'The lift crew is stranded above the pumps. Carry their beacon to a working relay beyond the flooded switchyard.',
    'Water slows each stride but drains heat. Rescue links restore leg integrity and add a passenger load.',
    [2,12],[[4,3,2,8],[8,5,2,7],[12,1,2,2],[1,6,2,1],[6,1,2,1],[11,9,2,2]],
    [[1,8,3,3],[6,6,2,3],[9,3,4,2],[10,11,4,2]],
    [['S',2,3,'Lift crew'],['R',11,4,'Pump control'],['X',12,13,'Flood ferry']],
    [['skimmer',3,7],['walker',8,3],['warden',11,7],['skimmer',11,11]],[[6,4],[13,8]]),
  layout('Hot Stamp','heat',135,
    'Red slag has cut the tram loop. Recover the stamping code from a locked furnace core before the tram arrives.',
    'Silence the marked warden before linking its core. Slag heats your rig. Vent to shed heat at the cost of charge.',
    [12,12],[[10,5,1,6],[5,9,3,3],[1,5,2,4],[5,3,4,2],[12,2,2,2]],
    [[9,8,-4,2],[4,6,-4,2],[2,2,2,2],[8,12,3,1]],
    [['R',12,5,'Tram rail'],['C',6,6,'Furnace core'],['X',2,12,'Stamping yard']],
    [['walker',11,9],['skimmer',9,5],['warden',5,6],['walker',3,10]],[[9,3],[4,8]]),
  layout('Noon Shadow','brownout',155,
    'A grounded antenna drains the line. Close two breaker banks and bring home the signal crew.',
    'Half recharge away from relay rings. Ward trades energy for protection. Move to the cache diamonds for a full charge and repairs.',
    [7,13],[[3,10,3,1],[9,9,3,2],[6,4,2,5],[2,4,2,3],[10,2,1,4],[1,1,1,2]],
    [[4,8,7,1],[6,1,2,2],[9,6,-2,2]],
    [['R',12,11,'East bank'],['R',9,2,'High breaker'],['S',2,8,'Cable hands'],['X',1,12,'Dock ladder']],
    [['warden',12,8],['skimmer',13,5],['walker',8,1],['walker',3,3],['skimmer',4,9]],[[11,6],[5,3],[3,8]]),
  layout('Quarry Choir','surge',160,
    'A line of quarry machines is repeating the same two notes. Free both cores to recover the missing part of the song.',
    'The first colossus guards the gulch. Its second phase sends a spread. Use Ward during a volley and move across it.',
    [3,13],[[1,9,4,2,2],[6,7,3,5,2],[10,6,3,1],[3,3,2,4,2],[7,2,5,2,2]],
    [[5,8,-1,5],[10,8,4,2],[5,5,4,1]],
    [['C',3,8,'Bass chamber'],['C',10,5,'Treble chamber'],['X',12,12,'Hopper']],
    [['warden',2,8],['warden',11,5],['skimmer',6,4],['colossus',9,6],['walker',11,9],['skimmer',1,6]],[[5,7],[12,7]]),
  layout('Low Lanterns','fog',165,
    'The fog has swallowed the lower causeway. Trace two light keepers by their portable lamps and lift the causeway.',
    'Short tracking range. Use the chart for blind corners and centre the torso after a sharp turn.',
    [1,12],[[3,6,1,7],[6,2,2,8],[10,5,2,8],[1,3,3,1],[9,1,2,2],[5,12,3,1]],
    [[1,6,5,2],[6,10,7,1],[8,2,1,3],[12,7,-2,2]],
    [['S',2,5,'Pier keeper'],['S',5,10,'Lamp tender'],['R',9,3,'Swing bridge'],['X',13,11,'Last lantern']],
    [['skimmer',1,8],['walker',4,4],['warden',5,7],['walker',8,10],['skimmer',8,6],['skimmer',12,3],['warden',13,8]],
    [[4,8],[9,9],[12,5]]),
  layout('Cinder Orchard','heat',170,
    'Storm glass is forming over the desalination beds. Route three coolant feeds past the heat sinks.',
    'Hot ground blocks passive cooling. Pick a path between the furnaces or withdraw to the coolant channel.',
    [13,13],[[11,8,2,4],[7,10,2,3],[3,9,2,3],[2,4,2,3],[6,3,2,4],[10,2,2,4]],
    [[10,10,-1,3],[4,6,-7,2],[8,2,2,5],[1,8,2,3],[12,4,-2,3]],
    [['C',10,9,'Intake'],['R',4,8,'Valve row'],['C',5,2,'Main condenser'],['X',12,2,'Cistern']],
    [['warden',10,8],['warden',4,2],['walker',9,12],['walker',3,8],['skimmer',5,5],['colossus',9,2],['skimmer',12,6]],
    [[8,8],[5,4],[8,1]]),
  layout('Five Bells','brownout',185,
    'Five bells signal a stranded hospital. Restore its island grid before evacuating the final shift.',
    'Hold a reserve for links. Each complete relay refills the battery. Failed attempts retain partial calibration.',
    [2,13],[[4,10,6,1],[4,4,1,5],[7,6,5,2],[10,10,2,3],[1,2,2,2],[8,1,2,3],[12,3,2,1]],
    [[5,7,2,3],[12,8,2,4],[2,5,-2,2],[10,4,-2,2]],
    [['R',2,6,'Shore bell'],['C',7,3,'Hospital grid'],['S',6,9,'Night shift'],['R',12,9,'Bell tower'],['X',13,1,'Sky ferry']],
    [['skimmer',1,10],['warden',6,3],['walker',3,5],['colossus',5,7],['walker',8,9],['skimmer',13,6],['skimmer',10,3],['warden',12,5]],
    [[3,7],[6,5],[9,8],[13,4]]),
  layout('Gale Engine','surge',195,
    'The old turbine hall is turning against the tide. Break the feedback loop at both ends and get the engineers clear.',
    'Overdriven machines recover quickly. A damaged leg rig still walks. Use a cache to restore sprint capacity.',
    [8,13],[[5,8,2,5],[9,9,2,3],[12,5,1,6],[2,6,2,4],[6,4,4,2],[3,2,1,3],[11,1,2,2]],
    [[1,11,4,1],[7,7,-5,2],[4,3,5,1],[1,4,-2,2],[9,12,4,2]],
    [['C',8,8,'South rotor'],['S',2,11,'Wind crew'],['C',5,3,'North rotor'],['R',11,4,'Gale brake'],['X',13,12,'Dry slip']],
    [['warden',8,7],['warden',5,2],['colossus',4,11],['skimmer',1,7],['walker',5,6],['walker',10,3],['skimmer',12,4],['warden',13,8],['skimmer',11,12]],
    [[7,10],[1,5],[7,3],[13,6]]),
  layout('The Tidelock','storm',210,
    'The array has one tide left. Wake all three sea gates, bring the last tide keeper back and leave the coast a working dawn.',
    'The storm combines overdrive with hot ground. Pace each approach and break each core lock before extraction.',
    [7,13],[[4,9,2,3,2],[9,9,2,3,2],[7,6,1,5],[2,4,2,3],[5,3,1,4],[9,3,1,4],[11,4,2,3],[6,1,3,1]],
    [[1,8,-5,1],[9,8,-5,1],[5,7,5,1],[6,2,-3,1],[2,3,3,1],[10,3,3,1]],
    [['C',2,10,'Breakwater'],['C',7,3,'Tide engine'],['S',11,2,'Tide keeper'],['C',12,10,'Head gate'],['X',7,12,'Home lift']],
    [['warden',2,9],['warden',7,2],['warden',12,9],['walker',5,13],['skimmer',4,7],['walker',4,2],['colossus',6,4],['skimmer',8,5],['walker',10,4],['skimmer',13,7],['colossus',11,12]],
    [[3,12],[4,5],[8,3],[13,5],[11,11]]),
];

export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.mech-sim.best.v1.'+i;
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
