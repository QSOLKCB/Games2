// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
const point=([x,z])=>({x:x*10,z:z*10});
const offset={N:[0,1],S:[0,-1],W:[-1,0],E:[1,0]};
const types={T:'tower',K:'kite',M:'mirror',B:'titan'};

// Survey chart in ten metre squares. Engines have linked guardians on
// their far side. Free patrols do not contribute to an engine's lock.
function basin(name,story,rule,seconds,interval,size,exit,engines,pods,patrols,blocks,hills){
  const guards=[];
  const sites=engines.map(([x,z,dir,list],id)=>{
    const [dx,dz]=offset[dir];
    for(const [i,type] of [...list].entries()){
      const gap=14+i*9;
      guards.push({kind:types[type],x:x*10+dx*gap,z:z*10+dz*gap,site:id});
    }
    return {...point([x,z]),id,online:false,progress:0};
  });
  for(const [x,z,type] of patrols)guards.push({...point([x,z]),kind:types[type],site:-1});
  const ruins=blocks.map(([x,z,w,d,h])=>({x:x*10-w/2,z:z*10-d/2,w,d,h}));
  return {name,story,rule,limit:seconds*HZ,period:interval*HZ,width:size[0]*10,
    depth:size[1]*10,start:point([10,2]),exit:point(exit),sites,pads:pods.map(point),guards,ruins,hills};
}

