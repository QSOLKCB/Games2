// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSound, effect, passage} from '../star-rail/src/sound.js';

const cues = ['fire', 'hit', 'burst', 'shield', 'damage', 'upgrade', 'gate', 'boss', 'won', 'lost', 'launch'];

function verify(score) {
  assert.equal(score.sampleRate, 48000);
  assert.ok(score.frames > 0 && score.frames <= 384000);
  assert.ok(score.eventCount > 0 && score.eventCount <= 128);
  const pcm = score.renderAll();
  assert.equal(pcm.length, score.frames * 2);
  assert.deepEqual(score.renderRange(200, 300), pcm.slice(400, 1000));
  for (let side = 0; side < 2; side++) {
    let peak = 0;
    for (let i = side; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm[i]));
    assert.ok(peak > 1000 && peak < 32767);
  }
  return createHash('sha256').update(pcm).digest('hex');
}

test('Astrolance has ten distinct flight themes, answers and faster boss arrangements', () => {
  const phrases = new Set();
  for (let stage = 0; stage < 10; stage++) {
    for (const answer of [false, true]) {
      const flight = passage(stage, false, answer), boss = passage(stage, true, answer);
      assert.ok(boss.frames < flight.frames);
      assert.ok(boss.eventCount > flight.eventCount);
      for (const score of [flight, boss]) {
        assert.equal(new Set(score.eventSummary().map(e => e.channel)).size, 4);
        phrases.add(verify(score));
      }
    }
  }
  assert.equal(phrases.size, 40);
  for (const invalid of [-1, 10, .5, NaN, '1']) assert.throws(() => passage(invalid), RangeError);
});

test('Astrolance cues are bounded, reproducible and distinguishable', () => {
  const hashes = new Set();
  for (const key of cues) {
    const score = effect(key);
    assert.ok(score.frames <= 61440);
    hashes.add(verify(score));
    assert.deepEqual(score.renderAll(), effect(key).renderAll());
  }
  assert.equal(hashes.size, cues.length);
  for (const invalid of [null, 2, 'constructor', '__proto__']) assert.throws(() => effect(invalid), RangeError);
});

// The fake device tracks actual starts, ends and stops rather than relying
// on implementation counters. Restore the host descriptor under shared runners.
class Device {
  active = new Set();
  buffers = [];
  state = 'running';
  resume() {}
  createBuffer(channels, length, rate) {
    assert.equal(channels, 2);
    assert.equal(rate, 48000);
    const data = [new Float32Array(length), new Float32Array(length)];
    this.buffers.push(data);
    return {getChannelData:side => data[side]};
  }
  createBufferSource() {
    const device = this;
    return {
      connect() {}, disconnect() {},
      start() { device.active.add(this); },
      stop() { device.active.delete(this); },
      finish() { this.stop(); this.onended(); },
    };
  }
}

async function onDevice(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
  const device = new Device();
  try {
    globalThis.AudioContext = class { constructor() { return device; } };
    await run(createSound(), device);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'AudioContext', previous);
    else delete globalThis.AudioContext;
  }
}

test('Astrolance mixes one loop, caps effects, changes on boss entry and silences on pause', () =>
  onDevice(async (sound, device) => {
    sound.play(0);
    sound.cue('fire');
    assert.equal(device.active.size, 0);
    assert.equal(await sound.enable(), true);
    sound.play(10);
    sound.cue('fire');
    assert.equal(device.active.size, 0);
    sound.play(2);
    const [first] = device.active;
    assert.equal(first.loop, true);
    sound.play(2);
    assert.equal(device.active.size, 1);
    assert.ok(device.active.has(first));
    sound.play(2, true);
    assert.equal(device.active.size, 1);
    assert.ok(!device.active.has(first));
    const [second] = device.active;
    for (let i = 0; i < 100; i++) sound.cue('fire');
    assert.equal(device.active.size, 7);
    assert.equal(device.buffers.length, 3);
    assert.ok(device.active.has(second));
    [...device.active].at(-1).finish();
    assert.equal(device.active.size, 6);
    sound.pause();
    sound.cue('shield');
    assert.equal(device.active.size, 0);
    assert.equal(sound.enabled, true);
    sound.play(2, true);
    sound.cue('missing');
    assert.equal(device.buffers.length, 3);
    sound.pause();
    sound.cue('won');
    assert.equal(device.active.size, 1);
    sound.disable();
    sound.cue('lost');
    assert.equal(device.active.size, 0);
    assert.equal(sound.enabled, false);
    for (const channels of device.buffers) {
      assert.notDeepEqual(channels[0].slice(0, 2000), channels[1].slice(0, 2000));
      for (const channel of channels) assert.ok(channel.every(v => Math.abs(v) < 1));
    }
  }));

test('Astrolance rejects late activation, denied resume and device errors without breaking play', () =>
  onDevice(async (sound, device) => {
    let finish;
    device.resume = () => new Promise(resolve => { finish = resolve; });
    const pending = sound.enable();
    sound.disable();
    finish();
    assert.equal(await pending, false);
    device.resume = async () => { throw Error('gesture required'); };
    assert.equal(await sound.enable(), false);
    device.resume = () => {};
    assert.equal(await sound.enable(), true);
    device.createBuffer = () => { throw Error('device unavailable'); };
    sound.play(1);
    assert.equal(sound.enabled, false);
    assert.equal(device.active.size, 0);
  }));
