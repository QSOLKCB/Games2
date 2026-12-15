// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// A 3+2 march for each world. MIDI tonic, tempo, six shifts of the bass
// centre and a four-note motif in semitones. The return phrase inverts the
// motif over the second set of roots while the low voices change cadence.
const charts = [
  [36, 118, [0, 7, 3, 0, 8, 5], [0, 3, 7, 10]],
  [38, 126, [0, 1, 5, 8, 7, 0], [7, 8, 3, 0]],
  [32, 121, [5, 0, 8, 3, 1, 0], [2, 5, 7, 12]],
  [41, 132, [0, 3, 2, 7, 5, 1], [0, 7, 6, 3]],
  [37, 137, [0, 6, 5, 1, 7, 6], [10, 5, 7, 2]],
  [39, 124, [3, 8, 0, 5, 7, 0], [3, 2, 7, 5]],
  [34, 140, [0, 2, 5, 3, 8, 7], [7, 3, 8, 10]],
  [36, 128, [0, 8, 5, 7, 1, 3], [0, 1, 7, 12]],
  [40, 136, [5, 3, 1, 0, 8, 6], [12, 10, 7, 3]],
  [33, 144, [0, 1, 6, 3, 5, 7], [0, 6, 7, 10]],
];

// Phase-modulated single-cycle instruments. The low oscillator uses a
// longer table, higher voices need shorter periods at the top of their range.
function synth(ratio, depth, length = 16) {
  return Int8Array.from({length}, (_, i) => {
    const t = 2 * Math.PI * i / length;
    return 122 * Math.sin(t + depth * Math.sin(t * ratio));
  });
}
const sub = synth(1, .68, 32), horn = synth(2, .87), glass = synth(4, .56);
const radio = synth(3, 1.18), hiss = makeChipWave({wave:'noise', seed:91457, frames:4096});

// A descending exponential pitch envelope for drums and radio transients.
function transient(start, end, seconds, noise) {
  const rate = PAULA_CLOCK.pal / 124;
  return Int8Array.from({length:Math.ceil(seconds * rate)}, (_, i) => {
    const t = i / rate, u = t / seconds;
    const phase = t * end + (start - end) * seconds * (1 - Math.exp(-8*u)) / 8;
    return (1-u)**2 * (noise * hiss[i % hiss.length] + (1-noise) * 126 * Math.sin(2*Math.PI*phase));
  });
}
const kick = transient(280, 47, .18, .09);
const snare = transient(460, 150, .14, .73);
const tick = transient(3860, 1920, .05, .86);

function score(frames) {
  const events = [];
  function note(channel, start, duration, sample, volume, midi) {
    const loop = midi !== undefined;
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const period = loop ? Math.round(PAULA_CLOCK.pal / (sample.length * hz)) : 124;
    const pad = sample === horn;
    // Cut the gate early enough for the 24 or 114 ms release to finish.
    events.push({channel, start, duration, sample, volume, loop, period, id:events.length + 1,
      attack:pad ? 5 : 0, decay:pad ? 5 : 3, sustain:pad ? 10 : 5,
      gate:duration - (pad ? 5472 : 1152), release:pad ? 4 : 1});
  }
  return {note, finish:() => createChipAudio({frames, events, filter:'led-approx'})};
}

export function passage(stage, returnTrip = false) {
  if (!Number.isInteger(stage) || !charts[stage]) throw RangeError('Unknown mission');
  const [tonic, tempo, shifts, motif] = charts[stage];
  const step = Math.round(15 * RATE / tempo);
  const {note, finish} = score(60 * step);
  for (let bar = 0; bar < 3; bar++) {
    const root = tonic + shifts[bar + (returnTrip ? 3 : 0)];
    const at = beat => (20 * bar + beat) * step;
    const bass = returnTrip ? [0, 3, 6, 8, 12, 15, 18] : [0, 4, 7, 10, 12, 16];
    for (const beat of bass) {
      const offset = beat === 12 ? 12 : beat % 4 ? 7 : 0;
      note(0, at(beat), step * 2, sub, beat % 4 ? 15 : 24, root + offset);
    }
    const lead = returnTrip ? [0, 5, 9, 12] : [0, 6, 12, 16];
    lead.forEach((beat, i) => {
      const pitch = returnTrip ? 12 - motif[i] : motif[i];
      note(1, at(beat), ((lead[i+1] ?? 20) - beat) * step, horn, 15, root + 12 + pitch);
    });
    const answers = returnTrip ? [1, 4, 8, 11, 14, 17, 19] : [2, 5, 9, 14, 18];
    answers.forEach((beat, i) => {
      const pitch = motif[(bar + i + 2) % motif.length];
      note(3, at(beat), step, glass, i % 2 ? 8 : 12, root + 24 + pitch);
    });
    for (const beat of [0, 2, 4, 6, 8, 10, 12, 14, 16, 18]) {
      const drum = beat === 0 || beat === 12 ? kick : beat === 8 || beat === 16 ? snare : tick;
      const roll = returnTrip && bar === 2 && beat >= 16;
      note(2, at(beat), step * (roll ? 1 : 2), drum, drum === kick ? 32 : drum === snare ? 19 : 7);
      if (roll) note(2, at(beat+1), step, snare, 12);
    }
  }
  return finish();
}

