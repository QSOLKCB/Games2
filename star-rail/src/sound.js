// SPDX-License-Identifier: Apache-2.0
import {CHIP_AUDIO_RATE as RATE, PAULA_CLOCK, createChipAudio, makeChipWave}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

// Tonic (MIDI), tempo, four chord roots and melodic figure in scale degrees.
// The second phrase answers the first with shifted accents and a new cadence.
const charts = [
  [38, 124, [0, 5, 2, 6], [4, 7, 6, 4, 2, 1, 2, 4]],
  [33, 132, [0, 3, 5, 4], [0, 2, 1, 5, 4, 3, 6, 2]],
  [41, 128, [0, 2, 6, 3], [7, 4, 2, 1, 3, 5, 4, 6]],
  [35, 140, [0, 6, 5, 3], [2, 5, 4, 0, 2, 4, 6, 4]],
  [36, 122, [0, 4, 6, 2], [4, 3, 1, 0, 6, 7, 5, 2]],
  [40, 134, [0, 3, 2, 5], [0, 4, 3, 7, 5, 6, 4, 3]],
  [34, 144, [0, 1, 5, 4], [2, 3, 6, 5, 1, 4, 0, 2]],
  [37, 130, [0, 6, 2, 4], [7, 4, 5, 3, 2, 0, 6, 4]],
  [32, 138, [0, 5, 3, 1], [0, 1, 2, 4, 3, 4, 6, 5]],
  [38, 148, [0, 2, 1, 4], [4, 7, 5, 4, 1, 3, 2, 0]],
];

const sourceRate = PAULA_CLOCK.pal / 124;
const noise = makeChipWave({wave:'noise', frames:4096, seed:2321});
const triangle = makeChipWave({wave:'triangle'});
const saw = makeChipWave({wave:'saw'});
const bass = Int8Array.from(triangle, (x, i) => (3 * x + 2 * saw[i]) / 5);
const bell = Int8Array.from({length:16}, (_, i) =>
  (3 * triangle[2 * i] + triangle[6 * i % 32]) / 4);
const brass = Int8Array.from(bell, (x, i) => (x + saw[2 * i]) / 2);

// One-shot timbres are generated at the fastest supported chip period.
// Integrate an exponential pitch fall, with a short seeded noise transient.
function sweep(from, to, seconds, grit) {
  return Int8Array.from({length:Math.ceil(seconds * sourceRate)}, (_, i) => {
    const t = i / sourceRate, p = t / seconds;
    const cycles = to * t + (from - to) * seconds * (1 - Math.exp(-6 * p)) / 6;
    const wave = 127 * Math.sin(2 * Math.PI * cycles);
    return ((1 - grit) * wave + grit * noise[i % noise.length]) * (1 - p) ** 2;
  });
}
const kick = sweep(214, 47, .16, .04);
const snare = sweep(310, 135, .14, .72);
const hat = sweep(4800, 3300, .052, .88);

function phrase(frames) {
  const events = [];
  function note(channel, start, duration, sample, volume, hz) {
    const period = hz ? Math.round(PAULA_CLOCK.pal / (sample.length * hz)) : 124;
    // Leave enough space for the longest release (48 ms) before a retrigger.
    const tail = duration >= 4800 ? 2304 : 288;
    events.push({id:events.length + 1, channel, start, duration, sample, volume, period,
      loop:!!hz, attack:0, decay:2, sustain:hz ? 8 : 15, gate:duration - tail,
      release:tail === 288 ? 0 : 2});
  }
  return {note, finish:() => createChipAudio({frames, events, filter:'led-approx'})};
}

export function passage(stage, boss = false, answer = false) {
  if (!Number.isInteger(stage) || stage < 0 || stage >= charts.length) throw RangeError('Unknown mission');
  const [tonic, bpm, roots, melody] = charts[stage];
  const scale = boss ? [0, 1, 3, 5, 7, 8, 10] : [0, 2, 3, 5, 7, 8, 10];
  const pitch = n => 440 * 2 ** ((tonic + scale[n % 7] + 12 * Math.floor(n / 7) - 69) / 12);
  const step = Math.round(15 * RATE / (boss ? bpm + 22 : bpm));
  const {note, finish} = phrase(64 * step);
  for (let bar = 0; bar < 4; bar++) {
    const root = answer && bar === 3 ? 4 : roots[bar];
    const at = i => (16 * bar + i) * step;
    const rhythm = boss ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 3, 6, 8, 11, 14];
    for (const i of rhythm) {
      const leap = i === 6 || i === 14 ? 4 : i === 10 ? 7 : 0;
      note(0, at(i), step * 2, bass, i % 8 ? 22 : 29, pitch(root + leap));
    }
    const accents = answer ? [0, 3, 6, 8, 11, 14] : [0, 4, 6, 9, 12];
    accents.forEach((i, j) => {
      const k = (bar * 3 + j + (answer ? 4 : 0)) % 8;
      const degree = bar === 3 && i >= 12 ? 7 : root + melody[k];
      note(1, at(i), step * ((accents[j + 1] ?? 16) - i), boss ? brass : bell, 19, pitch(7 + degree));
    });
    for (let i = 0; i < 16; i += 2) {
      const arp = (answer ? [7, 4, 2, 4] : [0, 2, 4, 7])[i / 2 % 4];
      note(3, at(i + 1), step, bell, i % 4 ? 7 : 11, pitch(root + 14 + arp));
      const drum = i % 4 === 0 ? (i % 8 ? snare : kick) : boss && i === 10 ? kick : hat;
      const fill = boss && bar % 2 && i >= 12;
      note(2, at(i), step * (fill ? 1 : 2), drum, drum === hat ? 9 : drum === kick ? 40 : 24);
      if (fill) note(2, at(i + 1), step, snare, 17);
    }
  }
  return finish();
}

