// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// The beacons call to each other in 6/8. Each island has a tonic (MIDI),
// dotted-quarter tempo, eight chord roots and a four-note signal above them.
const islands = [
  [38, 68, [0, 3, 5, 4, 0, 1, 3, 4], [2, 4, 7, 6]],
  [41, 72, [0, 5, 1, 4, 5, 3, 4, 0], [7, 5, 4, 2]],
  [36, 64, [5, 3, 0, 4, 1, 5, 4, 3], [4, 2, 4, 7]],
  [43, 75, [0, 1, 3, 0, 5, 4, 1, 4], [0, 1, 2, 4]],
  [40, 70, [3, 2, 1, 0, 5, 1, 3, 4], [4, 7, 8, 4]],
  [35, 78, [0, 4, 5, 2, 3, 0, 3, 1], [7, 4, 2, 5]],
  [39, 73, [1, 3, 0, 5, 1, 4, 0, 4], [2, 1, 4, 0]],
  [36, 81, [0, 5, 3, 2, 1, 3, 4, 5], [4, 5, 7, 2]],
  [42, 76, [5, 4, 2, 3, 5, 1, 4, 0], [7, 2, 4, 1]],
  [38, 84, [0, 2, 3, 5, 3, 1, 4, 0], [2, 7, 4, 8]],
];

// Soft flute, hollow wooden keys and a brighter reed for the storm variation.
function pipe(second, third, fourth) {
  return Int8Array.from({length:16}, (_, i) => {
    const t = Math.PI * i / 8;
    return (120 - second - third - fourth) * Math.sin(t) +
      second * Math.sin(2*t) + third * Math.sin(3*t) + fourth * Math.sin(4*t);
  });
}
const flute = pipe(14, 7, 0), wood = pipe(0, 9, 27), reed = pipe(23, 30, 8);
const bass = makeChipWave({wave:'triangle'});
const noise = makeChipWave({wave:'noise', seed:632, frames:4096});

// One-shot samples play at period 124. A short noise transient gives each
// impact a crisp edge, then the pitched body decays into silence.
function strike(from, to, seconds, grit) {
  const rate = PAULA_CLOCK.pal / 124;
  return Int8Array.from({length:Math.ceil(seconds * rate)}, (_, i) => {
    const p = i / (seconds * rate);
    const phase = 2 * Math.PI * seconds * (from * p + (to - from) * p * p / 2);
    const hiss = grit * (1 - p) ** 3;
    return ((1 - hiss) * 125 * Math.sin(phase) + hiss * noise[i % noise.length]) * (1 - p) ** 2;
  });
}
const drum = strike(125, 42, .18, .22);
const rim = strike(620, 370, .068, .5);
const sand = strike(5300, 3900, .057, 1);

function score(frames) {
  const events = [];
  function hit(channel, start, duration, sample, volume, hz) {
    const period = hz ? Math.round(PAULA_CLOCK.pal / (sample.length * hz)) : 124;
    const sustained = sample === flute || sample === reed;
    events.push({id:events.length + 1, channel, start, duration, sample, period, volume,
      loop:!!hz, attack:sustained ? 2 : 0, decay:4, sustain:sustained ? 11 : 4,
      // The chip's release settings 1 and 2 span 24 and 48 ms.
      gate:duration - (sustained ? 2304 : 1152), release:sustained ? 2 : 1});
  }
  return {hit, finish:() => createChipAudio({events, frames, filter:'led-approx'})};
}

export function passage(stage, boss = false, answer = false) {
  if (!Number.isInteger(stage) || !islands[stage]) throw RangeError('Unknown island');
  const [tonic, tempo, chords, signal] = islands[stage];
  const scale = boss ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const pitch = n => 440 * 2 ** ((tonic + 12 * Math.floor(n / 7) + scale[n % 7] - 69) / 12);
  const step = Math.round(10 * RATE / (tempo + (boss ? 29 : 0)));
  const {hit, finish} = score(48 * step);
  for (let bar = 0; bar < 4; bar++) {
    const root = chords[bar + (answer ? 4 : 0)];
    const at = i => (12 * bar + i) * step;
    const low = boss ? [0, 3, 4, 6, 9, 10] : [0, 6, 10];
    low.forEach((i, j) => hit(0, at(i), step * ((low[j+1] ?? 12) - i), bass,
      i % 6 ? 17 : 26, pitch(root + (i === 10 ? 4 : i === 6 ? 7 : 0))));

    const calls = answer ? [0, 3, 6, 8] : [0, 4, 6, 9];
    calls.forEach((i, j) => {
      const n = answer ? signal[3-j] : signal[j];
      const degree = bar === 3 && j === 3 ? (answer ? 7 : 4) : root + n;
      hit(1, at(i), step * ((calls[j+1] ?? 12) - i), boss ? reed : flute, 18, pitch(7 + degree));
    });
    const keys = boss ? [0, 2, 4, 6, 8, 10] : [2, 5, 8, 10];
    keys.forEach((i, j) => {
      const arp = answer ? [7, 4, 2, 4, 0, 2] : [0, 4, 2, 7, 4, 2];
      hit(3, at(i), 2 * step, wood, j % 2 ? 10 : 15, pitch(14 + root + arp[j]));
    });
    for (const i of boss ? [0, 2, 3, 4, 6, 8, 9, 10, 11] : [0, 4, 6, 8, 10]) {
      const beat = i === 0 || (boss && i === 6) ? drum : i % 3 ? sand : rim;
      hit(2, at(i), (i % 6 ? 1 : 2) * step, beat, beat === drum ? 32 : beat === rim ? 19 : 8);
    }
  }
  return finish();
}

