// SPDX-License-Identifier: Apache-2.0
import {createChipAudio, makeChipWave, PAULA_CLOCK, CHIP_AUDIO_RATE}
  from '../vendor/vanillajs/modules/chip-audio/index.js';

const cues={
  jump:[247,392], dash:[156,104], bell:[622,622], cast:[196,330,523],
  hit:[135,72,48], ring:[220,147,92], interrupt:[523,185,63], clash:[659,220],
  reflect:[370,554,740], counter:[587,466,698], burst:[98,196,294,392], block:[156,92],
  nova:[87,174,349,698], round:[294,440,587], won:[392,494,587,659,784],
  lost:[370,311,247,185], draw:[311,370,311], select:[440,554],
};
const songs=[
  [0,7,10,12, 15,14,10,7, 5,10,12,15, 19,17,12,10],
  [7,3,10,7, 12,15,14,12, 10,7,5,2, 3,5,7,12],
  [0,12,10,7, 3,5,8,7, 14,10,7,3, 5,7,12,14],
];
const samples={
  triangle:makeChipWave({wave:'triangle'}), square:makeChipWave({wave:'square',duty:86}),
  saw:makeChipWave({wave:'saw'}),noise:makeChipWave({wave:'noise',frames:512,seed:8721}),
};

export function track(key) {
  const events=[];
  function note(channel,start,duration,hz,volume,wave='triangle') {
    const period=Math.max(124,Math.round(PAULA_CLOCK.pal/(hz*32)));
    events.push({id:events.length+1,channel,start,duration,gate:Math.floor(duration*.55),period,
      volume,sample:samples[wave],loop:true,attack:0,decay:2,sustain:wave==='noise'?1:9,
      release:duration<4800?1:2});
  }
  if(Number.isInteger(key) && songs[key]) {
    // Four interleaved bars. The syncopated bass answers the right-hand part.
    const beat=[5760,5410,5160][key], tune=songs[key], root=[220,196,247][key];
    const pitch=n=>root*2**(n/12);
    for(let i=0;i<16;i++) {
      const time=i*beat*4,base=[0,-2,-4,-5][Math.floor(i/4)];
      note(0,time,beat*3,pitch(base-12),24);
      note(1,time+(i%3===1?beat:0),beat*3,pitch(tune[i]),11,'square');
      if(i%2===1)note(0,time+beat*3,beat,pitch(base),14,'saw');
      note(3,time+beat*2,beat,pitch(tune[(i+1)%16]+3),12);
      note(2,time,beat*2,i%2?384:72,i%2?11:24,i%2?'noise':'triangle');
      note(2,time+beat*2,beat,714,6,'noise');
    }
    return createChipAudio({frames:beat*64,events});
  }
  if(!Object.hasOwn(cues,key))throw new RangeError('unknown cue');
  const notes=cues[key],beat=notes.length>=4?4800:2100;
  const impact=['hit','ring','interrupt','clash','block','burst','nova'].includes(key);
  notes.forEach((hz,i)=>{
    note(0,i*beat,beat,hz,39,impact?'saw':'triangle');
    note(1,i*beat,beat,hz*1.005,31);
  });
  if(impact)note(2,0,beat*2,594,32,'noise');
  return createChipAudio({frames:notes.length*beat,events});
}

export class Sound {
  enabled=false;
  voices=new Set();
  bank=new Map();
  loop=null;
  async toggle() {
    if(this.enabled) {
      this.enabled=false;
      this.stop();
      return;
    }
    this.ctx??=new AudioContext();
    await this.ctx.resume();
    this.enabled=this.ctx.state==='running';
    if(this.enabled)this.play('select');
  }
  stop() {
    this.loop?.stop();this.loop=null;
    for(const source of this.voices)source.stop();
    this.voices.clear();
  }
  play(key) {
    if(!this.enabled)return;
    const music=Number.isInteger(key);
    if(!music&&this.voices.size>=6)return;
    if(!this.bank.has(key)) {
      const score=track(key), data=score.renderAll();
      const buffer=this.ctx.createBuffer(2,score.frames,CHIP_AUDIO_RATE);
      for(let ch=0;ch<2;ch++) {
        const output=buffer.getChannelData(ch);
        for(let i=0;i<output.length;i++) output[i]=data[i*2+ch]/(music?65536:49152);
      }
      this.bank.set(key,buffer);
    }
    const source=this.ctx.createBufferSource();
    source.buffer=this.bank.get(key);
    source.loop=music;
    source.connect(this.ctx.destination);
    if(music) {
      this.loop?.stop();
      this.loop=source;
    } else {
      source.onended=()=>this.voices.delete(source);
      this.voices.add(source);
    }
    source.start();
  }
}
