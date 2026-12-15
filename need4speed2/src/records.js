// SPDX-License-Identifier: Apache-2.0
import {createGame,step,accepted,LIMIT} from './game.js';
import {TRACKS,VEHICLES} from './tracks.js';

export const trialKey=stage=>'games2.need4speed2.trial.v1.'+stage;
export const finishKey=stage=>'games2.need4speed2.finish.v1.'+stage;
export const TARGET=34;
const MAX_CHARS=65536, MASK=1024;

// Encode rounded steering, gas and brake in the low ten bits. A run can
// never last longer than one heat. Time trials have no rival interactions.
export function capture(trace,cmd){
  if(!accepted(cmd)||trace.length>=LIMIT)throw new RangeError('Invalid driving sample');
  const code=Math.round((cmd.steer??0)*100)+100+(cmd.throttle?256:0)+(cmd.brake?512:0);
  if(trace.at(-1)%MASK===code)trace[trace.length-1]+=MASK;
  else trace.push(MASK+code);
}

// Re-drive the complete run before admitting even one ghost position.
// Ignore an incompatible version, a partial race or an impossible time.
export function restore(raw,stage){
  if(typeof raw!=='string'||raw.length>MAX_CHARS)return null;
  let data;
  try{data=JSON.parse(raw);}catch{return null;}
  if(!data||Object.keys(data).length!==5||data.format!==1||
     data.stage!==stage||!Number.isInteger(stage)||!TRACKS[stage]||
     !Number.isInteger(data.id)||!VEHICLES[data.id]||
     !Number.isInteger(data.ticks)||data.ticks<1||data.ticks>LIMIT||
     !Array.isArray(data.trace)||data.trace.length>data.ticks)return null;
  const {id,ticks,trace}=data;
  const replay=createGame(stage,id,'trial');
  const positions=new Float64Array((ticks+1)*2);
  let previous=-1;
  for(const sample of trace){
    if(!Number.isSafeInteger(sample))return null;
    const code=sample%MASK,span=Math.floor(sample/MASK);
    if(code===previous||code%256>200||
       span<1||replay.tick+span>ticks)return null;
    const input={steer:(code%256-100)/100,throttle:!!(code&256),brake:!!(code&512)};
    for(let i=0;i<span;i++){
      if(!step(replay,input))return null;
      positions[2*replay.tick]=replay.cars[0].distance;
      positions[2*replay.tick+1]=replay.cars[0].offset;
    }
    previous=code;
  }
  if(replay.tick!==ticks||!replay.cars[0].finished)return null;
  return {id,ticks,splits:replay.splits,at(tick){
    if(!Number.isInteger(tick)||tick<0||tick>ticks)return null;
    return {id,distance:positions[2*tick],offset:positions[2*tick+1],
      steering:0,speed:0,brake:false,draft:0,skid:0,hit:0};
  }};
}

export function records(storage){
  const session=new Map();
  let temporary=false;
  function read(key){
    try{return storage().getItem(key);}
    catch{temporary=true;return null;}
  }
  function set(key,value){
    session.set(key,value);
    try{storage().setItem(key,value);}
    catch{temporary=true;}
  }
  function best(stage){
    const key=trialKey(stage), local=restore(session.get(key),stage);
    const raw=read(key);
    if(raw===session.get(key))return local;
    const stored=restore(raw,stage);
    return !local||stored&&stored.ticks<local.ticks?stored:local;
  }
  function finish(stage){
    const key=finishKey(stage);
    const place=n=>typeof n==='string'&&/^[123]$/.test(n)?Number(n):4;
    return Math.min(place(read(key)),place(session.get(key)));
  }
  function league(stage){
    const start=stage<5?0:5,places=Array.from({length:5},(_,i)=>finish(start+i));
    const points=places.reduce((sum,p)=>sum+[0,10,7,5,0][p],0);
    return {places,points,champion:!places.includes(4)&&points>=TARGET};
  }
  function settle(s,trace){
    if(s.phase!=='won'&&s.phase!=='lost'||!s.cars[0].finished)return false;
    if(s.mode==='series'){
      if(s.place>=finish(s.stage))return false;
      set(finishKey(s.stage),String(s.place));
    }else{
      if(s.tick>=(best(s.stage)?.ticks??Infinity))return false;
      const raw=JSON.stringify({format:1,stage:s.stage,id:s.cars[0].id,ticks:s.tick,trace});
      if(!restore(raw,s.stage))return false;
      set(trialKey(s.stage),raw);
    }
    return true;
  }
  return {best,league,settle,get temporary(){return temporary;}};
}
