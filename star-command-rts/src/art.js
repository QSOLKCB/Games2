// SPDX-License-Identifier: Apache-2.0
// Stellar Command's local pixel patterns. Team plate runs from H to M to L.
// Amber marks the crew's visors, bronze the skimmer frame and yellow the ore.
export const COLORS = Object.freeze(['#38f7db', '#ff624a', '#b4ef51', '#cf8aff']);

const plates = [
  ['#baffee', '#0daeb5', '#155475'],
  ['#ffc07b', '#cc2741', '#782344'],
  ['#efffa9', '#5fb535', '#29704a'],
  ['#f8cdff', '#8f55e5', '#522e8a'],
];
const metal = {
  '#': '#0d0f29', d: '#22294b', g: '#424f74', s: '#7586a2', i: '#b7ccdd',
  w: '#fff9ed', a: '#ffbf41', b: '#da682b', r: '#99392c', y: '#fff66b',
  c: '#68ff99', t: '#179f87', v: '#eea7ff', p: '#a764ed', _: '#070e2d83'
};
const teams = plates.map(([H, M, L], side) => ({...metal, H, M, L, T:COLORS[side]}));

// Cache the finite set of hulls. Rotation and effects never create new entries.
const atlas = new Map();
function tile(key, size, render) {
  let image = atlas.get(key);
  if (!image) {
    image = document.createElement('canvas');
    image.width = image.height = size;
    const brush = image.getContext('2d');
    render((ink, rows, x, y) => {
      for (const row of rows) {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '.') continue;
          brush.fillStyle = ink[row[i]];
          brush.fillRect(x+i, y, 1, 1);
        }
        y++;
      }
    });
    atlas.set(key, image);
  }
  return image;
}

function paint(c, image) {
  const r = image.width;
  c.drawImage(image, -r, -r, 2*r, 2*r);
}

const units = {
  harvester: [
    '..######..####',
    '.#HTTTTM##gia#',
    '#HMTTTTa#Mgg#',
    '#T#dddd#HTT#',
    '#M#gggg#HTTM#',
    '#M#dddd#T#aM#',
    '#M#gggg#T#aM#',
    '#T#dddd#MTTM#',
    '#M######LMT#',
    '#MMTTTTb#MLL#',
    '.#MTTTML##gba#',
    '..######..####'
  ],
  ranger: [
    '...#####',
    '..#HTTTM##',
    '.#sMTMM#ig#',
    '.#g#######',
    '#L#HTTTM###',
    '#M#TT##aw#M#',
    '#M#TM##aa#L#',
    '#L#LMbbr#dg#',
    '.#g#####gi###',
    '.#sTTTM#wwwia#',
    '..#TMM#ggggd#',
    '...###.#####'
  ],
  crawler: [
    '.###.....####',
    '#siM#...#iTTM#',
    '.#HL#..#dMM##',
    '..#g####g##',
    '.##HTTTTTM####',
    '#s#TMMMLL#iia#',
    '#g#M#TTTML###',
    '#a#L#TaaMMdgia#',
    '#g#M#TTTML###',
    '#s#TMMMLL#iia#',
    '.##MTTTTML####',
    '..#g####g##',
    '.#ML#..#gLL##',
    '#iLM#...#sMMb#',
    '.###.....####'
  ],
  kite: [
    '.##',
    '.#T##',
    '..#HT##',
    '..#MTTT##',
    '.##L#MTTH##',
    '#a#LL##MHTM##',
    '.#HTTTT###HTM##',
    '.#TTTMM#yyaHHTM#',
    '.#MTTTT###MTL##',
    '#b#LL##MTML##',
    '.##L#MTTM##',
    '..#LTTT##',
    '..#MT##',
    '.#M##',
    '.##'
  ],
  mender: [
    '....######',
    '..##HTTTTT##',
    '.#HTTM##MTTM#',
    '.#TT#dddd#TT#',
    '#HT#ddccdd#TT#',
    '#HT#ddccdd#TT#',
    '#T#dccwwccd#M#',
    '#T#dccwwccd#M#',
    '#TM#ddccdd#TM#',
    '#MM#ddccdd#TM#',
    '.#MM#dddd#TM#',
    '.#LMTM##MTML#',
    '..##LMTTML##',
    '....######'
  ],
  scout: [
    '........###',
    '.....###iT#',
    '...##HTTM#',
    '...#TM###',
    '.###LHHTT##',
    '#iTTT##aHTT##',
    '#aML#ywa#HHTM#',
    '#iTTM##bTMM##',
    '.###MTTTM##',
    '...#ML###',
    '...##MTTM#',
    '.....###sT#',
    '........###'
  ]
};

