// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAudio} from '../need4speed2/src/audio.js';

const lanes=[['go','split','lap'],['draft','pass'],['shift'],['hit']];
const cues=[...lanes.flat(),'won','lost','best'];

// Web Audio boundary only. Every score, motor and cue is synthesized by
// the actual cartridge with the pinned engine modules.
class Device {
  active=new Set();
  connected=new Set();
  state='running';
  buffers=0;
  starts=0;
  resume(){}
  createBuffer(numberOfChannels,length,sampleRate){
    this.buffers++;
    const channels=Array.from({length:numberOfChannels},()=>new Float32Array(length));
    return {numberOfChannels,length,sampleRate,getChannelData:i=>channels[i]};
  }
  node(){
    const device=this;
    return {
      connect(){device.connected.add(this);},
      disconnect(){device.connected.delete(this);},
    };
  }
  createGain(){return {...this.node(),gain:{value:1}};}
  createBufferSource(){
    const device=this;
    return {
      ...this.node(),playbackRate:{value:1},
      start(){device.starts++;device.active.add(this);},
      stop(){device.active.delete(this);},
      finish(){this.stop();this.onended();},
    };
  }
  newest(){return [...this.active].at(-1);}
  silent(){
    assert.equal(this.active.size,0);
    assert.equal(this.connected.size,0);
  }
}
async function withDevice(run){
  const prior=Object.getOwnPropertyDescriptor(globalThis,'AudioContext');
  const device=new Device();
  try {
    globalThis.AudioContext=class{constructor(){return device;}};
    await run(createAudio(),device);
  } finally {
    if(prior)Object.defineProperty(globalThis,'AudioContext',prior);
    else delete globalThis.AudioContext;
  }
}

function inspect(source,loop,channels=2){
  assert.equal(source.loop,loop);
  const {buffer}=source;
  assert.equal(buffer.numberOfChannels,channels);
  assert.equal(buffer.sampleRate,48000);
  if(channels===2)assert.notDeepEqual(buffer.getChannelData(0).subarray(0,4096),
    buffer.getChannelData(1).subarray(0,4096));
  const digest=createHash('sha256');
  for(let i=0;i<channels;i++){
    const data=buffer.getChannelData(i);
    assert.equal(data.length,buffer.length);
    let peak=0,power=0;
    for(const value of data){
      peak=Math.max(peak,Math.abs(value));
      power+=value*value;
    }
    assert.ok(peak<.125&&power/data.length>.004**2,'finite audible signal with mix headroom');
    if(loop&&channels===2)assert.ok(Math.abs(data[0]-data.at(-1))<.002);
    if(!loop){
      assert.ok(buffer.length<2*48000);
      assert.ok(Math.abs(data[0])<.001&&Math.abs(data.at(-1))<.001);
    }
    digest.update(data);
  }
  return digest.digest('hex');
}

test('Apex Vista renders ten distinct two-section tracks, ten cues, four motors and tyre noise',()=>
  withDevice(async(audio,device)=>{
    assert.equal(await audio.enable(),true);
    const mixes=new Set(),sections=new Set();
    let longest=0,bank=0;
    const tempos=[124,128,138,132,126,144,134,148,130,152];
    for(const [stage,bpm] of tempos.entries()){
      audio.play(stage);
      assert.equal(audio.enabled,true);
      assert.equal(device.active.size,1);
      const source=device.newest();
      mixes.add(inspect(source,true));
      const pcm=source.buffer.getChannelData(0);
      assert.equal(pcm.length,128*Math.round(15*48000/bpm));
      longest=Math.max(longest,pcm.byteLength*2);
      for(const start of [0,pcm.length/2])
        sections.add(createHash('sha256').update(pcm.subarray(start,start+4*48000)).digest('hex'));
    }
    assert.equal(sections.size,20);
    audio.drive(.8,true,.7,0);
    const [,first,tyres]=device.active;
    for(const source of [first,tyres]){
      assert.equal(source.buffer.length,12000);
      mixes.add(inspect(source,true,1));
      bank+=source.buffer.length*4;
    }
    for(let car=1;car<4;car++){
      audio.drive(.8,false,.7,car);
      assert.equal(device.active.size,3);
      assert.equal(device.connected.size,5);
      assert.ok(device.active.has(tyres));
      const source=device.newest();
      assert.equal(source.buffer.length,12000);
      mixes.add(inspect(source,true,1));
      bank+=source.buffer.length*4;
    }
    for(const cue of cues){
      audio.cue(cue);
      const source=device.newest();
      mixes.add(inspect(source,false));
      bank+=source.buffer.length*8;
      assert.ok(device.active.size<=7);
    }
    assert.equal(mixes.size,25);
    assert.ok(longest+bank<=9_000_000,'retained Float32 PCM bytes');
    audio.disable();
    device.silent();
  }));

