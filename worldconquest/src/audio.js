// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// The Meridian Compact. Eight bars of 6/8 per republic, played by a
// cello, concertina, small harp and whistle. Tonic (MIDI), dotted beats
// per minute, changes, then the call and answer in semitones.
const charts = [
  [38,68, [0,1,2,0, 3,2,1,4], [0,3,7, 9,7,5, 2,5,10, 7,3,2, 3,7,10, 14,12,10, 9,5,2, 7,5,2]],
  [41,75, [8,1,4,8, 2,1,7,8], [7,4,2, 0,5,9, 10,7,5, 4,2,0, 2,5,10, 9,12,9, 7,11,14, 12,7,4]],
  [36,64, [5,3,2,0, 5,0,7,0], [8,7,3, 10,7,3, 2,5,10, 12,7,3, 0,3,8, 7,12,10, 11,7,2, 3,2,0]],
  [43,78, [0,6,3,2, 0,1,4,0], [3,7,12, 9,5,2, 3,7,10, 5,2,5, 7,12,15, 12,9,5, 2,7,10, 7,3,0]],
  [37,70, [3,5,0,4, 2,5,7,0], [10,7,3, 8,12,8, 7,3,0, 2,5,7, 10,14,10, 8,3,0, 2,7,11, 12,10,7]],
  [40,66, [0,2,1,0, 6,3,7,0], [7,3,0, 2,5,2, 5,9,12, 7,3,7, 9,12,14, 15,10,7, 11,7,2, 0,3,2]],
  [35,74, [8,4,1,2, 8,1,7,8], [4,7,12, 10,7,14, 12,9,5, 10,2,5, 7,4,2, 0,5,9, 11,14,11, 12,7,4]],
  [39,72, [0,3,5,2, 4,0,5,7], [12,7,3, 7,3,10, 8,7,3, 2,5,10, 7,10,14, 15,12,7, 8,3,0, 2,7,11]],
  [42,81, [6,0,2,1, 3,0,4,7], [2,5,9, 7,3,7, 10,5,2, 0,5,9, 10,7,3, 7,12,15, 14,10,7, 11,7,5]],
  [38,84, [0,1,2,3, 5,2,7,8], [0,3,7, 9,12,9, 10,14,10, 15,10,7, 8,12,15, 14,10,5, 7,11,14, 16,12,7]],
];

const tau = 2*Math.PI;
const rate = PAULA_CLOCK.pal/124;
const noise = makeChipWave({wave:'noise',frames:4096,seed:18461});
const cello = Int8Array.from({length:96},(_,i)=>{
  const p = tau*i/96;
  return 68*Math.sin(p)+30*Math.sin(2*p)+12*Math.sin(3*p)+9*Math.sin(4*p)+6*Math.sin(7*p);
});
const whistle = Int8Array.from({length:24},(_,i)=>{
  const p = tau*i/24;
  return 91*Math.sin(p)+18*Math.sin(2*p)+10*Math.sin(3*p)+4*Math.sin(5*p);
});

// Paired free reeds. Whole cycles in each wavetable keep the sustained
// notes smooth, with just enough detuning to hear the bellows breathe.
function reed(third) {
  return Int8Array.from({length:4096},(_,i)=>{
    const p = tau*i/4096;
    return 38*Math.sin(128*p)+13*Math.sin(129*p)+32*Math.sin(third*p)
      + 28*Math.sin(192*p)+10*Math.sin(384*p);
  });
}
const major = reed(161), minor = reed(152);
const changes = [[0,minor],[5,major],[10,major],[3,major],[7,minor],
  [8,major],[2,minor],[7,major],[0,major]];

// Plucked strings and the brighter, slightly inharmonic harbour bell
// share a reference pitch of A6. Lower notes ring out longer.
function pluck(partial, decay) {
  return Int8Array.from({length:6144},(_,i)=>{
    const t=i/rate, p=tau*1760*t;
    const transient = 35*Math.sin(partial*p)+.10*noise[i%noise.length];
    return (1-i/6144)**decay*(76*Math.sin(p)+transient*Math.exp(-29*t));
  });
}
const harp=pluck(2,2.5), bell=pluck(2.68,1.1);

