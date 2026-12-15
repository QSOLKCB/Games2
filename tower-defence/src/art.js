// SPDX-License-Identifier: Apache-2.0
// Original Signal Bastion sprites. One source pixel covers two board pixels.
// Only the artwork is cached. Aim, recoil and position stay on the live canvas.
const sprites = new Map();

function sprite(key, paint) {
  if (!sprites.has(key)) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 32;
    paint(sheet.getContext('2d'));
    sprites.set(key, sheet);
  }
  return sprites.get(key);
}

function box(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function pixels(c, colors, x, y, rows) {
  for (const row of rows) {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') box(c, colors[row[i]], x + i, y);
    }
    y++;
  }
}

function start(c, x, y) {
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(x), Math.round(y));
}

function blit(c, art, x = 0, y = 0) {
  c.drawImage(art, x - 32, y - 32, 64, 64);
}

const sea = {
  '#': '#102e47', d: '#144263', b: '#175680', o: '#217b9c', t: '#2899b3',
  s: '#7299a3', i: '#b8d4cb', w: '#fff5ce', W: '#fffef4',
  c: '#45f5d2', y: '#ffbc3f', a: '#f27b26', _: '#10324855'
};

const lenses = {
  pulse: ['#ffbb45', '#eb641e'], arc: ['#70efac', '#0fae75'],
  frost: ['#6befff', '#249fe6'], mortar: ['#ff7351', '#c63032'],
  flak: ['#b497ff', '#7343c4'], prism: ['#ff83ca', '#c63a8d']
};

function mount(c, kind, level) {
  const colors = { ...sea, L: lenses[kind][0], l: lenses[kind][1] };
  pixels(c, colors, 2, 5, [
    '........############',
    '......##tttttttttttt##',
    '....##tobbddddddddbbot##',
    '...#tood############boot#',
    '..#tood##############boot#',
    '.#tood################boot#',
    '.#tod##################bot#',
    '#tob####################bob#',
    '#bb######################bd#',
    '#ii######################is#',
    '#wwi####################wis#',
    '#iwwi##################wiis#',
    '#siwwi################wiisb#',
    '#dbiwwii############iwwwisb#',
    '.#dbiwwwii########iwwwisbb#_',
    '.#od##iwwwwwwwwwwwwiis##dd#_',
    '.#tbdd##iiiiiiiiiiii##dbo#__',
    '..#tobdd############ddbo#__',
    '..#btoobdd########ddboot#__',
    '...##btooo########ooob##___',
    '.....##bdd########ddb##___',
    '.......##############____',
    '........______________'
  ]);
  for (let n = 0; n < level; n++) {
    const x = 15 - 2 * (level - 1) + 4 * n;
    box(c, colors['#'], x - 1, 22, 4, 4);
    box(c, colors.L, x, 23, 2, 2);
    box(c, colors.W, x, 23);
  }
  if (level >= 2) {
    for (const x of [1, 25]) {
      pixels(c, colors, x, 12, [
        '.####', '#iwwi#', '#swis#', '#t##b#', '#oLLb#',
        '#oLLb#', '#bllb#', '#b##d#', '#dbbd#', '.####'
      ]);
    }
  }
  if (level === 3) {
    for (const x of [4, 22]) {
      pixels(c, colors, x, 2, [
        '..##', '.#ww#', '.#LL#', '#wllw#', '#w##i#',
        '#iLLs#', '#bllb#', '.#bd#', '..##'
      ]);
    }
  }
}

