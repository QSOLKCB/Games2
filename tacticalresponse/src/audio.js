// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// A clockwork pit orchestra. Each key has sixteen samples per cycle,
// with sixteen cycles for the inharmonic tines of the music box.
const tau=2*Math.PI,period=443,sourceRate=PAULA_CLOCK.pal/period;
const hz=note=>440*2**((note-69)/12);
const clip=x=>Math.max(-127,Math.min(127,Math.round(x)));
const grit=makeChipWave({wave:'noise',frames:4096,seed:0x504950});

function key(partials,decay,sustain){
  const sample=Int8Array.from({length:256},(_,i)=>clip(partials.reduce(
    (total,[n,v])=>total+v*Math.sin(tau*i*n/256),0)));
  return {sample,loop:true,attack:0,decay,sustain};
}
const celesta=key([[16,82],[32,-12],[47,18],[87,10],[104,-5]],5,4);
const bass=key([[16,82],[32,24],[48,8],[64,-10]],4,7);
const reed=key([[16,71],[17,11],[48,24],[80,12]],3,10);
const whistle=key([[16,97],[32,12],[64,8]],4,9);
function sample(frames,f){
  const length=Math.ceil(frames*sourceRate/RATE);
  const pcm=Int8Array.from({length},(_,i)=>clip(f(i/sourceRate,i/length,i)));
  return {sample:pcm,loop:false,attack:0,decay:1,sustain:15};
}

// Woodblock, winding spring and brass pin clicks.
const clock={
  wood:sample(7200,(t,u,i)=>(68*Math.sin(tau*t*416)+30*Math.sin(tau*t*784)+.18*grit[i])*(1-u)**4),
  wind:sample(7200,(t,u,i)=>(grit[i]*.48+42*Math.sin(tau*t*1927))*(1-u)**3*Math.cos(tau*13*t)**6),
  pin:sample(4800,(t,u,i)=>(grit[i]*.33+67*Math.sin(tau*t*1340))*(1-u)**6),
};

// A puppet's whistle changes vowel as it changes pitch. Pip scoops
// upwards, Lune swoops down and the recall oscillates between them.
function chirp(frames,from,to){
  let phase=0;
  return sample(frames,(t,u)=>{
    const bend=u*(2-u),p=from+(to-from)*bend+.26*Math.sin(tau*11*t);
    phase+=tau*hz(p)/sourceRate;
    return (78*Math.sin(phase)+29*(1-u)*Math.sin(2*phase)+18*u*Math.sin(3*phase))*(1-.57*u);
  });
}

