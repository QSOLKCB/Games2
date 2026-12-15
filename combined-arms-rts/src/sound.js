// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// Copper Valley shift songs. MIDI tonic, quarter notes per minute, eight
// chord roots and a whistle tune written in zero-based major-scale degrees.
const charts = [
  [38, 126, [0, 3, 0, 4, 5, 1, 4, 0], [2, 4, 7, 5, 4]],
  [41, 132, [0, 5, 1, 4, 3, 2, 4, 0], [4, 5, 4, 2, 0]],
  [36, 124, [3, 0, 1, 5, 3, 1, 4, 0], [0, 2, 4, 7, 4]],
  [39, 138, [0, 4, 5, 3, 2, 5, 1, 4], [7, 4, 2, 1, 2]],
  [43, 128, [5, 3, 0, 4, 1, 3, 4, 0], [2, 1, 4, 5, 7]],
  [40, 142, [0, 1, 3, 4, 5, 2, 3, 0], [4, 2, 5, 7, 4]],
  [37, 130, [3, 5, 2, 4, 0, 3, 1, 4], [7, 5, 4, 1, 0]],
  [42, 136, [0, 2, 5, 1, 3, 0, 4, 0], [0, 4, 5, 2, 4]],
  [35, 146, [5, 1, 4, 0, 2, 1, 3, 4], [4, 7, 5, 2, 1]],
  [38, 150, [0, 3, 5, 4, 1, 3, 4, 0], [2, 7, 4, 5, 7]],
];

const scale = [0, 2, 4, 5, 7, 9, 11];
const bass = makeChipWave({wave:'triangle'});
const noise = makeChipWave({wave:'noise', frames:4096, seed:73111});
const whistle = Int8Array.from({length:16}, (_, i) => {
  const t = i * Math.PI / 8;
  return 93 * Math.sin(t) + 22 * Math.sin(2*t) + 10 * Math.sin(4*t);
});
const reeds = Int8Array.from(whistle, (v,i) => .54*v + .46*(i < 8 ? 126 : -126));

// A struck metal surface has partials away from exact harmonic ratios.
// The short burst of seeded noise gives each strike a different texture.
function metal(hz, seconds, grit) {
  const rate = PAULA_CLOCK.pal / 124;
  return Int8Array.from({length:Math.ceil(rate * seconds)}, (_, i) => {
    const t = i / rate, decay = 1 - t / seconds;
    const phase = t * hz * 2 * Math.PI;
    const ring = 72*Math.sin(phase) + decay*(33*Math.sin(phase*2.42) + 21*Math.sin(phase*4.17));
    return decay**2 * ((1-grit)*ring + grit*noise[i % noise.length]);
  });
}
const stamp = metal(76, .19, .11);
const clank = metal(354, .115, .42);
const steam = metal(2540, .067, .93);

function score(frames) {
  const events = [];
  function hit(channel, start, duration, sample, volume, midi) {
    const loop = midi !== undefined;
    const period = loop ? Math.round(PAULA_CLOCK.pal / (sample.length * 440 * 2 ** ((midi-69)/12))) : 124;
    const lead = sample === whistle;
    // The chip releases settings 1 and 2 over 24 and 48 ms respectively.
    events.push({channel, start, duration, sample, volume, loop, period, id:events.length+1,
      attack:lead ? 1 : 0, decay:3, sustain:lead ? 11 : 6,
      gate:duration - (lead ? 2304 : 1152), release:lead ? 2 : 1});
  }
  return {hit, finish:() => createChipAudio({frames, events, filter:'led-approx'})};
}

