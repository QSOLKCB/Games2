// SPDX-License-Identifier: Apache-2.0
export const RATE=15, TILE=120;
export const CAPS=Object.freeze({units:32, buildings:10, queue:5, shots:192, effects:96});
export const DOCTRINES={
  tide:{name:'Tide Union',tip:'Fast industry · 2 s faster building cycles and larger cargo'},
  lumen:{name:'Lumen Pact',tip:'Shielded battalions · 25% extra unit health and longer sight'},
};
export const BUILDINGS={
  nexus:{name:'Nexus',hp:850,sight:7,range:4,power:11,delay:15,produces:['harvester','ranger','scout']},
  foundry:{name:'Foundry',cost:110,time:105,hp:410,sight:5,produces:['ranger','crawler','mender','kite']},
  archive:{name:'Archive',cost:125,time:135,hp:335,sight:6,produces:['lens','phase']},
  spire:{name:'Spire',cost:95,time:100,hp:290,sight:6,range:5,power:21,delay:14,produces:[]},
};
export const UNITS={
  harvester:{name:'Harvester',cost:50,time:62,hp:78,sight:4,speed:11},
  ranger:{name:'Ranger',cost:42,time:50,hp:75,sight:5,speed:11,range:3,power:10,delay:13},
  scout:{name:'Scout',cost:36,time:45,hp:52,sight:8,speed:19,range:3,power:6,delay:11},
  crawler:{name:'Crawler',cost:85,time:86,hp:189,sight:5,speed:8,range:4,power:27,delay:21},
  mender:{name:'Mender',cost:58,time:64,hp:79,sight:5,speed:11,range:4,repair:13,delay:14},
  kite:{name:'Kite',cost:95,time:91,hp:104,sight:7,speed:17,range:4,power:16,delay:13,tier:1},
};
export const RESEARCH={
  lens:{name:'I · Vector lens',cost:100,time:144,tier:1,tip:'Enables Kites and adds one sight tile'},
  phase:{name:'II · Phase coil',cost:165,time:196,tier:2,tip:'Adds 30% attack power'},
};
export const DATA={...BUILDINGS,...UNITS,...RESEARCH};
export const cargoLimit=f=>f.doctrine==='tide'?32:24;
export const costTime=(f,kind)=>DATA[kind].time-(f.doctrine==='tide' && BUILDINGS[kind]?30:0);
export const MAX_SELECTION=CAPS.units;
