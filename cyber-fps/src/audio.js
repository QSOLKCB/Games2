// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI,sourceRate=PAULA_CLOCK.pal/124;
const noise=makeChipWave({wave:'noise',frames:4096,seed:0x50524953});

// Sixty-four cycles per strip. The chorus detunes two pulse trains
// against the fundamental. Chord strips use a just major or minor third.
function synth(harmonics,attack=0,decay=4,sustain=9){
  const sample=Int8Array.from({length:1024},(_,i)=>harmonics.reduce(
    (v,[multiple,level])=>v+level*Math.sin(tau*i*multiple/1024),0));
  return {sample,base:sourceRate/16,loop:true,attack,decay,sustain};
}
const bass=synth([[64,74],[128,-18],[192,13],[256,-8],[384,-5]],0,2,10);
const neon=synth([[64,61],[128,25],[192,17],[320,-8],[448,-7]],1,5,7);
const edge=synth([[63,19],[64,53],[65,16],[127,-9],[129,-9],[192,10]],1,6,11);
const chord=third=>synth([[64,38],[third,29],[96,21],[128,-13],[192,11]],2,5,6);
const chords={m:chord(77),M:chord(80),s:chord(72)};
const flash=synth([[64,76],[192,16],[256,13],[448,8]],0,4,3);

// The kick slides down. A noise tail and a delayed clap make the
// snare. The difference between successive samples drives the hats.
function drum(type){
  const sample=Int8Array.from({length:3000},(_,i)=>{
    const u=i/3000,t=i/sourceRate;
    if(type==='kick')return (1-u)**1.5*(112*Math.sin(tau*t*(176-69*u))+noise[i]*.09);
    if(type==='snare'){
      const clap=i>=580&&i<1000 ? .85 : .49;
      return (1-u)*(noise[i]*clap+38*Math.sin(tau*201*t)*(1-u));
    }
    return .45*(noise[i+1]-noise[i])*(1-u)**(type==='hat'?6:2);
  });
  return {sample,base:sourceRate,loop:false,attack:0,decay:4,sustain:12};
}
const kit={K:drum('kick'),S:drum('snare'),h:drum('hat'),H:drum('open')};
const beat=[
  'K.h.S.hK.hK.S.H.',
  'K.hhS.h..KK.Sh.h',
  'K.h.S.K.H.KhS.hK',
  'K.HKS.hh.Kh.S.Hh',
  'K.hKS..hK.hHS.K.',
  'K..hS.KH..KhSShh',
];

// Two four-bar phrases at sixteenth-note resolution. Each district
// has a tonic, tempo, bass progression, chord types and lead intervals.
const districts=[
  [38,124,[0,-4,3,-2],'mMMM',[ 0, 3, 7,12,  8, 7, 3, 5,  7,10,14,15,  5, 7, 5, 2]],
  [35,128,[0, 7,5, 3],'msmM',[ 7,14,12,10,  7, 9,14, 7,  5, 3, 0, 5, 10,12, 7, 3]],
  [40,133,[0,-2,3,-5],'mMMm',[ 3, 7, 0, 2,  5,10, 7, 2,  3,10,15,14, 12,10, 8, 5]],
  [36,136,[0, 5,7, 0],'MMsM',[ 7, 4, 0, 2,  5, 9,12,17, 14,11, 7, 9,  7,12, 9, 4]],
  [37,130,[0, 3,5,-2],'mMmM',[ 0, 7,10,15, 14,10, 7, 5,  8,12, 5, 3,  2, 5,10,14]],
  [34,139,[3, 0,7,-4],'MmsM',[ 3,10, 7, 5,  7, 3,12, 0, 14, 9, 7, 5,  3, 8,12,10]],
  [39,144,[0,-2,5, 7],'mMmm',[12, 0, 3, 7, 10, 5, 2, 7, 12, 8, 5, 0, 14,12,10, 7]],
  [33,132,[0, 5,3, 7],'mmMM',[ 3,12, 7, 0,  5, 8,10,12,  3,10,15, 7, 11, 7,14, 2]],
  [35,148,[0,-4,5,-2],'mMsM',[ 0, 7,15,14, 12, 8, 7, 3,  5,12,10, 7, 14,10, 5, 2]],
  [38,140,[0, 5,7, 0],'MMsM',[ 0, 4, 7,12,  9, 7, 4, 5,  7,11,14,16, 12, 9, 7, 4]],
];

