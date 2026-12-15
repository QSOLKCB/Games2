// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAudio} from '../worldconquest/src/audio.js';

const lanes = [
  ['start','pass'], ['select','reject'], ['trade','treaty'], ['build','recruit'], ['march','claim','retreat'],
];
const cues = [...lanes.flat(),'won','lost'];
class Device {
  active = new Set();
  connected = new Set();
  state = 'running';
  allocations = 0;
  starts = 0;
  resume() {}
  createBuffer(channels, length, sampleRate) {
    this.allocations++;
    const data = Array.from({length:channels}, () => new Float32Array(length));
    return {numberOfChannels:channels, length, sampleRate, getChannelData:i => data[i]};
  }
  createBufferSource() {
    const device = this;
    return {
      connect() { device.connected.add(this); },
      disconnect() { device.connected.delete(this); },
      start() { device.starts++; device.active.add(this); },
      stop() { device.active.delete(this); },
      finish() { this.stop(); this.onended(); },
    };
  }
  newest() { return [...this.active].at(-1); }
}

async function withDevice(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
  const device = new Device();
  try {
    globalThis.AudioContext = class { constructor() { return device; } };
    await run(createAudio(), device);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'AudioContext', previous);
    else delete globalThis.AudioContext;
  }
}

function fingerprint(source, loop) {
  assert.equal(source.loop, loop);
  const buffer = source.buffer;
  assert.equal(buffer.numberOfChannels, 2);
  assert.equal(buffer.sampleRate, 48000);
  assert.ok(loop ? buffer.length >= 11*48000 && buffer.length <= 15*48000 : buffer.length <= 72000);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  assert.notDeepEqual(left.slice(0, 4096), right.slice(0, 4096));
  const hash = createHash('sha256');
  for (const samples of [left, right]) {
    assert.equal(samples.length, buffer.length);
    if (loop) assert.ok(Math.abs(samples[0]-samples.at(-1)) < .002, 'discontinuity at loop seam');
    let peak = 0;
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
    // Leave room for the score and all five signal lanes to peak together.
    assert.ok(peak > .015 && peak < (loop ? .25 : .125));
    hash.update(samples);
  }
  return hash.digest('hex');
}

test('Worldlines has ten reproducible 6/8 chamber tracks and thirteen distinct cues', () =>
  withDevice(async (audio,device) => {
    async function record(player) {
      assert.equal(await player.enable(),true);
      const hashes=[], phrases=new Set();
      let longest=0, bank=0;
      for(let stage=0;stage<10;stage++) {
        player.play(stage);
        assert.equal(device.active.size,1);
        const source=device.newest();
        hashes.push(fingerprint(source,true));
        longest=Math.max(longest,source.buffer.length);
        // Eight measures of six eighth notes.
        assert.equal(source.buffer.length%(8*6),0);
        const left=source.buffer.getChannelData(0);
        for(const half of [left.subarray(0,left.length/2),left.subarray(left.length/2)])
          phrases.add(createHash('sha256').update(half).digest('hex'));
      }
      assert.equal(phrases.size,20);
      for(const id of cues) {
        player.cue(id);
        hashes.push(fingerprint(device.newest(),false));
        bank+=device.newest().buffer.length;
        assert.ok(device.active.size<=6);
      }
      assert.equal(new Set(hashes).size,23);
      // At rest, the cache retains one loop and one buffer per cue.
      assert.ok(2*Float32Array.BYTES_PER_ELEMENT*(longest+bank)<=9_000_000);
      player.disable();
      assert.equal(device.active.size,0);
      assert.equal(device.connected.size,0);
      return hashes;
    }
    const first=await record(audio);
    assert.deepEqual(await record(createAudio()),first);
  }));

