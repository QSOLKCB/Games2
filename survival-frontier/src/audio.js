// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI,baseRate=PAULA_CLOCK.pal/124;
const wind=makeChipWave({wave:'noise',frames:4096,seed:0x676c6f77});

// A long looping table lets two reeds beat against each other. The air
// column carries a little deterministic breath noise around the harmonics.
function voice(length,partials,breath=0){
  const size=length*20;
  const sample=Int8Array.from({length:size},(_,i)=>partials.reduce((v,[harmonic,level])=>
    v+level*Math.sin(tau*harmonic*i/size),breath*wind[i]));
  return {sample,base:baseRate/20,loop:true};
}
const low=voice(8,[[8,73],[16,17],[24,-14],[32,8]]);
const reed=voice(48,[[48,72],[49,12],[96,14],[144,10],[240,6]],.055);
const pipe=voice(64,[[64,67],[63,10],[128,-8],[192,21],[320,8]],.045);
const lute=voice(28,[[28,51],[56,28],[84,19],[113,11],[168,7]]);
const hill=voice(64,[[64,43],[96,24],[128,15],[129,12],[160,9],[192,7]],.035);
const veil=voice(48,[[48,46],[72,23],[95,14],[96,11],[144,11]],.06);

function strike(seconds,from,to,noise){
  const size=Math.round(seconds*baseRate);
  const sample=Int8Array.from({length:size},(_,i)=>{
    const u=i/size,t=tau*i/baseRate*(from+.5*u*(to-from));
    return (1-u)**3*((1-noise)*(71*Math.sin(t)+27*Math.sin(1.76*t))+noise*wind[i%4096]);
  });
  return {sample,base:from,loop:false};
}
const foot=strike(.145,180,65,.54);
const twig=strike(.082,956,420,.6);
const rustle=strike(.19,750,165,.93);
// Clusters of dry pops over a soft hiss, repeated at irregular intervals.
function crackle(phase){
  const sample=Int8Array.from({length:7200},(_,i)=>{
    const d=i%480;
    const coal=wind[(Math.floor(i/480)+phase)%4096]>32?Math.exp(-d/36):0;
    return wind[(i+phase)%4096]*(.105+.79*coal)*(1-i/7200);
  });
  return {sample,base:baseRate,loop:false};
}
const fire=[crackle(178),crackle(47),crackle(804)];

// Four bars of five beats. A rising call at dawn gives way to a different
// pipe and a longer answer at dusk. Each trail has its own four bass notes
// and sixteen melody intervals measured from the tonic.
const trails=[
  [38,84,[0,5,7,0], [0,4,7,9, 12,9,5,7, 14,12,11,7, 9,4,2,0]],
  [40,89,[0,-2,3,0], [3,7,10,7, 5,10,12,14, 15,10,7,5, 3,2,7,0]],
  [36,86,[0,2,-3,0], [7,4,0,2, 5,9,14,12, 9,12,7,4, 2,7,4,0]],
  [41,93,[0,-5,-2,0], [3,0,7,5, 12,10,7,12, 14,10,5,7, 3,7,2,0]],
  [37,82,[0,3,5,0], [0,3,2,7, 10,12,7,3, 5,8,10,5, 7,3,0,-5]],
  [35,90,[5,0,7,0], [5,9,12,9, 7,0,4,7, 11,14,9,7, 4,0,7,12]],
  [33,88,[0,-2,5,0], [7,12,15,10, 14,10,5,2, 5,7,12,9, 7,3,2,0]],
  [42,95,[3,0,-2,0], [10,7,3,5, 0,3,7,12, 14,10,5,7, 12,7,10,3]],
  [34,91,[0,7,5,0], [0,7,9,12, 14,11,7,2, 5,9,14,17, 16,12,7,4]],
  [38,96,[0,5,2,0], [7,12,16,14, 17,12,9,5, 2,9,14,11, 12,7,4,0]],
];

