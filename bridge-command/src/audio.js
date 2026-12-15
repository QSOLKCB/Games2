// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE,PAULA_CLOCK,createChipAudio,makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau=2*Math.PI, sourceRate=PAULA_CLOCK.pal/124;
const noise=makeChipWave({wave:'noise',frames:4096,seed:42917});

// Tables with complete periods. The long tables carry several closely
// spaced voices whose beat frequency moves with the root of the chord.
function bank(frames,base,partials){
  const sample=Int8Array.from({length:frames},(_,i)=>partials.reduce((v,[cycles,weight])=>
    v+weight*Math.sin(tau*i*cycles/frames),0));
  return {sample,base:sourceRate*base/frames,loop:true};
}
const hull=bank(3072,32,[[32,57],[64,27],[65,15],[96,12],[160,6]]);
const horn=bank(24,1,[[1,76],[2,28],[3,11],[4,5]]);
const flute=bank(24,1,[[1,91],[3,17],[5,9],[8,3]]);
function glass(third,colour){
  return bank(3072,48,[[48,20],[third,30],[72,25],[73,9],[colour,26],[96,10]]);
}
const major=glass(60,90),minor=glass(57,86),open=glass(64,108),bright=glass(60,81);
const chords={
  i:[0,minor],f:[5,minor],d:[-2,bright],s:[8,major],b:[3,major],v:[7,open],
  I:[0,major],V:[7,open],F:[5,bright],r:[2,minor],m:[-3,minor],a:[4,minor],
};
function tap(hz,ratio,air){
  let low=0;
  const sample=Int8Array.from({length:4096},(_,i)=>{
    const p=tau*hz*i/sourceRate, fade=1-i/4096;
    low+=.18*(noise[i]-low);
    return fade*fade*((1-air)*(78*Math.sin(p)+41*fade*Math.sin(p*ratio))+air*low);
  });
  return {sample,base:hz,loop:false};
}
const bell=tap(1760,2.71,.01), pipe=tap(1760,1.49,.04);
const pulse=tap(102,1.04,.12), bow=tap(303,4.29,.77);

// Eight bars in 6/8. Each watch has its own tonal centre, tempo, call
// instrument and answer. The last watch recalls the opening fifth.
const watches=[
  // First Light
  [38,68,horn,'IFmVrFVI',
   [0,7,14, 12,9,5, 4,9,12, 14,12,7, 5,2,9, 12,9,17, 14,7,2, 4,7,12]],
  // A Bell Adrift
  [41,74,flute,'mIrVFmrV',
   [4,0,9, 7,12,4, 5,9,14, 12,7,2, 5,12,17, 16,9,7, 5,2,9, 7,14,12]],
  // The Salt Front
  [35,78,pipe,'isfdbdvi',
   [3,0,7, 8,15,12, 5,12,8, 10,2,5, 7,10,15, 14,17,10, 7,14,12, 15,3,0]],
  // Lantern Convoy
  [39,66,flute,'IrFaVmFI',
   [12,7,4, 2,5,9, 17,12,5, 7,11,14, 7,14,17, 16,12,9, 5,12,9, 4,0,7]],
  // Glass Toll
  [37,82,horn,'idfvisbi',
   [7,0,3, 10,5,2, 5,12,15, 14,7,2, 12,7,3, 8,12,15, 10,3,7, 0,12,7]],
  // Two Empty Chairs
  [42,76,bell,'FImrVaFI',
   [9,5,12, 16,7,4, 9,12,16, 14,9,2, 7,12,14, 11,4,7, 5,9,17, 16,7,0]],
  // Low Battery
  [40,86,pipe,'isbvfdsi',
   [0,12,7, 3,8,15, 10,7,3, 2,14,7, 8,5,12, 10,14,17, 15,12,8, 7,3,0]],
  // Blue Silence
  [36,72,horn,'fisdbsvi',
   [5,8,12, 15,12,7, 8,3,0, 2,5,10, 7,15,10, 8,12,15, 14,12,7, 3,7,12]],
  // The Last Ferry
  [34,90,flute,'ivdsifdv',
   [0,3,7, 2,7,14, 17,10,5, 3,8,12, 7,15,12, 8,5,0, 2,10,14, 7,12,14]],
  // Sounder Returns
  [38,84,horn,'isdbFrVI',
   [0,7,14, 15,8,3, 5,10,17, 15,7,10, 9,12,17, 14,5,9, 7,14,12, 16,19,12]],
];