// Start and end frequencies, seconds, noise, gain and optional answering notes.
const signals = {
  build:   [135,  70, .25, .25, 20, [392, 587]],
  sell:    [780, 350, .24, .18, 15, [880, 659, 440]],
  upgrade: [220, 880, .49, .07, 18, [440, 554, 659, 880]],
  start:   [125, 330, .56, .34, 19, [294, 440, 494, 587]],
  fire:    [840, 200, .08, .31,  9],
  blast:   [119,  36, .24, .94, 21],
  freeze:  [960,1750, .18, .68, 11, [1175, 1568]],
  down:    [400,  65, .14, .55, 14],
  leak:    [205,  63, .44, .42, 24, [233, 185, 233]],
  wave:    [350, 700, .48, .11, 15, [587, 880, 740]],
  boss:    [154,  55, .89, .59, 24, [147, 110, 147, 156, 147]],
  won:     [165, 587, 1.4, .25, 20, [294, 370, 440, 494, 440, 587, 880]],
  lost:    [130,  44, 1.2, .36, 23, [392, 349, 294, 247, 220]],
};

export function effect(id) {
  if (typeof id !== 'string' || !Object.hasOwn(signals, id)) throw RangeError('Unknown signal');
  const [from, to, seconds, grit, volume, notes] = signals[id];
  const frames = Math.round(seconds * RATE);
  const {hit, finish} = score(frames);
  const sample = strike(from, to, Math.min(seconds, .42), grit);
  hit(0, 0, frames, sample, volume);
  if (notes) {
    const duration = Math.floor(frames / notes.length);
    const voice = id === 'leak' || id === 'boss' || id === 'lost' ? reed : wood;
    notes.forEach((hz, j) => hit(1, j * duration, duration, voice, 24, hz));
  } else {
    hit(1, 0, frames, sample, volume - 2);
  }
  return finish();
}

// Bring the chip's hard-panned channels closer together. Music carries a
// single cross-channel echo, wrapped into the loop without a reset at the seam.
function mix(device, first, answer) {
  const frames = first.frames * (answer ? 2 : 1);
  const buffer = device.createBuffer(2, frames, RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const delay = Math.round(first.frames / 16);
  for (const part of answer ? [first, answer] : [first]) {
    const pcm = part.renderAll();
    for (let i = 0; i < part.frames; i++) {
      const t = part === first ? i : first.frames + i;
      const l = pcm[i * 2] / 65536, r = pcm[i * 2 + 1] / 65536;
      left[t] += .68 * l + .32 * r;
      right[t] += .68 * r + .32 * l;
      if (answer) {
        const echo = (t + delay) % frames;
        left[echo] += .18 * r;
        right[echo] += .18 * l;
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
  function play(stage, boss = false) {
    if (!enabled || !Number.isInteger(stage) || !islands[stage]) return;
    const key = stage * 2 + Number(!!boss);
    if (loop && key === track) return;
    try {
      pause();
      if (track !== key) {
        music = mix(device, passage(stage, boss), passage(stage, boss, true));
        track = key;
      }
      loop = start(music, true);
    } catch { disable(); }
  }
  function cue(id) {
    if (!enabled || typeof id !== 'string' || !Object.hasOwn(signals, id)) return;
    if (!loop && id !== 'won' && id !== 'lost') return;
    // Collapse simultaneous tower volleys. Leave space for alarms and refits.
    if (voices.has(id)) return;
    try {
      if (voices.size === 6) {
        const oldest = voices.keys().next().value;
        stop(voices.get(oldest));
        voices.delete(oldest);
      }
      if (!bank.has(id)) bank.set(id, mix(device, effect(id)));
      const source = start(bank.get(id), false);
      voices.set(id, source);
      source.onended = () => {
        if (voices.get(id) === source) voices.delete(id);
      };
    } catch { disable(); }
  }
  return {enable, disable, pause, play, cue, get enabled() { return enabled; }};
}
