// SPDX-License-Identifier: Apache-2.0
// Distances on the bridge chart are in kilometres. Moving contacts trace
// samples of circular orbits, with thirty local seconds per watch second.
import {KeplerOrbit,circularSpeedSI,GRAVITATIONAL_CONSTANT_SI as G}
  from '../vendor/vanillajs/modules/orbital-physics/index.js';

export const HZ=20;
export const JOBS={
  relay:['Tune',3,62], wreck:['Rescue',4,42], haven:['Transfer',3,49],
  gate:['Jump',2,60], anomaly:['Sample',6,64], ark:['Escort',10,78],
};
const beacon=(kind,name,x,y,orbit=0,sealed=false)=>({kind,name,x,y,orbit,sealed});
const relay=(...a)=>beacon('relay',...a);
const wreck=(...a)=>beacon('wreck',...a);
const haven=(...a)=>beacon('haven',...a);
const sample=(...a)=>beacon('anomaly',...a);
const escort=(...a)=>beacon('ark',...a);
const exit=(x,y,sealed=false)=>beacon('gate','Outbound',x,y,0,sealed);
const storm=(x,y,r)=>({x,y,r,kind:'storm'});
const rift=(x,y,r)=>({x,y,r,kind:'rift'});
const shoal=(x,y,r)=>({x,y,r,kind:'shoal'});
const w=(x,y)=>['wisp',x,y], c=(x,y)=>['cutter',x,y], b=(x,y)=>['warden',x,y];

function sector(name,brief,tip,report,seconds,start,sites,zones,foes,cache,find){
  return {name,brief,tip,report,limit:seconds*HZ,start,sites,zones,foes,
    vault:beacon('vault','Echo',...cache),find};
}

export const MISSIONS=[
  sector('First Light',
    'A chain of silent buoys marks the last route out of the Lumen Sea. Restore the pilot light and bring the survey ship Minnow through.',
    'Choose Course. When Minnow comes in range, choose Tune. Send a Pulse if a drone closes.',
    'Minnow answers. A second voice rides beneath her signal.',135,[118,349],
    [relay('Minnow',434,178),exit(828,345)],[],[w(702,243)],
    [604,416],'A pilot whistle stamped with the tide clock.'),
  sector('A Bell Adrift',
    'The ferry Bell has spun away from its mooring. Match its orbit, bring the passengers aboard and carry them to Porch.',
    'Following a moving contact keeps you close. A loaded ship is slower. Route around the shoal.',
    'Porch has all hands. The engineer heard a call from inside the abandoned ferry.',145,[109,120],
    [wreck('Bell',333,363,49),haven('Porch',705,139),exit(866,405)],
    [shoal(523,292,99)],[w(410,94),w(743,330)],
    [271,153],'A brass bell that rings in a vacuum.'),
  sector('The Salt Front',
    'Two strands of the same signal cross a charged front. Sample both so the crew can plot the safe channel.',
    'Storms drain shields. Samples release a surge halfway through. Raise a Ward or send power to engineering.',
    'The strands agree. Both carry the names of missing ships.',135,[109,380],
    [sample('Fleck',246,124),sample('Spindle',670,381,-47),exit(844,105)],
    [storm(400,226,110),storm(753,318,82)],[c(640,136),w(519,439)],
    [466,83],'A bottle of salt stars and one empty label.'),
  sector('Lantern Convoy',
    'The ark Wick is under pursuit. Ride beside her for a launch window, then tune the far marker.',
    'Escort starts a vulnerable link. Stay near the ark and pulse the drones. A Ward covers both ships within 110 km.',
    'Wick sails under her own power. Her children are humming the same interval as Minnow.',140,[131,162],
    [escort('Wick',381,286,82),relay('Cowl',680,114),exit(863,382)],
    [rift(548,223,65),shoal(718,338,54)],[w(303,428),c(526,346),w(806,133)],
    [118,390],'A folded chart in a child’s hand.'),
  sector('Glass Toll',
    'Wardens have closed the crossing by the glassworks. Wake the customs relay and reopen the outbound ring.',
    'A barred link needs 195 km of clear space. Wardens absorb several pulses. Prioritise tactical power to extend range.',
    'The toll keeper calls the sound an invitation. The oldest chart marks it as a warning.',140,[101,278],
    [relay('Prism',345,105),sample('Kite',553,390),exit(841,238,true)],
    [shoal(243,246,83),rift(626,219,101)],[c(238,412),w(495,220),b(801,196),w(764,365)],
    [459,263],'A clear tile with a black horizon inside.'),
  sector('Two Empty Chairs',
    'Two pilots are stranded on opposite sides of a storm. Your lifeboat holds one pilot group. Visit the clinic between pickups.',
    'Each transfer at Mercy restores part of the hull. The ferries orbit in opposite directions.',
    'Both crews agree. The signal belongs to a missing rescue ship named Sounder.',165,[141,322],
    [wreck('Lark',230,141,-51),haven('Mercy',495,287),wreck('Tern',750,397,57),
      haven('Mercy',495,287),exit(815,91)],
    [storm(366,205,88),storm(641,312,93)],[c(211,449),w(481,121),c(736,198),w(818,305)],
    [499,451],'A long exposure with Sounder in two places.'),
  sector('Low Battery',
    'An energy sink is swallowing the maintenance line. Reconnect the two relays and ride with the tender while it starts the pumps.',
    'Rifts sap charge. Each relay refills it. Give Helm power or plot a detour. Keep enough charge for the escort.',
    'The pumps clear the oldest part of the channel. The next buoy is older than the channel itself.',150,[855,129],
    [relay('East',662,388,47),relay('West',213,363,-42),escort('Oilskin',351,156,-63),exit(100,99)],
    [rift(475,340,133),rift(219,194,79),shoal(684,199,57)],
    [c(796,439),w(474,267),c(117,406),w(410,132),w(250,86)],
    [578,106],'A coil that stores the memory of a current.'),
  sector('Blue Silence',
    'The line ends at two drifting resonators. Break the guard at the second before sampling its answer.',
    'A surge and hostile fire can coincide. Ward protects for four seconds. More science power shortens the sampling window.',
    'The answer is a navigation log. Sounder found a way home and left the helm open.',155,[89,129],
    [sample('Treble',330,289,75),sample('Bass',700,365,-67,true),relay('Rest',477,91),exit(866,160)],
    [storm(187,218,82),rift(527,378,94),storm(628,209,82)],
    [w(336,116),c(317,418),w(505,215),b(795,364),c(766,98),w(539,80)],
    [104,413],'A message played backwards by the tide.'),
  sector('The Last Ferry',
    'The convoy is trapped on the wrong side of the closing front. Guide two arks across separate windows and clear their exit.',
    'Each escort has its own integrity. Clear a safe perimeter before linking. Use Repair if the hull takes damage.',
    'The ferries pass. Their wake opens a narrow gap to the old rescue station.',165,[142,407],
    [escort('Slate',301,244,-81),relay('Hinge',504,432),escort('Gull',711,233,89),exit(471,79,true)],
    [storm(492,261,93),shoal(259,383,61),rift(642,368,62)],
    [w(116,159),c(338,124),w(423,314),b(827,254),c(760,103),w(602,125),c(382,93)],
    [860,435],'A book listing a retired ship as a living crew member.'),
  sector('Sounder Returns',
    'Recover Sounder’s watch, decode the tide table and bring the station through the final window. The last ring is guarded.',
    'Change power priorities between legs. Route around the sink, use a Ward on the escort and clear the ring before jumping.',
    'A hundred pilot lights blink awake in sequence. For the first time in years every voice on the Lumen Sea receives an answer.',180,[100,282],
    [wreck('Sounder',253,405,49),haven('Spit',343,107),sample('Index',555,244,-71),
      escort('Harbour',746,393,61),exit(848,111,true)],
    [rift(260,257,95),storm(488,361,89),storm(659,202,79),shoal(743,294,49)],
    [w(106,427),c(321,303),w(185,117),c(539,103),b(640,399),w(865,358),
      c(755,292),w(484,235),b(816,93),w(719,91)],
    [405,452],'The original pilot light, still warm.'),
];