function score(frames){
  const events=[];
  function note(channel,start,duration,voice,volume,pitch,swell=false){
    const frequency=pitch===undefined?voice.base:440*2**((pitch-69)/12);
    const period=Math.round(124*voice.base/frequency);
    const tail=swell?14400:voice.loop?2304:288;
    events.push({id:events.length+1,start,channel,duration,gate:duration-tail,
      sample:voice.sample,loop:voice.loop,period,volume,attack:swell?9:voice.loop?4:0,
      decay:7,sustain:swell?13:11,release:swell?8:voice.loop?2:0});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

function section(stage,first,beat){
  const [key,,lead,changes,melody]=watches[stage];
  const {note,render}=score(beat*24);
  for(let bar=first;bar<first+4;bar++){
    const pos=n=>beat*(6*(bar-first)+n);
    const [offset,chord]=chords[changes[bar]],root=key+offset;
    const voice=bar%4===3?(lead===horn?bell:horn):lead;
    note(0,pos(0),beat*6,hull,26,root,true);
    note(1,pos(0),beat*6,chord,27,root+12,true);
    const rhythm=[[0,2,3],[0,3,5],[1,3,4],[0,1,3]][(stage+bar)%4];
    for(let i=0;i<3;i++){
      const pitch=key+24+melody[bar*3+i];
      const duration=((rhythm[i+1]??6)-rhythm[i])*beat;
      note(2,pos(rhythm[i]),duration,voice,voice.loop?14:21,pitch);
    }
    note(3,pos(0),beat,pulse,19);
    note(3,pos(2),beat,bow,12);
    note(3,pos(3),beat*2,first?bell:pulse,first?13:10,first?root+31:undefined);
    if(first||stage>5)note(3,pos(5),beat,bow,14);
  }
  return render();
}

// The reflections cross the stereo image. Wrap the taps around the
// music loop so the last signal can decay into the first bar.
function stereo(device,parts,echo=0){
  const size=parts[0].length/2, frames=size*parts.length;
  const buffer=device.createBuffer(2,frames,RATE);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  for(let i=0;i<frames;i++){
    const source=parts[Math.floor(i/size)],at=i%size*2;
    const l=source[at]/65536,r=source[at+1]/65536;
    left[i]+=.63*l+.37*r;
    right[i]+=.63*r+.37*l;
    if(echo){
      left[(i+echo)%frames]+=.24*r;
      right[(i+echo*2)%frames]+=.13*r;
    }
  }
  return buffer;
}
function soundtrack(device,stage){
  const beat=Math.round(RATE*20/watches[stage][1]);
  return stereo(device,[section(stage,0,beat),section(stage,4,beat)],2*beat);
}

// Bridge acknowledgements occupy one channel so a change of station
// never masks the separate emergency, damage and objective signals.
const sounds={
  go:         ['signal',.78, 110,392,.04,pipe,[50,57,62,69]],
  helm:       ['crew',  .25, 260,410,.02,pipe,[69,76]],
  science:    ['crew',  .34, 578,920,.01,bell,[76,83,88]],
  tactical:   ['crew',  .27, 196,130,.13,horn,[64,60]],
  engineering:['crew',  .36, 330,179,.08,pipe,[71,66,59]],
  hit:        ['hull',  .36, 157, 43,.65,bow,[]],
  clear:      ['signal',.72, 332,664,.03,bell,[64,71,76,83]],
  alert:      ['alarm', .61, 423,312,.09,horn,[73,67,73]],
  won:        ['end',  1.72, 196,587,.02,bell,[62,69,74,78,81,86]],
  lost:       ['end',  1.49, 293, 74,.18,flute,[74,69,65,60,50]],
};
function effect(id){
  const [lane,seconds,from,to,air,voice,tune]=sounds[id];
  const frames=Math.round(seconds*RATE), {note,render}=score(frames);
  let low=0;
  const sample=Int8Array.from({length:Math.ceil(seconds*sourceRate)},(_,i)=>{
    const t=i/sourceRate,u=t/seconds,p=tau*t*(from+(to-from)*u*.5);
    low+=.35*(noise[i%4096]-low);
    return (1-u)**2*((1-air)*(93*Math.sin(p)+20*Math.sin(2*p))+air*low);
  });
  note(0,0,frames,{sample,base:from,loop:false},lane==='crew'?19:30);
  tune.forEach((midi,i)=>{
    const length=Math.floor(frames/tune.length);
    note(1,i*length,length,voice,lane==='alarm'?29:24,midi);
  });
  if(lane==='hull'){
    note(1,0,frames,pulse,37);
    note(2,2400,frames-2400,voice,29);
  }
  if(lane==='end'){
    note(2,0,frames,id==='won'?major:minor,24,50,true);
    note(3,0,frames,hull,21,38,true);
  }
  return render();
}

// Gesture and cancellation lifecycle adapted from Apex Vista.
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
    if(!enabled||!Number.isInteger(stage)||!watches[stage]||(loop&&track===stage))return;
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
