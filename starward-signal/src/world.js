// SPDX-License-Identifier: Apache-2.0
import {createBody2D,stepBody2D} from '../vendor/vanillajs/modules/motion2d/index.js';

export const HZ=60, SCALE=16, WIDTH=1510, HEIGHT=960, SCAN_RANGE=78;
export const TUNE_PERIOD=90, BAND_START=56, BAND_END=76, CAPACITY=120;
export const PORT={x:175,y:505,name:'Port Lumen'};
export const RELAYS=[
  {x:446,y:302,name:'Kite',mark:'I'}, {x:786,y:655,name:'Shoal',mark:'II'}, {x:1250,y:347,name:'Crown',mark:'III'},
];
const patrols=[
  [377,337,67,47],[538,415,89,55],[749,591,65,73],
  [915,582,81,58],[1168,390,75,65],[1111,284,62,75],
];
const atlas = {
  A:['Aster',180,140], B:['Bell',520,175], C:['Cairn',885,160], D:['Dawn',1360,120],
  E:['Eider',415,450], F:['Frost',735,430], G:['Gale',1070,460], H:['Haze',1380,550],
  I:['Isle',240,835], J:['Jade',625,780], K:['Keel',990,790], L:['Lark',1330,840],
};
// Uppercase stations are deep signals. Each needs three echoes.
function chart(name, path, seconds) {
  const relays = [...path].map((key,i) => {
    const [name,x,y] = atlas[key.toUpperCase()];
    return {name,x,y,mark:String(i+1),need:key===key.toUpperCase()?3:2};
  });
  const orbits = relays.flatMap(({x,y,need},i) => {
    const outer = [x-45,y+26,86,58];
    return need===3 ? [outer,[x+40,y-32,60,80]] : [outer];
  });
  return {name,relays,orbits,seconds};
}
export const STAGES = [
  {name:'Port Lumen',relays:RELAYS,orbits:patrols,seconds:100},
  chart('Southern arc','ijkH',95),
  chart('Polar crossing','abDlf',100),
  chart('Glass tide','jBcKgI',100),
  chart('Crosswind','AdfLec',105),
  chart('Silent belt','KafHjcI',110),
  chart('Aurora loop','iGbLdJca',110),
  chart('Twin currents','DhAjCkBeL',115),
  chart('Storm watch','IcLfAdJgBk',120),
  chart('Long return','KhBeLdIaGjCf',125),
];
const bounds={minX:0,maxX:WIDTH*SCALE,minY:0,maxY:HEIGHT*SCALE};
export const target = s => STAGES[s.stage].relays[s.recovered] ?? PORT;
export const position = s => ({x:s.ship.x/SCALE,y:s.ship.y/SCALE});
export const range = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const tunePhase=(tick,relay)=>(tick+relay*23)%TUNE_PERIOD;
export const inBand=phase=>phase>=BAND_START && phase<BAND_END;

export function newRun(stage=0){
  if(!Number.isInteger(stage)||!STAGES[stage])throw new RangeError('Unknown chart');
  const chart=STAGES[stage];
  return {stage,phase:'playing',tick:0,time:chart.seconds*HZ,ship:createBody2D({x:PORT.x*SCALE,y:PORT.y*SCALE}),
    heading:-.55,hull:5,invulnerable:0,recovered:0,echoes:0,cooldown:0,ring:null,casts:0,cleared:0,
    battery:CAPACITY, shielding:false, exhausted:false, deflections:0, harmonics:0,
    drones:chart.orbits.map(([x,y],i)=>({x,y,id:i,silent:0})),event:'',notice:'Follow the bearing to '+chart.relays[0].name,noticeTime:110};
}
function announce(s,event,text){s.event=event;s.notice=text;s.noticeTime=92;}
function pulse(s,origin){
  s.casts++; s.cooldown=42; s.ring={...origin,age:0};
  announce(s,'pulse','Pulse sent');
  const relay=STAGES[s.stage].relays[s.recovered];
  if(!relay || range(origin,relay)>SCAN_RANGE) return;
  const harmonic=inBand(tunePhase(s.tick,s.recovered));
  if(harmonic)s.harmonics++;
  s.ring.harmonic=harmonic;
  s.echoes+=harmonic?2:1;
  if(s.echoes>=(relay.need??2)){
    s.recovered++;s.echoes=0;
    announce(s,harmonic?'harmonic':'recover',relay.name+(harmonic?' · harmonic lock':' transmission recovered'));
  }else announce(s,'echo',relay.name+' · '+s.echoes+' / '+(relay.need??2)+' echoes');
}
function updateDrones(s,pt){
  for(const drone of s.drones){
    const [cx,cy,rx,ry]=STAGES[s.stage].orbits[drone.id],angle=s.tick*.012+drone.id*1.9;
    drone.x=cx+rx*Math.cos(angle);drone.y=cy+ry*Math.sin(angle);
    if(drone.silent){drone.silent--;continue;}
    if(s.ring){
      const radius=s.ring.age*10,delta=range(drone,s.ring);
      if(delta<=radius+12 && delta>=Math.max(0,radius-23)){
        drone.silent=145;s.cleared++;continue;
      }
    }
    if(s.shielding && range(drone,pt)<39){
      drone.silent=110;s.deflections++;announce(s,'deflect','Static deflected');continue;
    }
    if(range(drone,pt)<26 && !s.invulnerable){
      s.hull--;s.invulnerable=90;announce(s,'hurt','Static strike');
      if(s.hull===0){s.phase='lost';announce(s,'loss','Hull offline');return;}
    }
  }
}
function deflector(s,held){
  if(!held)s.exhausted=false;
  s.shielding=held && !s.exhausted && s.battery>0;
  if(s.shielding){
    if(--s.battery===0)s.exhausted=true;
  }else if(!held && s.tick%2===0)s.battery=Math.min(CAPACITY,s.battery+1);
}
export function step(s,{left=false,right=false,up=false,down=false,ping=false,shield=false}={}){
  if(s.phase!=='playing')return;
  s.tick++;s.time--;s.event='';
  if(s.invulnerable)s.invulnerable--;
  if(s.cooldown)s.cooldown--;
  if(s.noticeTime)s.noticeTime--;
  const x=Number(Boolean(right))-Number(Boolean(left)), y=Number(Boolean(down))-Number(Boolean(up));
  s.ship=stepBody2D(s.ship,{x,y},{profile:'rts',bounds});
  if(s.ship.vx||s.ship.vy)s.heading=Math.atan2(s.ship.vy,s.ship.vx);
  const pt=position(s);
  deflector(s,shield);
  if(ping && !shield && !s.cooldown)pulse(s,pt);
  if(s.ring && ++s.ring.age>14)s.ring=null;
  updateDrones(s,pt);
  if(s.phase==='lost')return;
  if(s.recovered===STAGES[s.stage].relays.length && range(pt,PORT)<=55){
    s.phase='won';announce(s,'dock',s.stage?'All transmissions delivered':'Three transmissions delivered');
  }else if(s.time<=0){s.time=0;s.phase='lost';announce(s,'loss','Carrier signal lost');}
}