// Barrels face east. Separate silhouettes keep the six families recognizable
// even where several effect colours coincide on a crowded path.
const emitters = {
  pulse: [
    '....########',
    '..##wwwwwwwi##',
    '.#WiLLLllliibi#',
    '#WiLl####llibo#########',
    '#wLl#tttb#li#iwww#iwwi#',
    '#wL#tcWctb#l#siii#tLLb#',
    '#iL#btctob#l#ottt#oLLb#',
    '#iL#dbtobd#l#bbbbb#llb#',
    '#slb#dddd#lb###########',
    '.#slb####bd###',
    '..#obllllbbd#',
    '...##bdddd##',
    '.....#####'
  ],
  arc: [
    '.....######....######',
    '...##iLLLLi####iLLLLb#',
    '..#Wwll##llwoo#tlLlb#',
    '.#WiLb#oo#bLwwiw#####',
    '#wiLb#tttt#bLisi...L',
    '#ibL#tcLWLo#lbb#..L',
    '#tdL#oLLLLb#ldd#.LLL',
    '#obL#botlob#lbb#...L',
    '#boLl#bdd#blwwis..L',
    '.#bolb####bliiis#####',
    '..##obllllbodb#tlLlb#',
    '....##dddd#####iLLLLb#',
    '......####.....######'
  ],
  frost: [
    '......####',
    '..##.#iLLi#.##',
    '.#Wi#sLWWLs#iw#',
    '.#iLLLLwwLLLLs#',
    '..#wLobLLboLi#..####',
    '.##Lto#WW#otL##iLLLi##',
    '#iLLLWwWWwWLLLwWWLLLLi#',
    '#sllLLwWWwLLllLlllllbb#',
    '.##lbo#WW#obl##blllb##',
    '..#iloLLLLoLi#..####',
    '.#iLLLLiiLLLLs#',
    '.#sb#slLLls#bs#',
    '..##.#slls#.##',
    '......####'
  ],
  mortar: [
    '....##########',
    '..##wwwwwwwiiw###',
    '.#WiLLLLLLL##wii####',
    '#wLl####lll#wwi#iii##',
    '#iL#ttbtbt#wwi#LLl#wb#',
    '#sl#obdbdb#iis#Llb#id#',
    '#bl#dbdbdb#iis#llb#sd#',
    '#bl#dddddd#ssb#llb#bd#',
    '#bl#bbbbbb#oob#llb#bd#',
    '#blb######btoo#bbb#bd#',
    '.#blllllllb#bbd#ddd##',
    '..##bdddddd##bdd####',
    '....#############'
  ],
  flak: [
    '........###########',
    '...#####iwwi#iwwwwi#',
    '..#wiLLLliis#tLLLbb#',
    '.#Wi#####obb########',
    '#WiL#otob#d##..#######',
    '#wL#tLLLLt#iw##wi#iwwi#',
    '#il#oLWLLo#iisoLb#tLLb#',
    '#sl#blLLlb#oooobb#ollb#',
    '#blb#bobd#b##dd#######',
    '.#sl#####sbb########',
    '..#biLLLliis#tLLLbb#',
    '...#####bbbd#olllbb#',
    '........###########'
  ],
  prism: [
    '...###',
    '..#twi####....#####',
    '..#owLLLLl####iwwib#',
    '.#wl######biiis####',
    '#Ll#bboLLL#bbb#..###',
    '#l#otLWWLLL###.#iLl##',
    '#l#tLWWWWWWLLLLLWWLLl##',
    '#l#oLLWWLLLlllllLLllb##',
    '#bl#bbolll#bb#.#sll##',
    '.#bl######biiis#####',
    '..#oblllll####isssb#',
    '..#bbd####....#####',
    '...###'
  ]
};

export function drawTower(c, kind, x, y, level, angle, recoil, tick) {
  start(c, x, y);
  blit(c, sprite(kind + level, a => mount(a, kind, level)));
  c.translate(0, -4);
  c.rotate(angle);
  blit(c, sprite(kind, a => {
    const [L, l] = lenses[kind];
    pixels(a, { ...sea, L, l }, 7, 9, emitters[kind]);
  }), -Math.round(4 * recoil));
  if (recoil > 0.6) {
    box(c, lenses[kind][0], 22, -4, 6, 8);
    box(c, sea.W, 20, -2, 12, 4);
  } else if ((tick % 72) < 5) {
    box(c, sea.W, -7, -6, 2, 2);
  }
  c.restore();
}

