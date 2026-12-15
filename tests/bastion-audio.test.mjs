// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSound, effect, passage} from '../tower-defence/src/sound.js';

const cues = ['build', 'sell', 'upgrade', 'start', 'fire', 'blast', 'freeze', 'down',
  'leak', 'wave', 'boss', 'won', 'lost'];

function fingerprint(score) {
  assert.equal(score.sampleRate, 48000);
  assert.ok(score.frames > 0 && score.frames <= 384000);
  assert.ok(score.eventCount > 0 && score.eventCount <= 128);
  const pcm = score.renderAll();
  assert.equal(pcm.length, score.frames * 2);
  const middle = Math.floor(score.frames / 2);
  assert.deepEqual(score.renderRange(middle, 110), pcm.slice(2*middle, 2*middle + 220));
  for (let side = 0; side < 2; side++) {
    let peak = 0;
    for (let i = side; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm[i]));
    assert.ok(peak > 500 && peak < 32767);
  }
  return createHash('sha256').update(pcm).digest('hex');
}

test('Signal Bastion has ten distinct island calls, replies and busier storm arrangements', () => {
  const hashes = new Set(), tunes = new Set();
  for (let stage = 0; stage < 10; stage++) {
    for (const answer of [false, true]) {
      const day = passage(stage, false, answer), storm = passage(stage, true, answer);
      assert.ok(storm.frames < day.frames);
      assert.ok(storm.eventCount > day.eventCount);
      for (const score of [day, storm]) {
        const notes = score.eventSummary();
        assert.equal(new Set(notes.map(n => n.channel)).size, 4);
        // Distinguish melodic content independently of tempo and percussion.
        tunes.add(notes.filter(n => n.channel === 1).map(n => n.period).join(','));
        hashes.add(fingerprint(score));
      }
    }
  }
  assert.equal(tunes.size, 40);
  assert.equal(hashes.size, 40);
  for (const stage of [10, -1, NaN, '0', .5]) assert.throws(() => passage(stage), RangeError);
});

test('Signal Bastion synthesizes thirteen distinct, bounded and repeatable cues', () => {
  const hashes = new Set();
  for (const id of cues) {
    const score = effect(id);
    assert.ok(score.frames <= 67200);
    hashes.add(fingerprint(score));
    assert.deepEqual(score.renderAll(), effect(id).renderAll());
  }
  assert.equal(hashes.size, cues.length);
  for (const id of [null, 2, '__proto__', 'constructor']) assert.throws(() => effect(id), RangeError);
});

class Device {
  active = new Set();
  state = 'running';
  buffers = [];
  resume() {}
  createBuffer(channels, frames, rate) {
    assert.equal(channels, 2);
    assert.equal(rate, 48000);
    const data = [new Float32Array(frames), new Float32Array(frames)];
    this.buffers.push(data);
    return {getChannelData:i => data[i]};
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

test('Signal Bastion bounds volleys, changes music once and silences active sources on pause', () =>
  onDevice(async (sound, device) => {
    sound.play(0);
    sound.cue('lost');
    assert.equal(device.active.size, 0);
    assert.equal(await sound.enable(), true);
    sound.play(10);
    sound.cue('start');
    assert.equal(device.active.size, 0);
    sound.play(0);
    const [day] = device.active;
    assert.equal(day.loop, true);
    sound.play(0);
    assert.ok(device.active.has(day));
    sound.play(0, true);
    assert.equal(device.active.size, 1);
    assert.ok(!device.active.has(day));
    const [storm] = device.active;
    for (let i = 0; i < 1000; i++) sound.cue('fire');
    assert.equal(device.active.size, 2);
    const shot = [...device.active].at(-1);
    for (const id of cues) {
      sound.cue(id);
      assert.ok(device.active.size <= 7);
    }
    assert.equal(device.active.size, 7);
    assert.ok(device.active.has(storm));
    assert.ok(!device.active.has(shot));
    sound.cue('fire');
    shot.finish(); // A late callback must not deregister the newer shot.
    sound.cue('fire');
    assert.equal(device.active.size, 7);
    [...device.active].at(-1).finish();
    assert.equal(device.active.size, 6);
    sound.pause();
    sound.cue('build');
    assert.equal(device.active.size, 0);
    assert.equal(sound.enabled, true);
    sound.play(0, true);
    sound.cue('constructor');
    assert.equal(device.active.size, 1);
    assert.equal(device.buffers.length, cues.length + 2);
    sound.pause();
    sound.cue('won');
    assert.equal(device.active.size, 1);
    sound.disable();
    sound.cue('lost');
    assert.equal(device.active.size, 0);
    assert.equal(sound.enabled, false);
    for (const [left, right] of device.buffers) {
      assert.notDeepEqual(left.slice(0, 1000), right.slice(0, 1000));
      // Even six perfectly aligned effects must fit over a music peak.
      const limit = left.length > 67200 ? .25 : .125;
      assert.ok(left.every(v => Math.abs(v) < limit) && right.every(v => Math.abs(v) < limit));
    }
  }));

test('Signal Bastion survives revoked permission, late resume and failed device playback', () =>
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
    sound.play(4);
    assert.equal(device.active.size, 1);
    device.createBufferSource = () => { throw Error('device disconnected'); };
    sound.cue('leak');
    assert.equal(sound.enabled, false);
    assert.equal(device.active.size, 0);
  }));
