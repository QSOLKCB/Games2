// SPDX-License-Identifier: Apache-2.0
export const HOUSES=['Wind','Ember','Iris','Sun'];
export const TERRAINS={P:'port',F:'plain',G:'grove',R:'ridge'};
export const NAMES=['Alder','Plume','Esker','Fallow','Roan','Beryl',
  'Mistral','Oriel','Pelican','Zinc','Elver','Cairn',
  'Tern','Rill','Saffron','Azure','Tamar','Vane',
  'Aster','Helm','Dusk','Nacre','Kite','Vesper'];

// Odd rows shift half a hex to the east. Sea crossings are explicit edges.
const borders=Array.from({length:24},(_,i)=>{
  const x=i%6,y=Math.floor(i/6),d=2*(y%2)-1;
  return Object.freeze([[1,0],[-1,0],[0,-1],[0,1],[d,-1],[d,1]]
    .filter(([a,b])=>x+a>=0&&x+a<6&&y+b>=0&&y+b<4)
    .map(([a,b])=>i+a+6*b));
});
export const neighbors=i=>borders[i];

const charts=[
  {
    name:'Saltwind Sound',seed:417,limit:9,goal:'domain',need:5,
    rows:['.PF.R.','PFGRFP','.FP.G.','..G...'],seats:[6,11],lanes:[[2,4]],
    rivals:['merchant'],marks:[],weather:0,
    story:'Start at Mistral. Select Oriel to the east, check the odds and confirm. Recruit at your new frontier.',
  },
  {
    name:'The Three Straits',seed:974,limit:11,goal:'ports',need:4,
    rows:['PG..FP','FPR.FG','.G.PPR','PFP...'],seats:[0,5],lanes:[[1,4],[7,15],[20,16]],
    rivals:['sailor'],marks:[],weather:3,
    story:'A chain of ports can outrank an empire. Cross the dotted lanes before the monsoon closes one.',
  },
  {
    name:'Ochre Basin',seed:210,limit:12,goal:'guild',need:24,
    rows:['.GGPF.','PFRRFP','G..GF.','FPG.P.'],seats:[6,11,22],lanes:[[7,19],[9,22]],
    rivals:['keeper','merchant'],marks:[],weather:0,
    story:'Build a market and negotiate a trade pact. The guild counts your seals after the other leagues have acted.',
  },
  {
    name:'The Needle',seed:591,limit:13,goal:'stars',need:3,
    rows:['.FF.P.','PG.RFP','GPRRG.','.PF.GP'],seats:[6,11,23],lanes:[[2,9],[20,23]],
    rivals:['keeper','sailor'],marks:[2,14,16],weather:2,
    story:'Claim the three survey stations at once. A hill fort adds two to the natural protection of a ridge.',
  },
  {
    name:'The Western Court',seed:1229,limit:14,goal:'seats',need:2,
    rows:['.P.GP.','GRF..F','FP.RGP','.PFPR.'],seats:[19,4,6],lanes:[[1,3],[7,15],[8,4]],
    rivals:['sailor','conqueror'],marks:[],weather:3,
    story:'Hold two crowned capitals. A capital can change hands many times. A league survives until it loses its last province.',
  },
  {
    name:'Selkie Reach',seed:2675,limit:15,goal:'chain',need:7,
    rows:['PF..GP','GRP..F','.F.GRP','P.PFP.'],seats:[0,17,18],lanes:[[8,4],[8,11],[18,20]],
    rivals:['conqueror','keeper'],marks:[],weather:2,
    story:'Keep seven provinces connected to your home when the round closes. A closed sea lane breaks the chain.',
  },
  {
    name:'Lantern Senate',seed:793,limit:16,goal:'guild',need:42,
    rows:['PGRRFP','FP..GP','R.GG.R','PGP.FP'],seats:[23,0,18,5],lanes:[[7,10],[10,15],[20,22]],
    rivals:['merchant','sailor','keeper'],marks:[],weather:2,
    story:'Four leagues petition the Senate. Combine trade pacts with markets and protect your ports until the count.',
  },
  {
    name:'The Eighth Tide',seed:8187,limit:17,goal:'ports',need:6,
    rows:['.PG.PF','PF.RPG','GPP.GP','PF.RFP'],seats:[12,5,23,1],lanes:[[2,4],[14,9],[19,21],[14,16]],
    rivals:['sailor','merchant','conqueror'],marks:[],weather:2,
    story:'Six of the nine harbours must fly your flag. Isolate one rival at a time with a two-round truce.',
  },
  {
    name:'Pillar of Glass',seed:3791,limit:18,goal:'stars',need:4,
    rows:['PFR.PG','GRRPRF','F.GFRP','PFG.RP'],seats:[18,0,5,23],lanes:[[2,4],[20,22],[12,14]],
    rivals:['conqueror','conqueror','keeper'],marks:[2,7,15,22],weather:3,
    story:'Only four pillars survived the upheaval. Contested high ground calls for nearby support and a grain reserve.',
  },
  {
    name:'The Meridian Compact',seed:9185,limit:20,goal:'seats',need:3,
    rows:['PGFRGP','FRPGFR','GRFFRP','PFPGRP'],seats:[0,23,5,18],lanes:[],
    rivals:['conqueror','sailor','merchant'],marks:[],weather:0,
    story:'The leagues meet at last on one continent. Control three of the four capitals to sign the Compact.',
  },
];

export const MAPS=Object.freeze(charts.map(map=>Object.freeze({...map,
  rows:Object.freeze(map.rows),seats:Object.freeze(map.seats),marks:Object.freeze(map.marks),
  rivals:Object.freeze(map.rivals),lanes:Object.freeze(map.lanes.map(pair=>Object.freeze(pair))),
})));

export function objective(m) {
  return ({
    domain:'Control '+m.need+' provinces.',
    ports:'Control '+m.need+' ports.',
    stars:'Control all '+m.need+' starred landmarks.',
    seats:'Control '+m.need+' capitals.',
    guild:'Earn '+m.need+' guild seals at round close.',
    chain:'Connect '+m.need+' provinces to your own capital at round close.',
  })[m.goal];
}
export function initial(map,stage) {
  return [...map.rows.join('')].map((c,id)=>{
    if(c==='.')return null;
    const seat=map.seats.indexOf(id);
    const units=seat>=0?6:c==='R'?3:c==='G'?2:1;
    return {id,name:NAMES[(id+stage*7)%NAMES.length],owner:seat,seat,units,
      terrain:TERRAINS[c],building:''};
  });
}
