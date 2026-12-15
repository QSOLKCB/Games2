// SPDX-License-Identifier: Apache-2.0
import {createRoadVehicle} from '../vendor/vanillajs/modules/road-arcade/index.js';
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {TRACKS,VEHICLES,HALF,grip} from './tracks.js';

export const HZ=60, LIMIT=120*HZ;
const engines=VEHICLES.map(v=>createRoadVehicle({
  topSpeed:v.top,turboSpeed:8,acceleration:v.accel,braking:v.braking,drag:3.4,
  lateralSpeed:v.turn,grip:14*v.grip,steeringRate:5.8,halfWidth:HALF,shoulderWidth:1.2,
}));
const limit=HALF+1.2;
const inputKeys=new Set(['steer','brake','throttle']);
export function accepted(cmd){
  return !!cmd&&typeof cmd==='object'&&Object.getPrototypeOf(cmd)===Object.prototype&&
    Reflect.ownKeys(cmd).every(k=>{
      const d=Object.getOwnPropertyDescriptor(cmd,k);
      return inputKeys.has(k)&&d.enumerable&&(k==='steer'?
        Number.isFinite(d.value)&&Math.abs(d.value)<=1:typeof d.value==='boolean');
    });
}
export function createGame(stage=0,id=0,mode='series'){
  if(!Number.isInteger(stage)||!TRACKS[stage]||!Number.isInteger(id)||!VEHICLES[id]||
      !['series','trial'].includes(mode))throw new RangeError('Unknown event');
  const cars=Array.from({length:mode==='trial'?1:4},(_,i)=>({
    id:(id+i)%4,distance:[0,6,12,18][i],offset:[0,-3,2.6,-1][i],
    speed:0,lateralSpeed:0,steering:0,slip:0,gear:1,rpm:0,brake:false,
    draft:0,hit:0,skid:0,finished:0,contacts:0,
  }));
  return {stage,mode,phase:'racing',tick:0,cars,place:cars.length,lap:1,
    sector:0,splits:[],order:cars.map((_,i)=>cars.length-1-i),event:'',note:'',notice:0};
}
function notify(s,event,note){
  s.event=event;
  s.note=note;
  s.notice=48;
}
export function cornerSpeed(stage,id,bend){
  return Math.min(VEHICLES[id].top+8,Math.sqrt(56*grip(stage)*VEHICLES[id].grip/Math.max(.001,Math.abs(bend))));
}

function opponent(s,c,i,t){
  const skill=(i-1+s.stage)%3;
  const near=t.bend(c.distance+10),far=t.bend(c.distance+35);
  const curve=Math.abs(far)>Math.abs(near)?far:near;
  const cruise=44+skill*8+s.stage*1.95;
  const safe=cornerSpeed(s.stage,c.id,curve);
  const target=Math.min(cruise,safe*(.99+skill*.068));
  let lane=clamp(far*74-(skill-1)*2.8,-3.9,3.9);
  for(const other of s.cars){
    const gap=other.distance-c.distance;
    if(other!==c&&!other.finished&&gap>-7&&gap<19&&Math.abs(other.offset-lane)<2.8)
      lane=other.offset>0?-3.2:3.2;
  }
  const drift=near*c.speed*c.speed*.07;
  return {steer:clamp((lane-c.offset-c.lateralSpeed*.17)*.38+drift/11,-1,1),
    throttle:c.speed<target+1||Math.abs(c.offset)>HALF,brake:c.speed>target+8};
}

// Cars charging through the wake of another car gain speed. The wake
// decays gradually on pulling out, so a pass can finish in clean air.
function wake(s,c,length){
  const following=s.cars.some(other=>{
    if(c===other||other.finished||other.speed<25)return false;
    const delta=(other.distance-c.distance+2*length)%length;
    return delta>=4&&delta<39&&Math.abs(other.offset-c.offset)<1.95;
  });
  const next=clamp(c.draft+(following?1/40:-1/85),0,1);
  if(c===s.cars[0]&&next===1&&c.draft<1)notify(s,'draft','Slipstream · pass now');
  c.draft=next;
}