const coral = {
  '#': '#351f34', b: '#643747', t: '#975463', d: '#94203b',
  r: '#ce3848', R: '#ff6756', p: '#ffab7b', y: '#ffe474', w: '#fffac7',
  g: '#50ffb1', G: '#189a92', v: '#c390ff', V: '#8f3ed5'
};

// Each chassis mirrors across the direction of travel.
const hulls = {
  scout: [
    '.....###....###',
    '...##pRRr###Rr#',
    '..##pRRrr##rRr#',
    '.#Rrrdddb#Rr##',
    '..##bb###bb#',
    '.#b#RRRrr###',
    '#r#Rrrrd#yyy#',
    '#d#rrrdb#ywwy#'
  ],
  swarm: [
    '###......##',
    '.#RR#...#y#',
    '#rRR##.#Ry#',
    '.#drRr#Rr#',
    '...#bbrd##',
    '..#RRr#yy##',
    '.#rrrd#ywwr#'
  ],
  armor: [
    '...##############',
    '.##tttttttttttttb##',
    '#bt#b#b#b#b#b#b#btb#',
    '#bb##########bb####',
    '.##pRrrrddd##prrrd#',
    '.#prrr####rR#rrrdd#',
    '.#Rrr#tbtb#r#rddbb#',
    '#brd#bbbbb#r######r#',
    '#bdb#b#b#b#d#yyyy#b#',
    '#bdb#b#b#b#d#ywwy#b#'
  ],
  wing: [
    '.###',
    '..#r##',
    '..#dRR##',
    '...#drRR##',
    '...#dbrrRR##',
    '..#pRr##rrRR##',
    '.#rdbbbb##ddrr##',
    '..##b#pRRR####rr##',
    '.#bt#RRrrrR#yy####',
    '#yr#Rrrdddd#ywwyrr##',
    '#wr#rrdbbbb#yyyyrrrd#'
  ],
  medic: [
    '.....#######',
    '...##ggggggG##',
    '..#RrGGGGGGGdr#',
    '..#rr#######dr#',
    '...##RrrrrrR##',
    '.##RR##gg##rr##',
    '#bt#r##gg##dd#y#',
    '#Gb#rggggggdb#wy#',
    '#Gb#dggggggdb#wy#'
  ],
  jammer: [
    '.....###...###',
    '....#vV#..#Vv#',
    '.###vV####VV#',
    '#vVV##trrd##..###',
    '.###pRrrrdd###Vv#',
    '..#Rr#####rRr#v#',
    '.#Rr#VvvvV#rd##',
    '.#rd#v###v#dd#y#',
    '#Vbb#v#v#v#bb#wy#',
    '#Vbb#V#v#V#bb#wy#'
  ],
  boss: [
    '.......#########.....#####',
    '.....##ppRRRRRrr##..#pRRr#',
    '...##RRrrrdrdddrR###Rrrd#',
    '..#Rrrd#######ddrrr#rd##',
    '.#rrd##ttttttb###drb##..#####',
    '#drd#bb#b#b#bbbb#db##.##pRrr#',
    '#bd#bb#b#b#bb###bb##.#pRrrd#',
    '#bb#b########ppRRRr##Rrrd##',
    '.##bb#ppRRRRRrrrddrR#rd##',
    '..###Rrrrddd#######dr##',
    '.#tt#Rdd####bbbbb#yy#r##',
    '#tb#rrd#tbtbbbbb#yww#drR##',
    '#yb#rd#tbb#rrrr#ywwy#bdrRr##',
    '#yb#rb#bb#rRyy#ywwy#bbbdrrRd#',
    '#wb#rb#bb#ryww#yyy#bbbbdrrRd#'
  ]
};