function craft(stamp, kind, side, laden) {
  const rows = units[kind];
  const left = Math.floor((16 - Math.max(...rows.map(r => r.length))) / 2);
  stamp(teams[side], rows, left, Math.floor((16 - rows.length) / 2));
  if (laden) stamp(metal, ['.wy.a', 'ayyyw', 'yyway', 'abyyb', '.bab.'], left+2, 5);
}

export function drawUnit(c, kind, x, y, side, angle, tick, active) {
  const laden = kind === 'harvester' && !!active;
  const image = tile(kind + side + Number(laden), 16, stamp => craft(stamp, kind, side, laden));
  const flying = kind === 'kite';
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(x), Math.round(y));
  c.fillStyle = metal._;
  c.fillRect(-8, 6, 18, flying ? 6 : 4);
  c.translate(0, flying ? -2+Math.round(Math.sin(tick*0.5)) : 0);
  // The healing sign stays upright regardless of the bearing.
  if (kind !== 'mender') c.rotate(angle);
  if (flying || kind === 'scout') {
    c.fillStyle = COLORS[side];
    c.fillRect(-16, -3, 8, 4);
    c.fillStyle = metal.w;
    c.fillRect(-14 - 2*(tick % 2), -2, 5, 2);
  }
  paint(c, image);
  c.restore();
}

