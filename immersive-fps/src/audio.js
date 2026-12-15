// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI,sourceRate=PAULA_CLOCK.pal/124;
const wash=makeChipWave({wave:'noise',frames:4096,seed:0x74696465});

// Over 64 cycles the hull's two lowest resonances drift in and out of
// phase. Glass has stretched, inharmonic overtones like a small bell.
function timbre(partials,attack,decay,sustain,release){
  const size=1280;
  const sample=Int8Array.from({length:size},(_,i)=>partials.reduce((v,[rate,level])=>
    v+level*Math.sin(tau*rate*i/size),0));
  return {sample,base:sourceRate/20,loop:true,attack,decay,sustain,release};
}
const hull=timbre([[64,52],[65,21],[128,23],[192,11]],9,9,12,8);
const glass=timbre([[64,50],[130,20],[174,24],[347,10],[413,7]],0,8,2,5);
const voices=timbre([[64,39],[96,31],[97,15],[190,16],[256,10]],10,8,11,9);
const ping=timbre([[64,78],[128,-9],[192,16],[320,7]],1,5,4,2);
const pipe=timbre([[64,49],[63,11],[128,22],[224,16],[259,9]],0,4,7,1);

// One-way sweeps. A linearly changing frequency and a short filtered
// hiss describe pump valves, bootfalls and clusters of air bubbles.
function glide(seconds,from,to,hiss){
  const size=Math.round(seconds*sourceRate);
  let air=0;
  const sample=Int8Array.from({length:size},(_,i)=>{
    const u=i/size,theta=tau*i/sourceRate*(from+u*(to-from)/2);
    air+=.42*(wash[i%wash.length]-air);
    return (1-u)**2*((1-hiss)*(81*Math.sin(theta)+23*Math.sin(theta*1.43))+hiss*air);
  });
  return {sample,base:from,loop:false,attack:0,decay:5,sustain:11,release:0};
}
const pump=glide(.34,130,22,.2);
const latch=glide(.14,610,215,.74);
const air=glide(.22,405,1175,.29);

