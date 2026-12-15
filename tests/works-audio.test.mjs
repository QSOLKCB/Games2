// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSound, effect, passage} from '../combined-arms-rts/src/sound.js';

const cues = ['select', 'order', 'train', 'build', 'ready', 'load', 'forge', 'repair',
  'alert', 'capture', 'lost', 'won', 'fire', 'recover'];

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

test('Frontline Works has ten different swing themes and ten distinct turnarounds', () => {
  const audio = new Set(), tunes = new Set();
  for (let stage = 0; stage < 10; stage++) {
    const verse = passage(stage), turn = passage(stage, true);
    assert.equal(verse.frames, turn.frames);
    for (const score of [verse, turn]) {
      const notes = score.eventSummary();
      assert.equal(new Set(notes.map(n => n.channel)).size, 4);
      const clatter = notes.filter(n => n.channel === 2);
      assert.equal(clatter.length, 32);
      for (let i = 0; i < clatter.length; i += 2) {
        const beat = clatter[i], offbeat = clatter[i+1];
        assert.equal(beat.duration, 2 * offbeat.duration);
        assert.equal(offbeat.start, beat.start + beat.duration);
        assert.equal(offbeat.start + offbeat.duration, clatter[i+2]?.start ?? score.frames);
      }
      tunes.add(notes.filter(n => n.channel === 1).map(n => n.period).join(','));
      audio.add(fingerprint(score));
    }
  }
  assert.equal(tunes.size, 20);
  assert.equal(audio.size, 20);
  for (const stage of [10, -1, NaN, '0', .5]) assert.throws(() => passage(stage), RangeError);
});

test('Frontline Works synthesizes fourteen reproducible control, logistics and result cues', () => {
  const hashes = new Set();
  for (const id of cues) {
    const score = effect(id);
    assert.ok(score.frames <= 65280);
    hashes.add(fingerprint(score));
    assert.deepEqual(score.renderAll(), effect(id).renderAll());
  }
  assert.equal(hashes.size, cues.length);
  assert.ok(effect('select').frames < effect('order').frames);
  assert.ok(effect('order').frames < effect('ready').frames);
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

test('Frontline Works preserves alerts, coalesces deliveries and stops every lane on pause', () =>
  onDevice(async (sound, device) => {
    sound.play(0);
    sound.cue('lost');
    assert.equal(device.active.size, 0);
    assert.equal(await sound.enable(), true);
    sound.play(10);
    sound.cue('select');
    assert.equal(device.active.size, 0);
    sound.play(0);
    const [loop] = device.active;
    assert.equal(loop.loop, true);
    sound.play(0);
    sound.cue('alert');
    const alert = [...device.active].at(-1);
    sound.cue('train');
    const training = [...device.active].at(-1);
    sound.cue('build');
    assert.ok(!device.active.has(training));
    const building = [...device.active].at(-1);
    training.finish(); // A delayed completion cannot clear the newer job.
    sound.cue('repair');
    assert.ok(!device.active.has(building));
    for (const id of ['select', 'order', 'recover', 'ready', 'capture', 'fire', 'forge']) sound.cue(id);
    for (let i = 0; i < 1000; i++) sound.cue('load');
    assert.equal(device.active.size, 7);
    assert.ok(device.active.has(loop) && device.active.has(alert));
    assert.equal(device.buffers.length, 13);
    alert.finish();
    assert.equal(device.active.size, 6);
    sound.cue('alert');
    assert.equal(device.active.size, 7);

    sound.play(9);
    assert.equal(device.active.size, 1);
    assert.ok(!device.active.has(loop));
    sound.pause();
    sound.cue('load');
    assert.equal(device.active.size, 0);
    assert.equal(sound.enabled, true);
    sound.play(9);
    sound.cue('constructor');
    assert.equal(device.active.size, 1);
    sound.pause();
    sound.cue('won');
    assert.equal(device.active.size, 1);
    sound.pause();
    sound.cue('lost');
    assert.equal(device.active.size, 1);
    sound.disable();
    sound.cue('won');
    assert.equal(device.active.size, 0);
    assert.equal(sound.enabled, false);
    assert.equal(device.buffers.length, cues.length + 2);
    for (const [left, right] of device.buffers) {
      assert.notDeepEqual(left.slice(0, 1000), right.slice(0, 1000));
      // Leave headroom for all six lanes to peak together over the loop.
      const limit = left.length > 65280 ? .25 : .125;
      assert.ok(left.every(v => Math.abs(v) < limit) && right.every(v => Math.abs(v) < limit));
    }
  }));

test('Frontline Works survives revoked permission, late resume and failed device playback', () =>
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
    sound.cue('order');
    assert.equal(sound.enabled, false);
    assert.equal(device.active.size, 0);
  }));
