// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// Night trams in Vela. Eight bars per case, with the last beat missing
// from the clock. Bass key (MIDI), tempo, changes and electric piano line
// in semitones. The last case answers the question in the first.
const scores = [
  [38,68, 'abce bdfg', [2,7,3, 12,10,7, 8,12,15, 14,10,7, 8,12,7, 5,7,2, 6,5,1, 2,11,8]],
  [41,72, 'aehd cbga', [10,7,3, 2,3,7, 9,12,14, 17,14,10, 8,5,3, 7,12,15, 14,11,8, 7,3,2]],
  [36,64, 'cbag ehfa', [5,8,10, 12,15,12, 10,7,2, 8,7,5, 3,7,10, 12,9,5, 6,8,13, 12,10,7]],
  [43,80, 'adia cfga', [7,10,14, 17,14,10, 9,7,3, 2,3,7, 5,8,12, 13,8,6, 5,2,11, 10,7,0]],
  [39,70, 'afbc dega', [15,14,10, 8,6,5, 7,3,0, 2,5,8, 10,5,2, 3,7,14, 11,8,5, 7,3,2]],
  [40,74, 'idbc ageg', [9,7,3, 5,2,5, 8,7,12, 15,10,8, 7,2,3, 5,8,11, 10,14,15, 14,8,7]],
  [37,66, 'begc afbg', [12,8,7, 3,7,10, 11,14,8, 5,3,0, 2,3,7, 8,13,12, 15,12,7, 8,5,2]],
  [42,78, 'acdf ehgi', [3,0,2, 5,8,12, 10,14,17, 13,8,5, 7,3,2, 5,9,12, 14,11,7, 9,3,0]],
  [35,84, 'agfg cbdi', [7,3,2, 8,11,14, 13,12,8, 7,5,2, 3,5,8, 12,15,7, 10,14,5, 9,7,3]],
  [38,76, 'abce bfgj', [2,7,3, 12,10,7, 8,12,15, 14,10,7, 15,12,7, 8,6,5, 2,11,14, 16,7,12]],
];

const tau = 2*Math.PI;
const rate = PAULA_CLOCK.pal/124;
const noise = makeChipWave({wave:'noise', frames:4096, seed:8719});
const bass = Int8Array.from({length:96}, (_,i) => {
  const p = tau*i/96;
  return 81*Math.sin(p) + 26*Math.sin(2*p) + 11*Math.sin(3*p);
});

// Each sustained chord fits an integral number of cycles in a single
// wavetable. A slightly sharp second fifth drifts against the first.
function cloud(third, seventh, colour) {
  return Int8Array.from({length:4096}, (_,i) => {
    const p = tau*i/4096;
    return 26*Math.sin(128*p) + 31*Math.sin(third*p) + 16*Math.sin(192*p) +
      12*Math.sin(193*p) + 21*Math.sin(seventh*p) + 14*Math.sin(colour*p);
  });
}
const minor9 = cloud(152,228,287), major7 = cloud(161,242,256);
const dominant = cloud(161,228,323);
const changes = {
  a:[0,minor9], b:[8,major7], c:[5,minor9], d:[-2,dominant], e:[3,major7],
  f:[1,major7], g:[7,cloud(161,228,271)], h:[5,dominant],
  i:[0,cloud(152,215,287)], j:[0,cloud(161,242,287)],
};

// A metallic tine settles to a soft sine as its modulation dies away.
const piano = Int8Array.from({length:12288}, (_,i) => {
  const p = tau*1760*i/rate, t = i/12288;
  return (1-t)**2 * (99*Math.sin(p + 1.3*Math.exp(-17*t)*Math.sin(2.01*p)) + 15*Math.sin(2*p));
});
function clock(hz, air) {
  let last = 0;
  return Int8Array.from({length:4096}, (_,i) => {
    const t = i/rate;
    last = .64*last + .36*noise[i];
    return (1-i/4096)**3 * ((1-air)*110*Math.sin(tau*hz*t*(1-.32*i/4096)) + air*last);
  });
}
const step = clock(107,.1), tick = clock(1540,.52), hiss = clock(970,.91);

function phrase(frames) {
  const events = [];
  function note(channel,start,duration,sample,volume,midi) {
    const chord = midi !== undefined && sample !== bass && sample !== piano;
    const loop = chord || sample === bass;
    const hz = 440*2**(((midi??69)-69)/12);
    const period = loop ? Math.round(PAULA_CLOCK.pal*(chord?128:1)/(hz*sample.length))
      : midi === undefined ? 124 : Math.round(124*1760/hz);
    const release = chord ? 6 : loop ? 3 : sample === piano ? 2 : 0;
    const tail = [288,1152,2304,3456,5472,8064,9792][release];
    events.push({id:events.length+1,channel,start,duration,sample,volume,period,loop,
      attack:chord?9:loop?2:0,decay:8,sustain:chord?12:10,release,gate:duration-tail});
  }
  return {note,render:()=>createChipAudio({frames,events,filter:'led-approx'}).renderAll()};
}