function hull(c, kind, hit) {
  const top = hulls[kind];
  const x = 16 - Math.floor(Math.max(...top.map(row => row.length)) / 2);
  pixels(c, coral, x, 16 - top.length, top);
  pixels(c, { ...coral, p: coral.R, R: coral.r, r: coral.d, t: coral.b, b: coral['#'] }, x, 16, [...top].reverse());
  if (hit) {
    c.globalCompositeOperation = 'source-atop';
    box(c, '#fff4d078', 0, 0, 32, 32);
  }
}

export function drawEnemy(c, kind, x, y, angle, tick, hit) {
  const wing = kind === 'wing';
  const boss = kind === 'boss';
  const stride = Math.floor(tick / 4) % 2;
  start(c, x, y);
  const r = boss ? 24 : wing ? 16 : kind === 'swarm' ? 9 : 12;
  box(c, sea._, -r, r - 4, r * 2, 6);
  box(c, sea._, -r + 5, r + 2, r * 2 - 10, 3);
  c.translate(0, wing ? Math.round(Math.sin(tick / 5) * 2) - 5 : -stride);
  c.rotate(angle);
  if (wing || boss) {
    const tail = boss ? -28 : -20;
    box(c, coral.R, tail - 4 - stride * 4, -4, 12, 8);
    box(c, coral.y, tail - 2 - stride * 4, -2, 8, 4);
  }
  blit(c, sprite(hit ? kind + 'Hit' : kind, a => hull(a, kind, hit)));
  c.restore();
}

const isles = {
  // Tree outline, shade, leaf, sunlight. Rock face, top, edge.
  lagoon: ['#125157', '#19736a', '#41ad67', '#a9df62', '#62798c', '#95b3bc', '#d4dbc1'],
  mesa: ['#624136', '#c15d36', '#ee943c', '#ffd85c', '#ac6250', '#db9065', '#ffcb8d'],
  alpine: ['#254f67', '#3d8195', '#94d9d9', '#f0fff6', '#5c7394', '#91b0ce', '#daf5fd'],
  glade: ['#205648', '#458f53', '#7ab83d', '#d6e457', '#597560', '#a0b88c', '#dce09c'],
  dusk: ['#3a3e6b', '#75528a', '#c56592', '#ffab86', '#5b5b82', '#9184a8', '#d3a1ad']
};

const rocks = [
  '........#########',
  '.......#eeeeeeeef##',
  '......#efffffffffef###',
  '.....#efffffffffffrffr##',
  '....#effffrrfffffrrffrr#',
  '...#efffffffffffr#rrfrrr#',
  '...#ffffffffffrrr#rrfrrr#',
  '..#ffffrrffrrrrrr##rrrrrr#',
  '..#fffrrrrrrrrrrr#rrrrrrr#',
  '..#rrrfrrrrrrrrrr##rrrrr##',
  '.#rfrrrrrrrrr#rr#rr######_',
  '.#rrrrrrrrrrr#######efffr#',
  '#r###rrrrrrr#rrr#feeffffrr#',
  '#effr##rrrr#rrr#fffffffrrr#',
  '#fffrr#####rrr#ffrrrfrrrrr#_',
  '#ffrrrr#r#####rrfrrrrrrrr#_',
  '.#rrrrr###___#rrrrrrrrrr##__',
  '..#####______############__',
  '...______________________'
];

const palm = [
  '...........###',
  '.........##llh##',
  '........#sllhlll#.....####',
  '.......#sslhl#sll#..##hhhl##',
  '.......#sll#..#sl###hhllllsl#',
  '..#####ssl#...#slllhhllllsssl#',
  '.#hhhhlls###..#sllhhhll##sss#',
  '#lllllhhhlll###sllhlls#..#ss#',
  '#sssllllhhhlllsllhlls#....###',
  '#ss###ssllhhllslhlll####',
  '.##...###slhlllhlhhlllll##',
  '.......##lhhhllhllhhhhllls#',
  '.....##hhllss##sslllllhhlls#',
  '....#hhlllss#ya##sllss#llhls#',
  '...#hllssls#ayaaa#slls##slhs#',
  '...#llss#ll#daa#a#slls#.##ls#',
  '..#lls#.#sl#idd##.#sll#...#s#',
  '..#ls#..#ss#yaad#.#sss#....#',
  '..#s#....##.##dd#..#s#',
  '...#........#iyad#..#',
  '............#aadd#',
  '...........#ya###',
  '..........#yyaad#',
  '......l.h.#aaadd#..h.l',
  '......sll#d###dd#.lls#',
  '......#sll#addd##lsll#_',
  '.......##ss#####sss##___',
  '........__########_____'
];

