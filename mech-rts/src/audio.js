// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// The Long Peal. 6/8, two four-bar phrases per island. MIDI tonic,
// dotted quarters per minute, mode, chord roots and horn tune in scale degrees.
const bright = [0, 2, 4, 5, 7, 9, 11];
const mist = [0, 2, 3, 5, 7, 9, 10];
const ember = [0, 2, 3, 5, 7, 8, 10];
const charts = [
  [38, 64, bright, [0,5,3,4, 2,3,4,0], [0,2,4, 5,4, 3,4,5, 6,8, 9,8,6, 5,7, 8,6,4, 2,0]],
  [41, 72, mist,   [0,6,3,0, 2,1,6,0], [4,2,0, 1,3, 5,4,3, 2,0, 6,4,2, 3,5, 6,8,6, 4,7]],
  [36, 66, bright, [3,2,5,0, 3,1,4,0], [5,7,8, 9,6, 7,5,2, 4,7, 3,5,7, 8,5, 4,6,8, 9,7]],
  [43, 78, ember,  [0,4,5,6, 0,3,6,4], [0,4,2, 1,4, 5,7,5, 6,3, 4,2,0, 3,5, 6,3,1, 4,1]],
  [37, 84, mist,   [0,2,3,1, 6,3,2,0], [0,1,2, 4,6, 7,3,5, 8,5, 6,8,6, 7,5, 4,6,2, 0,4]],
  [40, 72, bright, [5,3,0,4, 1,2,3,0], [7,5,2, 3,7, 9,8,7, 6,4, 5,3,1, 2,6, 7,5,3, 4,7]],
  [35, 88, ember,  [0,5,3,4, 2,5,6,0], [0,0,4, 5,2, 3,3,7, 8,4, 6,6,4, 5,7, 8,6,3, 2,0]],
  [39, 92, ember,  [3,0,6,4, 5,2,6,0], [3,5,3, 4,7, 8,6,3, 4,1, 2,5,7, 6,4, 3,6,8, 7,4]],
  [42, 96, mist,   [0,1,2,3, 4,3,6,0], [2,4,0, 3,5, 4,6,2, 5,7, 8,6,4, 7,5, 3,6,8, 4,7]],
  [38,104, bright, [0,4,5,3, 1,5,4,0], [0,2,4, 6,8, 9,7,5, 7,3, 5,3,1, 2,5, 6,8,4, 9,7]],
];

const bass = makeChipWave({wave:'triangle'});
const wind = makeChipWave({wave:'noise', frames:4096, seed:91733});
const tau = 2 * Math.PI;
// A whole string section in one chip voice. The pairs surrounding the
// root and fifth beat slowly. The third is either 5:4 or 6:5.
function strings(third) {
  return Int8Array.from({length:4096}, (_, i) => {
    const t = tau*i / 4096;
    return 34*Math.sin(120*t) + 19*Math.sin(121*t) + 26*Math.sin(third*t)
      + 21*Math.sin(180*t) + 13*Math.sin(179*t) + 12*Math.sin(240*t);
  });
}
const major = strings(150), minor = strings(144);
const horn = Int8Array.from({length:2048}, (_, i) => {
  const t = tau*i / 2048;
  const phase = 96*t + .24*Math.sin(t);
  return 64*Math.sin(phase) + 34*Math.sin(phase*2) + 18*Math.sin(phase*3) + 10*Math.sin(phase*5);
});

// A single falling or rising resonance mixed with seeded air.
function sweep(from, to, seconds, air) {
  const rate = PAULA_CLOCK.pal / 124;
  return Int8Array.from({length:Math.ceil(rate*seconds)}, (_, i) => {
    const t = i/rate, u = t/seconds;
    const wave = 127 * Math.sin(tau*t * (from + (to-from)*u/2));
    return (1-u)**2 * ((1-air)*wave + air*wind[i % wind.length]);
  });
}
const drum = sweep(104, 28, .24, .05);
const chime = sweep(1350, 1510, .13, .46);

function phrase(frames) {
  const events = [];
  function note(channel, start, duration, sample, volume, midi) {
    const pad = sample === major || sample === minor;
    const cycles = pad ? 120 : sample === horn ? 96 : 1;
    const loop = midi !== undefined;
    const period = loop ? Math.round(PAULA_CLOCK.pal*cycles / (sample.length*440*2**((midi-69)/12))) : 124;
    const swell = sample === horn && duration >= RATE/5;
    // Match the module's release times to the available gate, including
    // short pickups. All tails finish inside their own note.
    const release = pad ? 6 : swell ? 3 : 1;
    const tail = pad ? 204 : swell ? 72 : 24;
    events.push({id:events.length+1, channel, start, duration, sample, volume, period, loop,
      gate:duration - Math.round(tail * RATE/1000), release,
      attack:pad ? 8 : swell ? 4 : 0, decay:4, sustain:pad ? 13 : swell ? 11 : 6});
  }
  return {note, render:() => createChipAudio({frames, events, filter:'led-approx'}).renderAll()};
}

