// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI, baseRate=PAULA_CLOCK.pal/124;
const wind=makeChipWave({wave:'noise',frames:4096,seed:0x7153});

// Complete cycles keep the wave tables periodic. Two near-unisons in
// the strings beat slowly against each other under the lead line.
function table(size,root,partials){
  const sample=Int8Array.from({length:size},(_,i)=>partials.reduce((v,[k,g])=>
    v+g*Math.sin(tau*k*i/size),0));
  return {sample,base:baseRate*root/size,loop:true};
}
const pluck=table(24,1,[[1,68],[2,-16],[3,18],[5,11],[8,-6]]);
const reed=table(24,1,[[1,75],[3,29],[5,10],[7,7]]);
const bass=table(24,1,[[1,73],[2,24],[3,-16],[4,-9]]);
const prism=table(1152,48,[[48,46],[49,35],[96,20],[144,13],[240,7]]);
function strings(middle,top){
  return table(1536,64,[[64,23],[65,19],[middle,28],[96,21],[top,17],[128,13]]);
}
const sun=strings(80,120),shade=strings(76,114),sky=strings(85,144);
const chords={
  I:[0,sun],F:[5,sun],V:[7,sky],m:[-3,shade],r:[2,shade],a:[4,shade],
  i:[0,shade],b:[3,sun],s:[8,sun],d:[-2,sun],f:[5,shade],v:[7,shade],
};

// Source-rate chirps with a second resonant partial and a dust tail.
function sweep(seconds,from,to,air,tone){
  let lp=0;
  const size=Math.ceil(seconds*baseRate);
  const sample=Int8Array.from({length:size},(_,i)=>{
    const u=i/size,t=i/baseRate,a=tau*t*(from+(to-from)*u*.5);
    lp+=.46*(wind[i%wind.length]-lp);
    return (1-u)**2*(air*lp+(1-air)*(82*Math.sin(a)+36*Math.sin(tone*a)));
  });
  return {sample,base:from,loop:false};
}
const kick=sweep(.145,126,36,.06,1.05);
const rim=sweep(.118,410,135,.72,2.91);
const hiss=sweep(.047,1870,620,.91,1.32);

// Each part has eight bars. A bright four-note call alternates with
// the wing's response, with the opening interval returning at the end.
const tracks=[
  // Glass Sunrise
  [38,124,prism,'IFmVraFI',
   [0,7,9,14, 12,9,5,7, 9,12,16,7, 14,11,7,2, 5,9,14,16, 11,7,4,11, 9,5,12,17, 16,14,7,12]],
  // Running Lights
  [34,136,reed,'isbdvfdi',
   [7,3,0,10, 8,3,12,15, 10,7,3,5, 2,5,10,14, 7,14,17,10, 8,12,17,5, 10,5,2,14, 15,12,7,3]],
  // Frost Line
  [40,130,pluck,'mFrVIFVm',
   [4,7,9,16, 12,9,5,17, 14,9,5,2, 7,11,14,19, 16,12,7,9, 5,9,17,12, 14,7,2,11, 12,16,4,9]],
  // The Long Chord
  [36,144,prism,'ifdsvbdi',
   [0,12,7,3, 5,8,12,17, 10,5,14,10, 8,12,15,3, 7,10,14,19, 15,10,7,5, 2,5,10,2, 3,7,12,0]],
  // Rose Current
  [41,128,reed,'FIrVmVFI',
   [12,9,5,0, 4,7,12,16, 14,9,2,5, 11,14,7,2, 9,4,12,9, 7,2,11,14, 17,12,9,5, 7,4,0,12]],
  // Broken Compass
  [37,148,pluck,'sdivfbsV',
   [8,12,15,10, 5,2,10,14, 12,7,3,0, 7,10,17,14, 12,8,5,17, 15,3,10,7, 8,15,12,3, 7,14,19,7]],
  // Half a Sun
  [35,140,prism,'ibfdsvdi',
   [3,10,7,12, 15,10,7,3, 8,12,5,0, 10,14,2,5, 3,8,15,12, 7,14,10,19, 14,10,5,2, 7,3,0,12]],
  // Orchard Drift
  [39,152,reed,'mrFVImFI',
   [9,16,12,4, 5,14,9,2, 0,5,9,17, 14,11,2,7, 4,12,16,7, 9,4,12,16, 17,9,12,5, 4,7,14,12]],
  // Copper Eclipse
  [33,158,pluck,'ifvsdbvi',
   [0,3,12,7, 8,5,0,12, 14,10,7,17, 15,12,8,3, 5,2,10,14, 15,7,3,10, 14,7,19,10, 12,7,3,0]],
  // Turn of the Year
  [38,164,prism,'isdbFrVI',
   [0,7,10,15, 12,8,3,15, 14,10,2,5, 7,15,10,3, 5,12,17,9, 14,9,5,2, 7,14,19,11, 12,7,16,12]],
];

