// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
const bearing={N:[0,1],E:[1,0],S:[0,-1],W:[-1,0],C:[0,0]};
const point=(origin,[x,z],n=1)=>({x:origin.x+x*n,z:origin.z+z*n});
const kinds={'':'imp',w:'whirl',d:'duet',m:'maestro'};

// Floor plans in local cells. Two crew marks, then scenery columns.
// Keep the central aisles free for a clear view from the recording seal.
const plans=[
  [[-2,1],[2,1],[-3,-2],[3,-2],[-3,3],[3,3]],
  [[2,2],[-2,-2],[-2,2],[-2,3],[2,-2],[2,-3]],
  [[-3,-2],[3,2],[-2,-1],[-2,-2],[-2,2],[2,-2],[2,1],[2,2]],
  [[2,-3],[-3,2],[-2,1],[-2,2],[2,-1],[2,-2],[3,3],[-3,-3]],
  [[-3,3],[3,-3],[-2,2],[-1,2],[2,2],[2,1],[2,-2],[1,-2],[-2,-2],[-2,-1]],
  [[3,-2],[-3,2],[-2,-2],[-1,-2],[-2,-3],[-3,-3],[2,2],[1,2],[2,3],[3,3]],
];
function trial(name,story,rule,seconds,path,exitDir,scenes){
  const locations=[{x:0,z:0}];
  for(const d of path)locations.push(point(locations.at(-1),bearing[d],8));
  const lowX=Math.min(...locations.map(p=>p.x)),lowZ=Math.min(...locations.map(p=>p.z));
  const width=Math.max(...locations.map(p=>p.x))-lowX+9;
  const depth=Math.max(...locations.map(p=>p.z))-lowZ+9;
  const grid=Array.from({length:depth},()=>Array(width).fill('#'));
  const draw=(p,t)=>{grid[Math.floor(p.z)][Math.floor(p.x)]=t;};
  const cast=[];
  const rooms=locations.map((p,id)=>{
    const c={x:p.x-lowX+4.5,z:p.z-lowZ+4.5};
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)draw(point(c,[i,j]),'.');
    const [layout,anchor,company]=scenes[id],plan=plans[layout];
    const seal=point(c,bearing[anchor]);
    const marks=plan.slice(0,2).map(offset=>point(c,offset));
    const door=path[id]?point(c,bearing[path[id]],4):null;
    if(door)draw(door,'D');
    for(const offset of plan.slice(2))draw(point(c,offset),'#');
    // Capitals ask for a Star. Lower case asks for a Moon.
    for(const part of company.split(' ')){
      const direction=part[0].toUpperCase();
      const home=point(seal,bearing[direction],2);
      cast.push({...home,room:id,id:cast.length,kind:kinds[part.slice(1)],tone:Number(part[0]!==direction)});
    }
    return {id,...c,marks,seal,door,done:false,progress:0};
  });
  return {name,story,rule,limit:seconds*HZ,width,depth,grid:grid.map(row=>row.join('')),
    start:point(rooms[0],bearing.S,3),exit:point(rooms.at(-1),bearing[exitDir],3),rooms,cast};
}

export const MISSIONS=[
  trial('House Lights',
    'The Lantern School simulates a runaway puppet show. Bring two scenes to a quiet close with your robot crew.',
    'Send Pip and Lune to their marks. Cast Star on the first Imp, then stand on the white seal. In room two, swap to Moon.',
    85,'N','N',[[0,'C','N'],[1,'C','n']]),
  trial('Paper Moon',
    'The moon prop has split into two bright voices. Gather a recording of the full chorus before the curtains fall.',
    'Turn towards each symbol. Pip strengthens Stars and Lune strengthens Moons while posted. Call both for each new scene.',
    90,'E','N',[[1,'C','n E'],[2,'C','W n']]),
  trial('The Roundabout',
    'A wind-up acrobat is orbiting the empty orchestra pit. Guide the crew past the pillars to recover the missing reel.',
    'Whirls turn in small circles. Hold Cast while the symbol matches. Follow the white seal to frame the record.',
    105,'NE','E',[[2,'C','Nw'],[0,'E','E nw'],[3,'C','nw W']]),
  trial('Velvet Weather',
    'The painted sky rains ribbons. The archivist needs all three scenes to learn how the storm entered the hall.',
    'A Duet swaps symbols after each match. Tap once, check the new symbol, then swap before casting again.',
    115,'EN','W',[[3,'C','Nd'],[1,'W','n W'],[0,'C','wd Ew']]),
  trial('Box Seats',
    'Another troupe has joined the exercise. The masks have a quarrel about who should sing the final note.',
    'Recall a posted helper with its own button to recover focus nearby. Send it back to the mark to complete a record.',
    125,'WN','E',[[4,'C','N e Wd'],[1,'N','Nw e'],[2,'C','ed Nw s']]),
  trial('Clockwork Matinee',
    'A conductor in a brass mask is trying to end the show early. Restore the whole matinee before the final chime.',
    'A Maestro needs both robots on their marks before it accepts light. Like a Duet, it changes symbol after each match.',
    140,'NNE','S',[[0,'C','nm'],[3,'C','Wd S'],[1,'S','s Ew'],[2,'C','Nm e']]),
  trial('The False Wing',
    'The hall turns back on itself. Leave a reel in each wing so the director can reconstruct the rehearsal.',
    'Use the chart to follow the recording order. A white ring marks the place to record after every voice is settled.',
    150,'ENW','N',[[5,'C','Nw w'],[0,'W','W Sd'],[4,'C','ed Sm'],[2,'C','nw Em w']]),
  trial('Blue Interval',
    'The chorus has forgotten the interval. Quiet the repeating parts and save the silence between them.',
    'Read the symbols in both side aisles. A missed cast drains focus. Release Cast while turning.',
    165,'WNN','E',[[2,'C','ed nw S'],[1,'N','Nw wd'],[3,'C','Em sd W'],[4,'C','Nm e Sw']]),
  trial('The Copper Maze',
    'Two rival conductors have put the theatre in a loop. The robots need five complete records to end it.',
    'The troupe changes room after every recording. Keep moving while the crew travels to the next pair of marks.',
    180,'NENW','W',[[1,'C','Nm w'],[2,'C','Ww sd E'],[0,'E','Em N'],[5,'C','nd Ww s'],[3,'C','Wm ed Nw']]),
  trial('Closing Night',
    'The Lantern School opens every wing. Return five clean films and lead your companions into the green applause.',
    'Two Maestros share the last stage. Watch each change, call both partners and leave time for the final seal.',
    200,'ENNE','N',[[4,'C','Nw ed W'],[1,'N','Nm wd'],[5,'C','Wm Sw ed'],[3,'C','nw Ed Wm'],[4,'C','Nm ew Sm wd']]),
];

export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.tacticalresponse.best.v1.'+i;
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