function score(frames){
  const events=[];
  function note(channel,start,duration,instrument,volume,pitch,held=false){
    const hz=pitch===undefined?instrument.base:440*2**((pitch-69)/12);
    const period=Math.round(124*instrument.base/hz);
    const tail=held?11200:instrument.loop?1152:240;
    events.push({id:events.length+1,channel,start,duration,gate:duration-tail,volume,period,
      sample:instrument.sample,loop:instrument.loop,attack:held?7:instrument.loop?2:0,decay:held?8:4,
      sustain:held?10:7,release:held?7:instrument.loop?1:0});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function passage(stage,first,unit){
  const [key,,roots,melody]=trails[stage],{note,render}=score(20*unit);
  const dusk=first>0;
  for(let bar=first;bar<first+2;bar++){
    const at=n=>((bar-first)*10+n)*unit;
    const root=key+roots[bar],pattern=(stage+bar)%4;
    const breakAt=pattern%2?4:6;
    note(0,at(0),unit*breakAt,low,23,root);
    note(0,at(breakAt),unit*(10-breakAt),lute,18,root+12);
    note(1,at(0),unit*10,dusk?veil:hill,24,root+12,true);
    const beats=[[0,3,4,7],[1,3,6,8],[0,2,5,8],[0,4,6,7]][pattern];
    beats.forEach((n,i)=>{
      const pitch=key+(dusk?12:24)+melody[bar*4+i];
      const lead=dusk?pipe:reed;
      note(2,at(n),unit*((beats[i+1]??10)-n),i===1&&!dusk?lute:lead,i===0?23:19,pitch,i===3);
    });
    note(3,at(0),unit,foot,14);
    note(3,at(2),unit,fire[bar%3],dusk?18:12);
    note(3,at(breakAt),unit,twig,dusk?8:12);
    note(3,at(7),unit,fire[stage%3],17);
    if(dusk)note(3,at(9),unit,fire[(stage+2)%3],15);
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
  const unit=Math.round(30*RATE/trails[stage][1]);
  return stereo(device,[passage(stage,0,unit),passage(stage,2,unit)],3*unit);
}

// Footsteps and gathering share a voice. Injury and failed actions keep
// separate voices so neither can be cut off by subsequent movement.
const sounds={
  start: ['call',.54,352,699,.19,reed,[62,69,74,78]],
  walk:  ['trail',.10,117,58,.63,low,[40]],
  gather:['trail',.20,650,274,.42,lute,[69,76]],
  craft: ['camp',.36,168,550,.32,lute,[59,66,71]],
  eat:   ['camp',.22,438,213,.48,reed,[69,64,71]],
  rest:  ['camp',.71,247,123,.14,pipe,[69,66,62,57]],
  hurt:  ['harm',.38,272,58,.41,low,[56,49,41]],
  rescue:['call',.77,527,847,.10,reed,[62,66,69,74,81]],
  error: ['warn',.24,293,147,.15,lute,[61,55]],
  win:   ['end',1.49,392,800,.13,reed,[50,57,62,66,69,74,78,81]],
  lose:  ['end',1.31,247,93,.16,pipe,[62,57,53,55,50]],
};
function effect(id){
  const [lane,seconds,from,to,noise,instrument,notes]=sounds[id];
  const frames=Math.round(seconds*RATE),{note,render}=score(frames);
  note(0,0,frames,strike(seconds,from,to,noise),id==='walk'?14:22);
  const span=Math.floor(frames/notes.length);
  notes.forEach((pitch,i)=>note(1,i*span,span,instrument,id==='walk'?15:24,pitch));
  if(lane==='end'||id==='rescue'){
    note(2,0,frames,id==='lose'?veil:hill,25,62,true);
    note(3,0,frames,low,19,id==='lose'?38:50,true);
  }else if(lane==='camp'||lane==='trail'){
    note(2,0,frames,id==='walk'?foot:rustle,14);
    if(id!=='walk')note(3,1400,frames-1400,id==='rest'?fire[1]:twig,16);
  }
  return render();
}

// Playback and gesture cancellation adapted from Forge Frontier.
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
    if(!enabled||!Number.isInteger(stage)||!trails[stage]||(loop&&track===stage))return;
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
  return {enable,disable,play,stop,cue,get enabled(){return enabled;}};
}