function move(s,c,cmd,t){
  const player=c===s.cars[0],curve=t.bend(c.distance);
  const safe=cornerSpeed(s.stage,c.id,curve);
  const slip=clamp((c.speed-safe)/19,0,1);
  const steer=Math.round((cmd.steer??0)*100)/100;
  // Overdriving a bend costs grip after the apex. Lifting or braking
  // lets the tyres recover more quickly than staying on the throttle.
  c.skid=Math.max(slip,c.skid-((cmd.brake||!cmd.throttle) ? .035 : .012));
  c.brake=!!cmd.brake;
  const response=engines[c.id].step(c,{
    steer:steer*(1-c.skid*.55)*(.6+grip(s.stage)*.4),
    throttle:cmd.throttle?1:0,brake:c.brake?1:0,boost:cmd.throttle?c.draft:0,
  },curve,1/HZ);
  const shoulder=Math.abs(response.offset)>HALF;
  if(shoulder&&response.speed>22)response.speed=Math.max(22,response.speed-.92);
  if(c.skid)response.speed=Math.max(0,response.speed-c.skid*.83);
  if(c.hit)c.hit--;
  if(Math.abs(response.offset)>=limit&&!c.hit&&response.speed>15){
    c.hit=45;
    c.contacts++;
    response.speed*=.68;
    response.offset=Math.sign(response.offset)*(HALF+.35);
    response.lateralSpeed=-Math.sign(response.offset)*4;
    if(player)notify(s,'hit','Guardrail');
  }
  Object.assign(c,response);
  const end=t.length*t.laps,last=c.distance;
  c.distance=Math.min(end,last+c.speed/HZ);
  if(c.distance===end)c.finished=s.tick-1+(end-last)/(c.speed/HZ);
}
function transmission(s,c){
  const v=VEHICLES[c.id];
  const gear=Math.min(6,1+Math.floor(c.speed*6/v.top));
  if(c===s.cars[0]&&gear!==c.gear&&!s.notice)s.event='shift';
  c.gear=gear;
  c.rpm=clamp(.24+.68*(c.speed*6/v.top-gear+1),.24,1);
}
function contact(s,t){
  for(let i=0;i<s.cars.length;i++)for(let j=i+1;j<s.cars.length;j++){
    const a=s.cars[i],b=s.cars[j];
    if(a.hit||b.hit||a.finished||b.finished)continue;
    const d=Math.abs(b.distance-a.distance)%t.length;
    if(Math.min(d,t.length-d)>=4.5||Math.abs(a.offset-b.offset)>=2)continue;
    const left=a.offset<=b.offset?a:b;
    // The trailing car takes most of a nose-to-tail impact. Open
    // a gap so two cars alongside each other can separate cleanly.
    const aAhead=(a.distance-b.distance+2*t.length)%t.length<t.length/2;
    for(const c of [a,b]){
      c.offset=clamp(c.offset+(left===c?-1:1)*.8,-limit,limit);
      c.speed*=((c===a)===aAhead ? .975 : .81);
      c.hit=48;
      c.contacts++;
      c.draft=0;
      if(c===s.cars[0])notify(s,'hit','Contact');
    }
  }
}
export function step(s,cmd={}){
  if(s.phase!=='racing'||!accepted(cmd))return false;
  const t=TRACKS[s.stage],p=s.cars[0];
  s.tick++;
  s.event='';
  if(s.notice)s.notice--;
  const inputs=[cmd];
  for(let i=1;i<s.cars.length;i++)inputs.push(opponent(s,s.cars[i],i,t));
  for(const c of s.cars)if(!c.finished)wake(s,c,t.length);
  s.cars.forEach((c,i)=>{if(!c.finished)move(s,c,inputs[i],t);});
  contact(s,t);
  for(const c of s.cars)transmission(s,c);
  s.order.sort((i,j)=>{
    const a=s.cars[i],b=s.cars[j];
    if(a.finished&&b.finished)return a.finished-b.finished||i-j;
    return b.distance-a.distance||i-j;
  });
  const place=1+s.order.indexOf(0);
  if(place<s.place)notify(s,'pass','Up to P'+place);
  s.place=place;
  if(p.distance>=(s.sector+1)*t.length/3||p.finished){
    s.splits.push(s.tick);
    s.sector++;
    if(s.sector===3){s.lap=2;notify(s,'lap','Final lap');}
    else notify(s,'split','Split '+(s.tick/HZ).toFixed(2)+' s');
  }
  if(p.finished||s.tick>=LIMIT){
    const qualified=s.mode==='trial'?s.tick<=t.trial*HZ:place<=3;
    s.phase=p.finished&&qualified?'won':'lost';
    notify(s,s.phase,!p.finished?'Out of time':qualified?'Qualified':s.mode==='trial'?'Over par':'Off podium');
  }
  return true;
}
