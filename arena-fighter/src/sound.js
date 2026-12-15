// SPDX-License-Identifier: Apache-2.0
// Original short oscillator gestures, filtered impact noise and a clocked bass
// ostinato. Nothing reads back into the combat simulation.
const motifs = {
  bell:[330,495,660], round:[330,495,660], won:[392,494,587,784,988],
  lost:[294,220,165,110], draw:[294,294], drilled:[392,587],
  perfect:[660,988], parry:[880,1320], clash:[196,262], break:[147,73],
};
const bass=[55,0,55,82,0,65,0,49,55,0,110,0,73,0,82,98];

export class RingSound {
  enabled=false;
  voices=new Set();
  async toggle() {
    if (this.enabled) {this.enabled=false;this.quiet();return;}
    this.context ??= new AudioContext();
    const c=this.context;
    await c.resume();
    if (!this.noise) {
      this.noise=c.createBuffer(1,Math.floor(c.sampleRate*.2),c.sampleRate);
      const data=this.noise.getChannelData(0);
      let seed=35;
      for (let i=0;i<data.length;i++) {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[i]=seed/2147483648-1;
      }
    }
    this.enabled=true;
    this.cue('bell');
  }
  quiet() {
    for(const voice of this.voices) {voice.stop();voice.disconnect();}
    this.voices.clear();
  }
  voice(wave,freq,end,gain,seconds,delay=0) {
    if (!this.enabled || this.voices.size>=20) return;
    const c=this.context,t=c.currentTime+delay;
    const amp=c.createGain();
    let v;
    if (wave==='noise') {
      v=c.createBufferSource();v.buffer=this.noise;
      const filter=c.createBiquadFilter();
      filter.type='lowpass';filter.frequency.value=freq;
      v.connect(filter).connect(amp);
    } else {
      v=c.createOscillator();v.type=wave;
      v.frequency.setValueAtTime(freq,t);
      v.frequency.exponentialRampToValueAtTime(end,t+seconds);
      v.connect(amp);
    }
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.exponentialRampToValueAtTime(gain,t+.004);
    amp.gain.exponentialRampToValueAtTime(.0001,t+seconds);
    amp.connect(c.destination);
    this.voices.add(v);
    v.onended=()=>{this.voices.delete(v);v.disconnect();amp.disconnect();};
    v.start(t);v.stop(t+seconds+.01);
  }
  cue(type) {
    if (!this.enabled) return;
    if (motifs[type]) {
      motifs[type].forEach((n,i)=>this.voice('triangle',n,n,.16,.27,i*.085));
    } else if (['hit','toss','drive','slam','brace'].includes(type)) {
      this.voice('sine',type==='hit'?161:234,38,.34,.22);
      this.voice('noise',3200,0,.24,.12);
    } else if (type==='block') {
      this.voice('square',571,310,.06,.055);
      this.voice('noise',8800,0,.1,.09);
    } else if (type==='special') {
      this.voice('sawtooth',84,533,.08,.26);
    } else {
      this.voice('noise',type==='dodge'?7100:1200,0,.12,.1);
    }
  }
  play(s) {
    if (!this.enabled) return;
    if (s.tick%8===0 && !s.rest) {
      const beat=Math.floor(s.tick/8)%16;
      const note=bass[(beat+4*(s.stage%4))%16];
      if (note) this.voice('triangle',note*1.5,note,.09,.19);
      if (beat%4===0) this.voice('sine',114,39,.13,.12);
      if (beat%4===2) this.voice('noise',5400,0,.05,.053);
    }
    for(const e of s.events) this.cue(e.type);
  }
}