export const MISSIONS=[
  basin('Brass Horizon',
    'The last well is down to a trickle. Ride north to the brass turbine and wake the first rain engine.',
    'Hold Fire on the red tower. Stop on the engine ring for two seconds, then follow the cyan arch.',
    100,40,[20,20],[10,18],[[10,9,'N','T']],[[5,10],[14,14]],[[16,15,'K']],[
      [6,5,18,13,24],[14,6,20,22,32],[3,8,10,24,15],[17,11,14,15,19],
      [6,14,28,16,12],[12,15,9,10,22],[4,17,8,15,30],[18,5,8,20,16],
    ],[[4,10,5,11],[17,3,4,10],[9,14,5,5]]),
  basin('The Spillway',
    'The riverbed has become a road. Two rotors at opposite banks still answer the valley call.',
    'Track the circling Kite. A restored engine shelters you from squalls within 14 m. Hold Boost for long crossings.',
    120,32,[24,22],[19,20],[[4,7,'N','K'],[19,12,'N','T']],[[11,10],[16,18]],[[9,15,'T'],[15,6,'K']],[
      [7,6,16,25,18],[11,6,17,10,30],[8,13,26,10,17],[14,14,32,25,19],
      [12,18,14,19,36],[22,8,14,40,18],[5,18,16,20,26],[16,3,15,9,21],
    ],[[11,9,4,-6],[4,13,5,9],[20,17,5,11],[15,3,5,8]]),
  basin('Glass Orchard',
    'Silver fruit hangs over the salt flats. Some of it moves against the wind. The orchard needs both pumps.',
    'Use Scan to expose a Mirror before firing. Silver shells resist ordinary fire. Real seed pods glow cyan.',
    130,29,[24,24],[4,3],[[10,12,'N','M'],[4,17,'W','T']],[[17,9],[4,10]],[[17,16,'K'],[8,6,'T'],[20,8,'M']],[
      [5,5,11,23,25],[7,13,21,16,30],[14,10,24,40,21],[15,15,12,32,31],
      [19,19,28,15,11],[6,21,55,10,14],[20,4,45,11,21],[2,9,12,27,27],[10,19,18,8,22],
    ],[[10,6,4,5],[18,14,7,10],[3,12,4,8],[10,20,6,-6]]),
  basin('Split Needle',
    'Lightning cut the weather mast in two. Restore both halves and the old return line below the ridge.',
    'Each broken mast has a different guard. Raise Guard just before the white squall. It lasts three seconds.',
    145,26,[26,24],[12,21],[[20,6,'N','T'],[20,16,'N','M'],[6,16,'W','K']],[[15,16],[20,12],[6,20]],[[5,7,'K'],[12,13,'T']],[
      [15,7,35,18,12],[11,10,12,28,46],[14,11,9,16,41],[8,10,13,16,26],
      [4,12,16,20,19],[23,12,20,50,24],[7,21,30,10,16],[16,20,17,15,20],
    ],[[10,11,5,15],[22,12,4,-5],[15,17,5,6],[6,6,5,8]]),
  basin('Vulture Loop',
    'The dispatch ring is a nest of wind riders. Patch the three terminals before the line runs dry.',
    'Kites circle in pairs with other machines. Pulsing Scan improves damage. Ease off Fire to cool the coil.',
    155,24,[26,26],[22,3],[[5,9,'N','TK'],[5,20,'N','M'],[21,20,'E','K']],[[5,15],[13,20],[21,12]],
    [[17,15,'K'],[22,8,'T'],[10,17,'K']],[
      [9,7,17,32,29],[14,5,36,14,12],[17,10,28,18,20],[11,14,56,22,31],
      [7,17,17,13,14],[15,17,12,18,40],[24,15,12,37,27],[12,23,35,16,28],[2,14,12,32,16],
    ],[[5,13,5,-6],[14,11,8,17],[21,6,5,10],[13,20,6,7]]),
  basin('A Long Shadow',
    'A walking refinery has taken root in the canyon. The valley below it has forgotten the sound of rain.',
    'The Titan sends waves of three. Break away to cool, then bring down its remaining plates. Collect cyan pods for repairs.',
    170,22,[28,26],[25,23],[[10,8,'N','M'],[10,19,'N','B'],[22,19,'E','T']],[[10,13],[18,19],[24,9]],
    [[5,10,'K'],[14,16,'T'],[20,12,'K'],[23,5,'M']],[
      [7,6,24,30,28],[14,7,28,25,40],[6,14,24,60,29],[13,13,16,25,37],
      [18,15,15,43,18],[9,23,40,12,17],[16,23,28,20,31],[25,13,16,35,30],[20,7,12,26,18],
    ],[[8,11,5,7],[19,14,5,16],[15,21,4,-6],[24,6,6,12]]),
  basin('White Freight',
    'A dust tide has buried the expressway. Four rain engines mark the old stations, with a false gleam on the north spur.',
    'Clear both guardians at the junction. The storm returns every 20 seconds. Reserve charge for the long crossing.',
    185,20,[28,28],[5,25],[[4,8,'N','K'],[14,8,'E','MT'],[23,18,'N','T'],[12,18,'W','M']],
    [[9,8],[20,8],[18,18],[5,21]],[[16,15,'K'],[7,14,'T'],[21,23,'K']],[
      [8,5,14,15,26],[12,4,23,13,14],[17,5,30,12,22],[7,11,15,20,20],
      [12,13,39,20,24],[19,13,38,17,32],[25,9,11,38,20],[3,19,14,60,22],
      [10,22,40,18,19],[16,24,40,36,38],[24,25,39,12,20],
    ],[[6,13,5,11],[20,10,6,-7],[17,21,6,9],[3,23,5,6],[12,4,4,4]]),
  basin('Sunken Crown',
    'Old aqueducts form a bowl around the lake. Restart the perimeter and let the basin fill from its lowest point.',
    'Mirrors guard the rim. Strike from the slopes or use the broken banks to interrupt incoming sparks.',
    195,19,[30,30],[15,14],[[10,10,'N','MT'],[24,10,'E','K'],[24,24,'N','B'],[8,24,'W','M']],
    [[18,10],[24,17],[15,24],[8,17]],[[20,16,'T'],[12,20,'K'],[5,10,'T'],[16,7,'K']],[
      [6,6,35,12,21],[14,6,20,30,37],[21,5,18,31,21],[27,16,17,55,43],
      [19,13,34,10,15],[20,20,38,20,29],[12,17,43,27,14],[5,18,15,53,36],
      [17,27,85,13,31],[4,26,14,45,24],[28,7,12,22,15],[15,22,9,12,20],
    ],[[15,15,9,-10],[24,22,5,8],[6,20,5,8],[12,6,5,6],[21,12,5,6]]),
  basin('The Dry Fleet',
    'The hulls in this harbour once carried weather from pole to pole. Five engine bells still hang among the wrecks.',
    'Choose your route. Refuel on the outer bays. Save Scan for the double escorts and the mirrors.',
    215,18,[32,30],[15,26],[[4,7,'N','M'],[4,19,'N','KT'],[15,19,'E','M'],[26,7,'N','B'],[26,21,'N','TK']],
    [[4,13],[10,19],[15,7],[26,14],[20,26]],[[10,11,'K'],[19,16,'T'],[21,9,'K'],[9,24,'M']],[
      [8,7,25,50,23],[15,4,34,12,41],[19,5,19,20,22],[7,15,17,40,24],
      [12,12,13,66,29],[18,12,16,48,30],[23,13,26,62,21],[22,20,34,16,35],
      [29,17,15,97,16],[11,22,36,18,19],[17,23,56,16,12],[6,26,38,18,43],
      [24,28,45,13,28],
    ],[[8,11,6,13],[16,17,6,-6],[24,14,7,10],[22,24,6,10],[5,24,5,8]]),
  basin('A Sea of Sky',
    'Clouds gather in the last reservoir. Wake all six engines. There is no contract for this delivery. The rain belongs to everyone.',
    'Two Titans, hidden Mirrors and fast squalls guard the last arch. A restored ring can shelter you while Scan recharges.',
    240,16,[32,32],[15,29],[[10,8,'N','KT'],[23,8,'E','M'],[23,18,'N','B'],[6,18,'W','MT'],[6,26,'N','K'],[24,26,'E','BM']],
    [[16,8],[23,13],[15,18],[6,22],[14,26],[28,12]],[[5,9,'K'],[15,13,'T'],[19,22,'K'],[29,20,'T']],
    [[6,4,22,20,36],[14,4,15,48,26],[19,5,37,18,17],[27,6,28,20,31],[7,13,32,32,24],
      [12,14,37,27,40],[18,12,40,20,16],[26,14,17,32,30],[3,22,24,26,36],[11,22,47,15,23],
      [17,21,20,15,37],[23,23,22,15,21],[28,24,15,22,33],[11,29,22,17,30],[20,30,36,18,26]],
    [[7,15,7,12],[17,5,4,-4],[22,14,4,6],[16,19,6,-7],[7,24,5,10],[23,27,6,9]]),
];

export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.futureshock.best.v1.'+i;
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
