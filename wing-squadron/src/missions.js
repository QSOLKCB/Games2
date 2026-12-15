// SPDX-License-Identifier: Apache-2.0
export const HZ=30;

// Each letter is a ship in a particular formation slot. The first group
// attacks before the split. The other two defend the respective crossings.
// Slot offsets are rotated around the heading in the local flight frame.
export const SLOTS=[
  [-74,28,-430],[201,-59,-516],[-267,86,-625],[388,116,-325],
  [-342,-158,-211],[76,278,-583],[-155,-214,-504],[470,-132,90],[-294,124,290],
];
export const TYPES={
  D:['dart',42,9,93],S:['sickle',62,12,72],R:['ram',84,14,58],C:['citadel',260,77,14],
};
function sortie(name,brief,rule,weather,roll,seconds,scramble,dawn,dusk){
  return {name,brief,rule,weather,roll,limit:seconds*HZ,scramble,
    routes:[dawn,dusk].map(([call,group,angle,report])=>({call,group,angle,report}))};
}

export const MISSIONS=[
  sortie('Glass Sunrise','The seed ferry Lark is the last ship out of the glass gardens. Two escorts volunteer for her first crossing.',
    'Keep Lark intact. Follow a target and fire when its ring closes. After the scramble, fly through a gate.',
    'clear',0,136,'DDS',
    ['Open the greenhouse lane','DDS',0.15,'A ribbon of orchard barges joins the convoy.'],
    ['Trace the garden scouts','SDD',-0.66,'The scouts send the first image of an intact sun mirror.']),
  sortie('Running Lights','Lark must outrun the shadow of a cold moon. Fast darts are slipping behind the convoy.',
    'Lark is flying at double speed. Protect the ferry or send your wing to guard her.',
    'chase',0.8,130,'DDDD',
    ['Cut across the terminator','RDD',1.45,'The moon sets before the last running light goes out.'],
    ['Clear the freight tunnel','DSDD',-0.72,'The tunnel crews mark Lark as safe passage.']),
  sortie('Frost Line','A cloud of ice crystals fills the wake of the departing fleet. Watch for high and low approaches.',
    'The cold clears heat faster. Rams favour the ferry and can take several hits.',
    'frost',1.55,125,'RDD',
    ['Draw off the sentries','SSDDD',1.74,'The sentries leave a sheltered gap in the ice.'],
    ['Hold the fuel depots','RRDS',-1.52,'The depot crew trades frost fuel for seedlings.']),
  sortie('The Long Chord','A carrier blocks the radio path home. Trace its signal through the first pair of resonators.',
    'Citadels take reduced damage while screened. Clear the small escorts first. Expect a surge at half hull.',
    'clear',-0.6,145,'SDDS',
    ['Lift the carrier blockade','CDD',0.35,'A quiet place opens on the dial and the gardeners answer.'],
    ['Chase the broadcast decoy','SRSSD',1.2,'The decoy contains a call sign erased from the ship register.']),
  sortie('Rose Current','The wing crosses a bright stream of charged dust. Every long burst risks a thermal cutout.',
    'Heat builds rapidly and cools slowly. Let go of Fire before the bar fills. Strike wingmates can cover a cool-down.',
    'thermal',2.22,140,'DRDS',
    ['Silence the heat sink','RSSDD',2.6,'The current thins and the seed vault cools.'],
    ['Evacuate the survey line','CDDS',-2.0,'The surveyors follow Lark into clean space.']),
  sortie('Broken Compass','A drifting transmitter is corrupting formation orders. A screen of raiders is already in the lane.',
    'The fault weakens tracking assistance. Turn manually to help it. Use a flare to clear incoming volleys.',
    'static',-1.15,148,'SDDRD',
    ['Break the transmitter screen','CSDS',-1.85,'With the carrier gone, a second beacon becomes audible.'],
    ['Guide the lost patrol','RDDSDR',0.6,'A patrol that thought it was alone falls into line.']),
  sortie('Half a Sun','The convoy meets a carrier at the edge of a broken reflector. Its shadow covers the far crossing.',
    'No shield regeneration in flight. Dawn repairs hull and Dusk replenishes shields. Both routes keep living wingmates.',
    'eclipse',0.42,150,'CDDD',
    ['Guard the repair tugs','RSRSD',-1.27,'The tugs pull a shard of reflector out of Lark’s path.'],
    ['Secure the battery train','CDSSD',2.35,'The battery train lights a route through the shadow.']),
  sortie('Orchard Drift','The orchards behind us have gone dark. Keep the ferry moving while the wing circles back.',
    'A fast convoy and flankers divide the formation. Guard protects Lark. Strike concentrates on your selection.',
    'chase',-2.25,144,'SDRRDD',
    ['Expose the ambush','RSDDSDD',-2.65,'The ambush breaks early. Orchard lights wink back on.'],
    ['Cover the far turn','CRDDD',1.55,'The ferry rounds the last dark curve ahead of the patrol.']),
  sortie('Copper Eclipse','Two carrier groups are racing for the same strip of daylight. The gardens have one crossing left.',
    'Flares recharge slowly here. Save one for the carrier surge. Boost back towards the ferry if the range opens.',
    'corona',1.3,150,'CSDSD',
    ['Breach the inner arc','CRSDDD',-0.45,'The inner ring turns to face the rising star.'],
    ['Sweep the tail of the fleet','RSRRSDD',2.71,'All of the convoy’s running lights answer roll call.']),
  sortie('Turn of the Year','The first warm dawn reaches the ring. Get the last seed bank past the command ships before the mirror turns.',
    'The final carriers have reinforced cores. Disable both screens and choose which settlement receives the first seeds.',
    'solstice',-0.35,150,'CRSDDD',
    ['Carry the gardens to Vale','CRSSDDSD',0.31,'A year later, Vale raises a green sail grown from the first orchard.'],
    ['Replant the orbital commons','CSRSDRDDD',-1.73,'A year later, a forest follows the sun around the commons.']),
];

// Record both successful routes independently. Only a finished crossing
// writes a flag. Out-of-range and noncanonical values never unlock play.
export function routes(storage){
  const local=new Uint8Array(MISSIONS.length);
  const key=i=>'games2.wing-squadron.route.v1.'+i;
  let temporary=false;
  function read(i){
    let v=null;
    try{v=storage().getItem(key(i));}catch{temporary=true;}
    const prior=typeof v==='string'&&/^[123]$/.test(v)?Number(v):0;
    return prior|local[i];
  }
  function save(s){
    if(s.phase!=='won'||(s.route!==0&&s.route!==1)||!Number.isInteger(s.stage)||!MISSIONS[s.stage])return;
    const i=s.stage;
    local[i]=read(i)|(1<<s.route);
    try{storage().setItem(key(i),String(local[i]));}catch{temporary=true;}
  }
  return {read,save,get temporary(){return temporary;}};
}