// One lane per type of message. A commander can hear a new order over an
// alarm even when multiple squads complete training on the same game tick.
// Lane, seconds, impact frequencies, noise amount, level, MIDI response.
const signals = {
  select:   ['command', .06, 1150, 770, .10, 12, [88]],
  move:     ['command', .13,  340, 820, .08, 14, [71, 78]],
  attack:   ['command', .19,  810, 138, .33, 19, [67, 61, 55]],
  build:    ['queue',   .28,  195,  66, .52, 18, [48, 55]],
  train:    ['queue',   .26,  450, 185, .23, 14, [62, 65, 62]],
  ready:    ['report',  .43,  320, 740, .04, 17, [69, 76, 81]],
  harvest:  ['economy', .16, 1200, 485, .12, 10, [84, 88]],
  research: ['report',  .67,  165, 940, .17, 19, [57, 64, 69, 73, 80]],
  alarm:    ['alarm',   .74,  278, 108, .22, 24, [64, 58, 64, 58]],
  capture:  ['report',  .79,  105, 392, .21, 20, [50, 57, 62, 65, 69]],
  down:     ['contact', .30,  250,  37, .64, 18, [47, 40]],
  won:      ['report', 1.32,  126, 440, .15, 23, [52, 59, 64, 68, 71, 76]],
  lost:     ['report', 1.24,  150,  48, .35, 21, [60, 55, 54, 50, 48]],
};

export function effect(id) {
  if (typeof id !== 'string' || !Object.hasOwn(signals, id)) throw RangeError('Unknown signal');
  const [lane, seconds, start, end, noise, level, notes] = signals[id];
  const frames = Math.round(RATE * seconds);
  const {note, finish} = score(frames);
  note(0, 0, frames, transient(start, end, Math.min(.4, seconds), noise), level);
  const duration = Math.floor(frames / notes.length);
  const timbre = lane === 'alarm' || lane === 'command' ? radio : glass;
  notes.forEach((pitch, i) => note(1, duration * i, duration, timbre, level, pitch));
  return finish();
}

// Crossfeed the chip's hard-panned voices. Two quieter, offset reflections
// cross the loop seam to give the music space without delaying orders.
function mix(device, first, second) {
  const length = first.frames * (second ? 2 : 1);
  const buffer = device.createBuffer(2, length, RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const delay = Math.round(first.frames / 60);
  for (const part of second ? [first, second] : [first]) {
    const pcm = part.renderAll();
    for (let i = 0; i < part.frames; i++) {
      const t = i + (part === first ? 0 : first.frames);
      const l = pcm[2*i] / 65536, r = pcm[2*i+1] / 65536;
      left[t] += .67*l + .33*r;
      right[t] += .67*r + .33*l;
      if (second) {
        left[(t + 3*delay) % length] += .21*r;
        right[(t + 5*delay) % length] += .18*l;
      }
    }
  }
  return buffer;
}

export function createSound() {
  let device, enabled = false, request = 0, loop, track, music;
  const bank = new Map(), voices = new Map();
  function stop(source) {
    if (!source) return;
    try { source.stop(); } catch { /* Already ended. */ }
    try { source.disconnect(); } catch { /* Device gone. */ }
  }
  function pause() {
    stop(loop);
    loop = null;
    for (const source of voices.values()) stop(source);
    voices.clear();
  }
  function disable() {
    request++;
    enabled = false;
    pause();
  }
  async function enable() {
    const token = ++request;
    try {
      if (!device || device.state === 'closed') {
        pause();
        device = new AudioContext();
      }
      await device.resume();
      if (token === request) {
        enabled = device.state === 'running';
        if (!enabled) pause();
      }
    } catch {
      if (token === request) disable();
    }
    return enabled;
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
      stop(source);
      throw error;
    }
  }
  function play(stage) {
    if (!enabled || !Number.isInteger(stage) || !charts[stage]) return;
    if (loop && stage === track) return;
    try {
      pause();
      if (stage !== track) {
        music = mix(device, passage(stage), passage(stage, true));
        track = stage;
      }
      loop = start(music, true);
    } catch { disable(); }
  }
  function cue(id) {
    if (!enabled || typeof id !== 'string' || !Object.hasOwn(signals, id)) return;
    if (!loop && id !== 'won' && id !== 'lost') return;
    const [lane] = signals[id];
    const previous = voices.get(lane);
    if (previous && previous.buffer === bank.get(id)) return;
    try {
      if (!bank.has(id)) bank.set(id, mix(device, effect(id)));
      stop(previous);
      const source = start(bank.get(id), false);
      voices.set(lane, source);
      source.onended = () => {
        if (voices.get(lane) === source) voices.delete(lane);
      };
    } catch { disable(); }
  }
  return {enable, disable, pause, play, cue, get enabled() { return enabled; }};
}
