// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// The skimmer's engine drone, a steel slide, scraped pipe percussion
// and air whistling across the mouths of the rain engines.
const tau=2*Math.PI,period=443,sourceRate=PAULA_CLOCK.pal/period;
const hz=note=>440*2**((note-69)/12);
const clip=x=>Math.max(-127,Math.min(127,Math.round(x)));
const hiss=makeChipWave({wave:'noise',frames:4096,seed:0x5241494e});

// Sixteen cycles in a table. The drone includes a slightly flat fifth
// and a beating upper partial. The glass voice carries the scan melody.
function pipe(partials,attack,decay,sustain){
  const sample=Int8Array.from({length:512},(_,i)=>clip(partials.reduce(
    (total,[n,level])=>total+level*Math.sin(tau*n*i/512),0)));
  return {sample,loop:true,attack,decay,sustain};
}
const drone=pipe([[16,66],[23,14],[32,-19],[33,13],[48,11],[80,-7]],3,7,10);
const glass=pipe([[16,83],[32,11],[48,-16],[76,8]],0,4,6);
const siren=pipe([[16,73],[17,18],[48,-13],[80,-9]],1,7,12);
const bell=pipe([[16,52],[32,12],[43,-23],[71,-17],[101,-9]],0,6,4);
function tape(frames,voice){
  const length=Math.ceil(frames*sourceRate/RATE);
  const sample=Int8Array.from({length},(_,i)=>clip(voice(i/sourceRate,i/length,i)));
  return {sample,loop:false,attack:0,decay:4,sustain:15};
}

function wind(frames,seed,fundamental){
  let dust,air=0,low=0,phase=0;
  return tape(frames,(t,u,i)=>{
    if(i%4096===0)dust=makeChipWave({wave:'noise',frames:4096,seed:seed+i});
    air+=.16*(dust[i%4096]-air);
    low+=.031*(air-low);
    const gust=.5+.28*Math.sin(2*tau*u+seed)+.21*Math.sin(5*tau*u);
    phase+=tau*fundamental*(2.96+.035*gust+.019*Math.sin(t*3))/sourceRate;
    return (.29+.71*gust)*(air*1.4+low*3+33*Math.sin(phase)+21*Math.sin(phase*1.5));
  });
}
function slide(frames,key,bend){
  let phase=0;
  const pitch=hz(key);
  return tape(frames,(t,u,i)=>{
    const scoop=bend*Math.max(0,1-t/.092)**2;
    phase+=tau*pitch*2**((scoop+.1*Math.sin(34*t))/12)/sourceRate;
    const string=64*Math.sin(phase)+23*Math.sin(2*phase)+16*Math.sin(3.01*phase);
    const scrape=hiss[i%hiss.length]*.33*Math.max(0,1-t*14);
    const bridge=13*Math.sin(5.037*phase)+10*Math.sin(6.4*phase);
    return (string+bridge*(1-u)+scrape)/(1+2.5*t);
  });
}
function drum(kind){
  return tape(13200,(t,u,i)=>{
    const rust=hiss[i%4096];
    if(kind==='D')return (100*Math.sin(tau*t*(122-58*u))+.16*rust)*(1-u)**2;
    if(kind==='R')return (rust*.82+28*Math.sin(tau*t*267))*(1-u)**4;
    return (56*Math.sin(tau*t*426)+38*Math.sin(tau*t*699)+.23*rust)*(1-u)**1.7;
  });
}
const kit={D:drum('D'),R:drum('R'),P:drum('P')};
const rhythm=['D.RP.R','D..PR.','D.RD.P','D.PP.R','DR.P.R','D.PDRP'];

// Twelve bars in compound duple time. Two six-bar calls fit the chip's
// eight-second limit independently. The answer changes the picking hand,
// repeats the hook on the turnaround, and rises above the gusts.
const basins=[
  [38, 96,[0,0,0,0,5,5,0,0,7,5,0,7], [ 0, 3, 5, 6, 7,10, 7, 5, 3, 0,12, 7]],
  [35,101,[0,5,0,0,5,5,0,0,7,5,0,0], [ 7,10,12, 7, 6, 5, 0, 3, 0,-2, 0, 5]],
  [40,106,[0,0,3,0,5,0,5,0,7,7,5,0], [12,10, 7, 5, 3, 0, 3, 7, 6, 5, 0,-5]],
  [33, 98,[0,0,5,5,0,3,5,0,7,5,0,7], [ 3, 5, 7,12, 7, 6, 0, 3, 5, 0,-2, 0]],
  [36,112,[0,0,0,5,5,5,0,0,3,5,7,0], [ 0, 7,10,12,15,12,10, 7, 6, 5, 3, 0]],
  [34,104,[0,3,5,0,5,5,0,7,5,0,7,7], [10, 7, 0,-2, 3, 0, 7, 5, 6, 7,12,10]],
  [39,115,[0,0,0,3,5,0,0,0,7,5,3,0], [ 0,-2, 0, 5, 6, 7,12, 7,10, 6, 5, 3]],
  [37,108,[0,7,5,0,5,3,0,0,7,5,0,7], [ 7, 3, 0, 5, 6,10,12,15,12, 7, 5, 0]],
  [32,120,[0,5,0,3,5,7,0,5,7,7,5,0], [ 3, 7, 6, 7,10,12, 5, 3, 0, 7,12,15]],
  [38,116,[0,0,5,0,5,5,0,3,7,5,0,0], [ 0, 5, 7, 3, 0, 7,10,12,15,12,10,12]],
];

