// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';
import {createVehicleVoice,defaultVehicleSound} from '../vendor/vanillajs/modules/vehicle-audio/index.js';

const tau=2*Math.PI, sampleRate=PAULA_CLOCK.pal/124;
const noise=makeChipWave({wave:'noise',frames:4096,seed:17513});
function wave(length,partials){
  return Int8Array.from({length},(_,i)=>partials.reduce((sum,[frequency,gain])=>
    sum+gain*Math.sin(tau*i*frequency/length),0));
}
const sub=wave(80,[[1,75],[2,26],[3,15],[5,9]]);
const mist=wave(20,[[1,96],[2,13],[3,8],[7,5]]);
const laser=wave(20,[[1,63],[2,32],[3,15],[4,8],[5,5]]);
const prism=wave(20,[[1,74],[3,28],[5,10],[7,6]]);
// 48 cycles in the chord table. A quiet 49th cycle supplies a slow beat.
function pad(third,colour){
  return wave(1536,[[48,28],[49,8],[third,30],[72,24],[colour,24],[96,10]]);
}
const minor=pad(57,86), major=pad(60,90), sus=pad(64,108), sixth=pad(60,81);
const chords={
  i:[0,minor],b:[3,major],v:[7,minor],f:[5,minor],s:[8,major],d:[-2,sixth],
  I:[0,major],m:[-3,minor],r:[2,minor],F:[5,major],V:[7,sus],a:[4,minor],
};
function drum(base,air,decay){
  let last=0;
  return Int8Array.from({length:3584},(_,i)=>{
    const u=i/3584, t=i/sampleRate, n=noise[i];
    const tone=118*Math.sin(tau*t*base*(1-.46*u));
    const value=(1-u)**decay*((1-air)*tone+air*(n-last));
    last=.35*n;
    return Math.trunc(Math.max(-127,Math.min(127,value)));
  });
}
const kick=drum(118,.03,1.75), snare=drum(251,.68,2), hat=drum(810,.98,4);

// Root, tempo, first colour, harmony and lead. The second half answers
// the hook from a different register as the rhythm section opens up.
const tracks=[
  // Azure Strand
  [38,124,mist,'IFmVFrVI',
   [4,7,14,12, 9,5,9,16, 12,7,4,9, 7,14,12,7, 5,9,12,16, 17,14,9,5, 2,7,12,14, 16,7,4,2]],
  // Heather Run
  [40,128,prism,'isbdfvid',
   [7,3,0,7, 8,15,12,8, 10,7,3,10, 5,10,14,17, 15,12,8,5, 2,7,10,14, 12,3,7,10, 14,10,5,2]],
  // Copper Mesa
  [36,138,laser,'idfsbdiv',
   [0,7,0,3, 2,5,2,10, 8,5,8,12, 15,12,8,15, 10,7,3,7, 14,10,5,14, 12,10,7,3, 2,7,2,5]],
  // Lumen Port
  [41,132,mist,'mFrVIaFV',
   [9,12,16,7, 9,5,12,9, 14,9,5,12, 7,14,17,14, 16,7,4,2, 4,7,11,14, 12,5,9,17, 14,7,5,2]],
  // Verdant Steps
  [39,126,prism,'IrFmFrVI',
   [7,4,2,4, 5,2,5,9, 12,5,9,12, 16,9,12,16, 17,16,12,9, 14,12,9,5, 7,14,12,7, 4,12,7,2]],
  // Silver Pass
  [37,144,laser,'isvidbfs',
   [12,0,3,7, 8,3,8,12, 14,7,10,14, 15,12,7,3, 5,10,14,10, 7,15,10,7, 5,12,15,12, 8,15,12,8]],
  // Mosaic Bay
  [42,134,mist,'FImVrFaV',
   [5,12,9,7, 4,12,16,12, 9,4,0,4, 7,2,7,14, 17,9,14,17, 12,16,9,5, 4,7,14,11, 12,7,14,5]],
  // Ember Ridge
  [35,148,laser,'ivdsfivd',
   [0,3,7,15, 14,7,14,10, 5,2,5,14, 12,8,3,8, 5,8,12,15, 19,15,7,12, 10,2,7,14, 17,14,10,5]],
  // Rainlight
  [43,130,prism,'fibdsfvi',
   [8,5,0,5, 3,7,12,7, 10,7,15,14, 10,2,5,10, 15,8,12,8, 5,12,17,15, 14,10,7,5, 3,7,12,0]],
  // Crown Divide
  [38,152,laser,'isbdiFVI',
   [3,7,14,12, 8,12,15,8, 10,7,3,7, 14,10,5,2, 3,7,12,15, 17,9,12,9, 14,7,12,14, 16,19,12,7]],
];

