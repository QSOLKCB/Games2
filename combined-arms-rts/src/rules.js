// SPDX-License-Identifier: Apache-2.0
export const RATE=12, TILE=240;
export const CAPS={units:36,buildings:16,queue:5,shots:144,effects:96,wrecks:32,ore:160,steel:2000};
export const BUILDINGS={
  works:{name:'Works',hp:980,power:4,sight:7,range:4,damage:10,delay:15,produces:['crew','engineer','hauler','scout']},
  turbine:{name:'Turbine',cost:45,time:55,hp:280,power:8,sight:4,produces:[]},
  drill:{name:'Drill',cost:65,time:64,hp:365,power:-2,sight:4,produces:[]},
  mill:{name:'Mill',cost:80,time:82,hp:330,power:-3,sight:5,produces:[]},
  garage:{name:'Garage',cost:90,time:90,hp:460,power:-3,sight:5,produces:['armor','gun','tender','scout']},
  depot:{name:'Depot',cost:75,time:66,hp:395,power:-2,sight:6,produces:['crew','hauler','engineer']},
  fort:{name:'Redoubt',cost:72,time:70,hp:515,power:-2,sight:6,range:5,damage:23,delay:15,produces:[]},
};
export const UNITS={
  engineer:{name:'Rig',hp:145,cost:45,time:57,speed:26,sight:6},
  hauler:{name:'Truck',hp:98,cost:35,time:45,speed:35,sight:4},
  crew:{name:'Crew',hp:84,cost:30,time:36,speed:23,sight:5,ammo:24,range:3,damage:10,delay:9},
  armor:{name:'Crawler',hp:260,cost:75,time:70,speed:21,sight:5,ammo:22,range:4,damage:26,delay:15},
  gun:{name:'Lobber',hp:99,cost:64,time:63,speed:19,sight:4,ammo:16,range:8,damage:40,delay:27},
  scout:{name:'Scout',hp:76,cost:33,time:39,speed:40,sight:9,ammo:24,range:3,damage:7,delay:8},
  tender:{name:'Tender',hp:150,cost:48,time:55,speed:29,sight:5},
};
export const DATA={...BUILDINGS,...UNITS};
export const CAPACITY=20;
export const STYLES={builder:'Constructor',raider:'Courier',column:'Convoy'};
export const RANGE=5;
export const SEAM=900;
export const STORE=60;
export const TRAIN=120;
export const own=(table,k)=>typeof k==='string' && Object.hasOwn(table,k);