function score(frames){
  const events=[];
  function sound(channel,start,duration,voice,volume,key){
    const {sample,base,loop,attack,decay,sustain}=voice;
    const hz=key===undefined?base:440*2**((key-69)/12);
    events.push({id:events.length+1,channel,start,duration,gate:duration-(loop?1152:288),
      period:Math.round(124*base/hz),volume,sample,loop,attack,decay,sustain,release:loop?1:0});
  }
  return {sound,mix:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function phrase(stage,chorus,unit){
  const [key,,roots,harmony,melody]=districts[stage];
  const {sound,mix}=score(64*unit);
  for(let bar=0;bar<4;bar++){
    const play=(lane,slot,length,voice,level,pitch)=>
      sound(lane,(bar*16+slot)*unit,length*unit,voice,level,pitch);
    const root=key+roots[bar],pad=chords[harmony[bar]];
    const taps=(bar+stage)%2===0?[0,3,6,8,11,14]:[0,2,5,8,10,13];
    taps.forEach((t,i)=>play(0,t,2,bass,20,root+(i===2||chorus&&i===5?12:0)));
    if(chorus){
      for(const t of [1,5,9,13])play(1,t,3,pad,19,root+24);
    }else{
      play(1,2,5,pad,17,root+12);
      play(1,10,5,pad,17,root+12);
    }
    const steps=chorus?[0,4,7,11]:[0,3,8,10];
    steps.forEach((t,i)=>{
      const degree=melody[4*bar+(chorus?[2,0,1,3][i]:i)];
      const pulse=chorus&&i===1;
      play(2,t,(steps[i+1]??16)-t-(chorus?0:1),pulse?flash:chorus?edge:neon,18,key+24+degree+(pulse?12:0));
    });
    const pattern=beat[chorus&&bar===3?5:(stage+bar+(chorus?2:0))%5];
    for(const [i,c] of [...pattern].entries())
      if(kit[c])play(3,i,1,kit[c],c==='K'?30:c==='S'?27:c==='H'?19:13);
  }
  return mix();
}

// Soft crossfeed from the chip's separated left and right channels.
// Music echoes wrap around the loop at dotted-eighth and quarter intervals.
function stereo(device,parts,unit=0){
  const frames=parts[0].length/2*parts.length;
  const buffer=device.createBuffer(2,frames,RATE);
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  let i=0;
  for(const pcm of parts)for(let p=0;p<pcm.length;p+=2,i++){
    const left=pcm[p]/65536,right=pcm[p+1]/65536;
    l[i]+=.64*left+.36*right;
    r[i]+=.64*right+.36*left;
    if(unit){
      l[(i+3*unit)%frames]+=.21*right;
      r[(i+4*unit)%frames]+=.11*left;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(15*RATE/districts[stage][1]);
  return stereo(device,[phrase(stage,false,unit),phrase(stage,true,unit)],unit);
}

function sweep(time,from,to,grain){
  const length=Math.round(time*sourceRate);
  const sample=Int8Array.from({length},(_,i)=>{
    const u=i/length,t=tau*i/sourceRate*(from+u*(to-from)/2);
    const tone=82*Math.sin(t)+23*Math.sin(2*t);
    return (1-u)**1.7*(tone*(1-grain)+noise[i%4096]*grain);
  });
  return {sample,base:from,loop:false,attack:0,decay:6,sustain:11};
}

// The curtain, augments, delivery, pulse, injury, drone volleys and status
// each own one source. A terminal chord replaces all ongoing sounds.
const signals={
  start:  ['status',.53,210,537,.08,edge,[50,57,62,69]],
  ready:  ['status',.31,398,820,.05,flash,[69,81]],
  shift:  ['gate',.32,242,932,.14,neon,[62,69,74]],
  blocked:['gate',.25,288,163,.21,bass,[48,42]],
  slow:   ['aug',.78,604, 52,.20,edge,[76,72,67,64,60]],
  lure:   ['aug',.54,330,751,.09,flash,[64,76,64,76,71,83]],
  fire:   ['pulse',.14,876,130,.20,neon,[78,66]],
  hit:    ['pulse',.18,430,263,.27,flash,[69,73,81]],
  break:  ['pulse',.28,602,103,.38,neon,[74,66,54,42]],
  hurt:   ['injury',.33,167, 45,.29,bass,[48,42,36]],
  take:   ['cargo',.46,466,972,.08,flash,[69,73,76,81]],
  heal:   ['cargo',.61,222,665,.12,edge,[59,66,71,74]],
  danger: ['alarm',.66,661,418,.06,neon,[76,70,76,70]],
  win:    ['end',1.68,206,732,.07,edge,[50,54,57,62,69,73,76,81]],
  lose:   ['end',1.35,226, 61,.12,neon,[62,57,53,52,50]],
};
function effect(id){
  const [lane,seconds,from,to,grain,lead,notes]=signals[id];
  const frames=Math.round(seconds*RATE),{sound,mix}=score(frames);
  const length=Math.floor(frames/notes.length);
  sound(0,0,frames,sweep(seconds,from,to,grain),21);
  notes.forEach((n,i)=>sound(1,i*length,length,lead,24,n));
  if(lane==='end'){
    const happy=id==='win';
    sound(2,0,frames,happy?chords.M:chords.m,21,62);
    sound(3,0,frames,bass,20,38);
  }else if(lane==='gate'||lane==='aug'||lane==='cargo'){
    sound(2,0,frames,kit.H,19);
    sound(3,length,frames-length,flash,18,notes.at(-1)-12);
  }else if(lane==='injury'||lane==='pulse'){
    sound(2,0,frames,kit.K,22);
    sound(3,0,frames,kit.S,17);
  }
  return mix();
}
// Playback and gesture cancellation adapted from Chime Deep.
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
    if(!enabled||!Number.isInteger(stage)||!districts[stage]||(loop&&track===stage))return;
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