function score(frames){
  const events=[];
  function add(channel,start,duration,sample,volume,pitch,swelling=false){
    const loop=pitch!==undefined;
    const hz=440*2**(((pitch??69)-69)/12);
    const period=loop?Math.round(PAULA_CLOCK.pal*(swelling?48:1)/(hz*sample.length)):124;
    const release=swelling?5:loop?1:0;
    events.push({id:events.length+1,channel,start,duration,sample,volume,period,loop,
      attack:swelling?8:loop?1:0,decay:5,sustain:swelling?14:loop?9:15,release,
      gate:duration-(swelling?8064:loop?1152:288)});
  }
  return {add,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}
const accents=[[0,3,6,12],[0,4,9,12],[2,6,8,11],[0,6,10,13],[0,3,7,10]];
function section(stage,first,unit){
  const [key,,lead,progression,melody]=tracks[stage];
  const {add,render}=score(unit*64);
  for(let bar=first;bar<first+4;bar++){
    const [offset,chord]=chords[progression[bar]], root=key+offset;
    const at=step=>unit*(16*(bar-first)+step);
    const pattern=accents[(stage+bar)%accents.length];
    const voice=first?(lead===laser?prism:laser):lead;
    add(1,at(0),16*unit,chord,24,root+12,true);
    for(let beat=0;beat<4;beat++){
      const t=beat*4, offbeat=(beat+stage)%2;
      add(0,at(t),2*unit,sub,26,root);
      add(0,at(t+2),unit,sub,first?21:16,root+(offbeat?12:7));
      const length=(pattern[beat+1]??16)-pattern[beat];
      add(2,at(pattern[beat]),length*unit,voice,beat===0?19:16,key+24+melody[4*bar+beat]);
      add(3,at(t),2*unit,beat%2?snare:kick,beat%2?18:26);
      if(beat===3&&bar%4===3){
        add(3,at(t+2),unit,snare,12);
        add(3,at(t+3),unit,snare,17);
      }else{
        add(3,at(t+2),unit,hat,offbeat?10:6);
        if(first&&offbeat)add(3,at(t+3),unit,beat%2?hat:kick,beat%2?7:18);
      }
    }
  }
  return render();
}

// Circular dotted-eighth reflections let the last bar ring into the first.
function stereo(device,parts,delay=0){
  const size=parts[0].length/2, frames=parts.length*size;
  const buffer=device.createBuffer(2,frames,RATE);
  const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
  for(let i=0;i<frames;i++){
    const pcm=parts[Math.floor(i/size)], t=2*(i%size);
    const l=pcm[t]/65536, r=pcm[t+1]/65536;
    left[i]+=.69*l+.31*r;
    right[i]+=.69*r+.31*l;
    if(delay){
      left[(i+delay)%frames]+=.18*r;
      right[(i+delay*2)%frames]+=.13*l;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const unit=Math.round(15*RATE/tracks[stage][1]);
  return stereo(device,[section(stage,0,unit),section(stage,4,unit)],3*unit);
}

// Mix lane, seconds, opening/closing frequency, noise and pitch sequence.
const sounds={
  go:    ['flag',.54,740,1480,.01,[74,81,86]],
  shift: ['gear',.13,210,62,.52,[]],
  draft: ['air',.54,105,412,.76,[50,57]],
  pass:  ['air',.33,780,124,.48,[83,79,76]],
  hit:   ['body',.27,162,31,.56,[]],
  split: ['flag',.23,660,995,.03,[76,83]],
  lap:   ['flag',.64,392,830,.04,[67,74,79,83]],
  won:   ['end',1.52,245,986,.06,[62,69,74,76,81,78,86]],
  lost:  ['end',1.21,440,131,.03,[74,72,69,65,62]],
  best:  ['end',1.72,587,1174,.02,[74,78,81,85,83,81,86,88]],
};
function effect(id){
  const [lane,seconds,from,to,air,notes]=sounds[id];
  const frames=Math.round(seconds*RATE), {add,render}=score(frames);
  let low=0;
  const sweep=Int8Array.from({length:Math.ceil(seconds*sampleRate)},(_,i)=>{
    const t=i/sampleRate, x=t/seconds;
    const p=tau*t*(from+.5*(to-from)*x);
    low+=.31*(noise[i%4096]-low);
    const tone=81*Math.sin(p)+29*Math.sin(1.98*p);
    const level=lane==='air'?Math.sin(Math.PI*x):(1-x)**2;
    return level*((1-air)*tone+air*low);
  });
  add(0,0,frames,sweep,notes.length?24:36);
  notes.forEach((pitch,i)=>{
    const duration=Math.floor(frames/notes.length);
    add(1,i*duration,duration,mist,22,pitch);
  });
  if(lane==='end'){
    add(2,0,frames,id==='lost'?minor:major,27,50,true);
    add(3,0,frames,sub,22,38);
  }
  return render();
}

// Kestrel, Sable, Northstar. Each firing rate and exhaust harmonic makes
// a whole number of cycles in 250 ms. Axiom uses an inverter instead.
const motors=[[6,3200,.75],[4,3600,1.5],[8,2400,.5]];
function cockpit(device,index){
  const frames=RATE/4, buffer=device.createBuffer(1,frames,RATE);
  const wave=buffer.getChannelData(0);
  if(index===3){
    for(let i=0;i<frames;i++){
      const t=tau*i/frames;
      wave[i]=.014*Math.sin(32*t)+.006*Math.sin(96*t+.6*Math.sin(4*t))+.002*Math.sin(193*t);
    }
    return buffer;
  }
  const tyre=index===4;
  const [cylinders,rpm,exhaustTone]=motors[index]??[4,0,1];
  const voice=createVehicleVoice({...defaultVehicleSound(),seed:169+index,cylinders,exhaustTone,
    engineGain:.024,exhaustGain:.021,tyreGain:.042,smoothingMs:7},{sampleRate:RATE});
  const control={rpm,slip:tyre?1:0,brake:0,throttle:.82,load:.9,speed:48,gear:3};
  voice.render(control,8192); // Warm the throttle and slip filters.
  const blend=2048, source=new Float32Array(frames+blend);
  source.set(voice.render(control,8192));
  source.set(voice.render(control,source.length-8192),8192);
  wave.set(source.subarray(0,frames));
  for(let i=0;i<blend;i++){
    const x=i/blend;
    wave[i]=x*wave[i]+(1-x)*source[i+frames];
  }
  return buffer;
}

// Adapted from the Circuit Critters gesture and cancellation lifecycle.
export function createAudio(){
  let device,enabled=false,pending,track,music,loop,motor,tyres,car;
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
    halt(tyres);
    loop=motor=tyres=null;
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
  function layer(index){
    if(!bank.has(index))bank.set(index,cockpit(device,index));
    return start(bank.get(index),true,true);
  }
  const unit=x=>Math.max(0,Math.min(1,x));
  function drive(speed,skidding=false,rpm=speed,index=0){
    if(!enabled||!loop||!Number.isFinite(speed)||!Number.isFinite(rpm)
       ||!Number.isInteger(index)||index<0||index>3)return;
    try {
      if(!motor||car!==index){
        halt(motor);
        motor=layer(index);
        car=index;
      }
      if(!tyres)tyres=layer(4);
      const rev=unit(rpm), pace=unit(speed);
      motor.playbackRate.value=index===3 ? .5+2.7*pace : .29+1.87*rev;
      motor.level.gain.value=.47+.28*rev+.23*pace;
      tyres.playbackRate.value=.65+.55*pace;
      tyres.level.gain.value=pace*(skidding ? .92 : .055);
    } catch { disable(); }
  }
  return {enable,disable,play,stop,cue,drive,get enabled(){return enabled;}};
}