function evergreen(c, colors, x, y, rows) {
  box(c, sea._, x - 6, y - 2, 15, 4);
  box(c, colors['#'], x - 2, y - 8, 5, 8);
  box(c, sea.a, x - 1, y - 5, 2, 4);
  for (let n = 0; n < rows; n++) {
    for (let i = 0; i <= 8 - n; i++) {
      const v = y - 12 - 4 * n + i;
      box(c, colors['#'], x - i, v, 2 * i + 1, 2);
      if (i > 0) box(c, colors.s, x - i + 1, v, 2 * i - 1);
      if (i > 1) box(c, colors.l, x - i + 1, v, i + (i % 3));
      if (i > 1 && i < 6) box(c, colors.h, x - i + 1, v, i - 1);
    }
  }
}

function island(c, biome, kind, flip) {
  const [edge, s, l, h, r, f, e] = isles[biome];
  const colors = { ...sea, '#': edge, s, l, h, r, f, e, d: '#704535' };
  if (flip) {
    c.translate(32, 0);
    c.scale(-1, 1);
  }
  if (kind === 'boulder') {
    pixels(c, colors, 2, 7, rocks);
    pixels(c, colors, 8, 21, ['.l.h..l', '#llhlh#', '.sslls', '..###']);
  } else if (biome === 'alpine' || biome === 'glade') {
    evergreen(c, colors, 11, 26, 4);
    evergreen(c, colors, 21, 28, 3);
  } else {
    pixels(c, colors, 1, 2, palm);
  }
}

function relay(c) {
  pixels(c, sea, 3, 5, [
    '.....################',
    '....#wwwwwwwwwwwwwwww#',
    '...#wy##############iy#',
    '..#wy#ottt#tttt#ttto#iy#',
    '.#wy#toooo#oooo#oooot#iy#',
    '#wy#tooooo#oWWWW#ooooo#iy#',
    '#wy#booooo#WWWW#oooooo#iy#',
    '#wy#tttttt#Wyyya#ttttt#iy#',
    '#wy#boooo#Wyyyab#ooooo#iy#',
    '#wy#booo#Wyyyyyyyyy#oo#iy#',
    '#wy#booo#Wyyyyyyyya#oo#iy#',
    '#wy#tttt#aaaayyyya#ttt#iy#',
    '#wy#booooo##ayyaab#ooo#iy#',
    '#wy#bbbbbb#ayyaabb#bbb#iy#',
    '#wy#bbbbbb#yaabbbb#bbb#iy#',
    '.#wy#bbbbb#yabbbbb#bb#iya#',
    '..#wy#bbbb#abbbbbbbb#iya#_',
    '...#wy##############iya#__',
    '....#yyyyyyyyyyyyyyyya#__',
    '.....#aaaaaaaaaaaaaa##__',
    '......##############___',
    '.......______________'
  ]);
}