function score(frames){
  const events=[];
  function sound(channel,start,duration,voice,volume,key){
    const {sample,loop,attack,decay,sustain}=voice;
    const pitch=loop?Math.round(PAULA_CLOCK.pal/(32*hz(key))):period;
    events.push({id:events.length+1,channel,start,duration,gate:duration-1152,
      period:pitch,volume,sample,loop,attack,decay,sustain,release:1});
  }
  return {sound,mix:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function phrase(stage,answer,unit){
  const [key,,roots,melody]=basins[stage];
  const frames=unit*36,{sound,mix}=score(frames);
  sound(3,0,frames,wind(frames,0x5241+2*stage+Number(answer),hz(key)),24);
  for(let bar=0;bar<6;bar++){
    const index=bar+(answer?6:0),base=key+roots[index];
    const play=(lane,slot,length,voice,level,note)=>
      sound(lane,(6*bar+slot)*unit,length*unit,voice,level,note);
    play(0,0,3,drone,20,base);
    play(0,3,3,drone,18,base+((stage+bar)%3===0?7:12));
    const pattern=rhythm[answer&&bar===5?5:(index+stage)%5];
    for(const [beat,drum] of [...pattern].entries()){
      if(kit[drum])play(1,beat,1,kit[drum],drum==='D'?22:drum==='P'?16:13);
    }
    const start=answer?[0,2,3]:bar%2===0?[0,3]:[2,3,5];
    start.forEach((slot,i)=>{
      const n=key+19+melody[(2*bar+i+(answer?5:0))%12];
      const length=(start[i+1]??6)-slot;
      const bend=slot===0?-3:slot===3?2:0;
      play(2,slot,length,slide(length*unit,n,bend),22);
    });
  }
  return mix();
}

// Crossfeed the hard-panned voices. Two delayed taps reflect off the
// canyon walls and wrap at the ends of the continuous music loop.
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
  const unit=Math.round(20*RATE/basins[stage][1]);
  return stereo(device,[phrase(stage,false,unit),phrase(stage,true,unit)],unit);
}

// Rising scan, falling lockout, three strikes for a restored engine.
// Seven playback lanes share the mix with the background music.
const signals={
  start:  ['route',.43, 85,356,.09,bell,[50,57,62]],
  ready:  ['route',.63,155,475,.02,glass,[62,69,74,78,81]],
  scan:   ['sensor',.45,330,906,.02,glass,[62,69,76]],
  blocked:['sensor',.33,180, 46,.10,siren,[53,46]],
  guard:  ['drive',.49,116,447,.09,glass,[45,57,64,69]],
  boost:  ['drive',.27, 53,182,.52,siren,[33,38,45]],
  fire:   ['pulse',.16,471, 80,.22,bell,[62,50]],
  hit:    ['pulse',.22,596,147,.27,glass,[65,74]],
  break:  ['pulse',.39,286, 49,.68,bell,[66,54,45]],
  deflect:['pulse',.35,479,734,.11,bell,[76,80,76]],
  hurt:   ['damage',.34,139, 37,.37,siren,[43,39,32]],
  heat:   ['damage',.62,482, 70,.46,siren,[74,62,74,57]],
  heal:   ['site',.50,206,419,.04,glass,[59,62,66,71]],
  restore:['site',.84,117,622,.15,bell,[50,62,69]],
  danger: ['weather',.32,501,223,.04,siren,[73,67,73]],
  storm:  ['weather',1.42, 86, 33,.78,drone,[40,43,40,39,36]],
  win:    ['end',1.82,147,587,.08,bell,[50,57,62,66,69,76,81]],
  lose:   ['end',1.59,139, 53,.27,siren,[57,50,45,39,38]],
};
function effect(id){
  const [lane,seconds,from,to,rust,lead,notes]=signals[id];
  const frames=Math.round(seconds*RATE),{sound,mix}=score(frames);
  const length=Math.floor(frames/notes.length);
  const sweep=tape(frames,(t,u,i)=>{
    const carrier=Math.sin(tau*t*(from+(to-from)*u/2));
    return (1-u)*(92*carrier*(1-rust)+hiss[i%4096]*rust);
  });
  sound(0,0,frames,sweep,21);
  notes.forEach((n,i)=>sound(1,i*length,length,lead,22,n));
  if(lane==='end'||id==='restore'){
    const tone=id==='lose'?-5:7;
    sound(2,0,frames,slide(frames,57+tone,-2),18);
    sound(3,0,frames,drone,21,38);
  }else if(lane==='pulse'||id==='hurt'){
    sound(2,0,frames,kit.P,14);
    sound(3,0,frames,kit.D,19);
  }else if(id==='storm'||id==='boost'||id==='heat'){
    sound(3,0,frames,wind(frames,563,hz(35)),23);
    sound(2,0,frames,kit.R,17);
  }
  return mix();
}
// Playback and gesture cancellation adapted from Prism Debt.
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
    if(!enabled||!Number.isInteger(stage)||!basins[stage]||(loop&&track===stage))return;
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
    if(id==='danger'&&previous&&previous.buffer===bank.get('storm'))return;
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
