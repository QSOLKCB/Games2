// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI,baseRate=PAULA_CLOCK.pal/124;
const spray=makeChipWave({wave:'noise',frames:4096,seed:0x71de10c});

// One period of a bank of integer partials. Longer periods let the
// resonances of bells and crane cables drift past the fundamental.
function table(root,partials){
  const size=24*root;
  const sample=Int8Array.from({length:size},(_,i)=>partials.reduce((v,[k,g])=>
    v+g*Math.sin(tau*k*i/size),0));
  return {sample,base:baseRate/24,loop:true};
}
const pump=table(1,[[1,66],[2,29],[3,12],[5,-8],[8,7]]);
const pipe=table(2,[[2,69],[4,-7],[8,23],[10,18],[14,6]]);
const bell=table(24,[[24,59],[48,20],[73,19],[101,15],[146,12]]);
const cable=table(32,[[32,51],[33,-20],[63,21],[96,19],[162,12]]);
const fog=table(64,[[64,26],[65,16],[96,21],[128,22],[190,17],[192,15]]);
const aurora=table(64,[[64,25],[96,19],[127,23],[144,22],[192,18],[256,8]]);

// Hammers ring against a second, unevenly tuned partial. A high
// noise fraction turns the same generator into a release of steam.
function ring(seconds,from,to,air,ratio){
  const size=Math.ceil(seconds*baseRate);
  let low=0;
  const sample=Int8Array.from({length:size},(_,i)=>{
    const u=i/size,phase=tau*i/baseRate*(from+(to-from)*u*.5);
    low+=.62*(spray[i%spray.length]-low);
    const iron=72*Math.sin(phase)+38*Math.sin(phase*ratio);
    return (1-u)**2*(air*low+(1-air)*iron);
  });
  return {sample,base:from,loop:false};
}
const weight=ring(.173,139,27,.09,1.02);
const chain=ring(.084,2310,1090,.26,1.47);
const grate=ring(.123,377,224,.64,2.33);
const air=ring(.075,998,780,.97,1.82);

// Eight bars of 12/8 per rescue. Each bass step is relative to the key.
// The second four bars answer the first on another instrument.
const tracks=[
  // Salt Pier
  [36,128,pipe,bell,[0,0,5,7, 0,3,-2,0],
   [0,7,12,10, 7,5,3,7, 5,9,12,17, 14,10,7,2, 7,12,15,14, 10,7,3,0, 5,10,14,17, 15,12,7,12]],
  // Caisson Row
  [33,135,cable,pipe,[0,-2,3,5, 7,5,3,0],
   [3,10,7,3, 2,5,10,14, 12,10,7,15, 17,12,9,5, 7,14,17,10, 12,9,5,0, 3,7,10,15, 12,7,2,3]],
  // Hot Stamp
  [38,130,bell,cable,[0,5,4,-3, 2,7,5,0],
   [7,12,16,14, 9,12,17,9, 11,16,7,4, 9,7,4,0, 2,5,9,14, 11,7,14,19, 17,16,12,9, 7,4,7,12]],
  // Noon Shadow
  [35,144,pipe,cable,[0,0,1,-2, 0,5,3,1],
   [12,7,3,1, 0,3,7,10, 8,5,1,5, 10,13,17,10, 15,12,1,7, 5,8,12,17, 10,7,3,7, 8,5,1,13]],
  // Quarry Choir
  [40,132,bell,pipe,[0,7,5,0, -3,-3,5,7],
   [4,11,4,11, 14,11,7,2, 9,5,12,17, 16,12,7,4, 0,9,12,16, 11,9,4,0, 5,12,9,17, 11,14,7,11]],
  // Low Lanterns
  [32,148,cable,bell,[0,3,5,-2, 0,5,7,-2],
   [0,10,3,7, 10,15,7,3, 8,5,12,15, 14,10,5,2, 3,7,12,15, 17,15,12,8, 7,10,14,17, 10,14,5,2]],
  // Cinder Orchard
  [37,138,bell,pipe,[5,0,7,3, 5,7,-2,0],
   [5,8,15,17, 12,7,3,0, 7,10,14,7, 3,7,10,15, 12,17,8,5, 10,14,7,2, 5,14,10,17, 15,3,7,12]],
  // Five Bells
  [34,152,bell,pipe,[0,-2,1,3, 0,7,5,1],
   [7,0,12,7, 5,10,13,5, 1,5,8,13, 15,10,3,7, 12,15,7,3, 10,7,14,17, 12,8,5,0, 1,8,13,5]],
  // Gale Engine
  [30,156,pipe,bell,[0,5,3,7, -2,-2,3,0],
   [0,12,7,15, 8,17,12,8, 3,10,7,15, 14,7,2,10, 5,10,17,14, 2,5,10,5, 3,7,15,10, 12,7,3,0]],
  // The Tidelock
  [36,160,cable,bell,[0,3,5,7, -3,5,7,0],
   [12,10,7,0, 3,10,15,7, 9,12,17,9, 14,7,2,11, 12,16,9,4, 5,9,12,17, 19,14,11,7, 4,12,7,16]],
];

