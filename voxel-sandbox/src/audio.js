// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI,baseRate=PAULA_CLOCK.pal/124;
const dust=makeChipWave({wave:'noise',frames:4096,seed:0xf07e});

// Signed eight-bit wave tables, tuned in cycles of the whole table.
// Slightly stretched overtones give the glass notes a shimmering beat.
function table(root,partials){
  const size=24*root;
  const sample=Int8Array.from({length:size},(_,i)=>partials.reduce((v,[k,g])=>
    v+g*Math.sin(tau*k*i/size),0));
  return {sample,base:baseRate/24,loop:true};
}
const pot=table(4,[[4,76],[8,26],[12,-11],[17,6]]);
const flute=table(32,[[32,68],[33,15],[64,22],[96,-8],[160,4]]);
const tine=table(16,[[16,72],[33,18],[48,12],[67,14],[100,7]]);
const glass=table(40,[[40,61],[80,24],[123,15],[198,13],[263,9]]);
const moss=table(32,[[32,40],[48,28],[64,19],[96,17],[97,10]]);
const cloud=table(64,[[64,29],[65,19],[96,27],[128,14],[144,13],[192,10]]);
function tap(seconds,from,to,noise){
  const size=Math.round(seconds*baseRate);
  const sample=Int8Array.from({length:size},(_,i)=>{
    const u=i/size,phase=tau*i/baseRate*(from+.5*u*(to-from));
    const knock=69*Math.sin(phase)+39*Math.sin(phase*2.72);
    return (1-u)**3*((1-noise)*knock+noise*dust[i%dust.length]);
  });
  return {sample,base:from,loop:false};
}
const wood=tap(.095,418,117,.12);
const brush=tap(.069,980,284,.78);
const pin=tap(.084,1740,1583,.08);

// Twelve bars of 6/8. The first six bars outline the island's theme.
// The reply changes instrument and returns to the opening key. The
// Creative workshop has its own unhurried tune at index ten.
const tracks=[
  // Honey Wharf
  [36,98,tine,flute,[0,5,2,7,5,0, 4,5,7,2,7,0],
   [4,7,14, 12,9,5, 2,5,9, 11,14,7, 9,12,5, 7,4,0,
    7,11,16, 17,9,5, 7,14,19, 17,14,9, 11,7,2, 4,7,12]],
  // Mirror Quarry
  [38,105,flute,glass,[0,3,5,7,3,0, 5,3,-2,7,5,0],
   [3,7,10, 15,12,7, 8,5,12, 14,17,7, 3,10,7, 12,7,3,
    12,8,17, 15,10,3, 2,5,14, 10,7,2, 5,8,12, 7,3,0]],
  // Larkspur Lift
  [33,110,glass,tine,[0,2,5,0,-3,7, 2,4,5,7,-3,0],
   [0,7,4, 5,9,2, 12,17,9, 7,4,0, 9,12,16, 14,11,7,
    9,14,17, 16,11,4, 5,9,17, 19,14,11, 12,9,4, 0,4,12]],
  // Split Harvest
  [39,102,tine,glass,[0,-2,3,5,7,3, 0,3,5,-2,7,0],
   [7,0,3, 5,10,2, 3,10,15, 12,8,5, 7,14,10, 7,3,10,
    12,7,0, 3,7,15, 17,12,8, 10,5,2, 7,10,14, 15,12,7]],
  // Copper Hollow
  [35,114,glass,flute,[5,7,0,5,2,0, -3,4,5,0,7,0],
   [5,9,12, 14,7,2, 4,12,7, 9,5,0, 2,9,14, 12,7,4,
    9,16,12, 11,7,4, 5,17,9, 12,16,19, 14,11,7, 4,7,0]],
  // Deep Choir
  [40,108,flute,tine,[0,7,3,0,5,-2, 3,-2,0,7,5,0],
   [10,12,15, 14,7,10, 3,7,15, 12,3,0, 5,9,12, 14,10,2,
    7,3,10, 5,14,10, 12,7,3, 2,7,17, 12,9,5, 3,7,12]],
  // Glass Orchard
  [34,118,tine,flute,[0,5,7,-2,3,5, 7,3,0,5,-2,0],
   [12,3,0, 5,8,12, 10,14,7, 5,2,10, 7,10,3, 8,12,17,
    14,7,2, 3,7,15, 10,12,7, 5,8,0, 2,5,10, 7,3,12]],
  // Furnace Bend
  [37,122,glass,tine,[0,-3,5,2,7,0, 5,2,4,-3,7,0],
   [7,12,16, 9,4,12, 17,12,5, 9,14,2, 7,11,19, 16,7,12,
    12,5,9, 14,9,17, 16,11,7, 4,9,12, 11,14,7, 4,0,12]],
  // Night Weave
  [31,128,flute,glass,[0,3,-2,0,5,7, 3,5,0,-2,7,0],
   [0,10,7, 3,15,10, 14,10,5, 7,3,12, 17,9,5, 7,14,2,
    3,10,15, 12,9,17, 7,12,3, 5,10,2, 7,14,10, 15,7,12]],
  // Crown of Day
  [36,132,tine,glass,[0,5,2,7,-3,0, 4,5,2,7,5,0],
   [4,14,7, 9,5,17, 14,9,5, 7,11,14, 16,12,9, 7,4,0,
    4,11,16, 17,9,12, 14,17,9, 11,14,19, 17,12,9, 7,16,12]],
  // Creative workshop
  [38,96,flute,tine,[0,5,0,7,5,2, -3,4,5,7,5,0],
   [7,4,0, 9,12,5, 4,7,12, 11,14,7, 9,5,0, 2,5,9,
    12,9,4, 7,11,16, 12,9,17, 14,7,11, 12,5,9, 7,4,12]],
];