export function passage(stage, turnaround = false) {
  if (!Number.isInteger(stage) || !charts[stage]) throw RangeError('Unknown sector');
  const [tonic, tempo, roots, motif] = charts[stage];
  const pitch = n => tonic + 12 * Math.floor(n/7) + scale[n % 7];
  // Four bars of 4/4, each beat split into three pulses for a 2:1 swing.
  const step = Math.round(20 * RATE / tempo);
  const {hit, finish} = score(48 * step);
  for (let bar = 0; bar < 4; bar++) {
    const root = roots[bar + (turnaround ? 4 : 0)];
    const at = i => (bar * 12 + i) * step;
    const walk = turnaround ? [0, 4, 7, 4] : [0, 2, 4, 5];
    walk.forEach((degree, beat) => {
      hit(0, at(3*beat), 3*step, bass, beat % 2 ? 21 : 26, pitch(root + degree));
    });
    // A trailing pickup on the first pass leads into a syncopated
    // variation. The final cadence holds until the next downbeat.
    const rhythm = turnaround ? [0, 2, 5, 6, 9] : [0, 3, 5, 9, 11];
    rhythm.forEach((i, j) => {
      const degree = turnaround && bar === 3 && j === 4 ? 7 : root + motif[(j + (turnaround ? 2 : 0)) % 5];
      hit(1, at(i), ((rhythm[j+1] ?? 12) - i) * step, whistle, 17, pitch(7 + degree));
    });
    for (let beat = 0; beat < 4; beat++) {
      const i = 3 * beat;
      const chord = (turnaround ? [2, 0, 4, 2] : [0, 4, 2, 4])[beat];
      hit(3, at(i+2), step, reeds, beat % 2 ? 11 : 8, pitch(root + 14 + chord));
      hit(2, at(i), 2*step, beat % 2 ? clank : stamp, beat % 2 ? 18 : 34);
      const fill = turnaround && beat === 3;
      hit(2, at(i+2), step, fill ? clank : steam, fill ? 14 : 8);
    }
  }
  return finish();
}

// Six independent lanes keep simultaneous deliveries and machinery from
// drowning out player orders and alarms. Tone, seconds, grit, level, tune.
const signals = {
  select:  ['command',  905, .068, .06, 12, [81]],
  order:   ['command',  505, .145, .17, 15, [69, 76]],
  train:   ['work',     284, .230, .27, 17, [57, 64]],
  build:   ['work',     119, .295, .43, 22, [50, 57, 62]],
  ready:   ['report',   435, .410, .10, 17, [62, 69, 74]],
  load:    ['freight',  345, .164, .51, 13, [72, 67]],
  forge:   ['freight',  180, .325, .34, 18, [55, 67, 71]],
  repair:  ['work',     672, .280, .41, 12, [64, 68, 71]],
  alert:   ['alert',    195, .665, .32, 23, [69, 63, 69, 63]],
  capture: ['report',   322, .610, .09, 19, [60, 64, 67, 72]],
  lost:    ['report',   107, 1.28, .32, 21, [62, 57, 53, 52, 50]],
  won:     ['report',   224, 1.36, .09, 23, [50, 57, 62, 66, 69, 74, 81, 74]],
  fire:    ['pulse',    608, .094, .45, 12, [64]],
  recover: ['work',     268, .485, .27, 16, [52, 59, 64, 71]],
};

export function effect(id) {
  if (typeof id !== 'string' || !Object.hasOwn(signals, id)) throw RangeError('Unknown signal');
  const [lane, hz, seconds, grit, level, notes] = signals[id];
  const frames = Math.round(seconds * RATE);
  const {hit, finish} = score(frames);
  hit(0, 0, frames, metal(hz, Math.min(seconds, .46), grit), level);
  const duration = Math.floor(frames / notes.length);
  const instrument = lane === 'alert' || lane === 'work' ? reeds : whistle;
  notes.forEach((pitch, i) => hit(1, duration*i, duration, instrument, level, pitch));
  return finish();
}

// Crossfeed the hard-panned voices, then add two short reflections as if
// off a factory wall. Wrap the tails into the opening for seamless repeats.
function mix(device, first, second) {
  const length = first.frames * (second ? 2 : 1);
  const buffer = device.createBuffer(2, length, RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  for (const part of second ? [first, second] : [first]) {
    const pcm = part.renderAll();
    for (let i = 0; i < part.frames; i++) {
      const t = i + (part === first ? 0 : first.frames);
      const l = pcm[2*i] / 65536, r = pcm[2*i+1] / 65536;
      left[t] += .68*l + .32*r;
      right[t] += .68*r + .32*l;
      if (second) {
        left[(t + 1776) % length] += .16*r;
        right[(t + 3792) % length] += .12*l;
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
