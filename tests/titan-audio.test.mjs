// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAudio} from '../mech-sim/src/audio.js';

const lanes=[['go','clear'],['link','salvage'],['hit'],['stomp'],['pulse','ward'],['vent','overheat']];
const cues=[...lanes.flat(),'won','lost'];

// Web Audio boundary only. Every score and cue is synthesized by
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
  currentTime=0;
  parameter(){
    return {
      value:0,calls:0,
      setTargetAtTime(value,time,constant){
        this.value=value;
        this.time=time;
        this.constant=constant;
        this.calls++;
      },
    };
  }
  createGain(){return {...this.node(),gain:this.parameter()};}
  createBufferSource(){
    const device=this;
    return {
      ...this.node(),playbackRate:this.parameter(),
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

function inspect(source,loop){
  assert.equal(source.loop,loop);
  const {buffer}=source;
  assert.equal(buffer.numberOfChannels,2);
  assert.equal(buffer.sampleRate,48000);
  assert.notDeepEqual(buffer.getChannelData(0).subarray(0,4096),
    buffer.getChannelData(1).subarray(0,4096));
  const digest=createHash('sha256');
  for(let i=0;i<2;i++){
    const data=buffer.getChannelData(i);
    assert.equal(data.length,buffer.length);
    let peak=0,power=0;
    for(const value of data){
      peak=Math.max(peak,Math.abs(value));
      power+=value*value;
    }
    assert.ok(peak<.125&&power/data.length>.004**2,'finite audible signal with mix headroom');
    if(loop)assert.ok(Math.abs(data[0]-data.at(-1))<.002);
    if(!loop){
      assert.ok(buffer.length<2*48000);
      assert.ok(Math.abs(data[0])<.001&&Math.abs(data.at(-1))<.001);
    }
    digest.update(data);
  }
  return digest.digest('hex');
}

test('Titan Relay ignores late permission completions after pause or mute',()=>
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

test('Titan Relay renders ten different scores, twenty four-bar sections, a hydraulic motor loop and twelve cues',()=>
  withDevice(async(audio,device)=>{
    assert.equal(await audio.enable(),true);
    const mixes=new Set(),sections=new Set();
    let longest=0,bank=0;
    const tempos=[128,135,130,144,132,148,138,152,156,160];
    for(const [stage,bpm] of tempos.entries()){
      audio.play(stage);
      assert.equal(audio.enabled,true);
      assert.equal(device.active.size,1);
      const source=device.newest();
      mixes.add(inspect(source,true));
      const wave=source.buffer.getChannelData(0);
      assert.equal(wave.length,96*Math.round(20*48000/bpm));
      longest=Math.max(longest,2*wave.byteLength);
      for(const start of [0,wave.length/2]){
        // Compare equally long passages so duration alone cannot distinguish a theme.
        sections.add(createHash('sha256').update(wave.subarray(start,start+4*48000)).digest('hex'));
      }
    }
    assert.equal(sections.size,20);
    audio.drive(.5);
    mixes.add(inspect(device.newest(),true));
    bank+=8*device.newest().buffer.length;
    for(const cue of cues){
      audio.cue(cue);
      const source=device.newest();
      mixes.add(inspect(source,false));
      bank+=source.buffer.length*8;
      assert.ok(device.active.size<=8);
    }
    assert.equal(mixes.size,23);
    assert.ok(longest+bank<=9_000_000,'retained Float32 PCM bytes');
    audio.disable();
    device.silent();
  }));

test('Titan Relay reproduces the opening, finale and all signals with a fresh audio player',()=>
  withDevice(async(audio,device)=>{
    async function capture(player){
      assert.equal(await player.enable(),true);
      const hashes=[];
      for(const stage of [0,9]){
        player.play(stage);
        hashes.push(inspect(device.newest(),true));
      }
      player.drive(1,true);
      hashes.push(inspect(device.newest(),true));
      for(const cue of cues){
        player.cue(cue);
        hashes.push(inspect(device.newest(),false));
      }
      player.disable();
      device.silent();
      return hashes;
    }
    assert.deepEqual(await capture(audio),await capture(createAudio()));
  }));

test('Titan Relay keeps alarms audible across relay signals and cancels all sources on pause',()=>
  withDevice(async(audio,device)=>{
    audio.play(0);
    audio.cue('won');
    audio.drive(.5,true);
    assert.equal(device.buffers,0);
    assert.ok(await audio.enable());
    for(const invalid of [NaN,Infinity,'0',null,-1,1.5,10])audio.play(invalid);
    audio.cue('hit');
    assert.equal(device.buffers,0);
    audio.play(4);
    const track=device.newest();
    audio.play(4);
    for(const invalid of [null,NaN,Symbol(),['go'],'__proto__','constructor','bogus'])
      audio.cue(invalid);
    assert.equal(device.starts,1);
    audio.drive(1,true);
    for(const lane of lanes){
      let current;
      for(const cue of lane){
        const prior=current;
        audio.cue(cue);
        current=device.newest();
        if(prior){
          assert.ok(!device.active.has(prior));
          prior.finish(); // A stale callback cannot clear the replacement.
        }
        const count=device.starts;
        for(let i=0;i<1000;i++)audio.cue(cue);
        assert.equal(device.starts,count);
      }
    }
    assert.equal(device.active.size,8);
    assert.equal(device.connected.size,9);
    const alarm=device.newest();
    audio.cue('link');
    assert.ok(device.active.has(alarm));
    assert.equal(device.active.size,8);
    alarm.finish();
    assert.equal(device.connected.size,8);
    audio.cue('overheat');
    assert.equal(device.buffers,12);
    assert.equal(device.active.size,8);
    audio.stop();
    audio.cue('overheat');
    device.silent();
    assert.equal(audio.enabled,true);
    audio.play(4);
    assert.equal(device.newest().buffer,track.buffer);
    audio.cue('go');
    audio.play(3);
    assert.equal(device.active.size,1);
    assert.notEqual(device.newest().buffer,track.buffer);
    audio.cue('won');
    assert.equal(device.active.size,1);
    assert.equal(device.newest().loop,false);
    audio.stop();
    audio.cue('lost');
    assert.equal(device.active.size,1);
    audio.disable();
    audio.cue('won');
    device.silent();
    assert.equal(audio.enabled,false);
  }));

test('Titan Relay handles unavailable devices, allocation failure and partially started cues',()=>
  withDevice(async(audio,device)=>{
    const Context=globalThis.AudioContext;
    globalThis.AudioContext=undefined;
    assert.equal(await audio.enable(),false);
    globalThis.AudioContext=Context;
    assert.ok(await audio.enable());
    const allocate=device.createBuffer;
    device.createBuffer=()=>{throw Error('allocation failed');};
    audio.play(6);
    assert.equal(audio.enabled,false);
    device.silent();
    device.createBuffer=allocate;
    assert.ok(await audio.enable());
    audio.play(6);
    device.createBufferSource=()=>{
      const source=Device.prototype.createBufferSource.call(device);
      source.start=()=>{throw Error('device disappeared');};
      return source;
    };
    audio.cue('ward');
    assert.equal(audio.enabled,false);
    device.silent();
    device.state='closed';
    globalThis.AudioContext=Device;
    assert.ok(await audio.enable());
    audio.play(6);
    assert.equal(audio.enabled,true);
    audio.disable();
  }));

test('Titan Relay modulates one continuous motor, saturates speed and ignores stale telemetry',()=>
  withDevice(async(audio,device)=>{
    assert.ok(await audio.enable());
    audio.drive(1,true);
    device.silent();
    audio.play(7);
    for(const invalid of ['0',null,NaN,Infinity,{},Symbol()])audio.drive(invalid);
    audio.drive(1,'ward');
    assert.equal(device.starts,1);
    audio.drive(-3);
    const motor=device.newest(),pitch=motor.playbackRate,level=motor.level.gain;
    const idle=pitch.value,quiet=level.value;
    assert.ok(idle>0&&quiet>0);
    for(let i=0;i<1000;i++)audio.drive(.001);
    assert.equal(pitch.calls,1);
    device.currentTime=2;
    audio.drive(1);
    const cruise=pitch.value,normal=level.value;
    assert.ok(cruise>idle&&normal>quiet);
    assert.equal(level.time,2);
    assert.equal(pitch.time,2);
    assert.ok(level.constant>0&&pitch.constant>0);
    audio.drive(50);
    assert.equal(pitch.calls,2);
    audio.drive(1,true);
    assert.ok(pitch.value>cruise&&level.value>normal&&level.value<=1);
    for(let i=0;i<3000;i++){
      device.currentTime+=1/20;
      audio.drive((i%50)/50,i%7===0);
    }
    assert.equal(device.starts,2);
    assert.equal(device.buffers,2);
    assert.equal(device.active.size,2);
    assert.equal(device.connected.size,3);
    audio.stop();
    audio.drive(.4);
    device.silent();
    audio.play(7);
    audio.drive(1);
    assert.equal(device.newest().buffer,motor.buffer);
    audio.cue('lost');
    audio.drive(1);
    assert.equal(device.active.size,1);
    assert.equal(device.connected.size,1);
    audio.disable();
    device.silent();
  }));

test('Titan Relay stays playable when a hydraulic motor parameter fails',()=>
  withDevice(async(audio,device)=>{
    assert.ok(await audio.enable());
    audio.play(2);
    audio.drive(.4);
    device.newest().level.gain.setTargetAtTime=()=>{throw Error('gain unavailable');};
    audio.drive(1,true);
    assert.equal(audio.enabled,false);
    device.silent();
    assert.ok(await audio.enable());
    audio.play(2);
    audio.drive(1,true);
    audio.stop();
    device.silent();
  }));

test('Titan Relay keeps the gait and power sounds independent of the rescue signal',()=>
  withDevice(async(audio,device)=>{
    assert.ok(await audio.enable());
    audio.play(0);
    audio.cue('stomp');
    const foot=device.newest();
    audio.cue('pulse');
    const pulse=device.newest();
    audio.cue('link');
    const radio=device.newest();
    assert.ok(device.active.has(foot)&&device.active.has(pulse));
    foot.finish();
    audio.cue('stomp');
    const next=device.newest();
    assert.notEqual(next,foot);
    assert.equal(next.buffer,foot.buffer);
    audio.cue('ward');
    assert.ok(!device.active.has(pulse));
    assert.ok(device.active.has(next)&&device.active.has(radio));
    audio.cue('salvage');
    assert.ok(!device.active.has(radio));
    assert.equal(device.active.size,4);
    audio.stop();
    device.silent();
  }));
