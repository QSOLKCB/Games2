// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI,period=443,sourceRate=PAULA_CLOCK.pal/period;
const hz=note=>440*2**((note-69)/12);
const clip=x=>Math.max(-127,Math.min(127,Math.round(x)));
const ash=makeChipWave({wave:'noise',frames:4096,seed:0x52494654});

// 32 cycles at 16 samples each. The distorted strings share one
// pickup so the fifth and beating octave drive the clipper together.
function voice(tone,attack,decay,sustain){
  const sample=Int8Array.from({length:512},(_,i)=>clip(tone(tau*i/16)));
  return {sample,loop:true,attack,decay,sustain};
}
const sin=Math.sin;
const crunch=voice(t=>{
  const pickup=sin(t)+.64*sin(t*1.5)+.33*sin(t*2.03125)+.18*sin(3*t);
  return 135*pickup/(.28+Math.abs(pickup));
},0,2,8);
const pedal=voice(t=>88*sin(t)-21*sin(2*t)+12*sin(3*t),0,3,12);
const choir=voice(t=>54*sin(t)+31*sin(t*1.03125)+22*sin(3*t)+17*sin(4.96875),4,4,13);
const spark=voice(t=>94*sin(t)+18*sin(3*t)+11*sin(t*4.5),0,5,8);
const cry=voice(t=>76*sin(t)+21*sin(2.03125*t)+27*sin(4*t),1,3,11);
function sample(frames,f){
  const length=Math.ceil(frames*sourceRate/RATE);
  const pcm=Int8Array.from({length},(_,i)=>clip(f(i/sourceRate,i/length,i)));
  return {sample:pcm,loop:false,attack:0,decay:1,sustain:15};
}
const kit={
  k:sample(8400,(t,u,i)=>(112*sin(tau*(54*t+.62*(1-Math.exp(-240*t))))+
    .32*ash[i]*Math.exp(-123*t))*(1-u)**1.6),
  s:sample(8400,(t,u,i)=>(.71*ash[i]+43*sin(tau*(206-17*u)*t))*(1-u)**2),
  c:sample(9600,(t,u,i)=>(.37*(ash[i]-ash[i+1])+14*sin(tau*1527*t))*(1-u)**3),
};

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

// Each citadel has an eight-bar riff. A pedal alternates with the
// overdriven chord. The second phrase lets the choir through before
// the opening returns above double kicks and a higher counterline.
const citadels=[
  [38,148,[0,0,3,1,0,7,8,5], [0,7,8,7,0,1,3,1]],
  [35,154,[0,5,7,3,0,1,3,1], [0,3,7,6,5,3,1,3]],
  [40,160,[0,1,5,7,0,1,8,7], [7,3,1,0,5,0,7,8]],
  [37,142,[0,7,8,3,0,5,1,7], [0,1,0,7,8,7,5,1]],
  [36,168,[0,3,1,0,0,3,7,8], [3,5,6,7,0,7,8,5]],
  [33,152,[0,5,6,7,0,8,5,1], [0,0,1,3,7,6,7,12]],
  [39,164,[0,1,7,0,0,8,3,1], [7,8,7,3,0,3,1,0]],
  [34,172,[0,8,3,7,0,1,7,1], [0,7,0,6,0,5,3,1]],
  [37,158,[0,3,8,7,0,5,6,1], [0,1,3,8,7,12,7,6]],
  [38,176,[0,1,3,8,0,7,1,0], [0,5,7,8,12,7,3,1]],
];
const riff=['X.oo.X.oX.ooX..o','Xoo.X.ooXoo.X.o.','X..oX.oo.Xo.Xoo.','Xooo.Xo.X.ooX...'];
const drums=['k.cksc.ck.kks.c.','k.c.s.ckk.c.s.ks','kkkks.kkk.kkskck','kk.cskk.ckkksskk'];