// Eight hundred uniformly spaced samples. A single short integration is
// shared by every moving contact through Newtonian similarity scaling.
const ring=(()=>{
  const radius=60000,period=1200,mass=4*Math.PI**2*radius**3/(G*period**2);
  const orbit=new KeplerOrbit({mass,position:[radius,0,0],velocity:[0,circularSpeedSI(mass,radius),0],
    minimumRadius:radius*.9});
  return Array.from({length:40*HZ},()=>{
    const {position:[x,y]}=orbit.snapshot();
    orbit.step(30/HZ);
    return [Math.round(x/radius*1e6),Math.round(y/radius*1e6)];
  });
})();

export function position(site,tick){
  if(!site.orbit)return;
  const {x,y,r,sign}=site.orbit;
  const [dx,dy]=ring[tick%ring.length];
  site.x=x+dx*r/1e6;
  site.y=y+sign*dy*r/1e6;
}
export function contacts(mission){
  return [...mission.sites,mission.vault].map(({x,y,orbit,...rest})=>{
    const site={...rest,x,y,done:false,progress:0,work:0,health:100,
      orbit:orbit?{x,y,r:Math.abs(orbit),sign:Math.sign(orbit)}:null};
    position(site,0);
    return site;
  });
}

// Keep a best completed watch and an independent discovery flag per
// sector. A faster route may skip an Echo logged on another voyage.
export function logbook(storage){
  const session=new Map();
  let temporary=false;
  function read(stage){
    const key='games2.bridge-command.watch.v1.'+stage;
    let value=null;
    try{value=storage().getItem(key);}catch{temporary=true;}
    const good=typeof value==='string'&&value.length<=6&&/^(?:[1-9][0-9]{0,2}|[1-3][0-9]{3}):[01]$/.test(value);
    const prior=session.get(key);
    const best=Math.max(good?Number(value.slice(0,-2)):0,prior?.best??0);
    const echo=!!(prior?.echo||good&&best&&value.endsWith('1'));
    return {key,best,echo};
  }
  function save(s){
    if(s.phase!=='won')return;
    const {key,best,echo}=read(s.stage);
    const next={best:Math.max(best,s.score),echo:echo||s.sites.at(-1).done};
    session.set(key,next);
    try{storage().setItem(key,next.best+':'+Number(next.echo));}
    catch{temporary=true;}
  }
  return {read,save,get temporary(){return temporary;}};
}
