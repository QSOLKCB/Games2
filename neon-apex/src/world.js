// SPDX-License-Identifier: Apache-2.0
import {createRoadCurve, createRoadVehicle} from '../vendor/vanillajs/modules/road-arcade/index.js';

export const HZ = 60;
export const ROAD = createRoadCurve([0,.006,.009,-.002,-.011,-.005,.004,.013,.003,-.012,-.006,0], {segmentLength:150});
export const FINISH = ROAD.length;
export const SPLITS = [600, 1200, FINISH];
export const SECTORS = ['Salt flats', 'Copper cut', 'Sunset viaduct'];
export const BOOST_COST = 35, BOOST_TICKS = 54;
const motor = createRoadVehicle({topSpeed:69, turboSpeed:15, acceleration:24, braking:43, drag:2.2,
  halfWidth:5.2, shoulderWidth:2.4, grip:12, lateralSpeed:10.5});
export const HALF_ROAD = motor.settings.halfWidth;
const traffic = [
  {name:'Kite', color:'#9bede0', lane:-2.35, pace:50, start:18},
  {name:'Ember', color:'#ff9167', lane:1.95, pace:55, start:43},
  {name:'Iris', color:'#d7adff', lane:-.3, pace:59, start:74},
];

// Eight curvature samples per landmark. Units are thousandths per metre.
const legs = {
  Harbour: [0,4,7,10,5,0,-6,0],
  Bluffs: [0,-7,-13,-8,1,10,4,0],
  Causeway: [0,0,6,0,-6,0,0,0],
  Trestles: [0,8,-8,8,-8,8,-8,0],
  Pass: [0,-6,-13,-15,-10,2,9,0],
  Quarries: [0,12,8,-5,-11,-8,11,0],
  Marina: [0,-3,7,11,11,6,-8,0],
  Switchbacks: [0,14,-13,11,-14,8,-9,0],
  Pinnacle: [0,-9,-15,6,15,7,-12,0],
  Gorge: [0,16,4,-14,-7,15,-15,0],
  Skyline: [0,-11,16,5,-16,13,12,0],
};
function course(name, length, limit, pace, sectors) {
  const road = createRoadCurve(sectors.flatMap(key => legs[key]).map(b => b / 1000), {segmentLength:length});
  const unit = road.length / 3;
  return {name, road, sectors, splits:[unit, 2*unit, road.length], start:limit+6, bonus:limit, pace};
}
export const STAGES = [
  {name:'Saffron Coast', road:ROAD, sectors:SECTORS, splits:SPLITS, start:21, bonus:13, pace:0},
  course('Port Azure', 140, 24, 1, ['Harbour','Bluffs','Causeway']),
  course('North ferry', 160, 26, 2, ['Causeway','Trestles','Marina']),
  course('Ochre basin', 175, 28, 3, ['Quarries','Pass','Bluffs']),
  course('High water', 180, 28, 4, ['Marina','Switchbacks','Harbour']),
  course('The divide', 200, 31, 5, ['Pass','Pinnacle','Trestles']),
  course('Ridge run', 225, 34, 6, ['Bluffs','Gorge','Pinnacle']),
  course('Night freight', 240, 35, 7, ['Trestles','Quarries','Switchbacks']),
  course('Summit relay', 260, 37, 8, ['Gorge','Skyline','Pass']),
  course('Last light', 300, 42, 9, ['Switchbacks','Pinnacle','Skyline']),
];

export function newRun(stage = 0) {
  if (!Number.isInteger(stage) || !STAGES[stage]) throw new RangeError('Unknown course');
  const course = STAGES[stage];
  return {stage, phase:'playing', tick:0, distance:0, time:course.start*HZ, sector:0, splits:[], place:4,
    car:{offset:0,speed:28,lateralSpeed:0,steering:0,slip:0},
    rivals:traffic.map(r=>({...r,pace:r.pace+course.pace,distance:r.start,offset:r.lane,touching:false})),
    contacts:0, flash:0, charge:BOOST_COST, burst:0, boostHeld:false, braking:false, drafting:'', boosts:0,
    event:'', notice:'Reach the first timing gate', noticeTime:110};
}