function phrase(stage,part,unit){
  const [root,,chords,hook]=citadels[stage];
  const {sound,mix}=score(32*unit);
  for(let bar=0;bar<2;bar++){
    const at=2*part+bar;
    const note=root+chords[at];
    const play=(channel,slot,len,instrument,volume,pitch)=>
      sound(channel,(16*bar+slot)*unit,len*unit,instrument,volume,pitch);
    const picks=riff[(stage+at)%riff.length];
    for(let i=0;i<16;i++){
      const beat=drums[part][i];
      if(kit[beat])play(2,i,1,kit[beat],beat==='c'?12:beat==='s'?18:23);
      if(picks[i]!=='.'){
        const ring=picks[i]==='X';
        play(0,i,picks[i+1]==='.'?2:1,crunch,ring?19:13,(ring?note:root)+12);
      }
    }
    for(let i=0;i<8;i++){
      play(3,i*2,2,pedal,i%2?14:19,i%2?root:note);
      if(part===1){
        if(i%4===0)play(1,i*2,8,choir,21,note+(i?24:19));
      }else if(i%2===0||part===3){
        const step=hook[(i+2*bar+part)%8];
        const pitch=part===2?root+24+step:note+19+step;
        play(1,i*2,part===3?2:4,part===3?cry:spark,17,pitch);
      }
    }
  }
  return mix();
}

// Crossfeed the hard-panned voices. Two delayed taps reflect off the
// basalt walls and wrap at the ends of the continuous music loop.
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
  const unit=Math.round(15*RATE/citadels[stage][1]);
  return stereo(device,[0,1,2,3].map(part=>phrase(stage,part,unit)),unit);
}

// The spells have different register, contour and weight. Their tails
// survive impact, pickup and movement cues on independent playback lanes.
const signals={
  shard:  ['magic',.18,420,1250,.09,spark,[72,79,84]],
  briar:  ['magic',.38,201,54,.54,crunch,[50,43,38]],
  winter: ['magic',.62,760,231,.21,spark,[86,79,74,67]],
  swap:   ['select',.19,292,519,.11,cry,[62,74]],
  blocked:['select',.24,139,63,.11,crunch,[51,45]],
  dash:   ['wind',.27,93,536,.55,cry,[47,54,59]],
  hit:    ['impact',.14,615,128,.44,cry,[65,52]],
  kill:   ['impact',.31,144,59,.59,crunch,[51,46,39]],
  break:  ['impact',.45,219,38,.76,crunch,[43,38,42,31]],
  hurt:   ['body',.31,202,64,.36,crunch,[58,54,46]],
  lava:   ['body',.39,64,184,.69,cry,[42,49,45,52]],
  secret: ['loot',.74,409,822,.10,spark,[74,81,85,88,93]],
  heal:   ['loot',.39,151,393,.07,choir,[55,59,62]],
  well:   ['loot',.34,337,743,.10,spark,[72,76,81]],
  key:    ['loot',.55,225,513,.02,cry,[62,69,74,78]],
  start:  ['omen',.48,72,296,.20,crunch,[38,45,50]],
  warning:['omen',.42,216,129,.13,cry,[60,72,60,72]],
  titan:  ['omen',1.21,94,38,.28,crunch,[37,36,35,29]],
  win:    ['end',1.66,62,343,.14,spark,[50,57,62,64,65,69,74,86]],
  lose:   ['end',1.38,160,46,.28,crunch,[57,56,50,45,42,38]],
};

function effect(id){
  const [lane,seconds,from,to,noise,voice,notes]=signals[id];
  const frames=Math.round(seconds*RATE),{sound,mix}=score(frames);
  const unit=Math.floor(frames/notes.length);
  const sweep=sample(frames,(t,u,i)=>{
    const phase=tau*t*(from+(to-from)*u/2);
    const grit=ash[i%ash.length];
    const wave=82*sin(phase)+24*sin(2.02*phase);
    const flutter=(id==='titan'||id==='lava') ? .7+.3*sin(t*59) : 1;
    return (wave*(1-noise)+grit*noise)*(1-.67*u)*flutter;
  });
  sound(0,0,frames,sweep,22);
  notes.forEach((note,i)=>{
    const t=unit*i;
    sound(1,t,unit,voice,24,note);
    if(lane==='end'||id==='titan'){
      sound(2,t,unit,kit[i%2?'s':'k'],16);
      sound(3,t,unit,pedal,18,note-12);
    }
  });
  if(lane==='magic'||lane==='body'||lane==='impact')
    sound(3,0,frames,id==='winter'?kit.c:id==='shard'?kit.s:kit.k,17);
  return mix();
}
// Playback and gesture cancellation adapted from Entry Protocol.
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
    if(!enabled||!Number.isInteger(stage)||stage<0||stage>=citadels.length||(loop&&track===stage))return;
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
    if(lane==='omen'&&previous&&previous.buffer===bank.get('titan'))return;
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