function passage(stage, answer) {
  const [tonic, tempo, scale, roots, tune] = charts[stage];
  const pitch = n => tonic + scale[n % 7] + 12*Math.floor(n/7);
  const eighth = Math.round(20 * RATE/tempo);
  const {note, render} = phrase(24*eighth);
  let melody = answer ? 10 : 0;
  for (let bar = 0; bar < 4; bar++) {
    const at = beat => (6*bar + beat)*eighth;
    const root = roots[(answer ? 4 : 0) + bar];
    const chord = pitch(root+2) - pitch(root) === 4 ? major : minor;
    note(0, at(0), 6*eighth, chord, 30, pitch(root)+12);
    const rhythm = bar % 2 ? [0,3] : answer ? [0,1,3] : [0,2,3];
    rhythm.forEach((beat, i) => {
      const duration = ((rhythm[i+1] ?? 6) - beat)*eighth;
      note(1, at(beat), duration, horn, beat % 3 ? 15 : 21, pitch(tune[melody++])+24);
    });
    const steps = stage >= 6 || answer ? [0,1,2,3,4,5] : [0,2,3,5];
    steps.forEach((beat, i) => {
      const duration = ((steps[i+1] ?? 6) - beat)*eighth;
      const degree = (answer ? [0,7,4,2,7,4] : [0,4,7,0,7,4])[beat];
      note(3, at(beat), duration, bass, beat % 3 ? 11 : 22, pitch(root+degree));
    });
    note(2, at(0), 2*eighth, drum, 32);
    note(2, at(3), 2*eighth, drum, 21);
    if (answer || stage >= 3) note(2, at(2), eighth, chime, 9);
    note(2, at(5), eighth, chime, bar === 3 ? 15 : 8);
  }
  return render();
}

// Six live lanes reserve space for orders and warnings amid the machines.
// Each signal has a sweep in Hz, duration in seconds, air, level and tune.
const signals = {
  select:   ['order',  810,1200, .072, .04, 14, [81]],
  move:     ['order',  240, 850, .150, .16, 15, [64,71]],
  build:    ['bay',    105,  68, .310, .38, 22, [50,57,62]],
  ready:    ['bay',    410, 655, .420, .05, 18, [62,66,69,74]],
  arc:      ['spark', 1230,  85, .121, .22, 16, [75,62]],
  beam:     ['spark',  185,1450, .235, .24, 15, [62,74,86]],
  mend:     ['bell',   536, 782, .260, .11, 14, [72,76,79]],
  capture:  ['bell',   580, 562, .670, .03, 23, [74,81,78,86]],
  damage:   ['impact', 344,  50, .173, .65, 17, [54,48]],
  burst:    ['impact',  93,  36, .409, .51, 22, [50,45,38]],
  overheat: ['alarm',  170, 360, .588, .26, 22, [70,64,70,64]],
  win:      ['result', 196, 580, 1.50, .12, 25, [62,66,69,74,81,78,81,86]],
  lose:     ['result', 196,  52, 1.40, .33, 23, [65,62,57,53,50]],
};

function signal(id) {
  const [lane, from, to, seconds, air, level, notes] = signals[id];
  const frames = Math.round(seconds*RATE);
  const {note, render} = phrase(frames);
  note(0, 0, frames, sweep(from, to, Math.min(seconds,.5), air), level);
  const step = Math.floor(frames/notes.length);
  notes.forEach((pitch, i) => note(1, step*i, step, horn, level, pitch));
  if (lane === 'result') note(3, 0, frames, id === 'win' ? major : minor, 24, 50);
  return render();
}

// Crossfeed the four hard-panned voices and wrap the score's mountain
// echoes into the start of the loop. Signals keep their crisp dry attacks.
function mix(device, first, answer) {
  const frames = first.length/2;
  const length = answer ? frames*2 : frames;
  const buffer = device.createBuffer(2, length, RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (let t = 0; t < length; t++) {
    const pcm = t < frames ? first : answer;
    const i = 2*(t % frames);
    const l = pcm[i]/65536, r = pcm[i+1]/65536;
    left[t] += .64*l + .36*r;
    right[t] += .64*r + .36*l;
    if (answer) {
      left[(t + 6432) % length] += .19*r;
      right[(t + 10224) % length] += .16*l;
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