test('Apex Vista reproduces the opening and finale, each motor, tyre layer and each cue',()=>
  withDevice(async(audio,device)=>{
    async function capture(player){
      assert.equal(await player.enable(),true);
      const hashes=[];
      for(const stage of [0,9]){
        player.play(stage);
        hashes.push(inspect(device.newest(),true));
      }
      player.drive(.6,true,.7,0);
      const [,first,tyres]=device.active;
      hashes.push(inspect(first,true,1),inspect(tyres,true,1));
      for(let car=1;car<4;car++){
        player.drive(.8,false,.9,car);
        hashes.push(inspect(device.newest(),true,1));
      }
      for(const id of cues){
        player.cue(id);
        hashes.push(inspect(device.newest(),false));
      }
      player.disable();
      device.silent();
      return hashes;
    }
    assert.deepEqual(await capture(audio),await capture(createAudio()));
  }));

test('Apex Vista keeps one motor and one tyre layer with distinct RPM, electric and skid response',()=>
  withDevice(async(audio,device)=>{
    audio.drive(1);
    assert.equal(device.buffers,0);
    await audio.enable();
    audio.drive(1);
    assert.equal(device.buffers,0);
    audio.play(1);
    for(const invalid of [NaN,Infinity,-Infinity,'1',null,Symbol()]){
      audio.drive(invalid);
      audio.drive(.5,true,invalid);
      audio.drive(.5,true,.5,invalid);
    }
    for(const invalid of [-1,4,.5])audio.drive(.5,true,.5,invalid);
    assert.equal(device.starts,1);
    audio.drive(0,false,0,0);
    const [,motor,tyres]=device.active;
    const idle=motor.playbackRate.value;
    assert.equal(tyres.level.gain.value,0);
    audio.drive(.8,false,.9,0);
    const high=motor.playbackRate.value,dry=tyres.level.gain.value;
    audio.drive(.8,true,.4,0);
    assert.ok(high>motor.playbackRate.value&&motor.playbackRate.value>idle);
    assert.ok(tyres.level.gain.value>dry*8);
    for(let tick=0;tick<7200;tick++){
      audio.drive(tick%130/120,tick%2===1,tick%200/160,0);
      for(const layer of [motor,tyres]){
        assert.ok(layer.playbackRate.value>0&&layer.playbackRate.value<=3.2);
        assert.ok(layer.level.gain.value>=0&&layer.level.gain.value<=1);
      }
    }
    assert.equal(device.buffers,3);
    assert.equal(device.starts,3);
    audio.drive(.6,false,1,3);
    const electric=device.newest(),pitch=electric.playbackRate.value;
    audio.drive(.6,false,.1,3);
    assert.equal(electric.playbackRate.value,pitch);
    audio.drive(.9,false,.1,3);
    assert.ok(electric.playbackRate.value>pitch);
    assert.ok(!device.connected.has(motor)&&!device.connected.has(motor.level));
    audio.stop();
    device.silent();
    audio.play(1);
    audio.drive(0,false,0,0);
    const [,second,skid]=device.active;
    assert.equal(second.buffer,motor.buffer);
    assert.equal(skid.buffer,tyres.buffer);
    assert.equal(device.buffers,4);
    audio.disable();
    device.silent();
  }));