// Initial sweep, final pitch, duration, noise mix, optional pitched answer.
const effects = {
  fire: [1510, 182, .10, .08],
  hit: [654, 92, .082, .54],
  burst: [166, 34, .42, .72],
  shield: [390, 880, .28, .10, [294, 440, 588]],
  damage: [213, 47, .37, .48, [124, 104, 83]],
  upgrade: [230, 820, .42, .05, [392, 494, 587, 784, 988]],
  gate: [72, 495, .63, .24, [196, 294, 440, 588]],
  boss: [264, 44, .86, .24, [147, 156, 147, 110, 73]],
  won: [196, 1175, 1.28, .10, [294, 440, 587, 740, 880, 1175, 880, 1175]],
  lost: [134, 39, 1.10, .47, [294, 262, 220, 196, 156, 147]],
  launch: [58, 405, .92, .38, [147, 220, 294, 440, 588, 880]],
};
export function effect(id) {
  if (typeof id !== 'string' || !Object.hasOwn(effects, id)) throw RangeError('Unknown cue');
  const [from, to, seconds, grit, notes] = effects[id];
  const frames = Math.round(seconds * RATE);
  const {note, finish} = phrase(frames);
  const sweepPCM = sweep(from, to, seconds, grit);
  note(0, 0, frames, sweepPCM, id === 'fire' ? 17 : 36);
  if (notes) {
    const duration = Math.floor(frames / notes.length);
    notes.forEach((hz, i) => note(1, i * duration, duration, bell, 26, hz));
  } else note(1, 0, frames, sweepPCM, id === 'fire' ? 14 : 31);
  return finish();
}

// Mix a call and response into one looping Web Audio buffer. Crossfeed the
// chip's hard-panned voices, with a dotted-eighth stereo echo and turbine wash.
function mix(context, scores, music) {
  const length = scores[0].frames * scores.length;
  const buffer = context.createBuffer(2, length, RATE);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const delay = Math.round(scores[0].frames * 3 / 64);
  const gain = music ? 1 / 87040 : 1 / 57120;
  let wash = 0;
  for (const [index, score] of scores.entries()) {
    const pcm = score.renderAll();
    for (let i = 0; i < score.frames; i++) {
      const t = i + index * score.frames;
      const l = pcm[2 * i] * gain, r = pcm[2 * i + 1] * gain;
      if (music) wash += .025 * (noise[t % noise.length] / 1024 - wash);
      left[t] = .68 * l + .32 * r + wash;
      right[t] = .68 * r + .32 * l + wash;
    }
  }
  if (music) {
    for (let i = delay; i < length; i++) {
      left[i] += .26 * right[i - delay];
      right[i] += .26 * left[i - delay];
    }
    for (let i = 0; i < 480; i++) {
      const end = length - i - 1;
      left[i] *= i / 480;
      right[i] *= i / 480;
      left[end] *= i / 480;
      right[end] *= i / 480;
    }
  }
  return buffer;
}

export function createSound() {
  let context, enabled = false, request = 0, loop, track, music;
  const bank = new Map(), voices = new Set();

  function stop(source) {
    if (!source) return;
    try { source.stop(); } catch { /* Already ended or closed. */ }
    try { source.disconnect(); } catch { /* Detached. */ }
  }
  function pause() {
    stop(loop);
    loop = null;
    for (const source of voices) stop(source);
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
      if (!context || context.state === 'closed') {
        pause();
        context = new AudioContext();
      }
      await context.resume();
      if (request === token) {
        enabled = context.state === 'running';
        if (!enabled) pause();
      }
    } catch {
      if (request === token) disable();
    }
    return enabled;
  }
  function start(buffer, repeat) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = repeat;
    source.connect(context.destination);
    if (!repeat) source.onended = () => voices.delete(source);
    try { source.start(); }
    catch (error) {
      stop(source);
      throw error;
    }
    return source;
  }
  function play(stage, boss = false) {
    if (!enabled || !Number.isInteger(stage) || stage < 0 || stage >= charts.length) return;
    const key = 2 * stage + Number(!!boss);
    if (loop && track === key) return;
    try {
      stop(loop);
      if (track !== key) {
        music = mix(context, [passage(stage, boss), passage(stage, boss, true)], true);
        track = key;
      }
      loop = start(music, true);
    } catch { disable(); }
  }
  function cue(id) {
    if (!enabled || typeof id !== 'string' || !Object.hasOwn(effects, id)) return;
    if (!loop && id !== 'won' && id !== 'lost') return;
    try {
      if (!bank.has(id)) bank.set(id, mix(context, [effect(id)], false));
      if (voices.size === 6) {
        const oldest = voices.values().next().value;
        stop(oldest);
        voices.delete(oldest);
      }
      voices.add(start(bank.get(id), false));
    } catch { disable(); }
  }
  return {enable, disable, pause, play, cue, get enabled() { return enabled; }};
}