function score(frames){
  const events=[];
  function sound(channel,start,duration,voice,volume,note){
    const {sample,loop,attack,decay,sustain}=voice;
    events.push({id:events.length+1,channel,start,duration,gate:duration-1152,
      period:loop?Math.round(PAULA_CLOCK.pal/(16*hz(note))):period,
      volume,sample,loop,attack,decay,sustain,release:1});
  }
  return {sound,mix:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

// Three strains in 2/4. The first introduces the hook, the second
// answers on the reeds and the third brings the clockwork birds in.
// Numbers are chord degrees in the voicings below, dots are ties.
const chords={
  I:[0,4,7,9,12,16], A:[-3,0,4,7,9,12], D:[2,5,9,12,14,17],
  F:[-7,-3,0,2,5,9], G:[-5,-1,2,5,7,11], E:[-8,-4,-1,2,4,8],
};
const plays=[
  [60,106,'IAGIFDGGIFGI','2..31.4.','4.1.2..3'],
  [62,112,'IFDIGAEADGGI','1.20.1.4','2..1.43.'],
  [59,118,'AEDAFDIGAGGI','3.2..14.','1.4.2.31'],
  [63,102,'DGGIIFAEDFGI','2.3.14..','4..321.3'],
  [61,122,'IIDGAAEAFGGI','41.2.34.','3.4..20.'],
  [60,114,'AFGIIDGGIFGI','0..21.43','1.24.3.2'],
  [64,126,'DAEAFDGIIFGI','2.21.40.','41..3.21'],
  [60,120,'FDGIAEDGIDGI','3.13.2.4','2.4.51..'],
  [62,130,'EAAEFGIDAFGI','4.3.1..2','24.1.4.5'],
  [65,124,'IFGIIDGGIAFI','1..42.31','4.51.43.'],
];

function strain(stage,part,unit){
  const [root,,harmony,call,reply]=plays[stage];
  const {sound,mix}=score(32*unit);
  for(let bar=0;bar<4;bar++){
    const chord=chords[harmony[4*part+bar]];
    const play=(lane,slot,len,voice,level,note)=>
      sound(lane,(8*bar+slot)*unit,len*unit,voice,level,note);
    const close=part===2&&bar===3;
    // Stride bass and the upper halves of the offbeat chords.
    for(const beat of [0,4]){
      play(0,beat,2,bass,24,root+chord[0]-(beat&&!close?17:24));
      play(0,beat+2,1,reed,13,root+chord[1]);
      play(2,beat+2,1,celesta,19,root+chord[2]);
      play(3,beat,1,clock.wood,14);
      play(3,beat+2,1,clock.pin,13);
    }
    if(bar%2)play(3,7,1,clock.wind,19);
    if(part===2||bar===3){
      const n=root+chord[4]+7;
      play(2,3,2,chirp(2*unit,n,n+(bar%2?5:-5)),12);
    }
    const line=close?'2..14...':(bar+part)%2?reply:call;
    for(let i=0;i<8;i++){
      if(line[i]==='.')continue;
      let length=1;
      while(line[i+length]==='.')length++;
      play(1,i,length,part===1?reed:celesta,i%2?22:19,root+chord[Number(line[i])]+(part===1?0:12));
    }
  }
  return mix();
}

// Crossfeed the hard-panned voices. Two delayed taps reflect off the
// theatre walls and wrap at the ends of the continuous music loop.
function stereo(device,parts,unit=0){
  const frames=parts[0].length/2*parts.length;
  const buffer=device.createBuffer(2,frames,RATE);
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  let i=0;
  for(const pcm of parts)for(let p=0;p<pcm.length;p+=2,i++){
    const left=pcm[p]/65536,right=pcm[p+1]/65536;
    l[i]+=.65*left+.35*right;
    r[i]+=.65*right+.35*left;
    if(unit){
      l[(i+unit)%frames]+=.23*right;
      r[(i+2*unit)%frames]+=.14*left;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(15*RATE/plays[stage][1]);
  return stereo(device,[0,1,2].map(part=>strain(stage,part,unit)),unit);
}

// Pip and Lune each need a voice of their own when both orders land.
// Seven active effects and the score fit below unity at full level.
const signals={
  pip:    ['brass',.31,55,74,reed,[62,69,74]],
  lune:   ['glass',.40,86,66,whistle,[84,77,72]],
  recall: ['crew',.45,76,59,celesta,[79,67,79,67]],
  posted: ['crew',.32,77,82,celesta,[71,76,83]],
  cast:   ['light',.15,66,84,celesta,[72,79]],
  match:  ['light',.20,53,75,whistle,[67,74]],
  calm:   ['light',.38,86,69,celesta,[84,76,72]],
  swap:   ['tone',.25,79,62,celesta,[76,69,76]],
  blocked:['tone',.29,56,41,reed,[50,44]],
  warning:['focus',.47,77,68,reed,[69,81,69,81]],
  noise:  ['focus',.23,54,43,reed,[64,55]],
  miss:   ['focus',.33,67,49,reed,[66,62,55]],
  start:  ['film',.56,55,67,celesta,[60,64,67,72]],
  record: ['film',.79,60,72,celesta,[64,69,76,79,83]],
  ready:  ['film',.92,64,76,whistle,[67,71,74,79,83,86]],
  win:    ['end',1.73,60,84,celesta,[60,64,67,72,71,74,79,84]],
  lose:   ['end',1.49,69,44,reed,[69,72,68,64,60,57]],
};
function effect(id){
  const [lane,seconds,from,to,voice,notes]=signals[id];
  const frames=Math.round(seconds*RATE),{sound,mix}=score(frames);
  const unit=Math.floor(frames/notes.length);
  sound(0,0,frames,chirp(frames,from,to),17);
  notes.forEach((note,i)=>{
    const t=unit*i;
    sound(1,t,unit,voice,29,note);
    if(lane==='end'||lane==='film'){
      sound(2,t,unit,celesta,14,note-12);
      sound(3,t,unit,i%2?clock.pin:clock.wind,18);
    }else if(i===0){
      sound(3,t,unit,lane==='focus'?clock.wood:clock.pin,18);
    }
  });
  return mix();
}
// Playback and gesture cancellation adapted from Sentinel Wastes.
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
    if(!enabled||!Number.isInteger(stage)||stage<0||stage>=plays.length||(loop&&track===stage))return;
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
    if(lane==='focus'&&previous&&previous.buffer===bank.get('warning'))return;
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