function announce(s, event, text) {
  s.event=event; s.notice=text; s.noticeTime=90;
}

function advanceTraffic(s, lastDistance, lastOffset) {
  for (const [id,r] of s.rivals.entries()) {
    const before=r.distance-lastDistance, oldLane=r.offset;
    const pace=r.pace + 2.4*Math.sin(r.distance/135+id);
    r.distance += pace/HZ;
    r.offset=r.lane + .75*Math.sin(r.distance/85+id);
    const after=r.distance-s.distance;
    // Check closest longitudinal approach within this tick against the moving lanes.
    const fraction=before===after ? 0 : Math.max(0,Math.min(1,before/(before-after)));
    const gap=before+(after-before)*fraction;
    const lateral=oldLane-lastOffset+fraction*((r.offset-s.car.offset)-(oldLane-lastOffset));
    const contact=Math.abs(gap)<4.5 && Math.abs(lateral)<1.35;
    if (contact && !r.touching) {
      s.contacts++; s.car.speed*=.69; s.flash=18; s.burst=0;
      announce(s,'contact','Side contact');
    }
    r.touching=contact;
  }
}

function turbo(s, throttle, brake, boost) {
  const fresh=boost && !s.boostHeld;
  s.boostHeld=boost; s.drafting='';
  if(!throttle || brake || Math.abs(s.car.offset)>HALF_ROAD){s.burst=0;return false;}
  if(fresh && !s.burst && s.charge>=BOOST_COST){
    s.charge-=BOOST_COST; s.burst=BOOST_TICKS; s.boosts++;
    announce(s,'boost','Turbo engaged');
  }
  if(s.burst){s.burst--;return true;}
  // Only a rival still ahead and in the same lane provides a tow.
  const rival=s.rivals.find(r=>r.distance-s.distance>=7 && r.distance-s.distance<=38 &&
    Math.abs(r.offset-s.car.offset)<=1.35);
  if(rival){
    s.drafting=rival.name;
    if(s.tick%2===0)s.charge=Math.min(100,s.charge+1);
  }
  return false;
}

export function step(s,{left=false,right=false,throttle=false,brake=false,boost=false}={}) {
  if(s.phase!=='playing') return;
  const {road, splits, sectors, bonus} = STAGES[s.stage];
  const lastDistance=s.distance, lastOffset=s.car.offset;
  s.tick++; s.time--; s.event='';
  if(s.flash) s.flash--;
  if(s.noticeTime) s.noticeTime--;
  const boosting=turbo(s,throttle,brake,boost);
  s.braking=brake;
  s.car=motor.step(s.car,{steer:Number(Boolean(right))-Number(Boolean(left)),throttle:Number(Boolean(throttle)),
    brake:Number(Boolean(brake)),boost:Number(boosting)},road.sample(s.distance),1/HZ);
  if(Math.abs(s.car.offset)>HALF_ROAD) s.car.speed=Math.max(0,s.car.speed-.12);
  s.distance=Math.min(road.length,s.distance+s.car.speed/HZ);
  advanceTraffic(s,lastDistance,lastOffset);
  s.place=1+s.rivals.filter(r=>r.distance>s.distance).length;
  if(s.distance>=splits[s.sector]){
    s.splits.push(s.tick);
    if(s.distance===road.length){
      s.phase='won'; announce(s,'finish','Finish line'); return;
    }
    s.sector++;s.time+=bonus*HZ;
    announce(s,'gate',sectors[s.sector]+' · +'+bonus+' seconds');
  }
  if(s.time<=0){s.time=0;s.phase='lost';announce(s,'loss','Clock expired');}
}
