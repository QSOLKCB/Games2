// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const tau = 2*Math.PI;
const rate = PAULA_CLOCK.pal/124;
const noise = makeChipWave({wave:'noise',frames:4096,seed:2741});

// The pocket parade. A tuba, a little reed organ and a drum cart
// accompany two soloists who trade places after the first four bars.
function pipe(length,harmonics) {
  return Int8Array.from({length},(_,i)=>harmonics.reduce((sum,weight,k)=>
    sum+weight*Math.sin((k+1)*tau*i/length),0));
}
const tuba = pipe(96,[76,28,13,6]);
const reed = pipe(20,[83,4,23,3,10]);
const horn = pipe(20,[63,32,16,9,4]);
function mallet(ratio) {
  return Int8Array.from({length:3072},(_,i)=>{
    const p = tau*1760*i/rate, t = i/3072;
    return (1-t)**2*(85*Math.sin(p)+36*Math.sin(ratio*p)*(1-t));
  });
}
const bell = mallet(2.74), pan = mallet(1.99);
function organ(third,seventh) {
  return Int8Array.from({length:2048},(_,i)=>{
    const p=tau*i/2048;
    return 39*Math.sin(64*p)+35*Math.sin(third*p)+30*Math.sin(96*p)+18*Math.sin(seventh*p);
  });
}
const major = organ(81,128), minor = organ(76,128), seven = organ(81,114);
const changes = {
  1:[0,major],2:[2,minor],3:[4,minor],4:[5,major],5:[7,seven],6:[9,minor],7:[-2,major],
  m:[0,minor],f:[5,minor],b:[3,major],s:[8,major],
};

function drum(hz,air) {
  return Int8Array.from({length:3072},(_,i)=>{
    const t=i/3072;
    const skin=114*Math.sin(tau*hz*(i/rate)*(1-.46*t));
    return (1-t)**2*((1-air)*skin+air*noise[i]);
  });
}
const kick=drum(141,.06), clap=drum(317,.76), shaker=drum(1333,.96);

// Bass key, tempo, two lead voices, chord progression, then eight bars
// of relative pitches. The summit brings back Clover's opening figure.
const tracks = [
  // Clover Common
  [38,136,reed,horn,'14516451',
    [4,7,12,9, 5,9,12,14, 11,7,5,2, 4,7,9,7, 9,12,16,14, 12,9,5,4, 2,5,11,14, 12,7,4,0]],
  // Apricot Quay
  [41,144,pan,reed,'16254151',
    [7,4,7,12, 9,4,0,4, 5,9,14,12, 11,7,5,2, 5,12,9,5, 4,7,12,16, 14,11,5,7, 12,7,9,7]],
  // Honeycomb Hill
  [36,152,horn,bell,'13456251',
    [0,4,7,4, 7,11,16,11, 9,12,17,16, 14,7,11,14, 16,12,9,4, 5,2,5,9, 7,11,14,17, 16,12,7,4]],
  // Lily Lagoon
  [43,128,pan,bell,'16257651',
    [12,7,4,2, 0,4,9,7, 5,2,5,12, 11,14,7,5, 10,5,2,5, 9,4,0,4, 7,11,14,11, 12,9,7,4]],
  // Kiteworks
  [40,158,reed,pan,'45162541',
    [5,9,12,17, 14,11,7,11, 12,16,7,9, 4,0,4,9, 14,12,9,5, 7,14,11,5, 9,5,12,9, 7,4,0,4]],
  // Maple Mill
  [39,140,horn,reed,'m7b5s7fm',
    [3,0,3,7, 10,5,2,5, 7,10,15,12, 11,14,7,5, 8,12,15,8, 10,5,2,10, 8,5,0,5, 7,3,2,0]],
  // Glacier Bells
  [37,148,bell,pan,'14654251',
    [12,16,19,16, 17,12,9,5, 4,9,12,16, 14,7,11,14, 17,9,12,9, 14,5,9,5, 7,14,11,7, 4,7,12,0]],
  // Cactus Carnival
  [42,162,horn,pan,'17154561',
    [4,7,12,4, 5,10,14,5, 7,4,0,4, 2,5,11,7, 9,12,17,9, 11,14,7,2, 4,9,12,16, 12,7,4,0]],
  // Glowcap Grove
  [35,154,bell,reed,'mfs5b7fm',
    [7,3,0,7, 8,5,0,8, 12,15,8,7, 5,2,11,14, 15,10,7,3, 5,10,14,10, 8,12,5,8, 7,3,2,0]],
  // Starlight Summit
  [38,168,bell,horn,'14562451',
    [4,7,12,9, 5,9,12,17, 14,7,11,5, 4,9,12,16, 14,9,5,2, 5,9,12,17, 14,11,7,14, 16,19,12,7]],
];