function phrase(frames) {
  const events=[];
  function note(channel,start,duration,sample,volume,midi) {
    const loop = sample===cello || sample===whistle || sample===major || sample===minor;
    const cycles = sample===major || sample===minor ? 128 : 1;
    const hz = 440*2**(((midi??69)-69)/12);
    const period = loop ? Math.round(PAULA_CLOCK.pal*cycles/(hz*sample.length)) :
      midi===undefined ? 124 : Math.round(124*2**((93-midi)/12));
    // A full bow or reed takes a moment to swell. Keep each release
    // inside the allotted slot, even for the shortest coin click.
    const release=loop ? 3 : 0;
    const attack=sample===whistle ? 4 : sample===cello ? 5 : loop ? 8 : 0;
    events.push({id:events.length+1,channel,start,duration,sample,period,volume,loop,
      attack,decay:7,sustain:loop?10:15,release,gate:duration-(loop?3456:288)});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

const rhythms = [[0,2,3],[0,3,5],[1,3,4],[0,1,3],[0,2,4],[1,2,4]];
function passage(stage, answer) {
  const [key,bpm,chords,tune]=charts[stage];
  const unit=Math.round(20*RATE/bpm);
  const {note,render}=phrase(24*unit);
  for (let i=0;i<4;i++) {
    const bar=i+(answer?4:0);
    const [root,chord]=changes[chords[bar]];
    const tonic=key+root;
    const at=n=>(6*i+n)*unit;
    const times=rhythms[(stage+bar)%rhythms.length];
    // Let the four-bar phrases breathe. The harp picks up the second
    // half of the whistle's cadence, then follows it into the next bar.
    for (let j=0;j<3;j++) {
      const length=(times[j+1]??6)-times[j];
      const rest=i===3 && j===2 ? .45 : .08;
      note(1,at(times[j]),Math.round((length-rest)*unit),whistle,j===0?16:13,key+24+tune[bar*3+j]);
    }
    note(2,at(0),6*unit,chord,answer?19:15,tonic+12);
    note(0,at(0),3*unit,cello,23,tonic);
    note(0,at(3),3*unit,cello,18,tonic+(bar%2?7:0));
    const third=chord===minor?3:4;
    const broken=answer?[12,7,third,7,12,19]:[0,7,12,third,7,12];
    for (let j=0;j<6;j++) {
      if (j===0 && !answer && i%2===0) continue;
      note(3,at(j),unit,harp,j%3===0?24:19,tonic+12+broken[j]);
    }
  }
  return render();
}

// Simulate the contact of a counter with the table and its successive
// bounces. The rustle of paper fades faster than the resonant wood.
function contact(seconds,hz,bounces,paper) {
  let brush=0;
  return Int8Array.from({length:Math.ceil(seconds*rate)},(_,i)=>{
    const t=i/rate, u=t/seconds, p=(u*bounces)%1;
    brush=.56*brush+.44*noise[i%noise.length];
    const impact=tau*hz*p*seconds/bounces*(1-.24*p);
    const wood=88*Math.sin(impact)+27*Math.sin(2.21*impact);
    return (1-.65*u)*(1-p)**2*((1-paper)*wood+paper*brush*(1-p));
  });
}

// Voice group, duration, resonance, strikes, paper blend, level, notes.
const signals = {
  start:   ['turn', .614, 385,2,.45,23,[57,64,69,76]],
  pass:    ['turn', .388, 255,3,.76,19,[72,67,64]],
  select:  ['map',  .087, 915,1,.20,18,[86]],
  reject:  ['map',  .242, 194,2,.15,20,[58,55]],
  trade:   ['port', .417,1060,4,.08,21,[76,83,88]],
  treaty:  ['port', .632, 442,2,.53,24,[62,69,76,81]],
  build:   ['city', .357, 162,3,.27,25,[50,57,62]],
  recruit: ['city', .446, 232,2,.29,23,[62,62,69]],
  march:   ['route',.288, 287,4,.72,23,[65,67,69]],
  claim:   ['route',.523, 326,1,.16,25,[55,62,71,74]],
  retreat: ['route',.468, 260,3,.32,20,[69,65,62,57]],
  won:     ['result',1.45,355,4,.45,29,[62,69,74,78,81,86]],
  lost:    ['result',1.35,152,2,.62,25,[74,72,69,65,62]],
};
function signal(id) {
  const [lane,seconds,hz,bounces,paper,volume,notes]=signals[id];
  const frames=Math.round(seconds*RATE), duration=Math.floor(frames/notes.length);
  const {note,render}=phrase(frames);
  note(0,0,frames,contact(seconds,hz,bounces,paper),volume);
  const instrument=lane==='route'||lane==='city'?harp:bell;
  notes.forEach((midi,i)=>note(1,i*duration,duration,instrument,volume,midi));
  if (lane==='result') {
    note(3,0,frames,id==='won'?major:minor,21,50);
    note(2,0,frames,cello,18,38);
  }
  return render();
}

// Bring the ensemble closer to centre. Add two quiet reflections off
// opposite harbour walls, wrapping their tails around the musical loop.
function mix(device, first, answer) {
  const frames=first.length/2, length=answer?frames*2:frames;
  const buffer=device.createBuffer(2,length,RATE);
  const left=buffer.getChannelData(0), right=buffer.getChannelData(1);
  for (let t=0;t<length;t++) {
    const pcm=t<frames?first:answer;
    const i=2*(t%frames);
    const l=pcm[i]/65536, r=pcm[i+1]/65536;
    left[t]+=.67*l+.33*r;
    right[t]+=.67*r+.33*l;
    if (answer) {
      left[(t+4656)%length]+=.17*r;
      right[(t+6528)%length]+=.14*l;
    }
  }
  return buffer;
}

export function createAudio() {
  let device, enabled = false, pending, track, music, loop;
  const bank = new Map(), voices = new Map();
  function halt(source) {
    if (!source) return;
    try { source.stop(); } catch { /* Already ended. */ }
    try { source.disconnect(); } catch { /* Device gone. */ }
  }
  function stop() {
    pending = null;
    halt(loop);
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
    if (!enabled || !Number.isInteger(stage) || !charts[stage] || (loop && track === stage)) return;
    try {
      stop();
      if (stage !== track) {
        music = mix(device, passage(stage, false), passage(stage, true));
        track = stage;
      }
      loop = start(music, true);
    } catch { disable(); }
  }
  function cue(id) {
    if (!enabled || typeof id !== 'string' || !Object.hasOwn(signals, id)) return;
    const [lane] = signals[id];
    if (!loop && lane !== 'result') return;
    const previous = voices.get(lane);
    if (previous && previous.buffer === bank.get(id)) return;
    try {
      if (!bank.has(id)) bank.set(id, mix(device, signal(id)));
      if (lane === 'result') stop();
      else halt(previous);
      const source = start(bank.get(id), false);
      voices.set(lane, source);
      source.onended = () => {
        try { source.disconnect(); } catch { /* Device gone. */ }
        if (voices.get(lane) === source) voices.delete(lane);
      };
    } catch { disable(); }
  }
  return {enable, disable, play, stop, cue, get enabled() { return enabled; }};
}
