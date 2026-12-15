// SPDX-License-Identifier: Apache-2.0
import {createRoadVehicle} from '../vendor/vanillajs/modules/road-arcade/index.js';
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {DRIVERS, HALF, TRACKS} from './tracks.js';

export const HZ = 60, LIMIT = 120 * HZ, CHARGE = 20;
const motor = createRoadVehicle({topSpeed:44, turboSpeed:18, acceleration:25, braking:36,
  drag:2, steeringRate:8, grip:16, lateralSpeed:11, halfWidth:HALF, shoulderWidth:2});
const items = ['nectar','bubble','breeze'];
const lanes = [0, -2.5, 2.5, 0, -2.5, 2.5];
const points = [10,7,5,3,2,1];
export const startScores = () => DRIVERS.map(()=>0);
export function createGame(stage=0,driver=0) {
  if (!Number.isInteger(stage)||!TRACKS[stage]||!Number.isInteger(driver)||!DRIVERS[driver])
    throw new RangeError('Unknown course or driver');
  const cars=lanes.map((offset,i)=>({
    id:(driver+i)%6, distance:[0,3,3,6,9,9][i], offset, speed:0, lateralSpeed:0, steering:0, slip:0,
    boost:0, guard:0, slow:0, drift:0, item:'', held:false, bump:0, finished:0, pickups:0, boosts:0,
  }));
  return {stage,cars,phase:'racing',tick:0,place:6,lap:1,order:[4,5,3,1,2,0],
    event:'',message:'',notice:0};
}

// Cup rounds settle by distance when the player crosses. A timeout ranks
// the player last. Ties on points share the same rank.
export function standings(s,prior) {
  if (!['won','lost'].includes(s.phase)||!Array.isArray(prior)||prior.length!==6||
      Reflect.ownKeys(prior).length!==7||!DRIVERS.every((_,i)=>{
        const n=Object.getOwnPropertyDescriptor(prior,i)?.value;
        return Number.isSafeInteger(n)&&n>=0&&n<=40;
      }))
    throw new RangeError('Expected settled heat and previous scores');
  const scores=DRIVERS.map((_,i)=>prior[i]);
  s.order.forEach((i,rank)=>{ scores[s.cars[i].id]+=points[rank]; });
  return {scores,rank:1+scores.filter(n=>n>scores[s.cars[0].id]).length};
}

function tell(s,c,event,message) {
  if(c!==s.cars[0])return;
  s.event=event;
  s.message=message;
  s.notice=58;
}
function launch(s,c,ticks,event,source) {
  c.boost=Math.max(c.boost,ticks);
  c.boosts++;
  tell(s,c,event,source);
}
function hit(s,c,source) {
  if(c.guard) {
    c.guard=0;
    tell(s,c,'shield','Bubble blocked '+source);
  } else if(!c.slow) {
    c.slow=48;
    c.speed*=.72;
    c.boost=c.drift=0;
    tell(s,c,'hit',source+' · slowed');
  }
}

// Resolve item targets against pre-motion positions, after all bubbles deploy.
function deploy(s,c) {
  if(c.item==='breeze') {
    let target, best=95;
    for(const other of s.cars){
      const gap=other.distance-c.distance;
      if(!other.finished&&gap>0&&gap<best){target=other;best=gap;}
    }
    if(target){
      hit(s,target,'Gust');
      tell(s,c,'breeze','Gust → '+DRIVERS[target.id].name);
    }else launch(s,c,48,'breeze','Tailwind!');
  }else if(c.item==='nectar')launch(s,c,90,'boost','Nectar rush!');
  else {
    c.guard=360;
    tell(s,c,'shield','Bubble · one hit');
  }
  c.item='';
}

function rival(s,c,i,track) {
  const d=c.distance%track.road.length;
  const skill=(i*3+s.stage)%5;
  let target=(skill-2)*1.3;
  const reach=12+skill*6+s.stage;
  for(const f of track.features){
    if(f.at<=d||f.at>d+reach)continue;
    if(f.kind==='mud'){
      if(Math.abs(c.offset-f.x)<f.width/2+1)target=f.x>0?-3:3;
    }else if(f.kind==='pad'||!c.item)target=f.x;
    break;
  }
  const curve=track.road.sample(d+5);
  const steer=clamp((target-c.offset-c.lateralSpeed*.13)*.38+curve*c.speed*.32,-1,1);
  const pace=Math.min(44,30+skill*1.95+s.stage*.7);
  return {steer, throttle:c.speed<pace||c.boost>0||Math.abs(c.offset)>HALF,
    brake:false, drift:skill>=3 && s.stage>=3 && Math.abs(curve)>.013,
    use:!!c.item && (s.tick+i*7)%(145-skill*24)===0};
}