function phrase(frames) {
  const events=[];
  function note(channel,start,duration,sample,volume,midi) {
    const chord=sample===major||sample===minor||sample===seven;
    const loop=chord||sample===tuba||sample===horn||sample===reed;
    const hz=440*2**(((midi??69)-69)/12);
    const period=loop ? Math.round(PAULA_CLOCK.pal*(chord?64:1)/(hz*sample.length))
      : midi===undefined ? 124 : Math.round(124*1760/hz);
    events.push({id:events.length+1,channel,start,duration,sample,period,volume,loop,
      attack:loop?1:0,decay:5,sustain:loop?10:15,release:loop?1:0,gate:duration-(loop?1152:288)});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

const accents=[[0,3,6,10],[0,4,7,12],[2,6,8,12],[0,3,8,11],[0,5,8,14],[0,2,6,12]];
function section(stage,first,unit) {
  const [key,,lead,reply,changeset,tune]=tracks[stage];
  const {note,render}=phrase(unit*64);
  const [call,answer]=first===0 ? [lead,reply] : [reply,lead];
  for(let bar=first;bar<first+4;bar++) {
    const [offset,chord]=changes[changeset[bar]], root=key+offset;
    const at=n=>unit*(16*(bar-first)+n);
    const rhythm=accents[(stage+bar)%accents.length];
    const solo=bar%4===3 ? answer : call;
    for(let beat=0;beat<4;beat++) {
      const pos=4*beat, pitch=key+24+tune[4*bar+beat];
      const length=(rhythm[beat+1]??16)-rhythm[beat];
      const skip=bar===7&&beat===3;
      note(0,at(pos),3*unit,tuba,beat%2?18:24,root+(beat%2?7:0));
      if(!skip)note(1,at(pos+2),2*unit,chord,first?19:16,root+12);
      note(2,at(rhythm[beat]),Math.round((length-.32)*unit),solo,beat===0?21:18,pitch);
      if(skip) {
        // A final snare roll picks up the next lap.
        for(let j=0;j<4;j++)note(3,at(pos+j),unit,clap,10+4*j);
      } else {
        note(3,at(pos),2*unit,beat%2?clap:kick,beat%2?15:21);
        note(3,at(pos+2),2*unit,shaker,first?12:8);
      }
    }
  }
  return render();
}

// Lane, seconds, pitch sweep, air content, level, chime. Related effects
// replace each other so repeated bumps never drown out a lap marker.
const sounds = {
  start: ['flag', .482, 112, 398,.06,23,[62,69,74]],
  count: ['flag', .166, 440, 440,.00,20,[69]],
  go:    ['flag', .445, 880,1100,.02,23,[81,86,88]],
  lap:   ['flag', .604, 321, 920,.06,24,[69,74,78,81]],
  pickup:['gift', .304, 768,1440,.02,23,[76,83,88]],
  shield:['gift', .427, 611, 254,.04,23,[88,83,79,83]],
  boost: ['rush', .527, 100, 663,.43,24,[57,64,69,76]],
  breeze:['rush', .648, 352, 810,.77,21,[79,81,86,88]],
  drift: ['turn', .324, 835, 564,.68,17,[74,73,74]],
  bump:  ['thud', .165, 224,  64,.34,22,[52]],
  hit:   ['thud', .376, 310,  62,.35,23,[67,60,55]],
  won:   ['end', 1.261, 293, 878,.10,26,[62,69,74,78,81,86]],
  lost:  ['end', 1.116, 392, 147,.08,22,[74,72,69,65,62]],
};
function sound(id) {
  const [lane,seconds,from,to,air,level,chime]=sounds[id];
  const frames=Math.round(seconds*RATE),duration=Math.floor(frames/chime.length);
  const {note,render}=phrase(frames);
  let gust=0;
  const sweep=Int8Array.from({length:Math.ceil(seconds*rate)},(_,i)=>{
    const t=i/rate, u=t/seconds;
    gust=.55*gust+.45*noise[i%4096];
    const p=tau*t*(from+.5*(to-from)*u);
    const tone=87*Math.sin(p+.53*Math.sin(2*p))+25*Math.sin(2.1*p);
    const envelope=lane==='rush' ? Math.sin(Math.PI*u) : (1-u)**2;
    return envelope*((1-air)*tone+air*gust);
  });
  note(0,0,frames,sweep,level);
  chime.forEach((midi,i)=>note(1,i*duration,duration,lane==='flag'?bell:pan,level,midi));
  if(lane==='end') {
    note(2,0,frames,id==='won'?major:minor,22,50);
    note(3,0,frames,tuba,18,38);
  }
  return render();
}

function mix(device,first,second) {
  const size=first.length/2, length=second?2*size:size;
  const buffer=device.createBuffer(2,length,RATE);
  const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
  for(let i=0;i<length;i++) {
    const pcm=i<size?first:second, t=2*(i%size);
    const l=pcm[t]/65536,r=pcm[t+1]/65536;
    left[i]=.66*l+.34*r;
    right[i]=.66*r+.34*l;
  }
  return buffer;
}
function soundtrack(device,stage) {
  const unit=Math.round(15*RATE/tracks[stage][1]);
  return mix(device,section(stage,0,unit),section(stage,4,unit));
}

// Sixteen motor pulses in a quarter of a second. Whole cycles keep both
// ends matched as the kart speeds up and its pitch changes.
function engine(device) {
  const frames=RATE/4,buffer=device.createBuffer(2,frames,RATE);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  for(let i=0;i<frames;i++) {
    const t=tau*i/frames;
    const p=16*t+.14*Math.sin(4*t);
    const hum=.011*Math.sin(p)+.004*Math.sin(2*p)+.003*Math.sin(5*p);
    left[i]=hum+.002*Math.sin(33*t);
    right[i]=hum+.002*Math.sin(31*t);
  }
  return buffer;
}

export function createAudio() {
  let device, enabled = false, pending, track, music, loop, motor, idle;
  const bank = new Map(), voices = new Map();
  function halt(source) {
    if (!source) return;
    try { source.stop(); } catch { /* Already ended. */ }
    try { source.disconnect(); } catch { /* Device gone. */ }
  }
  function stop() {
    pending = null;
    halt(loop);
    halt(motor);
    motor = null;
    loop = null;
    for (const source of voices.values()) halt(source);
    voices.clear();
  }
  function disable() {
    enabled = false;
    stop();
  }
  function enable() {
    if (pending) return pending;
    try {
      if (!device || device.state === 'closed') {
        disable();
        device = new AudioContext();
      }
      const request = Promise.resolve(device.resume()).then(() => {
        if (pending !== request) return false;
        pending = null;
        enabled = device.state === 'running';
        if (!enabled) stop();
        return enabled;
      }, () => {
        if (pending === request) disable();
        return false;
      });
      pending = request;
      return request;
    } catch {
      disable();
      return Promise.resolve(false);
    }
  }
  function start(buffer, repeat) {
    const source = device.createBufferSource();
    try {
      source.buffer = buffer;
      source.loop = repeat;
      source.connect(device.destination);
      source.start();
      return source;
    } catch (error) {
      halt(source);
      throw error;
    }
  }
  function play(stage) {
    if (!enabled || !Number.isInteger(stage) || !tracks[stage] || (loop && track === stage)) return;
    try {
      stop();
      if (stage !== track) {
        music = soundtrack(device, stage);
        track = stage;
      }
      loop = start(music, true);
    } catch { disable(); }
  }
  function cue(id) {
    if (!enabled || typeof id !== 'string' || !Object.hasOwn(sounds, id)) return;
    const [lane] = sounds[id];
    if (!loop && lane !== 'end') return;
    const previous = voices.get(lane);
    if (previous && previous.buffer === bank.get(id)) return;
    try {
      if (!bank.has(id)) bank.set(id, mix(device, sound(id)));
      if (lane === 'end') stop();
      else halt(previous);
      const source = start(bank.get(id), false);
      voices.set(lane, source);
      source.onended = () => {
        try { source.disconnect(); } catch { /* Device gone. */ }
        if (voices.get(lane) === source) voices.delete(lane);
      };
    } catch { disable(); }
  }
  function drive(speed,drift=false) {
    if (!enabled || !loop || !Number.isFinite(speed)) return;
    try {
      if (!idle) idle = engine(device);
      if (!motor) motor = start(idle,true);
      const pitch = .75+1.25*Math.min(1,Math.max(0,speed))+(drift ? .18 : 0);
      motor.playbackRate.value = pitch;
    } catch { disable(); }
  }
  return {enable,disable,play,stop,cue,drive,get enabled() { return enabled; }};
}
