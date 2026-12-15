// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HZ,TOP,BOTTOM,MAX_HP,MAX_CHARGES,ACTIONS,newRun,step} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const sources=new Map(),taps=new Set(),pad={identity:null,armed:false};
const keys={KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'jump',KeyJ:'slash',KeyK:'throw',KeyL:'guard',KeyE:'light'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let state=newRun(),previous=null,dirty=true,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clear(reset=false){sources.clear();taps.clear();pad.armed=false;if(reset)pad.identity=null;}
function cue(event){
 if(!sound||!audio||!event)return;
 const hz={jump:330,slash:380,throw:650,hit:250,block:150,reflect:880,defeat:470,strike:140,empty:110,clear:720,light:940,gate:540,hurt:126,win:1040,lost:92}[event];
 if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type=event==='light'?'sine':'triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);
}
function focus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{focus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;focus();};
const tour=createTour('ninja-combat',STAGES,l=>l.rooms.length+' arenas · '+l.rooms.length+' lanterns',(i,play)=>{state=newRun(i);clock.reset();phase(play?'playing':'ready',true);});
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
  const p={left:x<-.35||held(14),right:x>.35||held(15),up:y<-.35||held(12),down:y>.35||held(13),jump:held(0),slash:held(2),throw:held(1),guard:held(4),light:held(3)};
  if(!Object.values(p).some(Boolean))pad.armed=true;if(pad.armed)for(const a of ACTIONS)i[a]||=p[a];
 }
 return i;
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function text(t,x,y,c='#f6ead7',font='12px system-ui'){ctx.fillStyle=c;ctx.font=font;ctx.fillText(t,x,y);}
const palettes={wharf:['#142636','#4e7780','#233c48','#40535b'],cedar:['#142b2b','#597d73','#203d37','#42564a'],roof:['#211f3b','#76647b','#34354e','#484b62'],kiln:['#241f32','#92595d','#503a49','#5d4c52']};
function scenery(l,cam){
 const [sky,horizon,far,floor]=palettes[l.biome],bg=ctx.createLinearGradient(0,0,0,218);
 bg.addColorStop(0,sky);bg.addColorStop(1,horizon);ctx.fillStyle=bg;ctx.fillRect(0,0,640,360);
 ellipse(502,68,31,31,'#f4c990');
 const offset=reduced?0:cam*.23;
 for(let i=-2;i<10;i++){
  const x=i*94-offset%94,h=46+((i+12)*37%90);
  poly([[x-24,215],[x+38,215-h],[x+114,215]],far);
  if(l.biome==='cedar'){rect(x+20,104,9,111,'#172b2d');poly([[x-21,174],[x+24,64+(i%3)*11],[x+69,174]],'#25493e');poly([[x-12,137],[x+24,43+(i%3)*11],[x+60,137]],'#35584a');}
  else if(l.biome==='kiln'){rect(x+10,100,35,115,'#4b3948');poly([[x+4,100],[x+27,72],[x+51,100]],'#2e273b');rect(x+23,131,9,36,'#d79475');}
  else{rect(x+12,135-h/3,54,80+h/3,far);poly([[x-2,137-h/3],[x+39,115-h/3],[x+79,137-h/3]],'#192936');rect(x+31,160,9,15,'#d5a06a');if(l.biome==='wharf')line(x+3,197,x+83,197,'#92b8b988',2);}
 }
 rect(0,TOP-4,640,360-TOP+4,floor);rect(0,TOP+2,640,BOTTOM-TOP-2,'#101e2d50');
 for(let x=-80-cam%80;x<640;x+=80)line(x,TOP,x+35,BOTTOM,'#b8c7c321',1);
 for(const y of [TOP,TOP+35,TOP+70,BOTTOM])line(0,y,640,y,'#9cb4ae50',1);
}
function lantern(x,y,lit,hold){
 ellipse(x,y,17,5,'#13232c99');
 if(lit){ellipse(x,y-29,38,38,'#ffc36922');ellipse(x,y-29,25,25,'#ffc36933');}
 rect(x-3,y-45,6,45,'#1a2935');poly([[x-15,y-32],[x,y-42],[x+15,y-32]],'#263340');
 rect(x-12,y-31,24,23,lit?'#ffd480':'#6a6860');rect(x-16,y-9,32,4,'#20303d');line(x,y-31,x,y-10,'#8b6849',2);
 if(hold&&!lit){rect(x-20,y-52,40,4,'#192934');rect(x-20,y-52,40*hold/24,4,'#ffe095');}
}
function figure(e,hero){
 const x=hero?e.body.x:e.x,y=(hero?e.body.y:e.y)-e.z,foot=hero?e.body.y:e.y,f=e.face;
 ellipse(x,foot+2,16,5,'#111c2788');
 if(e.z)line(x,foot-4,x,y+3,'#aac3c14d',1);
 if(e.type==='K'){
  poly([[x-26,y-18],[x,y-39],[x+26,y-18],[x,y+2]],e.flash?'#fff4cc':e.color);
  poly([[x-19,y-18],[x,y-30],[x+19,y-18],[x,y-5]],'#1b4052');ellipse(x,y-18,5,5,'#fee6a3');line(x-18,y-14,x-26,y+9,'#9accd1',2);line(x+18,y-14,x+26,y+9,'#9accd1',2);return;
 }
 const big=e.type==='W',w=big?16:10,h=big?57:40,c=hero?'#77d5d4':e.color;
 line(x-5,y-13,x-10,y-1,'#152635',big?9:6);line(x+5,y-13,x+10,y-1,'#152635',big?9:6);
 poly([[x-f*w,y-h+8],[x-f*(w+15),y-7],[x+f*w,y-15],[x+f*w,y-h+12]],hero?'#236475':'#3d3548');
 rect(x-w,y-h+12,w*2,h-26,e.flash?'#fff3ca':c);
 ellipse(x,y-h+7,big?12:9,big?12:9,'#1c2c39');rect(x+f*4-5,y-h+4,10,4,hero?'#ffe6a0':'#e8c088');
 line(x+f*w,y-h+19,x+f*(e.attack?29:17),y-h+23,c,7);
 if(hero){line(x+f*(e.attack?29:17),y-h+23,x+f*(e.attack?55:25),y-h+(e.attack?12:0),'#f3f6d7',3);}
 if(e.guardAge||(!hero&&(e.type==='G'||e.type==='W')&&!e.open&&!e.stun)){
  ctx.strokeStyle=e.guardAge&&e.guardAge<=10?'#f5dd90':'#d6ad70';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x+f*16,y-h*.5,12,h*.43,0,0,Math.PI*2);ctx.stroke();
 }
}
function draw(){
 const l=STAGES[state.stage],r=l.rooms[state.room],p=state.p,b=p.body,cam=Math.max(0,Math.min(l.width-640,b.x-230));
 scenery(l,cam);ctx.save();ctx.translate(-cam,0);
 if(r.beam!==null&&!state.beamCrossed){rect(r.beam-6,TOP,12,BOTTOM-TOP,'#d66b5b44');line(r.beam,TOP-18,r.beam,BOTTOM-18,'#ffb877',3);text('LOW BEAM',r.beam-31,TOP-24,'#ffe4bb','10px monospace');}
 for(const e of state.foes.filter(e=>e.hp&&e.aim)){
  const a=e.aim;
  if(a.kind==='sweep'){const x=a.face>0?a.x-8:a.x-e.reach;rect(x,a.y-23,e.reach+8,46,'#ec766645');line(x,a.y-23,x+e.reach+8,a.y-23,'#ff946d');}
  else{line(a.x,a.y-a.z,a.x+a.face*220,a.y-a.z,'#ffad80aa',2);}
 }
 lantern(r.lantern.x,r.lantern.y,state.lit,state.hold);
 rect(r.gate-9,TOP-42,9,BOTTOM-TOP+45,'#172837');rect(r.gate+9,TOP-42,9,BOTTOM-TOP+45,'#172837');rect(r.gate-14,TOP-49,37,9,'#b89a71');
 if(!state.lit){for(let y=TOP-29;y<BOTTOM;y+=14)line(r.gate-9,y,r.gate+9,y,'#d4ab7188',3);}
 const actors=[...state.foes.filter(e=>e.hp).map(e=>({e,hero:false,y:e.y})),{e:p,hero:true,y:b.y}].sort((a,c)=>a.y-c.y);
 for(const {e,hero} of actors){
  figure(e,hero);
  const x=hero?b.x:e.x,y=(hero?b.y:e.y)-e.z;
  if(!hero){rect(x-17,y-(e.type==='W'?68:51),34,3,'#223642');rect(x-17,y-(e.type==='W'?68:51),34*e.hp/e.maxHP,3,'#f0ad78');}
  else if(p.attack){line(x+p.face*13,y-24,x+p.face*(p.z>=17?65:50),y-13,'#fff1bf99',3);}
 }
 for(const q of state.shots){ellipse(q.x,q.y-q.z,6,3,q.team==='hero'?'#d4fff4':'#ff946b');line(q.x-q.vx,q.y-q.z,q.x,q.y-q.z,q.team==='hero'?'#70ceda88':'#f7856288',2);}
 ctx.restore();
 rect(0,0,640,42,'#10202ce8');text('ARENA '+(state.room+1)+' / '+l.rooms.length,12,17,'#f4dfb9','bold 12px monospace');
 text(state.lit?'GATE OPEN':'GATE SEALED',255,17,state.lit?'#99e0d8':'#ffbd80','bold 12px monospace');
 text('LANTERNS '+state.lanterns+'/'+l.rooms.length,485,17,'#f5d7a0','bold 12px monospace');
 for(let i=0;i<MAX_HP;i++)rect(12+i*10,25,8,7,i<p.hp?'#80d3c8':'#364b54');
 for(let i=0;i<MAX_CHARGES;i++)ellipse(485+i*13,28,4,4,i<p.charges?'#f7c577':'#465763');
 $('stage-name').textContent=l.name;
 $('stats').textContent='Vitality '+p.hp+'/'+MAX_HP+' · Discs '+p.charges+'/'+MAX_CHARGES+' · Defeated '+state.kills+' · Score '+state.score;
 const msg=({ready:'Restore the lantern chain. Jump over low beams and strike airborne sentinels.',paused:'Paused · resume or restart.',won:'Mission complete. The lantern chain burns again.',lost:'Mission failed · restart this stage.'})[state.phase]??(state.lit?'Gate open · proceed right.':state.foes.some(e=>e.hp)?'Clear the arena. Jump to break wards; time guard to reflect discs.':'Hold Light (E) beside the lantern to open the gate and recover vitality and discs.');
 if($('message').textContent!==msg)$('message').textContent=msg;
}
function frame(now){
 if(state.phase==='playing'){clock.advance(previous===null?0:Math.max(0,(now-previous)/1000),()=>{step(state,input());cue(state.event);if(state.phase!=='playing')phase(state.phase);});dirty=true;}
 if(dirty){draw();dirty=false;}previous=now;requestAnimationFrame(frame);
}
window.lanternStrike=Object.freeze({inspect:()=>structuredClone(state)});
phase('ready',true);registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});
document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
