// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HZ,FLOOR,MAX_HP,MAX_CHARGES,CAPTURE_TIME,RELEASE_TIME,ACTIONS,newRun,step} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const sources=new Map(),taps=new Set(),pad={identity:null,armed:false};
const keys={KeyA:'left',KeyD:'right',KeyS:'drop',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'drop',Space:'jump',KeyJ:'cast',KeyE:'release'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let state=newRun(),previous=null,dirty=true,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clear(reset=false){sources.clear();taps.clear();pad.armed=false;if(reset)pad.identity=null;}
function cue(event){
 if(!sound||!audio||!event)return;
 const hz={jump:435,drop:280,cast:620,shell:510,capture:790,pickup:660,rescue:1040,escape:240,clear:890,room:580,hurt:145,win:1175,lost:100}[event];
 if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type=event==='rescue'?'sine':'triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);
}
function focus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{focus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;focus();};
const tour=createTour('bubble-rescue',STAGES,l=>l.rooms.length+' roosts · '+l.rooms.reduce((a,r)=>a+r.creatures.length,0)+' creatures to rescue',(i,play)=>{state=newRun(i);clock.reset();phase(play?'playing':'ready',true);});
function phase(next,reset=false){
 state.phase=next;tour(state.stage,next,next==='won');clear(reset);clock.setPaused(next!=='playing');previous=null;dirty=true;
 $('start').hidden=next!=='ready';$('restart').hidden=next==='ready';$('pause').disabled=!['playing','paused'].includes(next);$('pause').textContent=next==='paused'?'Resume':'Pause';
 document.documentElement.dataset.phase=next;focus();
}
function begin(){state=newRun(state.stage);clock.reset();phase('playing',true);}
function pause(){if(state.phase==='playing')phase('paused');else if(state.phase==='paused')phase('playing');}
$('start').onclick=begin;$('restart').onclick=begin;$('pause').onclick=pause;
function stop(){if(state.phase==='playing')phase('paused');else clear();}
window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
function press(id,a){if(state.phase==='playing'&&!sources.has(id)){sources.set(id,a);taps.add(a);}}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){e.preventDefault();pause();}return;}
 const a=keys[e.code];
 if(!a||state.phase!=='playing'||((e.code==='Space'||e.code.startsWith('Arrow'))&&e.target.closest?.('button,a,select')))return;
 e.preventDefault();if(!e.repeat)press('k:'+e.code,a);
});
window.addEventListener('keyup',e=>sources.delete('k:'+e.code));
for(const b of document.querySelectorAll('[data-control]')){
 const a=b.dataset.control;
 b.addEventListener('pointerdown',e=>{if(e.button!==0||state.phase!=='playing')return;e.preventDefault();b.setPointerCapture(e.pointerId);press('p:'+e.pointerId,a);});
 b.addEventListener('pointerup',e=>sources.delete('p:'+e.pointerId));
 const cancel=e=>{if(sources.delete('p:'+e.pointerId)&&![...sources.values()].includes(a))taps.delete(a);};
 b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);
 b.addEventListener('click',e=>{if(e.detail===0&&state.phase==='playing')taps.add(a);});
}
function input(){
 const i=Object.fromEntries(ACTIONS.map(a=>[a,false]));
 for(const a of [...sources.values(),...taps])i[a]=true;taps.clear();
 const devices=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected&&p.mapping==='standard');
 const key=p=>p.index+':'+p.id,device=devices.find(p=>key(p)===pad.identity)??devices[0];
 if((device?key(device):null)!==pad.identity){pad.identity=device?key(device):null;pad.armed=false;}
 if(device){
  const held=n=>!!device.buttons[n]?.pressed,x=device.axes[0]??0,y=device.axes[1]??0;
  const p={left:x<-.35||held(14),right:x>.35||held(15),drop:y>.35||held(13),jump:held(0),cast:held(2),release:held(3)};
  if(!Object.values(p).some(Boolean))pad.armed=true;if(pad.armed)for(const a of ACTIONS)i[a]||=p[a];
 }
 return i;
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function ring(x,y,r,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
function text(t,x,y,c='#eefcf2',font='12px system-ui'){ctx.fillStyle=c;ctx.font=font;ctx.fillText(t,x,y);}
const palettes={harbor:['#74aec8','#c8e9df','#83bec1','#397d8d','#ddf8e5'],orchard:['#789f9e','#d0eaca','#7bbba9','#427c75','#ebf7ce'],sun:['#c98c9b','#fbe1b9','#d1aba0','#99717f','#ffe9ba'],moon:['#6a75a7','#b0c3db','#8c9ac7','#525d8f','#dfeeff']};
function cloud(x,y,k,c){
 ellipse(x,y,33*k,12*k,c);ellipse(x-18*k,y-4*k,19*k,15*k,c);ellipse(x+4*k,y-11*k,23*k,20*k,c);ellipse(x+23*k,y-3*k,16*k,14*k,c);
}
function scenery(l,r){
 const [sky,horizon,far,stone,cream]=palettes[l.biome];
 const bg=ctx.createLinearGradient(0,38,0,360);bg.addColorStop(0,sky);bg.addColorStop(1,horizon);ctx.fillStyle=bg;ctx.fillRect(0,0,640,360);
 ellipse(540,94,41,41,l.biome==='moon'?'#f0e6eb':'#fff0b0');
 const offset=reduced?0:(state.tick%2400)/40;
 for(let i=0;i<7;i++){const x=((i*116+offset)%790)-74,y=82+(i*47)%201;cloud(x,y,.7+(i%3)*.35,'#ffffff43');}
 for(let i=0;i<5;i++){
  const x=i*150-20,h=70+(i*47)%130;
  poly([[x-45,318],[x+7,318-h],[x+37,303-h],[x+99,318]],far+'a0');
  line(x+9,318-h,x+30,318,cream+'55',1);
 }
 for(const d of r.decks.slice(1)){
  rect(d.lo,d.y,d.hi-d.lo,7,cream);rect(d.lo+3,d.y+7,d.hi-d.lo-6,9,stone);
  poly([[d.lo+15,d.y+16],[d.lo+42,d.y+29],[d.hi-53,d.y+29],[d.hi-15,d.y+16]],stone+'cc');
  for(let x=d.lo+20;x<d.hi-8;x+=38){line(x,d.y+3,x+14,d.y+3,'#ffffff90',2);line(x,d.y+11,x+4,d.y+20,'#ffffff40',1);}
 }
 rect(0,FLOOR,640,42,stone);rect(0,FLOOR,640,7,cream);
 for(let x=10;x<640;x+=36){line(x,FLOOR+16,x+20,FLOOR+16,'#ffffff40',2);line(x+18,FLOOR+23,x+18,FLOOR+34,'#ffffff30');}
 if(r.gust){
  const [lo,hi,dir]=r.gust,active=state.tick%180<90;
  rect(lo,43,hi-lo,FLOOR-43,active?'#ffffff18':'#ffffff08');
  for(let y=70;y<FLOOR-25;y+=42){
   const x=dir>0?lo+8:hi-8,end=x+dir*(hi-lo-16);
   line(x,y,end,y,active?'#f9ffff8a':'#f9ffff36');line(end,y,end-dir*9,y-5,active?'#f9ffff8a':'#f9ffff36');line(end,y,end-dir*9,y+5,active?'#f9ffff8a':'#f9ffff36');
  }
 }
}
function dock(r){
 const x=r.dock,y=FLOOR;
 ellipse(x,y-4,42,6,'#153b4b55');
 rect(x-34,y-11,68,11,'#335c72');rect(x-30,y-15,60,5,'#fce8aa');
 line(x-25,y-15,x-25,y-48,'#446b78',4);line(x+25,y-15,x+25,y-48,'#446b78',4);
 ellipse(x,y-49,28,13,'#fff3b6');rect(x-11,y-51,22,7,'#5a8690');
 text('RESCUE',x-23,y-34,'#123d4d','bold 11px system-ui');
 if(state.releaseHold)rect(x-30,y+10,60*state.releaseHold/RELEASE_TIME,4,'#fff1a3');
}
function critter(e,x=e.x,y=e.y-14){
 const c=e.color,shade='#416579';
 if(e.type==='P'){for(let a=0;a<6;a++)ellipse(x+Math.cos(a*Math.PI/3)*10,y+Math.sin(a*Math.PI/3)*8,7,7,c);ellipse(x,y,10,9,'#fff0bd');}
 else if(e.type==='T'){ellipse(x-11,y,9,5,c);ellipse(x+11,y,9,5,c);ellipse(x,y,12,13,c);poly([[x-7,y-11],[x,y-18],[x+7,y-11]],'#ffedba');}
 else if(e.type==='S'){poly([[x-13,y+7],[x-20,y-1],[x-8,y-5],[x-4,y-17],[x+4,y-12],[x+16,y-4],[x+12,y+9]],c);ellipse(x,y+1,11,10,c);line(x-9,y+9,x-16,y+15,'#f0ffff',2);}
 else{ellipse(x,y,14,12,c);poly([[x-13,y-7],[x-14,y-18],[x-5,y-12],[x,y-21],[x+5,y-12],[x+14,y-18],[x+13,y-7]],'#ffe9a8');ellipse(x-15,y+5,6,4,c);ellipse(x+15,y+5,6,4,c);}
 ellipse(x-4,y-1,2,3,shade);ellipse(x+4,y-1,2,3,shade);ellipse(x,y+5,3,1.5,shade);
 if(e.mode==='free'&&e.armor>1){for(let i=0;i<e.armor;i++)ellipse(x-(e.armor-1)*4+i*8,y-24,3,3,i<e.shell?'#fff1a8':'#577388');}
}
function capsule(x,y,ratio){
 ellipse(x,y,23,23,'#dfffff44');ring(x,y,23,'#efffff',2);ellipse(x-10,y-11,5,3,'#ffffffc0');
 if(ratio!==null){ctx.strokeStyle='#fff1a8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,25,-Math.PI/2,-Math.PI/2+Math.PI*2*ratio);ctx.stroke();}
}
function courier(p){
 const x=p.x,y=p.y;
 ellipse(x,y-2,13,4,'#1c46554c');
 line(x-5,y-8,x-8,y-1,'#2c5369',6);line(x+5,y-8,x+8,y-1,'#2c5369',6);
 poly([[x-9,y-25],[x+9,y-25],[x+12,y-9],[x-12,y-9]],'#f7be69');
 ellipse(x,y-27,12,12,'#e9f7df');ellipse(x+p.face*5,y-27,7,8,'#395d73');ellipse(x+p.face*7,y-29,2,2,'#dffbfc');
 rect(x-12*p.face-3,y-22,6,13,'#488d97');
 line(x+p.face*8,y-16,x+p.face*17,y-16,'#f7d496',6);ellipse(x+p.face*19,y-16,5,5,'#458a92');ring(x+p.face*19,y-16,5,'#c7f6ef',2);
 if(p.inv>0)ring(x,y-18,24,'#ffffff80',1);
}
function draw(){
 const l=STAGES[state.stage],r=l.rooms[state.room],p=state.p;
 scenery(l,r);dock(r);
 for(const e of state.creatures){
  if(e.mode==='free'||e.mode==='bubble'){
   critter(e);if(e.mode==='bubble')capsule(e.x,e.y-14,e.timer/CAPTURE_TIME);
  }
 }
 for(const q of state.shots){ellipse(q.x,q.y,10,10,'#eaffff75');ring(q.x,q.y,10,'#ffffff',2);ellipse(q.x-3,q.y-4,2,2,'#ffffff');}
 courier(p);
 if(state.carry!==null){const e=state.creatures.find(e=>e.id===state.carry),x=p.x-p.face*29,y=p.y-36;line(p.x,p.y-18,x,y,'#eafff8',1);critter(e,x,y);capsule(x,y,null);}
 rect(0,0,640,43,'#18384bea');text('ROOST '+(state.room+1)+' / '+l.rooms.length,12,17,'#fff0c7','bold 12px monospace');
 text('RESCUED '+state.creatures.filter(e=>e.mode==='rescued').length+' / '+r.creatures.length,241,17,'#c7fff1','bold 12px monospace');
 text('SCORE '+state.score,495,17,'#fff0c7','bold 12px monospace');
 for(let i=0;i<MAX_HP;i++)ellipse(17+i*16,30,5,5,i<p.hp?'#fbd596':'#486476');
 for(let i=0;i<MAX_CHARGES;i++){ring(505+i*20,30,6,i<p.charges?'#c8fff0':'#486476',2);if(i<p.charges)ellipse(503+i*20,28,2,2,'#f5ffff');}
 if(state.roomClear){rect(173,149,294,54,'#193a4be8');text('ROOST SAFE',249,181,'#fff1ba','bold 20px system-ui');}
 $('stage-name').textContent=l.name;
 $('stats').textContent='Vitality '+p.hp+'/'+MAX_HP+' · Capsules '+p.charges+'/'+MAX_CHARGES+' · Rescued '+state.rescued+'/'+l.rooms.reduce((a,r)=>a+r.creatures.length,0)+' · Score '+state.score;
 const msg=({ready:'Catch the unsettled sky creatures and bring them safely to the rescue dock.',paused:'Paused · resume or restart.',won:'Mission complete. Every sky creature is safe!',lost:'Mission failed · restart this mission.'})[state.phase]??(state.roomClear?'Roost safe · preparing the next rescue.':state.carry!==null?'Carry the creature to the floor dock and hold Release (E).':state.creatures.some(e=>e.mode==='bubble')?'Capsule caught! Touch it before the ring expires.':'Cast a capsule at a creature. Shielded creatures need several hits; capsules recharge.');
 if($('message').textContent!==msg)$('message').textContent=msg;
}
function frame(now){
 if(state.phase==='playing'){clock.advance(previous===null?0:Math.max(0,(now-previous)/1000),()=>{step(state,input());cue(state.event);if(state.phase!=='playing')phase(state.phase);});dirty=true;}
 if(dirty){draw();dirty=false;}previous=now;requestAnimationFrame(frame);
}
window.cloudboundRescue=Object.freeze({inspect:()=>structuredClone(state)});
phase('ready',true);registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});
document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