function portal(c, air) {
  pixels(c, { ...coral, _: sea._ }, 2, 4, [
    '.......##############',
    '.....##pRRRRRRRRRRRRr##',
    '...##pRRrrrrrrrrrrrrrrr##',
    '..#RRrd##############drrr#',
    '.#Rrd##bbbbbbbbbbbbbb##drr#',
    '.#rd#bbbb##########bbbb#dr#',
    '#rdb#bb##############bb#bdr#',
    '#bd#bb################bb#db#',
    '#r#tb##################bt#r#',
    '#r#tb##################bt#r#',
    '#y#tb##################bt#y#',
    '#y#tb##################bt#y#',
    '#r#tb##################bt#r#',
    '#r#tb##################bt#r#',
    '#bd#bb################bb#db#',
    '#rdb#bb##############bb#bdr#',
    '.#rd#bbbb##########bbbb#dr#_',
    '.#Rrd##bbbbbbbbbbbbbb##drr#_',
    '..#RRrd##############drrr#__',
    '...##pRRrrrrrrrrrrrrrrr##__',
    '.....##pRRRRRRRRRRRRr##___',
    '.......##############___',
    '........._____________'
  ]);
  if (air) {
    pixels(c, coral, 8, 11, [
      '.......ww', '......wywy', 'yy....wwww....yy',
      '.yy..wwwwww..yy', '..yywwyyyywwyy', '...yyy.ww.yyy',
      '.......yy', '......yyyy'
    ]);
  } else {
    pixels(c, coral, 10, 11, [
      '....yyyy', '..yywwwwyy', '.ywyyyyyywy', 'ywy..yy..ywy',
      'ywy..yy..ywy', '.ywyyyyyywy', '..yywwwwyy', '....yyyy'
    ]);
  }
}

export function drawTerrain(c, kind, x, y, seed, biome) {
  const flip = seed & 1;
  start(c, x, y);
  if (kind === 'tree' || kind === 'boulder') {
    blit(c, sprite(kind + biome + flip, a => island(a, biome, kind, flip)));
  } else {
    blit(c, sprite(kind, a => kind === 'relay' ? relay(a) : portal(a, kind === 'airspawn')));
  }
  c.restore();
}

function lighthouse(c, light) {
  pixels(c, { ...sea, L: light, W: light === sea.d ? sea.b : sea.W }, 1, 0, [
    '..............##',
    '.............#yy#',
    '............##aa##',
    '..........##wiiiiw##',
    '.........#wwooooobii#',
    '........#toobbbbbbbbs#',
    '.......###############',
    '.........#iLLLLLLLi#',
    '....LLL..#iLLWWWLLi#..LLL',
    '..LL.....#iLLWWWLLi#.....LL',
    '.........#iLLLLLLLi#',
    '.......################',
    '.......#iyyyyyyyyyyaad#',
    '........##bbbbbbbbbd##',
    '.........#wwwwwwiis#',
    '.........#ww####iis#',
    '........#ww#dLLd#iis#',
    '........#ww#bbbb#iis#',
    '....##..#wiiiiiiiiis#..##',
    '...#wi#.##tooooooob##.#wi#',
    '..#wiy###tooooooobbb###yiw#',
    '.#wiy#iwwwiiiiiiiiisss#ayi#',
    '.#si#iwwwwwwwwwwiiiisss#is#',
    '#bbb#isswwwwwwwwiiiisss#bbb#',
    '#ooo#bddiiwwwwwwiiissbd#ooo#',
    '#bbb#bbbb##########bbbd#bbb#',
    '.#dbbboo##LLLLLLLL##oobbbd#',
    '..##bbbbd##########dbbbb##__',
    '....##bbbooooooooobbbb##____',
    '......################____',
    '........________________'
  ]);
}

export function drawCore(c, x, y, tick, hp) {
  const light = hp <= 0 ? sea.d : hp < 35 ? coral.R : sea.c;
  start(c, x, y);
  blit(c, sprite('core' + light, a => lighthouse(a, light)));
  if (hp > 0) {
    const d = 12 + Math.floor((tick % 42) / 7) * 2;
    c.globalAlpha *= 1 - (tick % 42) / 42;
    for (const side of [-1, 1]) {
      box(c, light, side * d - 2, -22, 4, 4);
      box(c, light, side * (d + 4) - 2, -18, 4, 6);
      box(c, light, side * d - 2, -12, 4, 4);
    }
  }
  c.restore();
}