// The uneven eighths place the piano just behind the clock. Four short
// renders fit the engine's eight-second limit even on the slowest case.
const rhythms = [[1,3,6],[0,3,5],[2,4,7],[0,1,5],[1,4,5],[0,2,6],[0,3,7],[1,3,4]];
function duet(stage, first, beat) {
  const [key,,progression,melody] = scores[stage];
  const {note,render} = phrase(beat*8);
  for (let bar=first;bar<first+2;bar++) {
    const [offset,chord] = changes[progression.replace(' ','')[bar]];
    const root = key+offset;
    const at = n => beat*(4*(bar-first) + Math.floor(n/2)) + (n%2 ? Math.round(.58*beat) : 0);
    note(1,at(0),4*beat,chord,25,root+12);
    const stride = (bar+stage)%3 === 0 ? 3 : 5;
    note(3,at(0),at(stride)-at(0),bass,20,root);
    if (bar !== 7) note(3,at(stride),at(8)-at(stride),bass,16,root+(bar%2 ? 7 : 12));

    const line = rhythms[(bar+stage)%rhythms.length];
    for (let i=0;i<3;i++) {
      const start = at(line[i]), end = at(line[i+1]??8);
      note(0,start,end-start,piano,i===0 ? 21 : 17,key+24+melody[bar*3+i]);
    }
    for (let i=0;i<8;i+=2) {
      if (bar===7 && i===6) break;
      note(2,at(i),at(i+1)-at(i),i===0 ? step : i===4 ? hiss : tick, i===0 ? 17 : 10);
      if (bar>=4 && (i+stage)%4<2) note(2,at(i+1),at(i+2)-at(i+1),hiss,7);
    }
  }
  return render();
}

// Five independent feedback channels. A short frequency sweep follows
// the courier's voice up for a clue, down for an unverified report.
const signals = {
  // group, seconds, starting and ending Hz, level, chime pitches
  start:  ['line', .604, 120, 490, 22, [57,64,71,76]],
  travel: ['line', .748,  92, 364, 19, [55,62,69]],
  select: ['key',  .096,1090, 771, 17, [83]],
  reject: ['key',  .236, 231, 102, 20, [60,59]],
  clue:   ['scan', .517, 468,1390, 24, [74,81,88]],
  rumor:  ['scan', .493, 798, 315, 19, [79,77,71]],
  verify: ['seal', .564, 310, 975, 22, [67,74,78,81]],
  mark:   ['seal', .184, 665, 182, 20, [67,74]],
  pin:    ['desk', .215,1560, 270, 22, [76,83]],
  undo:   ['desk', .305, 278, 587, 19, [83,76,71]],
  won:    ['end', 1.48,  247, 659, 25, [62,69,76,78,81,86]],
  lost:   ['end', 1.32,  196,  74, 22, [74,69,65,64,62]],
};
function signal(id) {
  const [group,seconds,from,to,level,notes] = signals[id];
  const frames = Math.round(seconds*RATE), duration = Math.floor(frames/notes.length);
  const {note,render} = phrase(frames);
  const sweep = Int8Array.from({length:Math.ceil(seconds*rate)}, (_,i) => {
    const t = i/rate, u = t/seconds;
    const p = tau*t*(from + .5*(to-from)*u);
    const ring = group==='line' ? 24*noise[i%4096]/128 : 21*Math.sin(2.07*p);
    return (1-u)**2*(76*Math.sin(p + .41*Math.sin(3*p)) + ring);
  });
  note(1,0,frames,sweep,level);
  notes.forEach((pitch,i) => note(0,i*duration,duration,piano,level,pitch));
  if (group==='end') {
    note(2,0,frames,id==='won' ? changes.j[1] : minor9,21,50);
    note(3,0,frames,bass,17,38);
  }
  return render();
}

// Crossfeed the chip's hard-panned channels, then add two tempo-locked
// reflections from opposite towers. Tails wrap across the loop point.
function mix(device, parts, beat) {
  const size = parts[0].length/2, frames = size*parts.length;
  const buffer = device.createBuffer(2,frames,RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const close = Math.round(beat*.375), far = Math.round(beat*.75);
  for (let t=0;t<frames;t++) {
    const pcm = parts[Math.floor(t/size)], i = 2*(t%size);
    const l = pcm[i]/65536, r = pcm[i+1]/65536;
    left[t] += .65*l + .35*r;
    right[t] += .65*r + .35*l;
    if (beat) {
      left[(t+close)%frames] += .16*r;
      right[(t+far)%frames] += .24*l;
    }
  }
  return buffer;
}

function soundtrack(device, stage) {
  const beat = Math.round(60*RATE/scores[stage][1]);
  return mix(device,[0,2,4,6].map(first=>duet(stage,first,beat)),beat);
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
    if (!enabled || !Number.isInteger(stage) || !scores[stage] || (loop && track === stage)) return;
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
    if (!enabled || typeof id !== 'string' || !Object.hasOwn(signals, id)) return;
    const [lane] = signals[id];
    if (!loop && lane !== 'end') return;
    const previous = voices.get(lane);
    if (previous && previous.buffer === bank.get(id)) return;
    try {
      if (!bank.has(id)) bank.set(id, mix(device, [signal(id)], 0));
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
  return {enable, disable, play, stop, cue, get enabled() { return enabled; }};
}