function score(frames){
  const events=[];
  function note(channel,start,duration,voice,volume,pitch,held=false){
    const hz=pitch===undefined?voice.base:440*2**((pitch-69)/12);
    const period=Math.round(124*voice.base/hz);
    const tail=held?14400:voice.loop?1152:288;
    events.push({id:events.length+1,channel,start,duration,gate:duration-tail,volume,period,
      sample:voice.sample,loop:voice.loop,attack:held?8:voice.loop?1:0,decay:held?8:4,
      sustain:held?13:8,release:held?8:voice.loop?1:0});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function section(stage,first,unit){
  const [key,,call,answer,roots,melody]=tracks[stage],{note,render}=score(48*unit);
  for(let bar=first;bar<first+4;bar++){
    const at=n=>((bar-first)*12+n)*unit;
    const root=key+roots[bar];
    const bass=bar%2?[0,2,5,6,10]:[0,3,4,7,9];
    bass.forEach((n,i)=>{
      const length=(bass[i+1]??12)-n;
      note(0,at(n),length*unit,pump,i===0?28:20,root+[0,12,7,0,12][i]);
    });
    // Broad open fifths underneath a short, shifting response.
    note(1,at(0),12*unit,bar<4?fog:aurora,24,root+12,true);
    const rhythm=stage===7&&bar<4?[0,2,5,8,10]:[[0,2,6,8],[2,3,7,10],[0,4,6,11],[1,5,8,9]][(stage+bar)%4];
    rhythm.forEach((n,i)=>{
      const pitch=key+24+(i===4?roots[bar]+12:melody[bar*4+i]);
      note(2,at(n),unit*((rhythm[i+1]??12)-n),bar<4?call:answer,i?18:23,pitch);
    });
    const accents=bar%4===3?[0,2,3,4,6,8,9,10,11]:[0,2,3,5,6,7,9,11];
    for(const n of accents){
      const drum=n===0||n===(bar%2?7:6)?weight:n===3||n===9?grate:(n+stage)%3?air:chain;
      note(3,at(n),unit,drum,drum===weight?27:drum===grate?21:14);
    }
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
    left[i]+=.64*l+.36*r;
    right[i]+=.36*l+.64*r;
    if(echo){
      left[(i+echo)%frames]+=.18*r;
      right[(i+echo*2)%frames]+=.13*l;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(20*RATE/tracks[stage][1]);
  return stereo(device,[section(stage,0,unit),section(stage,4,unit)],2*unit);
}

// Footfalls, faults and station signals can play at the same time.
// Repeated requests for one sound while it is playing are coalesced.
const sounds={
  go:      ['rescue',.51,110,325,.27,pipe,[43,50,55,62]],
  stomp:   ['gait',.28,132,23,.18,pump,[39,30]],
  hit:     ['impact',.24,412,74,.66,cable,[55,44]],
  pulse:   ['power',.13,875,177,.18,bell,[82,66]],
  ward:    ['power',.43,247,572,.09,cable,[55,62,67,74]],
  overheat:['temp',.67,389,237,.12,pipe,[74,68,74,68]],
  vent:    ['temp',.72,902,69,.97,cable,[70,63,59,56]],
  link:    ['radio',.34,392,784,.04,bell,[67,74,79]],
  clear:   ['rescue',.62,349,698,.07,pipe,[65,72,76,79,84]],
  salvage: ['radio',.41,588,245,.24,bell,[81,74,69,76]],
  won:     ['end',1.74,130,525,.05,bell,[48,55,64,67,72,76,79,84]],
  lost:    ['end',1.52,293,58,.29,cable,[62,57,53,51,48]],
};
function effect(id){
  const [lane,seconds,from,to,noise,voice,notes]=sounds[id];
  const frames=Math.round(seconds*RATE),{note,render}=score(frames);
  const heavy=lane==='gait'||lane==='impact';
  note(0,0,frames,ring(seconds,from,to,noise,heavy?1.11:2.18),heavy?32:23);
  const span=Math.floor(frames/notes.length);
  notes.forEach((pitch,i)=>note(1,i*span,span,voice,id==='vent'?12:24,pitch));
  if(heavy){
    // The boot lands first. A short rattle and splash follow it.
    note(2,0,frames,weight,23);
    note(3,1920,frames-1920,id==='stomp'?grate:chain,21);
  }else if(lane==='end'){
    note(2,0,frames,id==='won'?aurora:fog,29,48,true);
    note(3,0,frames,pump,18,36,true);
  }
  return render();
}

// A hydraulic pump and two offset gear trains cycle over 750 ms.
// Integer harmonics and the periodic envelope close the loop exactly.
function motorBuffer(device){
  const size=RATE*3/4,buffer=device.createBuffer(2,size,RATE);
  for(let ear=0;ear<2;ear++){
    const wave=buffer.getChannelData(ear);
    for(let i=0;i<size;i++){
      const phase=tau*i/size;
      const load=.71+.19*Math.cos(phase*3)+.1*Math.cos(phase*6+ear);
      const gears=Math.sin((117+ear)*phase+1.6*Math.sin(phase*7));
      wave[i]=load*(.026*Math.sin(phase*39)+.014*Math.sin(phase*78)+.007*gears);
    }
  }
  return buffer;
}

// Gesture handling and cancellable playback adapted from Solstice Wing.
export function createAudio(){
  let device,enabled=false,pending,track,music,loop,motor,pumpLoop;
  const bank=new Map(), voices=new Map();
  function halt(source){
    if(!source)return;
    try { source.stop(); } catch { /* Already ended. */ }
    try { source.disconnect(); } catch { /* Device gone. */ }
    try { source.level?.disconnect(); } catch { /* Device gone. */ }
  }
  function stop(){
    pending=null;
    halt(loop);
    halt(motor);
    loop=motor=null;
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
  function start(buffer,repeat,adjustable=false){
    const source=device.createBufferSource();
    try {
      source.buffer=buffer;
      source.loop=repeat;
      if(adjustable){
        source.level=device.createGain();
        source.level.gain.value=0;
        source.level.connect(device.destination);
      }
      source.connect(source.level??device.destination);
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
    if(!loop&&lane!=='end')return;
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
  function drive(speed,sprint=false){
    if(!enabled||!loop||!Number.isFinite(speed)||typeof sprint!=='boolean')return;
    try {
      if(device.state!=='running')return;
      const pace=Math.round(Math.min(1,Math.max(0,speed))*100)/100;
      const rate=.78+pace*.74+(sprint ? .26:0);
      if(!motor){
        pumpLoop??=motorBuffer(device);
        motor=start(pumpLoop,true,true);
      }
      if(motor.rate===rate)return;
      motor.rate=rate;
      motor.playbackRate.setTargetAtTime(rate,device.currentTime,.035);
      motor.level.gain.setTargetAtTime(.23+pace*.32+(sprint ? .30:0),device.currentTime,.025);
    } catch { disable(); }
  }
  return {enable,disable,play,stop,cue,drive,get enabled(){return enabled;}};
}
