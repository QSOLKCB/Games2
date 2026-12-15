// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// The Tide Press. A jazz waltz on each sheet. MIDI tonic, quarter notes per
// minute, eight chord changes and the two marimba phrases in semitones.
const charts = [
  [38,108, [0,5,1,4, 2,5,1,4], [4,7,9, 12,9,7, 5,9,12, 11,9,7, 4,7,11, 12,16,12, 9,5,2, 4,2,0]],
  [41,116, [3,2,1,0, 3,5,1,4], [9,12,16, 14,11,7, 5,4,2, 4,7,9, 12,9,5, 4,7,12, 14,9,5, 7,11,14]],
  [36,100, [5,1,4,0, 6,3,1,4], [0,4,7, 9,5,9, 11,14,17, 16,12,7, 10,14,10, 9,12,16, 14,12,9, 11,7,5]],
  [43,124, [1,4,0,0, 1,4,2,5], [5,2,5, 7,11,14, 16,12,9, 7,4,0, 2,5,9, 11,10,7, 4,11,14, 12,9,7]],
  [37,110, [0,2,3,6, 5,2,1,4], [7,9,12, 11,7,4, 5,9,12, 14,10,8, 9,7,4, 2,4,11, 12,14,9, 7,5,2]],
  [40, 96, [5,3,1,4, 0,5,6,4], [12,9,7, 5,12,9, 5,4,2, 7,5,11, 12,16,19, 16,12,9, 10,8,5, 2,7,11]],
  [35,120, [0,4,5,2, 3,0,1,4], [4,4,7, 11,9,5, 4,4,9, 11,14,16, 17,16,12, 9,7,4, 2,5,9, 7,5,2]],
  [39,114, [6,4,0,3, 2,5,1,4], [10,14,17, 14,11,7, 9,12,7, 5,4,9, 11,14,7, 4,7,9, 12,9,5, 2,7,11]],
  [42,126, [3,4,2,5, 1,6,4,0], [9,5,12, 11,7,14, 16,11,7, 9,4,0, 5,2,9, 10,14,17, 14,11,5, 4,7,12]],
  [38,132, [0,5,3,4, 2,1,4,0], [4,7,9, 12,16,19, 17,16,12, 11,7,5, 4,7,11, 14,9,5, 7,11,14, 16,12,0]],
];

const tau = Math.PI*2;
const sourceRate = PAULA_CLOCK.pal/124;
const grain = makeChipWave({wave:'noise',frames:4096,seed:52191});
const bass = Int8Array.from({length:48},(_,i)=>{
  const p = tau*i/48;
  return 83*Math.sin(p) + 31*Math.sin(2*p) + 12*Math.sin(3*p);
});

// A struck bar has a short mallet sound and a high partial that fades
// before the fundamental. Resample this one-shot down from MIDI 87.
const bar = Int8Array.from({length:6144},(_,i)=>{
  const t = i/sourceRate, p = tau*440*2**(18/12)*t;
  return (1-i/6144)**2 * (81*Math.sin(p) + 31*Math.sin(4.02*p)*Math.exp(-45*t)
    + .11*grain[i%grain.length]*Math.exp(-400*t));
});

// A nylon chord fits in one PCM slot. Frequencies are whole cycles per
// wavetable. The change under the melody can borrow a flat seventh.
function nylon(third, extension) {
  return Int8Array.from({length:4096},(_,i)=>{
    const t = tau*i/4096;
    return 33*Math.sin(96*t) + 35*Math.sin(third*t) + 27*Math.sin(144*t)
      + 23*Math.sin(extension*t) + 8*Math.sin(192*t);
  });
}
const sixth = nylon(121,161), minor = nylon(114,171), major = nylon(121,181), dominant = nylon(121,171);
const changes = [[0,sixth],[2,minor],[4,minor],[5,major],[7,dominant],[9,minor],[10,dominant]];

// Dry paper fibres, woodblocks and drops. The brush rolls back and forth
// across the sheet while the wood and liquid rings follow the stroke.
function surface(seconds, hz, slide, paper, strokes) {
  let rustle = 0;
  return Int8Array.from({length:Math.ceil(seconds*sourceRate)},(_,i)=>{
    const u = i/(seconds*sourceRate), j = u*strokes, x = j-Math.floor(j);
    const t = x*seconds/strokes;
    rustle = .71*rustle + .29*grain[i%grain.length];
    const ink = Math.sin(tau*t*(hz+slide*x/2));
    const brush = Math.sin(Math.PI*x)**2 * rustle;
    return (1-.42*u)*((1-paper)*125*ink*(1-x)**3 + paper*brush);
  });
}
const wood = surface(.086,522,-160,.15,1);
const swish = surface(.148,283,55,.93,2);
const drop = surface(.112,331,690,.22,1);