function score(frames){
  const events=[];
  function note(channel,start,duration,voice,volume,pitch,held=false){
    const hz=pitch===undefined?voice.base:440*2**((pitch-69)/12);
    const period=Math.round(124*voice.base/hz);
    const tail=held?14400:voice.loop?1152:288;
    events.push({id:events.length+1,channel,start,duration,gate:duration-tail,volume,period,
      sample:voice.sample,loop:voice.loop,attack:held?8:voice.loop?1:0,decay:held?8:5,
      sustain:held?14:9,release:held?8:voice.loop?1:0});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function section(stage,first,unit){
  const [key,,lead,changes,line]=tracks[stage],{note,render}=score(64*unit);
  for(let bar=first;bar<first+4;bar++){
    const [offset,chord]=chords[changes[bar]],root=key+offset;
    const pos=n=>unit*((bar-first)*16+n);
    note(1,pos(0),16*unit,chord,28,root+12,true);
    const pattern=first?[0,3,6,8,11,14]:[0,2,5,8,10,13];
    for(const [i,n] of pattern.entries()){
      const pitch=root+[0,12,7,0,7,12][i];
      note(0,pos(n),unit*(i%3===0?2:1),bass,i%3===0?24:16,pitch);
    }
    const rhythm=[[0,3,7,10],[0,6,8,13],[2,5,8,12],[0,4,7,12]][(stage+bar)%4];
    const voice=bar%4===3?(lead===reed?prism:reed):lead;
    rhythm.forEach((n,i)=>{
      const ticks=(rhythm[i+1]??16)-n;
      note(2,pos(n),ticks*unit,voice,i===0?21:17,key+24+line[bar*4+i]);
    });
    for(let n=0;n<16;n+=2){
      const drum=n%8===4?rim:n===0||n===(first?10:8)?kick:hiss;
      note(3,pos(n),unit*2,drum,drum===hiss?12:24);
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
    left[i]+=.68*l+.32*r;
    right[i]+=.32*l+.68*r;
    if(echo){
      // Wrap two delayed reflections across the loop seam.
      left[(i+echo)%frames]+=.22*r;
      right[(i+echo*2)%frames]+=.14*l;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(15*RATE/tracks[stage][1]);
  return stereo(device,[section(stage,0,unit),section(stage,4,unit)],3*unit);
}

// One replaceable source per lane keeps radio orders distinct from
// the rapid cadence of the flight controls and the warning tones.
const sounds={
  go:   ['flight',.59,113,671,.23,prism,[50,57,59,66]],
  burst:['burst',.10,980,123,.36,pluck,[83,65]],
  hit:  ['impact',.28,142,43,.74,bass,[45,38]],
  boost:['thrust',.48,115,986,.55,prism,[50,62,74]],
  flare:['thrust',.44,927,1780,.38,pluck,[69,76,81,85]],
  lock: ['radio',.19,672,1024,.03,reed,[81,85]],
  wing: ['radio',.39,1760,450,.19,pluck,[78,74,81]],
  kill: ['flight',.38,730,82,.38,pluck,[62,69,74]],
  gate: ['flight',.72,290,587,.09,prism,[71,66,74,81,78]],
  alert:['alarm',.63,578,317,.06,reed,[70,65,70,65]],
  won:  ['end',1.88,146,587,.04,prism,[50,57,64,69,74,78,81]],
  lost: ['end',1.62,370,54,.22,reed,[62,57,53,50,45]],
};
function effect(id){
  const [lane,seconds,from,to,air,voice,notes]=sounds[id];
  const frames=Math.round(seconds*RATE),{note,render}=score(frames);
  const layered=lane==='impact'||lane==='thrust';
  note(0,0,frames,sweep(seconds,from,to,air,lane==='radio'?2:1.47),layered?28:lane==='burst'?20:32);
  const duration=Math.floor(frames/notes.length);
  notes.forEach((pitch,i)=>note(1,i*duration,duration,voice,lane==='alarm'?29:23,pitch));
  if(layered){
    note(2,0,frames,rim,21);
    note(3,0,frames,kick,21);
  }
  if(lane==='end'){
    note(2,0,frames,id==='won'?sun:shade,26,50,true);
    note(3,0,frames,bass,19,38,true);
  }
  return render();
}

// Integer harmonics over half a second make a continuous thruster loop.
// The filtered wind table wraps at the same seam on both sides.
function engine(device){
  const size=RATE/2,buffer=device.createBuffer(2,size,RATE);
  const air=new Float32Array(wind.length);
  let low=0;
  for(let i=0;i<2*air.length;i++){
    low+=.29*(wind[i%wind.length]/128-low);
    air[i%air.length]=low;
  }
  for(let channel=0;channel<2;channel++){
    const wave=buffer.getChannelData(channel);
    for(let i=0;i<size;i++){
      const p=i/size,t=p*tau,x=p*air.length,k=Math.floor(x);
      const noise=air[k]+(air[(k+1)%air.length]-air[k])*(x-k);
      wave[i]=.016*Math.sin(32*t)+.012*Math.sin((64+channel)*t)
        +.004*Math.sin(128*t+1.7*Math.sin(5*t))+.016*noise;
    }
  }
  return buffer;
}

// Cancellation and gesture handling adapted from Deepwatch Bridge and Apex Vista.
export function createAudio(){
  let device,enabled=false,pending,track,music,loop,motor,thrust;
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
  function drive(speed,boost=false){
    if(!enabled||!loop||!Number.isFinite(speed)||typeof boost!=='boolean')return;
    try {
      if(device.state!=='running')return;
      const pace=Math.round(Math.min(1,Math.max(0,speed))*100)/100;
      const rate=.6+pace*1.1+(boost ? .33:0);
      if(!motor){
        thrust??=engine(device);
        motor=start(thrust,true,true);
      }
      if(motor.rate===rate)return;
      motor.rate=rate;
      motor.playbackRate.setTargetAtTime(rate,device.currentTime,.035);
      motor.level.gain.setTargetAtTime(.23+pace*.34+(boost ? .28:0),device.currentTime,.025);
    } catch { disable(); }
  }
  return {enable,disable,play,stop,cue,drive,get enabled(){return enabled;}};
}
