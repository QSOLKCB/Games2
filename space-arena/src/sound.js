// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// Five pairs of arenas share a bass progression. Each return transposes the
// melody and answers the opening figure in a higher register.
const routes = [
  [110, 6000, [0, -4, 3, -2], [7, 12, 15, 14, 10, 7, 5, 7]],
  [98, 5760, [0, 3, -2, -5], [12, 7, 10, 12, 15, 14, 7, 5]],
  [123, 5520, [0, -2, -5, -4], [3, 7, 10, 7, 14, 15, 12, 7]],
  [104, 5280, [0, -5, -4, -2], [7, 3, 5, 10, 14, 12, 7, 10]],
  [116, 5040, [0, 3, -4, -5], [12, 15, 14, 10, 7, 10, 5, 7]],
];

export const cues = {
  shot: [730, 455, 277], spark: [880, 580], hit: [145, 88, 67],
  blast: [114, 80, 62, 45], collect: [440, 659, 880],
  guard: [196, 392, 587], reflect: [698, 523, 784, 880],
  clear: [330, 440, 554, 659], won: [220, 330, 440, 554, 659, 880],
  lost: [330, 311, 247, 196, 165, 110],
};

const triangle = makeChipWave({wave: 'triangle'});
const saw = makeChipWave({wave: 'saw'});
const lead = Int8Array.from(triangle, (x, i) => (3 * x + saw[(2 * i) % 32]) / 4);
const descant = lead.filter((_, i) => i % 2 === 0);
const pluck = makeChipWave({wave: 'square', duty: 72});
const hiss = makeChipWave({wave: 'noise', frames: 4096, seed: 742});
const drum = Int8Array.from(hiss, (_, i) => {
  // A short downward sweep, replayed once at the fastest chip sample rate.
  const t = i * 124 / PAULA_CLOCK.pal;
  return 127 * Math.sin(2 * Math.PI * (55 * t + 3 * (1 - Math.exp(-38 * t)))) * Math.exp(-22 * t);
});

export function score(key) {
  const events = [];
  function note(channel, start, duration, hz, volume, sample = triangle) {
    // Halve the wavetable above the 32-sample period limit to keep high notes in tune.
    if (sample === lead && hz > PAULA_CLOCK.pal / (124 * 32)) sample = descant;
    const period = Math.max(124, Math.round(PAULA_CLOCK.pal / (hz * Math.min(32, sample.length))));
    events.push({id: events.length + 1, channel, start, duration, sample, volume, period,
      loop: sample !== drum, gate: Math.ceil(duration * 0.56), attack: 0, decay: 2,
      sustain: sample === hiss ? 1 : 7, release: duration < 3000 ? 0 : duration < 5250 ? 1 : 2});
  }

  if (Number.isInteger(key) && key >= 0 && key < 10) {
    const [root, step, changes, melody] = routes[Math.floor(key / 2)];
    const pitch = n => root * 2 ** (n / 12);
    for (let bar = 0; bar < 4; bar++) {
      const offset = step * 16 * bar;
      const chord = changes[bar];
      for (let beat = 0; beat < 4; beat++) {
        const t = offset + beat * step * 4;
        note(1, t, 3 * step, pitch(chord + (beat === 3 ? 7 : 0)), 23);
        note(3, t, 2 * step, 900, 29, drum);
        note(3, t + step * 2, step, 780, beat % 2 ? 11 : 6, hiss);
      }
      for (let i = 0; i < 8; i++) {
        const t = offset + i * step * 2;
        const turn = (i + (key % 2 ? 3 : 0) + (bar >= 2 ? 4 : 0)) % melody.length;
        const octave = key % 2 && i > 3 ? 24 : 12;
        if (i !== 3 && i !== 7) note(0, t, step * (i % 4 === 2 ? 3 : 2), pitch(melody[turn] + octave), 19, lead);
        const echo = chord + [12, 19, 24, 19][i % 4];
        note(2, t + step, step, pitch(echo), i % 2 ? 5 : 8, pluck);
      }
    }
    return createChipAudio({frames: 64 * step, events});
  }

  if (typeof key !== 'string' || !Object.hasOwn(cues, key)) throw RangeError('Unknown Void Circuit score');
  const tones = cues[key];
  const impact = ['blast', 'hit', 'spark'].includes(key);
  const short = key === 'shot' || key === 'spark';
  const length = short ? 1100 : tones.length === 6 ? 5650 : 2500;
  tones.forEach((hz, i) => {
    note(0, length * i, length, hz, short ? 12 : 32, lead);
    note(1, length * i, length, impact ? hz * 3 : hz / 2, short ? 8 : 23, impact ? hiss : triangle);
  });
  return createChipAudio({frames: length * tones.length, events});
}

// Device playback stays outside the simulation. One loop and at most six
// effects share a small cache. Only the active music buffer is retained.
export function createAudio() {
  let context, loop, stage = 0, phase = 'ready', enabled = false, request = 0;
  const bank = new Map(), voices = new Set();

  function stop() {
    loop?.stop();
    loop = null;
    for (const voice of voices) voice.stop();
    voices.clear();
  }

  function play(key, music) {
    if (!bank.has(key)) {
      const track = score(key), pcm = track.renderAll();
      const buffer = context.createBuffer(2, track.frames, CHIP_AUDIO_RATE);
      // Bleed the chip's hard-panned lanes into the opposite ear for headphones.
      for (let side = 0; side < 2; side++) {
        const samples = buffer.getChannelData(side);
        for (let i = 0; i < samples.length; i++) {
          const j = 2 * i + side;
          samples[i] = (0.7 * pcm[j] + 0.3 * pcm[j ^ 1]) / (music ? 65536 : 49152);
        }
      }
      bank.set(key, buffer);
    }
    const source = context.createBufferSource();
    source.buffer = bank.get(key);
    source.connect(context.destination);
    source.loop = music;
    if (music) loop = source;
    else {
      voices.add(source);
      source.onended = () => voices.delete(source);
    }
    source.start();
  }

  function sync(nextPhase, nextStage) {
    if (stage !== nextStage || phase !== nextPhase) stop();
    if (stage !== nextStage) bank.delete(stage);
    phase = nextPhase;
    stage = nextStage;
    if (enabled && !loop && phase === 'playing') play(stage, true);
  }

  async function enable(on) {
    const id = ++request;
    if (!on) {
      enabled = false;
      stop();
      return false;
    }
    try {
      context ??= new AudioContext();
      await context.resume();
      if (id !== request) return enabled;
      enabled = context.state === 'running';
      sync(phase, stage);
    } catch {
      if (id === request) enabled = false;
    }
    return enabled;
  }

  function cue(kind) {
    if (!enabled || phase === 'paused' || !Object.hasOwn(cues, kind) || voices.size >= 6) return;
    play(kind, false);
  }

  return {enable, sync, cue, get enabled() { return enabled; }};
}