function phrase(frames) {
  const events = [];
  function strike(channel,start,duration,sample,volume,midi) {
    const loop = midi!==undefined && sample!==bar;
    const hz = 440*2**(((midi??69)-69)/12);
    const cycles = sample===bass ? 1 : 96;
    const period = loop ? Math.round(PAULA_CLOCK.pal*cycles/(sample.length*hz)) :
      sample===bar ? Math.round(124*2**((87-midi)/12)) : 124;
    // Release 1 is 24 ms. A nearly closed sustain gives the guitar its
    // clipped upbeat, while the bass leads into the next downbeat.
    events.push({id:events.length+1,channel,start,duration,sample,volume,period,loop,
      gate:duration-1152,attack:sample===bass?1:0,decay:4,sustain:loop?(sample===bass?8:3):13,release:1});
  }
  return {strike,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

const rhythms = [[0,3,8],[2,4,6],[0,6,9],[2,4,8],[0,4,10],[0,2,6],[0,3,7],[0,4,8]];
function passage(stage, answer) {
  const [key,bpm,chords,tune] = charts[stage];
  const unit = Math.round(15*RATE/bpm);
  const {strike,render} = phrase(48*unit);
  for (let i=0;i<4;i++) {
    const measure = answer ? i+4 : i;
    const [root,guitar] = changes[chords[measure]];
    const [next] = changes[chords[(measure+1)%8]];
    // Three beats of four sixteenths. Lay the offbeat eighths slightly
    // behind the bass and anticipate the next chord on alternate bars.
    const at = n => (12*i+n)*unit + (n%4===2 ? Math.round(unit/6) : 0);
    const rhythm = rhythms[(measure+stage)%rhythms.length];
    rhythm.forEach((n,k)=>{
      const end = at(rhythm[k+1]??12);
      strike(1,at(n),end-at(n),bar,n%4?20:26,key+24+tune[3*measure+k]);
    });
    const off = measure%2===0 ? 7 : 8;
    strike(0,at(0),at(off)-at(0),bass,24,key+root);
    strike(0,at(off),at(12)-at(off),bass,17,key+(answer ? next-1 : root+7));
    for (const n of (measure%2===0 ? [3,8] : [2,6,10]))
      strike(3,at(n),at(n+2)-at(n),guitar,22,key+root+12);
    strike(2,at(0),2*unit,wood,15);
    strike(2,at(4),2*unit,swish,26);
    strike(2,at(8),2*unit,measure%2?wood:swish,19);
    if (answer || i===3) strike(2,at(10),at(12)-at(10),drop,12);
  }
  return render();
}

// Lane, seconds, impact frequency, slide, paper fraction, strokes, level
// and pitches. A change of tide can sound over a gate and delivery.
const signals = {
  start:   ['turn', .545, 460, 330,.30,2,22,[62,66,69,76]],
  select:  ['tool', .068, 825,-110,.18,1,15,[81]],
  move:    ['step', .162, 235, -80,.25,2,20,[69,74]],
  stamp:   ['ink',  .195, 130, -72,.27,1,29,[50,62]],
  tag:     ['ink',  .230, 345, 790,.23,2,23,[84,76,69]],
  pass:    ['turn', .387, 138, -25,.79,2,21,[74,69,67]],
  tide:    ['sea',  .922, 168, 120,.87,3,28,[57,62,64,69,74]],
  gate:    ['step', .358, 225,-112,.47,4,24,[55,59,67]],
  pickup:  ['cargo',.236, 573, 579,.07,1,18,[76,83]],
  deliver: ['cargo',.607, 390, 335,.28,3,23,[67,74,78,81,86]],
  paint:   ['ink',  .119, 354, 780,.69,1,18,[76]],
  reject:  ['tool', .250, 204, -95,.32,3,19,[58,56]],
  won:     ['result',1.40,410, 850,.40,4,27,[62,66,69,71,78,76,81,86]],
  lost:    ['result',1.30,180,-130,.69,2,25,[65,60,58,55,50]],
};
function signal(id) {
  const [lane,seconds,hz,slide,paper,strokes,volume,notes] = signals[id];
  const frames = Math.round(seconds*RATE);
  const {strike,render} = phrase(frames);
  strike(0,0,frames,surface(seconds,hz,slide,paper,strokes),volume);
  const step = Math.floor(frames/notes.length);
  notes.forEach((midi,i)=>strike(1,step*i,step,bar,volume,midi));
  if (lane==='result') strike(3,0,frames,id==='won'?sixth:minor,23,50);
  return render();
}

// Narrow the four hard-panned voices and give the music two quiet
// reflections from the studio walls. Wrap tails across the loop seam.
function mix(device, first, answer) {
  const frames = first.length/2, length = answer ? frames*2 : frames;
  const buffer = device.createBuffer(2,length,RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (let t=0;t<length;t++) {
    const pcm = t<frames ? first : answer;
    const i = 2*(t%frames);
    const l = pcm[i]/65536, r = pcm[i+1]/65536;
    left[t] += .69*l + .31*r;
    right[t] += .69*r + .31*l;
    if (answer) {
      left[(t+2544)%length] += .13*r;
      right[(t+3696)%length] += .15*l;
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