function score(frames){
  const events=[];
  function note(channel,start,duration,voice,volume,pitch,held=false){
    const hz=pitch===undefined?voice.base:440*2**((pitch-69)/12);
    const period=Math.round(124*voice.base/hz);
    const tail=held?14400:voice.loop?1152:288;
    events.push({id:events.length+1,channel,start,duration,gate:duration-tail,volume,period,
      sample:voice.sample,loop:voice.loop,attack:held?8:voice.loop?1:0,decay:held?8:4,
      sustain:held?11:6,release:held?8:voice.loop?1:0});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function section(stage,first,unit){
  const [key,,call,answer,roots,melody]=tracks[stage],{note,render}=score(36*unit);
  for(let bar=first;bar<first+6;bar++){
    const at=n=>((bar-first)*6+n)*unit;
    const root=key+roots[bar];
    const rise=(bar+stage)%2===0;
    note(0,at(0),3*unit,pot,24,root);
    note(0,at(3),2*unit,pot,18,root+(rise?7:12));
    if(rise)note(0,at(5),unit,glass,12,root+24);
    note(1,at(0),6*unit,rise?cloud:moss,25,root+12,true);
    const beats=[[0,2,3],[1,3,5],[0,3,4],[0,2,5]][(bar+stage)%4];
    beats.forEach((n,i)=>{
      const pitch=key+24+melody[bar*3+i];
      note(2,at(n),unit*((beats[i+1]??6)-n),first?answer:call,i===0?21:17,pitch);
    });
    note(3,at(0),unit,wood,20);
    note(3,at(2),unit,brush,rise?12:8);
    note(3,at(3),unit,pin,10);
    if(!rise)note(3,at(5),unit,wood,11);
  }
  return render();
}
function stereo(device,parts,echo=0){
  const size=parts[0].length/2,frames=size*parts.length;
  const buffer=device.createBuffer(2,frames,RATE);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  for(let i=0;i<frames;i++){
    const part=parts[Math.floor(i/size)],index=i%size*2;
    const l=part[index]/65536,r=part[index+1]/65536;
    left[i]+=.66*l+.34*r;
    right[i]+=.34*l+.66*r;
    if(echo){
      left[(i+echo)%frames]+=.21*r;
      right[(i+echo*2)%frames]+=.12*l;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(20*RATE/tracks[stage][1]);
  return stereo(device,[section(stage,0,unit),section(stage,6,unit)],2*unit);
}

// One voice at a time per family, so cursor repeats never drown
// out a save confirmation or a failed action.
const sounds={
  start:['bench',.56,261,784,.12,tine,[60,64,72,79]],
  dig:  ['tool',.18,375,84,.78,pot,[55,41]],
  build:['tool',.24,121,358,.17,tine,[60,67,72]],
  craft:['bench',.48,392,1047,.19,glass,[67,71,74,79,83]],
  error:['alert',.25,373,151,.13,flute,[59,54]],
  save: ['log',.42,523,747,.08,glass,[72,79,76,84]],
  move: ['cursor',.085,882,599,.22,pot,[78]],
  turn: ['cursor',.16,628,1033,.17,flute,[67,72,76]],
  win:  ['end',1.58,330,659,.08,glass,[52,55,60,67,76,79,84]],
  lose: ['end',1.32,369,96,.19,flute,[67,62,58,55,50]],
};
function effect(id){
  const [lane,seconds,from,to,noise,voice,notes]=sounds[id];
  const frames=Math.round(seconds*RATE),{note,render}=score(frames);
  note(0,0,frames,tap(seconds,from,to,noise),lane==='cursor'?13:23);
  const span=Math.floor(frames/notes.length);
  notes.forEach((pitch,i)=>note(1,i*span,span,voice,lane==='cursor'?14:25,pitch));
  if(lane==='tool'||id==='craft'){
    note(2,0,frames,wood,16);
    note(3,1200,frames-1200,id==='dig'?brush:pin,15);
  }else if(lane==='end'){
    note(2,0,frames,id==='win'?cloud:moss,26,id==='win'?48:50,true);
    note(3,0,frames,pot,19,id==='win'?36:38,true);
  }
  return render();
}

// Playback and gesture cancellation adapted from Titan Relay.
export function createAudio(){
  let device,enabled=false,pending,track,music,loop;
  const bank=new Map(), voices=new Map();
  function halt(source){
    if(!source)return;
    try { source.stop(); } catch { /* Already ended. */ }
    try { source.disconnect(); } catch { /* Device gone. */ }
  }
  function stop(){
    pending=null;
    halt(loop);
    loop=null;
    for(const source of voices.values())halt(source);
    voices.clear();
  }
  function disable(){
    enabled=false;
    stop();
  }
  function enable(){
    if(pending)return pending;
    try {
      if(!device||device.state==='closed'){
        disable();
        device=new AudioContext();
      }
      const request=Promise.resolve(device.resume()).then(()=>{
        if(pending!==request)return false;
        pending=null;
        enabled=device.state==='running';
        if(!enabled)stop();
        return enabled;
      },()=>{
        if(pending===request)disable();
        return false;
      });
      pending=request;
      return request;
    } catch {
      disable();
      return Promise.resolve(false);
    }
  }
  function start(buffer,repeat){
    const source=device.createBufferSource();
    try {
      source.buffer=buffer;
      source.loop=repeat;
      source.connect(device.destination);
      source.start();
      return source;
    } catch(error){
      halt(source);
      throw error;
    }
  }
  function play(stage){
    if(!enabled||!Number.isInteger(stage)||!tracks[stage]||(loop&&track===stage))return;
    try {
      stop();
      if(stage!==track){
        music=soundtrack(device,stage);
        track=stage;
      }
      loop=start(music,true);
    } catch { disable(); }
  }
  function cue(id){
    if(!enabled||typeof id!=='string'||!Object.hasOwn(sounds,id))return;
    const [lane]=sounds[id];
    // The workshop offers Save while paused. Keep the music stopped.
    if(!loop&&lane!=='end'&&id!=='save')return;
    const previous=voices.get(lane);
    if(previous&&previous.buffer===bank.get(id))return;
    try {
      if(!bank.has(id))bank.set(id,stereo(device,[effect(id)]));
      if(lane==='end')stop();
      else halt(previous);
      const source=start(bank.get(id),false);
      voices.set(lane,source);
      source.onended=()=>{
        try { source.disconnect(); } catch { /* Device gone. */ }
        if(voices.get(lane)===source)voices.delete(lane);
      };
    } catch { disable(); }
  }
  return {enable,disable,play,stop,cue,get enabled(){return enabled;}};
}
