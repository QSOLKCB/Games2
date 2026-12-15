// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAudio} from '../kart-racer/src/audio.js';

const lanes = [
  ['start','count','go','lap'], ['pickup','shield'], ['boost','breeze'], ['drift'], ['bump','hit'],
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
      playbackRate:{value:1},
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
    assert.ok(peak < .125 && power/channel.length > .008**2, 'headroom with seven voices and audible signal');
    if (loop) {
      for (let i=0;i<channel.length;i+=channel.length/2)
        assert.ok(Math.abs(channel[i]-channel.at(i-1)) < .002, 'step at a four-bar boundary');
    } else {
      assert.ok(buffer.length < 1.5*48000);
      assert.ok(Math.abs(channel[0]) < .001 && Math.abs(channel.at(-1)) < .001);
    }
    digest.update(channel);
  }
  return digest.digest('hex');
}

test('Circuit Critters renders ten distinct tracks, twenty phrases, a motor and thirteen cues', () =>
  withDevice(async (audio,device) => {
    assert.equal(await audio.enable(),true);
    const tempos = [136,144,152,128,158,140,148,162,154,168];
    const mixes = new Set(), phrases = new Set();
    let longest = 0, bank = 0;
    for (const [stage,bpm] of tempos.entries()) {
      audio.play(stage);
      assert.equal(device.active.size,1);
      const source = device.newest();
      mixes.add(inspect(source,true));
      const wave = source.buffer.getChannelData(0);
      assert.equal(wave.length,128*Math.round(15*48000/bpm));
      longest = Math.max(longest,wave.length);
      // Equal-length excerpts distinguish the musical content independently
      // of each loop's length and the number of frames used per render.
      for (let i=0;i<wave.length;i+=wave.length/2)
        phrases.add(createHash('sha256').update(wave.subarray(i,i+4*48000)).digest('hex'));
    }
    assert.equal(phrases.size,20);
    audio.drive(0);
    mixes.add(inspect(device.newest(),true));
    assert.equal(device.newest().buffer.length,12000);
    bank+=device.newest().buffer.length;
    for (const id of cues) {
      audio.cue(id);
      mixes.add(inspect(device.newest(),false));
      bank += device.newest().buffer.length;
      assert.ok(device.active.size<=7);
    }
    assert.equal(mixes.size,24);
    // One track, one motor and one stereo buffer per cue.
    assert.ok(2*Float32Array.BYTES_PER_ELEMENT*(longest+bank)<=8_500_000);
    audio.disable();
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
  }));

test('Circuit Critters reproduces the opening, finale and all cues with a fresh player', () =>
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

test('Circuit Critters coalesces commands, preserves simultaneous cues and drops all voices on pause', () =>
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
    for(const id of ['constructor','__proto__','invalid',['boost'],null])audio.cue(id);
    assert.equal(device.starts,1);
    audio.drive(.5);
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
    assert.equal(device.active.size,7);
    assert.equal(device.connected.size,7);
    assert.ok(device.active.has(loop));
    const hit=device.newest();
    hit.finish();
    assert.equal(device.active.size,6);
    assert.equal(device.connected.size,6);
    audio.cue('hit');
    assert.equal(device.active.size,7);
    assert.equal(device.allocations,lanes.flat().length+2);
    audio.stop();
    audio.cue('boost');
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
    assert.equal(audio.enabled,true);
    audio.play(4);
    assert.equal(device.newest().buffer,loop.buffer);
    audio.cue('hit');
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

test('Circuit Critters pitches one motor without accumulating sources across racing frames', () =>
  withDevice(async (audio,device) => {
    audio.drive(1);
    assert.equal(device.starts,0);
    assert.equal(await audio.enable(),true);
    audio.drive(1);
    assert.equal(device.starts,0);
    audio.play(0);
    for(const invalid of [NaN,Infinity,-Infinity,'1',null,Symbol()])audio.drive(invalid);
    assert.equal(device.starts,1);
    audio.drive(-1);
    const motor=device.newest();
    assert.equal(motor.playbackRate.value,.75);
    for(let tick=0;tick<7200;tick++) {
      const speed=(tick%120)/120, drift=tick%2===0;
      audio.drive(speed,drift);
      assert.equal(motor.playbackRate.value,.75+1.25*speed+(drift ? .18 : 0));
    }
    audio.drive(3,true);
    assert.equal(motor.playbackRate.value,2.18);
    assert.equal(device.newest(),motor);
    assert.equal(device.allocations,2);
    assert.equal(device.starts,2);
    audio.cue('won');
    assert.equal(device.active.size,1);
    assert.ok(!device.connected.has(motor));
    audio.drive(1);
    assert.equal(device.active.size,1);
    audio.play(0);
    audio.drive(0);
    assert.equal(device.newest().buffer,motor.buffer);
    audio.disable();
    assert.equal(device.active.size,0);
    assert.equal(device.connected.size,0);
  }));

test('Circuit Critters coalesces permission prompts and rejects late enable after stop or mute', () =>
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

test('Circuit Critters unwinds missing devices, allocation failure and a partially started source', () =>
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
    audio.cue('shield');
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