function advance(s,c,input,track) {
  const {road,features,laps}=track;
  const curve=road.sample(c.distance);
  const outside=Math.abs(c.offset)>HALF;
  if(input.brake||outside||c.slow)c.drift=0;
  else if(!input.drift){
    if(c.drift>=CHARGE)launch(s,c,24+Math.floor(c.drift*.6),'drift','Drift burst!');
    c.drift=0;
  }else if(c.speed>22&&curve*input.steer>.006)c.drift=Math.min(90,c.drift+1);

  // Every driver uses this response, including the off-road recovery band.
  const throttle=input.throttle===false?0:1;
  const response=motor.step(c,{steer:input.steer??0, throttle,
    brake:input.brake?1:0, boost:c.boost&&!c.slow?1:0},curve,1/HZ);
  Object.assign(c,response);
  if(c.slow)c.speed=Math.min(c.speed,30);
  if(outside && c.speed>21)c.speed=Math.max(21,c.speed-.65);
  const last=c.distance;
  const base=Math.floor(last/road.length)*road.length;
  const end=road.length*laps;
  c.distance=Math.min(end,last+c.speed/HZ);
  for(const f of features){
    if(last>=base+f.at||c.distance<base+f.at||Math.abs(c.offset-f.x)>f.width/2)continue;
    if(f.kind==='mud')hit(s,c,'Mud');
    if(f.kind==='pad'&&!c.slow)launch(s,c,50,'boost','Speed strip!');
    if(f.kind==='gift'&&!c.item){
      c.item=items[(s.stage+c.pickups++)%items.length];
      tell(s,c,'pickup',c.item+' · use item');
    }
  }
  if(c.distance===end)c.finished=s.tick-1+(end-last)/(c.speed/HZ);
}

function contact(s) {
  const length=TRACKS[s.stage].road.length;
  for(let i=0;i<s.cars.length;i++){
    const a=s.cars[i];
    for(let j=i+1;j<s.cars.length;j++){
      const b=s.cars[j];
      if(a.finished||b.finished||a.bump||b.bump)continue;
      const gap=Math.abs(a.distance-b.distance)%length;
      if(Math.min(gap,length-gap)>=2.15||Math.abs(a.offset-b.offset)>=1.55)continue;
      const sign=a.offset<b.offset?-1:1;
      for(const c of [a,b]){
        c.bump=30;
        if(c.guard)continue;
        c.offset=clamp(c.offset+(c===a?sign:-sign)*.65,-7.5,7.5);
        c.speed*=.94;
        tell(s,c,'bump','Wheel rub!');
      }
    }
  }
}

function compare(a,b) {
  if(a.finished&&b.finished)return a.finished-b.finished;
  return b.distance-a.distance;
}

const legal=new Set(['steer','brake','use','drift']);
export function step(s,input={}) {
  if(s.phase!=='racing'||!input||typeof input!=='object'||Array.isArray(input)||
     Object.getPrototypeOf(input)!==Object.prototype||
     !Reflect.ownKeys(input).every(k=>{
       const field=Object.getOwnPropertyDescriptor(input,k);
       return legal.has(k)&&field.enumerable&&(k==='steer'?
         Number.isFinite(field.value)&&Math.abs(field.value)<=1:typeof field.value==='boolean');
     }))return false;
  const track=TRACKS[s.stage], player=s.cars[0];
  s.event='';
  if(s.notice)s.notice--;
  s.tick++;
  const commands=[input], actions=[];
  for(const [i,c] of s.cars.entries()){
    if(i)commands.push(rival(s,c,i,track));
    if(c.finished)continue;
    if(c.guard)c.guard--;
    if(c.boost)c.boost--;
    if(c.bump)c.bump--;
    if(c.slow)c.slow--;
    if(commands[i].use&&!c.held&&c.item)actions.push(c);
    c.held=!!commands[i].use;
  }
  actions.sort((a,b)=>Number(b.item==='bubble')-Number(a.item==='bubble'));
  for(const c of actions)deploy(s,c);
  for(const [i,c] of s.cars.entries())if(!c.finished)advance(s,c,commands[i],track);
  contact(s);
  const lap=Math.min(track.laps,1+Math.floor(player.distance/track.road.length));
  if(lap!==s.lap){
    s.lap=lap;
    tell(s,player,'lap','Final lap!');
  }
  s.order.sort((i,j)=>compare(s.cars[i],s.cars[j])||i-j);
  if(s.tick>=LIMIT&&!player.finished)s.order.push(...s.order.splice(s.order.indexOf(0),1));
  s.place=s.order.indexOf(0)+1;
  if(player.finished||s.tick>=LIMIT){
    s.phase=s.place<=3?'won':'lost';
    tell(s,player,s.phase,player.finished?'Finish!':'Time expired');
  }
  return true;
}
