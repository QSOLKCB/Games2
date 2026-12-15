// SPDX-License-Identifier: Apache-2.0
import {createChipAudio, makeChipWave, PAULA_CLOCK, CHIP_AUDIO_RATE}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

export const cues = {
  select: [514,682], order: [352,527], focus: [296,196], boost: [262,392,523,784],
  salvage: [440,659,880], heal: [330,440], down: [247,185,123], drop: [698,527,392],
  warning: [524,349,524], pulse: [414,207], sting: [242,129], pop: [128,73],
  complete: [392,494,587,740], won: [294,440,587,494,659,880], lost: [277,220,165,110],
};
const wave = {
  bell: makeChipWave({wave: 'triangle'}), key: makeChipWave({wave: 'square', duty: 56}),
  brush: makeChipWave({wave: 'noise', frames: 1024, seed: 1709}),
};

// Six reels in 6/8, a call and response pair for each district of the chain.
// Each reel lasts 48 subdivisions. Rests leave space for crew calls.
const reels = [
  [7,12,11,7,4,2, 0,4,7,9,7,4, 5,9,12,14,9,5, 4,7,12,11,7,2],
  [4,7,12,16,14,9, 7,4,2,0,4,7, 9,12,9,7,5,4, 2,4,7,2,0,7],
  [0,3,7,8,7,5, 3,7,10,12,7,3, 5,8,12,15,14,7, 10,7,2,5,3,2],
  [12,14,15,10,7,3, 5,8,10,14,10,8, 7,10,12,3,5,7, 2,7,11,7,5,2],
  [7,10,14,15,7,10, 5,8,12,14,10,8, 7,3,2,5,7,10, 11,14,17,14,7,5],
  [12,7,3,5,10,8, 7,2,3,7,14,12, 8,5,0,3,5,8, 7,11,14,12,11,7],
];

export function score(key) {
  const events = [];
  function note(channel, start, duration, hz, volume, tone = 'bell') {
    const period = Math.max(124, Math.round(PAULA_CLOCK.pal / (hz * 32)));
    events.push({id: events.length + 1, channel, start, duration,
      gate: Math.floor(duration * 0.42), period, volume, sample: wave[tone], loop: true,
      attack: 0, decay: 2, sustain: tone === 'brush' ? 1 : 6, release: duration < 3500 ? 1 : 3});
  }
  if (Number.isInteger(key) && reels[key]) {
    const part = key >> 1, step = [7600, 7100, 6400][part], root = [196, 165, 175][part];
    const pitch = n => root * 2 ** (n / 12);
    reels[key].forEach((n, i) => {
      const offset = step * i * 2, chord = (part ? [0,-2,-4,-5] : [0,-3,-7,-5])[Math.floor(i / 6)];
      if (i % 6 !== 5) note(0, offset, 2 * step, pitch(n), 19);
      if (i % 3 === 0) note(1, offset, 4 * step, pitch(chord - 12), 21);
      if (i % 3 === 1) note(2, offset + step, step, pitch(chord + 7), 6, 'key');
      if (i % 3 !== 1) note(3, offset + step, step, 600, 9, 'brush');
    });
    return createChipAudio({frames: step * 48, events});
  }
  if (!Object.hasOwn(cues, key)) throw RangeError('unknown call');
  const tones = cues[key], short = ['pulse', 'sting', 'pop'].includes(key);
  const period = short ? 1400 : tones.length < 3 ? 2200 : 4800;
  tones.forEach((hz, i) => {
    note(0, i * period, period, hz, short ? 18 : 32);
    note(1, i * period, period, hz * 1.004, short ? 14 : 26, short ? 'brush' : 'bell');
  });
  return createChipAudio({frames: tones.length * period, events});
}

export class Sound {
  enabled = false;
  bank = new Map();
  voices = new Set();
  loop = null;

  async toggle() {
    if (this.enabled) {
      this.enabled = false;
      this.stop();
      return;
    }
    this.ctx ??= new AudioContext();
    await this.ctx.resume();
    this.enabled = this.ctx.state === 'running';
    this.play('select');
  }

  stop() {
    if (this.loop) {
      this.loop.onended = null;
      this.loop.stop();
      this.loop = null;
    }
    for (const source of this.voices) source.stop();
    this.voices.clear();
  }

  play(key) {
    const music = Number.isInteger(key);
    if (!this.enabled || (!music && (!Object.hasOwn(cues, key) || this.voices.size >= 6))) return;
    if (!this.bank.has(key)) {
      const tune = score(key), pcm = tune.renderAll();
      const buffer = this.ctx.createBuffer(2, tune.frames, CHIP_AUDIO_RATE);
      for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        for (let i = 0; i < data.length; i++) data[i] = pcm[2 * i + channel] / (music ? 65536 : 49152);
      }
      this.bank.set(key, buffer);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = this.bank.get(key);
    source.connect(this.ctx.destination);
    if (music) {
      this.stop();
      this.loop = source;
      source.onended = () => {
        if (this.loop !== source) return;
        this.loop = null;
        this.play(key ^ 1);
      };
    } else {
      source.onended = () => this.voices.delete(source);
      this.voices.add(source);
    }
    source.start();
  }
}
