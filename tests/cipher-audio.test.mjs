// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAudio} from '../future-detective/src/audio.js';

const lanes = [
  ['start','travel'], ['select','reject'], ['clue','rumor'], ['verify','mark'], ['pin','undo'],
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

function inspect(source, loop) {
  assert.equal(source.loop, loop);
  const buffer = source.buffer;
  assert.equal(buffer.numberOfChannels, 2);
  assert.equal(buffer.sampleRate, 48000);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  assert.notDeepEqual(left.subarray(0,4096), right.subarray(0,4096));
  const digest = createHash('sha256');
  for (const channel of [left,right]) {
    assert.equal(channel.length, buffer.length);
    let peak = 0, power = 0;
    for (const v of channel) {
      peak = Math.max(peak,Math.abs(v));
      power += v*v;
    }
    assert.ok(peak < .125 && power/channel.length > .008**2, 'headroom with six voices and audible signal');
    if (loop) {
      for (let i=0;i<channel.length;i+=channel.length/4)
        assert.ok(Math.abs(channel[i]-channel.at(i-1)) < .002, 'step at a two-bar boundary');
    } else {
      assert.ok(buffer.length < 1.5*48000);
      assert.ok(Math.abs(channel[0]) < .001 && Math.abs(channel.at(-1)) < .001);
    }
    digest.update(channel);
  }
  return digest.digest('hex');
}

test('Cipher Atlas renders ten distinct scores, forty phrases and twelve original cues', () =>
  withDevice(async (audio,device) => {
    assert.equal(await audio.enable(),true);
    const tempos = [68,72,64,80,70,74,66,78,84,76];
    const mixes = new Set(), phrases = new Set();
    let longest = 0, bank = 0;
    for (const [stage,bpm] of tempos.entries()) {
      audio.play(stage);
      assert.equal(device.active.size,1);
      const source = device.newest();
      mixes.add(inspect(source,true));
      const wave = source.buffer.getChannelData(0);
      assert.equal(wave.length,32*Math.round(60*48000/bpm));
      longest = Math.max(longest,wave.length);
      // Equal-length excerpts distinguish the musical content independently
      // of each loop's length and the number of frames used per render.
      for (let i=0;i<wave.length;i+=wave.length/4)
        phrases.add(createHash('sha256').update(wave.subarray(i,i+4*48000)).digest('hex'));
    }
    assert.equal(phrases.size,40);
    for (const id of cues) {
      audio.cue(id);
      mixes.add(inspect(device.newest(),false));
      bank += device.newest().buffer.length;
      assert.ok(device.active.size<=6);
    }
    assert.equal(mixes.size,22);
    // One cached track and one stereo buffer per cue.
    assert.ok(2*Float32Array.BYTES_PER_ELEMENT*(longest+bank)<=14_200_000);
    audio.disable();
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
  }));

test('Cipher Atlas reproduces the opening, finale and all cues with a fresh player', () =>
  withDevice(async (audio,device) => {
    async function record(player) {
      assert.equal(await player.enable(),true);
      const hashes = [];
      for (const stage of [0,9]) {
        player.play(stage);
        hashes.push(inspect(device.newest(),true));
      }
      for (const id of cues) {
        player.cue(id);
        hashes.push(inspect(device.newest(),false));
      }
      player.disable();
      return hashes;
    }
    assert.deepEqual(await record(audio),await record(createAudio()));
  }));

test('Cipher Atlas coalesces commands, preserves simultaneous cues and drops all voices on pause', () =>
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
    for(const id of ['constructor','__proto__','invalid',['rumor'],null])audio.cue(id);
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
    const undo=device.newest();
    undo.finish();
    assert.equal(device.active.size,5);
    assert.equal(device.connected.size,5);
    audio.cue('undo');
    assert.equal(device.active.size,6);
    assert.equal(device.allocations,lanes.flat().length+1);
    audio.stop();
    audio.cue('select');
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
    assert.equal(audio.enabled,true);
    audio.play(4);
    assert.equal(device.newest().buffer,loop.buffer);
    audio.cue('undo');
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

test('Cipher Atlas coalesces permission prompts and rejects late enable after stop or mute', () =>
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

test('Cipher Atlas unwinds missing devices, allocation failure and a partially started source', () =>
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
    audio.cue('clue');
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