// The Nexus surrounds a suspended star. The four vanes carry team markings.
const structures = {
  nexus: [
    '..............####',
    '.............#HwwT#',
    '...........##HTTTTM##',
    '......##..#HTT####TTM#..##',
    '....##TM##TT##gggg##TM##TT##',
    '...#HTTM#TM#ig####gs#TM#TTTM#',
    '..#HTTM#TL#g##.ww.##g#LM#MTTM#',
    '..#TTM#dL#d#.awwwa.#d#LL#MTTM#',
    '.#HTM#gg##..aywwya..##ggd#MTTL#',
    '.#TTM#si#..aywwayya..#isd#MTTL#',
    '.#TM#sgd#..yyyaaaab..#dgsd#MTL#',
    '.#ML#id##..byyaabbr..##dg#LLML#',
    '.#ML#s#dd#..baaarb..#dd#g#LLML#',
    '..#L#gd###...baab...###dg#LLL#',
    '..#d#d#sii##..bb..##iis#d#ddd#',
    '..#g###TTTMM######MTTTT###ggd#',
    '.#HM#LM###TTTTTTTTTT###LM#MTML#',
    '#HTM#TM#gg##########gg#MT#MTTM#',
    '#TTM#TL#iiaa######aaii#LT#MTTM#',
    '#TTM#LL#ggbb#wwww#bbgg#LL#MTML#',
    '#TML#dd#dddd#TTTT#dddd#dd#LMLL#',
    '.#ML###MT###L#LL#L###TM###LLL#_',
    '.#d#ig#MM#ww######ww#MM#gi#dd#_',
    '..#igg#LL#TTTTTTTTTT#LL#ggi##__',
    '...#sg#dd#MMMMMMMMMM#dd#gs##___',
    '....#####LL########LL#####____',
    '.....__#sg#gdgdgdgd#gsg#____',
    '.......#gd#dgdgdgdg#dg#____',
    '........###gggggggg###____',
    '..........##########____'
  ],
  foundry: [
    '...######............######',
    '..#HTTTTM#..######..#HTTTTM#',
    '.#TM####ML##gggggg##TM####ML#',
    '.#M#abba#L#s#dddd#s#M#abba#L#',
    '.#L#brrb#L#i#iaai#i#L#brrb#L#',
    '.#L#bbbb#L#s#gbbg#s#L#bbbb#L#',
    '..#MMMMM##dd######dd##MMMMM#',
    '.##LLLLL#iTTTTTTTTTTi#LLLLL##',
    '#iTML###ML##########LM###LMTi#',
    '#gTM#d#d#iwwwwwwwwwi#d#d#MTMg#',
    '#gTM#s#i#sg#sg#gs#gs#i#s#MTMg#',
    '#gTM#d#d#sg#sg#gs#gs#d#d#MTMg#',
    '#gTM#d#g#gd#gd#dg#dg#g#d#MTMg#',
    '#sHM#i#d#dd#dd#dd#dd#d#i#MTHs#',
    '#gTM#d#g##############g#d#MTMg#',
    '#gTM#i#d#abababababab#d#i#MTMg#',
    '#gTM#d#g#rrrrrrrrrrrr#g#d#MTMg#',
    '#gTM#i#d##############d#i#MTMg#',
    '#gTM#d#gsTTTTTTTTTTTsg#d#MTMg#',
    '#dML###gdMMMMMMMMMMMdg###LMLd#',
    '#dLL#ig###ggggggggg###gi#LLLd#',
    '.#dd#gg#i#d#d#d#d#d#i#gg#ddd#_',
    '.#ii#dd#T#d#d#d#d#d#T#dd#iii#_',
    '.#HTTTM#M#rrrrrrrrrr#M#MTTTH#_',
    '.#MTTML#M#bbbbbbbbbb#M#LMTTM#_',
    '.#LLLLL#L#gggggggggg#L#LLLLL#_',
    '..#####d#sgsgsgsgsgsg#d#####_',
    '....___#dgdgdgdgdgdgdg#_____',
    '.......################___'
  ],
  archive: [
    '............######',
    '..........##wwwwis##',
    '.........#i#pppppp#s#',
    '........#w#vvvvvvpp#s#',
    '.......#i#vvwwvvvppp#g#',
    '.......#w#vwvvvppppp#s#',
    '....##.#w#vvvvpppppd#g#.##',
    '...#TM##i#vvpppppddd#g##TT#',
    '..#HTM##i#ppppppddpp#g##TTM#',
    '..#TM#d#s#pppdddpppp#d#d#MML#',
    '.#HTM#g##g#dddppppp#d##g#MTML#',
    '.#TM#gd#d#gd######dg#dg#d#MML#',
    '.#TM#sd##g##sggggs##g##dg#MML#',
    '.#TL#ssig#TT######TT#gisg#LML#',
    '.#TL##iig#TTTTTTTTTT#gii##LML#',
    '..#M#d###i#LLMMMMMLL#i###d#ML#',
    '..#L#d#sgd##########dgsg#d#LL#',
    '.#HTT#d##iTTTTTTTTTTi##d#MTTM#',
    '#HTTL#d#gs#MMMMMMMM#sg#d#LMTTL#',
    '#TTM#d##g##LLLLLLLL##g##d#MTTL#',
    '#TM#iggg#iippvvvvppii#gggi#MTL#',
    '#ML#sgsg#sg#pppppp#gs#gsgs#LML#',
    '#LL#gdgg#dg########gd#ggdg#LLL#',
    '.#dd####dg#TTTTTTTT#gd####ddd#_',
    '..#TTTTM#d#MMMMMMMM#d#MTTTTM#__',
    '...#MMLL###gggggggg###LLLMM#_',
    '....#####_#dddddddd#_######__',
    '......____##########______',
    '..........__________'
  ],
  spire: [
    '.............####',
    '............#wTTM#',
    '.......##...#Tyya#...##',
    '......#HT#..#Tyya#..#TH#',
    '......#TT#..#TaaM#..#TT#',
    '.....#iTM#..#TaaM#..#MTi#',
    '.....#gTL#..#TbbM#..#LTg#',
    '.....#gML#..#TbbL#..#LMg#',
    '.....#gML#..#TrrL#..#LMg#',
    '.....#gLL###s####s###LLg#',
    '.....#gd#s#sMTTTTMs#s#dg#',
    '.....#ig#d#M######M#d#gi#',
    '......#g#M#H#ywwy#T#M#g#',
    '......#d#L#T#yaay#T#L#d#',
    '.....##d#L#M#abba#M#L#d##',
    '....#g#s#LL#brrrrb#LL#s#g#',
    '...#ig#gd#LM######ML#dg#gi#',
    '..#isd#gd#LLMMMMMMLL#dg#dsi#',
    '.#HTT###gd#LLLLLLLL#dg###TTH#',
    '#HTTM#i#sgd########dgs#i#MTTH#',
    '#TTM#sg##igs######sgi##gs#MTTM#',
    '#TML#gggg#sgsTTTTsgs#gggg#LMTM#',
    '#MLL#dgggd#sgMMMMgs#dgggd#LLMM#',
    '.#dd#dddddd##LLLL##dddddd#ddd#_',
    '..###TTTTTML######LMTTTTT###__',
    '....#MMMMLL#iaaaai#LLMMMM#___',
    '.....######gggggggg######___',
    '.......___##########______'
  ]
};

