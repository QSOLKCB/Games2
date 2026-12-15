// SPDX-License-Identifier: Apache-2.0
export const RATE=10;
export const LIMITS=Object.freeze({frames:12,bases:10,queue:3,fx:80,glass:999});
export const FRAMES={
  swift:{name:'Swift',hp:104,cost:31,pace:5,reach:0,armor:0,work:45},
  atlas:{name:'Atlas',hp:214,cost:59,pace:9,reach:0,armor:3,work:78},
  spire:{name:'Spire',hp:132,cost:48,pace:7,reach:1,armor:1,work:64}
};
export const KITS={
  arc:{name:'Arc',cost:10,power:19,reach:2,heat:26,reload:7},
  beam:{name:'Beam',cost:21,power:31,reach:4,heat:48,reload:16},
  mend:{name:'Mend',cost:14,power:23,reach:3,heat:22,reload:9}
};
export const MODS={
  veil:{name:'Veil',cost:11,shield:55},
  jets:{name:'Jets',cost:7,shield:0},
  sink:{name:'Sink',cost:9,shield:0}
};
export const BASES={
  keep:{name:'Keep',hp:860,cost:0,work:0},
  tap:{name:'Tap',hp:165,cost:46,work:34},
  bay:{name:'Bay',hp:305,cost:72,work:61},
  prism:{name:'Prism',hp:226,cost:64,work:45},
  aegis:{name:'Aegis',hp:200,cost:59,work:48}
};
export const POLICIES=['weaver','lancer','warden'];
export const BLUEPRINTS=[
  ['swift','arc','jets'],['atlas','arc','veil'],['spire','beam','sink'],
  ['swift','mend','jets'],['atlas','beam','sink'],['spire','mend','veil']
];
// Accept plain data only. Never validate one set of values and then
// charge for a second set supplied by an accessor or custom iterator.
export function vector(v,max) {
  if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length>max||
     Reflect.ownKeys(v).length!==v.length+1)return false;
  for(let i=0;i<v.length;i++)if(!Object.hasOwn(Object.getOwnPropertyDescriptor(v,i)??{},'value'))return false;
  return true;
}
export const validDesign=d=>vector(d,3)&&d.length===3&&d.every(v=>typeof v==='string')
  &&Object.hasOwn(FRAMES,d[0])&&Object.hasOwn(KITS,d[1])&&Object.hasOwn(MODS,d[2]);
export const price=([frame,kit,mod])=>FRAMES[frame].cost+KITS[kit].cost+MODS[mod].cost;
export const names=d=>[FRAMES[d[0]].name,KITS[d[1]].name,MODS[d[2]].name].join(' · ');
export const refitCost=([,kit,mod])=>KITS[kit].cost+MODS[mod].cost+5;
export const LINK=4, VENT_COST=15;
