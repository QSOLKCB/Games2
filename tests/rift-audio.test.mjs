// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createAudio} from '../boomer/src/audio.js';

const lanes=[['shard','briar','winter'],['swap','blocked'],['dash'],['hit','kill','break'],
  ['hurt','lava'],['secret','heal','well','key'],['start','warning','titan']];
const cues=[...lanes.flat(),'win','lose'];
assert.equal(new Set(cues).size,20);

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
  createBufferSource(){
    const device=this;
    return {
      ...this.node(),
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

test('Rift Blast ignores late permission completions after pause or mute',()=>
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

test('Rift Blast renders four chip metal phrases in each of ten keeps and twenty distinct signals',()=>
  withDevice(async(audio,device)=>{
    assert.equal(await audio.enable(),true);
    const mixes=new Set(),sections=new Set();
    let longest=0,bank=0;
    const tempos=[148,154,160,142,168,152,164,172,158,176];
    for(const [stage,bpm] of tempos.entries()){
      audio.play(stage);
      assert.equal(audio.enabled,true);
      assert.equal(device.active.size,1);
      const source=device.newest();
      mixes.add(inspect(source,true));
      const wave=source.buffer.getChannelData(0);
      assert.equal(wave.length,128*Math.round(15*48000/bpm));
      longest=Math.max(longest,2*wave.byteLength);
      for(const start of [0,wave.length/4,wave.length/2,3*wave.length/4]){
        // Compare equally long passages so duration alone cannot distinguish a theme.
        sections.add(createHash('sha256').update(wave.subarray(start,start+2*48000)).digest('hex'));
      }
    }
    assert.equal(sections.size,40);

    for(const cue of cues){
      audio.cue(cue);
      const source=device.newest();
      mixes.add(inspect(source,false));
      bank+=source.buffer.length*8;
      assert.ok(device.active.size<=8);
    }
    assert.equal(mixes.size,30);
    assert.ok(longest+bank<=10_000_000,'retained Float32 PCM bytes');
    audio.disable();
    device.silent();
  }));

test('Rift Blast reproduces the opening, finale and all signals with a fresh audio player',()=>
  withDevice(async(audio,device)=>{
    async function capture(player){
      assert.equal(await player.enable(),true);
      const hashes=[];
      for(const stage of [0,9]){
        player.play(stage);
        hashes.push(inspect(device.newest(),true));
      }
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

test('Rift Blast keeps the Titan growl active over the opening cue and clock warning and cancels all sources on pause',()=>
  withDevice(async(audio,device)=>{
    audio.play(0);
    audio.cue('win');
    assert.equal(device.buffers,0);
    assert.ok(await audio.enable());
    for(const invalid of [NaN,Infinity,'0',null,-1,1.5,10])audio.play(invalid);
    audio.cue('warning');
    assert.equal(device.buffers,0);
    audio.play(4);
    const track=device.newest();
    audio.play(4);
    for(const invalid of [null,NaN,Symbol(),['start'],'__proto__','constructor','bogus'])
      audio.cue(invalid);
    assert.equal(device.starts,1);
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
    assert.equal(device.connected.size,8);
    const alarm=device.newest();
    audio.cue('start');
    assert.equal(device.newest(),alarm);
    audio.cue('warning');
    assert.ok(device.active.has(alarm));
    assert.equal(device.active.size,8);
    alarm.finish();
    assert.equal(device.connected.size,7);
    audio.cue('start');
    assert.equal(device.buffers,19);
    assert.equal(device.active.size,8);
    audio.stop();
    audio.cue('start');
    device.silent();
    assert.equal(audio.enabled,true);
    audio.play(4);
    assert.equal(device.newest().buffer,track.buffer);
    audio.cue('start');
    audio.play(3);
    assert.equal(device.active.size,1);
    assert.notEqual(device.newest().buffer,track.buffer);
    audio.cue('win');
    assert.equal(device.active.size,1);
    assert.equal(device.newest().loop,false);
    audio.stop();
    audio.cue('lose');
    assert.equal(device.active.size,1);
    audio.disable();
    audio.cue('win');
    device.silent();
    assert.equal(audio.enabled,false);
  }));

test('Rift Blast handles unavailable devices, allocation failure and partially started cues',()=>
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
    audio.cue('dash');
    assert.equal(audio.enabled,false);
    device.silent();
    device.state='closed';
    globalThis.AudioContext=Device;
    assert.ok(await audio.enable());
    audio.play(6);
    assert.equal(audio.enabled,true);
    audio.disable();
  }));


test('Rift Blast mixes spell tails with movement, a warning and rapid spell changes and stops all activity on pause',()=>
  withDevice(async(audio,device)=>{
    assert.ok(await audio.enable());
    audio.play(9);
    const music=device.newest();
    audio.cue('winter');
    const freeze=device.newest();
    audio.cue('dash');
    const dash=device.newest();
    audio.cue('warning');
    const warning=device.newest();
    const buffers=new Set();
    for(let i=0;i<300;i++){
      const old=device.newest();
      audio.cue(i%2?'blocked':'swap');
      const current=device.newest();
      buffers.add(current.buffer);
      if(i)old.finish();
      assert.equal(device.active.size,5);
      for(const voice of [freeze,dash,warning,music,current])assert.ok(device.active.has(voice));
    }
    assert.equal(buffers.size,2);
    assert.equal(device.buffers,6);
    audio.stop();
    for(const id of lanes.flat())audio.cue(id);
    device.silent();
    audio.play(9);
    assert.equal(device.newest().buffer,music.buffer);
    audio.cue('dash');
    audio.cue('lose');
    assert.equal(device.active.size,1);
    audio.disable();
    device.silent();
  }));

test('Rift Blast gives Shard a rising figure, Briar a low descending chord and Winter a falling arpeggio',()=>
  withDevice(async(audio,device)=>{
    assert.ok(await audio.enable());
    audio.play(0);
    for(const [signal,notes] of [['shard',[72,79,84]],['briar',[50,43,38]],['winter',[86,79,74,67]]]){
      audio.cue(signal);
      const {buffer}=device.newest();
      // Undo the stereo crossfeed to isolate the melody from the pitch sweep.
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
      const samples=right.map((v,i)=>.65*v-.35*left[i]);
      const size=Math.floor(samples.length/notes.length);
      // Measure each phrase segment against all the expected fundamentals.
      for(const [i,key] of notes.entries()){
        const power=notes.map(n=>{
          const omega=2*Math.PI*440*2**((n-69)/12)/buffer.sampleRate;
          let real=0,imag=0;
          for(let j=0;j<size;j++){
            const sample=samples[i*size+j];
            real+=sample*Math.cos(omega*j);
            imag+=sample*Math.sin(omega*j);
          }
          return real**2+imag**2;
        });
        assert.ok(power[i]>2*Math.max(...power.filter((_,k)=>k!==i)),signal+' '+key+' '+power);
      }
    }
    audio.disable();
    device.silent();
  }));