function score(frames){
  const events=[];
  function sound(channel,start,duration,voice,volume,key){
    const {sample,base,loop,attack,decay,sustain}=voice;
    const hz=key===undefined?base:440*2**((key-69)/12);
    const releaseMs=[6,24,48,72,114,168,204,240,300,750];
    let release=voice.release;
    while(release>0&&releaseMs[release]*96>duration)release--;
    const tail=releaseMs[release]*48;
    events.push({id:events.length+1,channel,start,duration,gate:duration-tail,
      period:Math.round(124*base/hz),volume,sample,loop,attack,decay,sustain,release});
  }
  return {sound,mix:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

// Eight bars of 6/8 per deck. Each row gives a MIDI tonic, dotted beat
// tempo, four bass intervals, then the call and reply of the memory bells.
const decks=[
  [35,64,[ 0, 3,-2, 0], [0,7,14,10, 7,3, 5,2], [10,14, 7,3, 5,2,7,0]],
  [38,69,[ 0,-5, 2,-2], [7,9, 5,0,  9,7,12,5], [17,14,12,7, 9,5,2,0]],
  [34,72,[ 0, 5, 3,-2], [0,3, 7,5, 10,7, 5,2], [ 3, 0, 5,7,10,5,2,0]],
  [36,67,[-2, 0, 5, 0], [3,5,10,7, 14,5, 7,3], [ 5,10, 7,3, 2,5,7,0]],
  [33,75,[ 0,-2, 5, 3], [0,7,12,5,  3,7,10,2], [ 7,14,10,5, 3,7,5,3]],
  [40,62,[-5,-2,-3, 0], [7,5,14,9,  5,2, 7,4], [14, 9, 5,2, 4,7,2,0]],
  [37,78,[ 0,-4, 1,-2], [0,7, 8,3,  1,5, 7,5], [12,13, 8,7, 5,3,1,0]],
  [32,72,[ 5, 0, 3, 1], [5,8,12,7,  3,5, 8,1], [12,17,13,8, 7,3,5,1]],
  [34,83,[ 0, 1,-2,-5], [0,7, 5,1, 10,5, 3,7], [ 1, 8,10,5, 7,1,3,0]],
  [35,70,[ 0, 5,-3, 0], [0,7,14, 9, 7,4, 5,2], [ 9,14,16,7, 9,5,7,0]],
];

function phrase(stage,reply,unit){
  const [key,,bass,call,answer]=decks[stage];
  const {sound,mix}=score(24*unit);
  for(let bar=0;bar<4;bar++){
    const at=n=>(bar*6+n)*unit;
    const root=key+bass[reply?3-bar:bar];
    const pair=reply?answer:call;
    const late=(stage+bar)%3===0;
    sound(0,at(0),6*unit,hull,19,root);
    if(bar%2===0)sound(1,at(0),12*unit,voices,21,key+(reply?24:12));
    const split=late?4:3;
    sound(2,at(0),split*unit,glass,23,key+24+pair[bar*2]);
    sound(2,at(split),(6-split)*unit,reply?ping:glass,19,key+24+pair[bar*2+1]);
    sound(3,at(0),2*unit,pump,17);
    sound(3,at(2),unit,late?air:latch,12);
    if(reply)sound(3,at(3),2*unit,pipe,13,root+19);
    if((stage+bar)%2)sound(3,at(5),unit,reply?latch:air,10);
  }
  return mix();
}

// Fold the hard-panned chip channels toward centre. Long reflections
// wrap around the score for a continuous echo across the loop boundary.
function stereo(device,parts,delay=0){
  const frames=parts[0].length/2*parts.length;
  const buffer=device.createBuffer(2,frames,RATE);
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  let i=0;
  for(const pcm of parts)for(let p=0;p<pcm.length;p+=2,i++){
    const left=pcm[p]/65536,right=pcm[p+1]/65536;
    l[i]+=.72*left+.28*right;
    r[i]+=.72*right+.28*left;
    if(delay){
      l[(i+delay*2)%frames]+=.24*right;
      r[(i+delay*3)%frames]+=.14*left;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(20*RATE/decks[stage][1]);
  return stereo(device,[phrase(stage,false,unit),phrase(stage,true,unit)],unit);
}

// Keep movement, pickups, consoles, resonator pulses, alarms and
// shattering drones independent. A settlement replaces every voice.
const signals={
  start: ['lock',.67,220,523,.17,ping,[47,54,59],21],
  pitch0:['lock',.49,245,495,.08,glass,[59],24],
  pitch1:['lock',.49,370,740,.08,glass,[66],24],
  pitch2:['lock',.49,494,988,.08,glass,[71],24],
  step:  ['move',.12,164, 72,.65,pipe,[38],12],
  turn:  ['move',.10,179,303,.72,ping,[49],11],
  bump:  ['move',.19,175, 46,.38,pipe,[43,37],18],
  take:  ['pack',.31,336,630,.38,ping,[66,73,78],20],
  mend:  ['pack',.68,345,720,.32,glass,[62,69,73,76],23],
  seal:  ['lock',.43,167, 67,.28,pipe,[50,57,49],22],
  tune:  ['lock',.36,560,842,.09,glass,[74,81],24],
  open:  ['lock',.74,131,515,.63,ping,[47,54,62,66],23],
  chime: ['lock',1.09,262,676,.06,glass,[71,78,85,81],25],
  shot:  ['pulse',.16,928,124,.23,ping,[79,67],21],
  burst: ['pulse',.47,858, 51,.34,pipe,[73,61,57,49],21],
  hit:   ['alarm',.26,254, 55,.42,pipe,[58,52],25],
  surge: ['alarm',.59,221,844,.42,pipe,[55,62,56,63],22],
  break: ['shard',.42,990,176,.52,glass,[83,70,61],23],
  win:   ['end',1.86,392,905,.13,glass,[59,66,73,68,71,78,83],24],
  lose:  ['end',1.53,247, 63,.18,pipe,[59,54,50,48,47],23],
};
function effect(id){
  const [lane,time,from,to,hiss,voice,keys,volume]=signals[id];
  const frames=Math.round(time*RATE),{sound,mix}=score(frames);
  const slice=Math.floor(frames/keys.length);
  sound(0,0,frames,glide(time,from,to,hiss),volume);
  keys.forEach((key,i)=>sound(1,i*slice,slice,voice,volume,key));
  if(lane==='end'||id==='chime'){
    sound(2,0,frames,voices,25,59);
    sound(3,0,frames,hull,21,id==='lose'?35:47);
  }else if(lane==='lock'||lane==='pack'){
    sound(2,0,frames,latch,17);
    if(slice<frames)sound(3,slice,frames-slice,air,13);
  }else if(lane==='alarm'||lane==='pulse'){
    sound(2,0,frames,pump,21);
  }
  return mix();
}
// Playback and gesture cancellation adapted from Farland.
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
    if(!enabled||!Number.isInteger(stage)||!decks[stage]||(loop&&track===stage))return;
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
    if(!enabled||typeof id!=='string'||!Object.hasOwn(signals,id))return;
    const [lane]=signals[id];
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
  return {enable,disable,play,stop,cue,get enabled(){return enabled;}};
}