export function drawBuilding(c, kind, x, y, side, tick, active) {
  const image = tile(kind + side, 32, stamp => stamp(teams[side], structures[kind], 1, 1));
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(x), Math.round(y));
  paint(c, image);
  if (active) {
    const step = Math.floor(tick/2) % 4;
    c.fillStyle = metal['#'];
    c.fillRect(-11, 18, 22, 6);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i === step ? metal.w : COLORS[side];
      c.fillRect(-9 + 5*i, 19, 3, 4);
    }
  }
  c.restore();
}

const terrain = {
  violet: ['#9277c4', '#5c448e', '#412c65', '#251e45'],
  ember:  ['#de765c', '#a04647', '#702d40', '#3d1f38'],
  moss:   ['#86b68e', '#518175', '#325766', '#1b324e'],
  ice:    ['#9cc9ee', '#638ac6', '#46629e', '#24376b'],
  salt:   ['#d2b499', '#a68382', '#755a73', '#403456']
};

const formations = {
  crystal: [
    '.........##',
    '........#wy#',
    '........#yya#',
    '...##..#wyaa#',
    '..#wy#.#yyab#',
    '..#yay##yaab#',
    '..#yaa#wyab#..#',
    '#..#abb#yab#.#w#',
    '#y##aba#aab##ya#',
    '.#ya#by#ab#yaa#',
    '.#yay#yaab#yab#',
    '..#abb#yb#ab#_',
    '..#rbaarrbbr#_',
    '...##rrrbr##__',
    '....######___',
    '......_____'
  ],
  crag: [
    '.....#####',
    '...##hhhhm#',
    '..#hhmmmmls#',
    '.#hmmmmmlls###',
    '.#hmmllsls#hm#',
    '.#mllsslss#mls#',
    '#h#llslss#mlss#',
    '#m#llsls###ls#_',
    '#l#slss#hhhs##',
    '.##lls#hmmmss#',
    '#hh###hmmls#hs#',
    '#mmll#mllss#ml#',
    '.#lsl#llsss#ls#_',
    '.####sssss####_',
    '...__#####____',
    '......______'
  ],
  beacon: [
    '......####',
    '....##iwwi##',
    '..##is####si##',
    '..#s#..ii..#s#',
    '.#i#..iwwi..#i#',
    '.#s..iw..wi..s#',
    '#i#..w....w..#i#',
    '#w#iw..ww..wi#w#',
    '#w#iw..ww..wi#w#',
    '#i#..w....w..#i#',
    '.#s..iw..wi..s#',
    '.#i#..iwwi..#i#',
    '..#s#..ii..#s#',
    '..##is####si##',
    '....##iwwi##',
    '......####'
  ]
};

export function drawFeature(c, kind, x, y, seed, biome) {
  const image = tile(kind === 'crag' ? kind + biome : kind, 16, stamp => {
    const [h, m, l, s] = terrain[biome];
    stamp(kind === 'crag' ? {...metal, h, m, l, s} : metal, formations[kind], 0, 0);
  });
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(x), Math.round(y));
  if (seed & 1) c.scale(-1, 1);
  paint(c, image);
  c.restore();
}