test('Worldlines coalesces commands, preserves simultaneous cues and drops all voices on pause', () =>
  withDevice(async (audio,device) => {
    audio.play(0);
    audio.cue('won');
    assert.equal(device.allocations,0);
    assert.equal(await audio.enable(),true);
    for(const stage of [-1,10,NaN,.5,'0',null])audio.play(stage);
    audio.cue('start');
    assert.equal(device.starts,0);
    audio.play(4);
    const loop=device.newest();
    audio.play(4);
    for(const id of ['constructor','__proto__','invalid',['march'],null])audio.cue(id);
    assert.equal(device.starts,1);
    for(const lane of lanes) {
      let current;
      for(const id of lane) {
        const prior=current;
        audio.cue(id);
        current=device.newest();
        if(prior) {
          assert.ok(!device.active.has(prior));
          prior.finish(); // A late completion cannot clear its replacement.
        }
        const starts=device.starts;
        for(let i=0;i<1000;i++)audio.cue(id);
        assert.equal(device.starts,starts);
      }
    }
    assert.equal(device.active.size,6);
    assert.equal(device.connected.size,6);
    assert.ok(device.active.has(loop));
    const retreat=device.newest();
    retreat.finish();
    assert.equal(device.active.size,5);
    assert.equal(device.connected.size,5);
    audio.cue('retreat');
    assert.equal(device.active.size,6);
    assert.equal(device.allocations,lanes.flat().length+1);
    audio.stop();
    audio.cue('select');
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
    assert.equal(audio.enabled,true);
    audio.play(4);
    assert.equal(device.newest().buffer,loop.buffer);
    audio.cue('retreat');
    audio.play(2);
    assert.equal(device.active.size,1);
    assert.notEqual(device.newest().buffer,loop.buffer);
    audio.cue('won');
    assert.equal(device.active.size,1);
    assert.equal(device.newest().loop,false);
    audio.stop();
    audio.cue('lost');
    assert.equal(device.active.size,1);
    audio.disable();
    audio.cue('won');
    audio.play(4);
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
    assert.equal(audio.enabled,false);
  }));

test('Worldlines coalesces permission prompts and rejects late enable after stop or mute', () =>
  withDevice(async (audio, device) => {
    const requests = [];
    device.resume = () => new Promise((resolve, reject) => requests.push({resolve, reject}));
    const first = audio.enable(), second = audio.enable();
    assert.equal(requests.length, 1);
    audio.stop();
    requests[0].resolve();
    assert.deepEqual(await Promise.all([first, second]), [false, false]);
    assert.equal(audio.enabled, false);
    const stale = audio.enable();
    audio.disable();
    const current = audio.enable();
    requests[2].resolve();
    assert.equal(await current, true);
    requests[1].reject(Error('obsolete request'));
    assert.equal(await stale, false);
    assert.equal(audio.enabled, true);
    assert.equal(device.starts, 0);
    device.state = 'suspended';
    device.resume = async () => {};
    assert.equal(await audio.enable(), false);
    device.resume = async () => { throw Error('permission denied'); };
    assert.equal(await audio.enable(), false);
  }));

test('Worldlines unwinds missing devices, allocation failure and a partially started source', () =>
  withDevice(async (audio, device) => {
    const Context = globalThis.AudioContext;
    globalThis.AudioContext = undefined;
    assert.equal(await audio.enable(), false);
    globalThis.AudioContext = Context;
    assert.equal(await audio.enable(), true);
    const allocate = device.createBuffer;
    device.createBuffer = () => { throw Error('memory limit'); };
    audio.play(6);
    assert.equal(audio.enabled, false);
    assert.equal(device.active.size, 0);
    device.createBuffer = allocate;
    assert.equal(await audio.enable(), true);
    audio.play(6);
    assert.equal(device.active.size, 1);
    device.createBufferSource = () => {
      const source = Device.prototype.createBufferSource.call(device);
      source.start = () => { throw Error('output disappeared'); };
      return source;
    };
    audio.cue('recruit');
    assert.equal(audio.enabled, false);
    assert.equal(device.active.size, 0);
    assert.equal(device.connected.size, 0);
    device.state = 'closed';
    globalThis.AudioContext = Device;
    assert.equal(await audio.enable(), true);
    audio.play(6);
    assert.equal(audio.enabled, true);
    audio.disable();
  }));