test('Apex Vista bounds simultaneous cues and cancels every source on pause, finish or mute',()=>
  withDevice(async(audio,device)=>{
    audio.play(0);
    audio.cue('won');
    assert.equal(device.buffers,0);
    await audio.enable();
    for(const stage of [-1,10,.9,NaN,'0',null])audio.play(stage);
    audio.cue('shift');
    assert.equal(device.starts,0);
    audio.play(4);
    const track=device.newest();
    audio.play(4);
    for(const id of ['constructor','__proto__','invalid',['go'],null])audio.cue(id);
    assert.equal(device.starts,1);
    audio.drive(.75);
    for(const lane of lanes){
      let current;
      for(const id of lane){
        const previous=current;
        audio.cue(id);
        current=device.newest();
        if(previous){
          assert.ok(!device.active.has(previous));
          previous.finish(); // Late completion cannot clear its replacement.
        }
        const starts=device.starts;
        for(let i=0;i<1000;i++)audio.cue(id);
        assert.equal(device.starts,starts);
      }
    }
    assert.equal(device.active.size,7);
    assert.equal(device.connected.size,9);
    assert.ok(device.active.has(track));
    device.newest().finish();
    assert.equal(device.active.size,6);
    audio.cue('hit');
    assert.equal(device.active.size,7);
    audio.stop();
    audio.drive(.7);
    audio.cue('pass');
    device.silent();
    assert.equal(audio.enabled,true);
    audio.play(4);
    assert.equal(device.newest().buffer,track.buffer);
    audio.drive(1);
    audio.play(6);
    assert.equal(device.active.size,1);
    assert.notEqual(device.newest().buffer,track.buffer);
    for(const cue of ['won','lost','best']){
      audio.cue(cue);
      audio.drive(.3);
      assert.equal(device.active.size,1);
      assert.equal(device.connected.size,1);
      assert.equal(device.newest().loop,false);
    }
    audio.disable();
    audio.cue('won');
    audio.play(4);
    device.silent();
    assert.equal(audio.enabled,false);
  }));

test('Apex Vista ignores late permission completions after pause or mute',()=>
  withDevice(async(audio,device)=>{
    const requests=[];
    device.resume=()=>new Promise((resolve,reject)=>requests.push({resolve,reject}));
    const first=audio.enable(),second=audio.enable();
    assert.equal(requests.length,1);
    audio.stop();
    requests[0].resolve();
    assert.deepEqual(await Promise.all([first,second]),[false,false]);
    const stale=audio.enable();
    audio.disable();
    const current=audio.enable();
    requests[2].resolve();
    assert.equal(await current,true);
    requests[1].reject(Error('obsolete request'));
    assert.equal(await stale,false);
    assert.equal(audio.enabled,true);
    assert.equal(device.starts,0);
    device.state='suspended';
    device.resume=async()=>{};
    assert.equal(await audio.enable(),false);
    device.resume=async()=>{throw Error('denied');};
    assert.equal(await audio.enable(),false);
  }));

test('Apex Vista unwinds unavailable devices, exhausted buffers and a partially started cockpit',()=>
  withDevice(async(audio,device)=>{
    const Context=globalThis.AudioContext;
    globalThis.AudioContext=undefined;
    assert.equal(await audio.enable(),false);
    globalThis.AudioContext=Context;
    assert.equal(await audio.enable(),true);
    const allocate=device.createBuffer;
    device.createBuffer=()=>{throw Error('out of memory');};
    audio.play(6);
    assert.equal(audio.enabled,false);
    device.silent();
    device.createBuffer=allocate;
    assert.equal(await audio.enable(),true);
    audio.play(6);
    device.createBufferSource=()=>{
      const source=Device.prototype.createBufferSource.call(device);
      if(device.active.size===2)source.start=()=>{throw Error('output disappeared');};
      return source;
    };
    audio.drive(.4);
    assert.equal(audio.enabled,false);
    device.silent();
    device.state='closed';
    globalThis.AudioContext=Device;
    assert.equal(await audio.enable(),true);
    audio.play(6);
    assert.equal(audio.enabled,true);
    audio.disable();
  }));
