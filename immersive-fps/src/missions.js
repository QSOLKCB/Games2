// SPDX-License-Identifier: Apache-2.0
export const HZ=20;
export const actions=['up','down','left','right','port','starboard','use','fire','surge','mend','map','wait'];

function deck(name,depth,limit,links,target,story,rule,log,rows){
  return {name,depth,limit,links,target,story,rule,log,rows};
}

// Each dial raises every letter in its link by one step in a three-note scale.
// The pressure bulkheads (D) open together on the first exact chord.
export const MISSIONS=[
  deck('Receiving Bell',62,90,['A'],'2',
    'The company sold the voices of the night shift. Your sister left a chime in the receiving hall.',
    'Pulse the red mite twice. Step onto A and Use twice. Walk over the chime beyond the seal. Use the lift marked X.',
    'Mira · They still pay us for the hours we cannot remember.',[
      '#############',
      '#..A..#..m..#',
      '#.###.#.###.#',
      '#@m..1D..t.X#',
      '#.###.#.###.#',
      '#.n...#.....#',
      '#############',
    ]),
  deck('Brass Exchange',135,110,['A','B'],'12',
    'A tram carries sealed memory drums down to the company vault. Follow the brass line.',
    'Collect the brass key to unlock both tram doors. B is south of the line. The lift needs two chimes.',
    'Mira · We labelled the spares so we could find ourselves again.',[
      '###############',
      '#..t#..A..#..X#',
      '#.#.#.###.#.#.#',
      '#@..1.L...D.2.#',
      '###.#.#.#.#.#.#',
      '#k..#.#.#.#.t.#',
      '#.#.###L###.###',
      '#.#...B..m#..n#',
      '###############',
    ]),
  deck('Condensers',221,118,['AB','B'],'21',
    'Two rooms ring when one wheel turns. The coolant pipes have begun singing back.',
    'Use the valve v to clear scalding steam or risk the shortcut. A raises both pitches. B raises only itself.',
    'Jori · At noon every pipe sings the same lost lullaby.',[
      '###############',
      '#v..#...B.#..n#',
      '##.##.#.#.#.#.#',
      '#@..1.~...#t#.#',
      '#.#.#~#.###D#.#',
      '#m#..~#...2...#',
      '###.#~#####D###',
      '#A..#...p.#.tX#',
      '###############',
    ]),
  deck('Night Dispatch',310,144,['A','AB'],'21',
    'A pulse in the dispatch wire. Mira has sent a crate to the wrong floor on purpose.',
    'The tram key is across the north catwalk. Surge sends a strong pulse down all four open lanes. Each costs one cell.',
    'Mira · The marker on the crate is the name of our street.',[
      '#################',
      '#...t..#....k...#',
      '#.####D#.###.##.#',
      '#X..#..#p..#..#.#',
      '#.#.#.###.###1#.#',
      '#2#.D...3..L....#',
      '#.###.#.###.#.#.#',
      '#..n#B#..m#.#.#@#',
      '#####.#.###L#.#.#',
      '#t...2..#A..#..t#',
      '#################',
    ]),
  deck('Milk Glass',415,150,['AB','BC','C'],'100',
    'The nursery windows have been painted white. Save the records before the night tide scrubs the glass.',
    'Three dials now share the line. Set A first, then B, then C. Take patches for the flooded loop.',
    'Jori · We scratched a window clear. There were whales below us.',[
      '#################',
      '#...#..t#..C...v#',
      '#.#D#.#.#.###.#.#',
      '#X#.3...#..~..#.#',
      '###D########~##.#',
      '#t..2..B..1.~..m#',
      '###.##.##.#~###.#',
      '#p..#..n#.#.#...#',
      '#.###.###.#.#.#.#',
      '#...A..2..#...#@#',
      '#################',
    ]),
  deck('The Dry Choir',530,164,['AC','B','BC'],'220',
    'The machines record their own harmonies here. Some sound almost like family.',
    'Choirs speed nearby machines while in your lane. The brass key is inside the pitch seal this time.',
    'Mira · The choir knows the moment I decided to leave.',[
      '###################',
      '#X...L.t#..v#...m.#',
      '###.###.#.#.#.###.#',
      '#n..#2..#.#.~.3..C#',
      '#####.###.#~#.###.#',
      '#t..2...D...#..p#.#',
      '#.###.#.#.#####.#.#',
      '#.k.#.#.#.B...1...#',
      '#####D###.###.#.#.#',
      '#A....1...#@..#..t#',
      '###################',
    ]),
  deck('Leasehold',680,176,['AB','BC','AC'],'020',
    'The company keeps a second copy of every lease engraved on the underside of the building.',
    'Cross-linked rings. Each dial moves two pitches. Track the changes on your chart. A warden guards the lease.',
    'Mira · Clause nine says even the echoes belong to them.',[
      '###################',
      '#t..#...A..#...#k.#',
      '#.#.#.###..#.###..#',
      '#.#.D...#1.#..2..m#',
      '###D###.#.###.#.###',
      '#X..4...#.~.3.#...#',
      '#.###.###~#.###.#.#',
      '#p.t#..n#~#.L..B#.#',
      '#######D#.#.#.###.#',
      '#..p#..2..#.#.#.t.#',
      '#.#.#.###.#L#.#.###',
      '#C#...#v..#...#..@#',
      '###################',
    ]),
  deck('Salt Engine',820,188,['ABC','BC','C'],'121',
    'The engine distils each recovered voice into a single market price. Stop the steam and find the originals.',
    'A sets all three rings. B drives the lower pair. The valve sits behind a tram lock. Save a cell for the engine room.',
    'Jori · Our first argument was worth eight tenths of a cent.',[
      '###################',
      '#k..#...#A..#t..#X#',
      '#.#.#.#.#.#.###.#.#',
      '#.#...#2..#..m#...#',
      '#.#####.#####.###D#',
      '#..1..#..p..#..4..#',
      '###.#.###.#####D###',
      '#v.L#..~.~..3...t.#',
      '###.###~#.#.#####.#',
      '#n..#...#.#L#...B.#',
      '#.#.#.###.#.#.###.#',
      '#C#..t.2..#@..#p..#',
      '###################',
    ]),
  deck('Double Entry',1012,211,['AC','ABC','C'],'211',
    'The archivist hid a second ledger in the freight loop. Recover it and cross back to the public relay.',
    'Find the tram key behind D. You must return to the west lift. Collect four chimes from both ledgers.',
    'Mira · One column for what they charged. The other for what it cost.',[
      '#####################',
      '#X..#t...#...p#....t#',
      '###L#.##.#.##.#.###.#',
      '#n..#..3.~..#.#D#...#',
      '#.####.#~##.#.#.#####',
      '#.2...L#....#.#4..#k#',
      '###.#.###.###.#.#.#D#',
      '#v..#..m#1#A..#D#...#',
      '###.###.#.#.###.###.#',
      '#B....#...#..3.~..#.#',
      '#.###.#####.##~##.#.#',
      '#.#..2...#..#t..#..t#',
      '#.###.##.#.##.#.###.#',
      '#...C..#...@..#..p..#',
      '#####################',
    ]),
  deck('The Listening Floor',1200,230,['AB','BC','AC'],'111',
    'Below the last invoice, a single lift goes up. Bring the voices to the surface. Mira will be listening.',
    'Cross the three rings, restore four chimes and reach the broadcast lift. Twin wardens guard the central recorder.',
    'Mira · If I forget, remind me I chose this.',[
      '#####################',
      '#A..~..3..#X...#..t.#',
      '#.##~##.#.####.#.##.#',
      '#p#...#.#..D.4...#k.#',
      '#.#.#.#.##.#.#.###.##',
      '#...#2#....#.#..p#..#',
      '###.#.#.####.#####D##',
      '#t..#..B.1...D.4..t.#',
      '#.###.###.#.###.###.#',
      '#.m.#.#v#.#...#n..#.#',
      '###.#.#L#.###.#####.#',
      '#C..2..~..#t.L..3..m#',
      '#.###.###.#.#####.#.#',
      '#...#..p.....@....#.#',
      '#####################',
    ]),
];
export function scores(storage){
  let temporary=false;
  const local=new Uint32Array(MISSIONS.length);
  const key=i=>'games2.immersive-fps.best.v1.'+i;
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
