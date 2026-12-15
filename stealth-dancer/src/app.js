// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HZ,MAX_HP,DOWNLOAD,ACTIONS,newRun,step} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const controls=[...document.querySelectorAll('[data-control]')],sources=new Map(),taps=new Set();
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'jump',ArrowUp:'jump',Space:'jump',KeyS:'crouch',ArrowDown:'crouch',KeyJ:'strike',KeyK:'drone',KeyE:'link'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let state=newRun(),previous=null,dirty=true,padArmed=false,padIdentity=null,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clear(){sources.clear();taps.clear();padArmed=false;}
function cue(event){if(!sound||!audio||!event)return;const hz={strike:320,drone:660,hit:230,alarm:155,link:880,gate:580,hurt:120,win:960}[event];if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.15);}
function restoreGameplayFocus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{restoreGameplayFocus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;restoreGameplayFocus();};
const tour=createTour('stealth-dancer',STAGES,l=>l.sectors.length+' rooftop sectors · '+l.sectors.length+' encrypted relays',(i,play)=>{state=newRun(i);clock.reset();phase(play?'playing':'ready');});
function phase(next){state.phase=next;tour(state.stage,next,next==='won');clear();clock.setPaused(next!=='playing');previous=null;dirty=true;$('start').hidden=next!=='ready';$('restart').hidden=next==='ready';$('pause').disabled=!['playing','paused'].includes(next);$('pause').textContent=next==='paused'?'Resume':'Pause';document.documentElement.dataset.phase=next;if(next==='playing')field.focus({preventScroll:true});}
function begin(){state=newRun(state.stage);clock.reset();phase('playing');}
function pause(){if(state.phase==='playing')phase('paused');else if(state.phase==='paused')phase('playing');}
$('start').onclick=begin;$('restart').onclick=begin;$('pause').onclick=pause;
function stop(){if(state.phase==='playing')phase('paused');else clear();}
window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
function press(id,a){if(state.phase==='playing'&&!sources.has(id)){sources.set(id,a);taps.add(a);}}
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){e.preventDefault();pause();}return;}const a=keys[e.code];if(!a||state.phase!=='playing'||(e.code==='Space'||e.code.startsWith('Arrow'))&&e.target.closest?.('button,a,select'))return;e.preventDefault();if(!e.repeat)press(e.code,a);});
window.addEventListener('keyup',e=>sources.delete(e.code));
for(const b of controls){const a=b.dataset.control;b.addEventListener('pointerdown',e=>{if(e.button!==0||state.phase!=='playing')return;e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,a);});b.addEventListener('pointerup',e=>sources.delete(e.pointerId));const cancel=e=>{if(sources.delete(e.pointerId)&&![...sources.values()].includes(a))taps.delete(a);};b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);b.addEventListener('click',e=>{if(e.detail===0&&state.phase==='playing')taps.add(a);});}
function input(){
 const i=Object.fromEntries(ACTIONS.map(a=>[a,false]));
 for(const a of [...sources.values(),...taps])i[a]=true;taps.clear();
 const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');
 if(!pad){padArmed=false;padIdentity=null;}else{
 const identity=pad.index+":"+pad.id;if(identity!==padIdentity){padIdentity=identity;padArmed=false;}
 const p={left:(pad.axes[0]??0)<-.35||!!pad.buttons[14]?.pressed,right:(pad.axes[0]??0)>.35||!!pad.buttons[15]?.pressed,jump:!!pad.buttons[0]?.pressed,crouch:(pad.axes[1]??0)>.35||!!pad.buttons[13]?.pressed||!!pad.buttons[4]?.pressed,strike:!!pad.buttons[2]?.pressed,drone:!!pad.buttons[1]?.pressed,link:!!pad.buttons[3]?.pressed};
 if(!Object.values(p).some(Boolean))padArmed=true;if(padArmed)for(const k of Object.keys(i))i[k]||=p[k];
 }return i;
}
const FLOOR=286;
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function text(t,x,y,c='#dce8fc',font='12px system-ui'){ctx.fillStyle=c;ctx.font=font;ctx.fillText(t,x,y);}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function courier(x,y,face,crouch,attack,flash,color){
 const h=crouch?24:42;
 line(x-5,y-12,x-10,y,'#375a6d',6);line(x+5,y-12,x+10,y,'#375a6d',6);
 rect(x-9,y-h+13,18,h-23,flash?'#f5dcac':color);
 circle(x,y-h+8,9,'#294659');rect(x+face*3-3,y-h+5,10,4,'#c5fbeb');
 line(x-face*8,y-h+17,x-face*15,y-13,'#45657d',5);
 line(x+face*8,y-h+17,x+face*(attack?30:15),y-h+20,color,5);
 if(attack)line(x+face*18,y-h+24,x+face*43,y-h+11,'#bdfbeb',4);
}
function sentry(g){
 const x=g.x,y=FLOOR,col=g.type==='H'?'#d49f83':g.type==='S'?'#c7adf7':'#9ab4cf';
 if(!g.distract){
  const tip=x+g.face*g.range;
  ctx.fillStyle=g.alert?'#f38b6140':'#eecb7830';
  ctx.beginPath();ctx.moveTo(x,y-37);ctx.lineTo(tip,y-62);ctx.lineTo(tip,y+1);ctx.closePath();ctx.fill();
 }
 line(x-4,y-13,x-8,y,'#344758',6);line(x+4,y-13,x+8,y,'#344758',6);
 rect(x-11,y-32,22,20,g.flash?'#fff1ce':col);rect(x-9,y-46,18,14,'#243549');
 rect(x+g.face*6-3,y-42,6,5,g.alert?'#ff9066':'#f3da98');
 if(g.type==='H')rect(x-15,y-30,6,22,'#b2bec2');
 if(g.type==='S')line(x,y-46,x,y-54,col,2);
 rect(x-15,y-60,30,3,'#283244');rect(x-15,y-60,30*g.hp/g.maxHP,3,col);
 if(g.awareness){rect(x-15,y-66,30,3,'#362c37');rect(x-15,y-66,30*g.awareness/24,3,'#f4a36c');}
 if(g.windup){ctx.strokeStyle='#ffb56d';ctx.lineWidth=2;ctx.strokeRect(x-30,y-50,60,50);text('!',x-3,y-72,'#ffb56d','bold 16px monospace');}
 if(g.distract){text('DECOY',x-19,y-66,'#8ef6ec');circle(x+24,y-50,5,'#87e4e1');}
}
function draw(){
 const l=STAGES[state.stage],s=l.sectors[state.sector],p=state.body,cam=Math.max(s.start-24,Math.min(s.gate-624,p.x-200));
 const bg=ctx.createLinearGradient(0,0,0,360);bg.addColorStop(0,'#101329');bg.addColorStop(.65,'#283d56');bg.addColorStop(1,'#31495c');ctx.fillStyle=bg;ctx.fillRect(0,0,640,360);
 circle(514,67,41,'#cddce8');circle(531,54,42,'#151b31');
 // Original layered rooftops and aerials. Camera parallax is cosmetic only.
 for(let i=-2;i<12;i++){
  const x=i*78-(reduced?0:cam*.19%78),h=83+((i+22)*37%108);
  rect(x,240-h,62,h,'#1a293d');rect(x+17,234-h,5,12,'#4a6b82');
  for(let yy=255-h;yy<219;yy+=20)for(let dx=9;dx<54;dx+=18)rect(x+dx,yy,6,8,l.color+'55');
 }
 rect(0,246,640,40,'#263c4c');rect(0,FLOOR,640,74,'#1b2937');
 ctx.save();ctx.translate(-cam,0);
 for(let x=Math.floor(cam/52)*52;x<cam+680;x+=52){rect(x,FLOOR,49,5,'#67869b');line(x,310,x+32,310,'#293f50',2);}
 // Shadows have an unambiguous visual floor marker and conceal crouching only.
 for(const r of s.shadows){
  rect(r.lo,190,r.hi-r.lo,96,'#101b2dcc');rect(r.lo,190,r.hi-r.lo,5,'#536a7e');
  for(let xx=r.lo;xx<r.hi;xx+=15)line(xx,280,Math.min(xx+9,r.hi),272,'#597488',1);
  text('SHADE',r.lo+10,207,'#92b8cd','10px monospace');
 }
 if(s.beam!==null){
  rect(s.beam-5,FLOOR-39,10,39,'#403c55');
  if(!state.tripped){line(s.beam,FLOOR-28,s.beam,FLOOR,'#ff9a80',3);text('BEAM',s.beam-17,FLOOR-50,'#f5a38e','10px monospace');}
  else rect(s.beam-3,FLOOR-31,6,6,'#997a7b');
 }
 rect(s.gate-13,188,13,98,state.linked?'#72d2bd':'#b16479');
 for(let y=195;y<280;y+=14)rect(s.gate-10,y,7,6,'#172b3c');
 rect(s.relay-13,FLOOR-41,26,41,'#37516b');rect(s.relay-9,FLOOR-37,18,15,state.linked?'#8cf6cc':'#e6bb81');
 text(state.linked?'SYNCED':'RELAY',s.relay-18,FLOOR-52,state.linked?'#baf6e5':'#f5d9a5','11px monospace');
 if(state.download&&!state.linked){rect(s.relay-22,FLOOR-67,44,5,'#142536');rect(s.relay-22,FLOOR-67,44*state.download/DOWNLOAD,5,'#9af1c4');}
 for(const g of state.guards)if(g.hp)sentry(g);
 const y=FLOOR-p.y,flash=state.inv>0&&!reduced&&state.tick%6<3;
 if(state.hidden)ctx.globalAlpha=.57;
 courier(p.x,y,state.face,state.crouch,state.attackAge,flash,l.color);ctx.globalAlpha=1;
 // Mote hovers alongside the courier when idle and at the distracted guard otherwise.
 const dx=state.droneTarget!==null&&state.guards.some(g=>g.center===state.droneTarget&&g.distract&&g.hp)?state.guards.find(g=>g.center===state.droneTarget).x+24:p.x-23;
 const dy=dx===p.x-23?y-48:FLOOR-65;
 circle(dx,dy,8,'#162934');circle(dx,dy,5,'#a8eee8');line(dx-11,dy,dx+11,dy,'#a8eee8',2);
 ctx.restore();
 rect(0,0,640,31,'#111d2de6');text('SECTOR '+(state.sector+1)+' / '+l.sectors.length,13,20,'#dce8fc','bold 13px monospace');
 text(state.hidden?'CONCEALED':state.guards.some(g=>g.alert)?'ALERT':'EXPOSED',245,20,state.hidden?'#9af1c4':state.guards.some(g=>g.alert)?'#ffac84':'#dae6f6','bold 13px monospace');
 text('MOTE '+(state.droneCooldown?Math.ceil(state.droneCooldown/HZ)+'s':'READY'),504,20,'#a8eee8','bold 13px monospace');
 $('stage-name').textContent=l.name;
 $('stats').textContent='Vitality '+state.hp+'/'+MAX_HP+' · Relays '+state.relays+'/'+l.sectors.length+' · Alarms '+state.alarms+' · Quiet sectors '+state.quiet+' · Disabled '+state.defeated+' · Score '+state.score;
 const msg=({ready:'Stay in shade, jump beams, command Mote and hold E at each relay.',paused:'Paused · resume or restart.',won:'Transmission delivered! Continue the campaign.',lost:'Night run failed · restart this mission.'})[state.phase]??
  (state.noticeTime?state.notice:state.linked?'Gate open · move right':Math.abs(p.x-s.relay)<=25?'Hold E to download relay':'Reach the relay · crouch in marked shade or use Mote');
 if($('message').textContent!==msg)$('message').textContent=msg;
}
function frame(now){
 if(state.phase==='playing'){clock.advance(previous===null?0:Math.max(0,(now-previous)/1000),()=>{step(state,input());cue(state.event);if(state.phase!=='playing')phase(state.phase);});dirty=true;}
 if(dirty){draw();dirty=false;}previous=now;requestAnimationFrame(frame);
}
window.moonline=Object.freeze({inspect:()=>structuredClone(state)});
phase('ready');registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});
document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
