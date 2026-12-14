// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HZ,TOP,BOTTOM,newRun,step} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const controls=[...document.querySelectorAll('[data-control]')],sources=new Map(),taps=new Set();
const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyJ:'strike',KeyK:'pulse',KeyL:'guard',ShiftLeft:'dodge',ShiftRight:'dodge',Space:'strike',KeyE:'rescue'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let state=newRun(),previous=null,dirty=true,padArmed=false,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clear(){sources.clear();taps.clear();padArmed=false;}
function cue(event){if(!sound||!audio||!event)return;const hz={strike:320,pulse:510,hit:230,block:150,break:180,dodge:420,rescue:880,supply:740,gate:580,hurt:120,win:960}[event];if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.15);}
function restoreGameplayFocus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{restoreGameplayFocus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;restoreGameplayFocus();};
const tour=createTour('urban-vigilante',STAGES,l=>l.rooms.length+' streets · '+l.rooms.filter(r=>r.rescue).length+' rescues',(i,play)=>{state=newRun(i);clock.reset();phase(play?'playing':'ready');});
function phase(next){state.phase=next;tour(state.stage,next,next==='won');clear();clock.setPaused(next!=='playing');previous=null;dirty=true;$('start').hidden=next!=='ready';$('restart').hidden=next==='ready';$('pause').disabled=!['playing','paused'].includes(next);$('pause').textContent=next==='paused'?'Resume':'Pause';document.documentElement.dataset.phase=next;if(next==='playing')field.focus({preventScroll:true});}
function begin(){state=newRun(state.stage);clock.reset();phase('playing');}
function pause(){if(state.phase==='playing')phase('paused');else if(state.phase==='paused')phase('playing');}
$('start').onclick=begin;$('restart').onclick=begin;$('pause').onclick=pause;
function stop(){if(state.phase==='playing')phase('paused');else clear();}
window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
function press(id,a){if(state.phase==='playing'&&!sources.has(id)){sources.set(id,a);taps.add(a);}}
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){e.preventDefault();pause();}return;}const a=keys[e.code];if(!a||state.phase!=='playing'||e.target.closest?.('button,a,select'))return;e.preventDefault();if(!e.repeat)press(e.code,a);});
window.addEventListener('keyup',e=>sources.delete(e.code));
for(const b of controls){const a=b.dataset.control;b.addEventListener('pointerdown',e=>{if(e.button!==0||state.phase!=='playing')return;e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,a);});b.addEventListener('pointerup',e=>sources.delete(e.pointerId));const cancel=e=>{if(sources.delete(e.pointerId)&&![...sources.values()].includes(a))taps.delete(a);};b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);b.addEventListener('click',e=>{if(e.detail===0&&state.phase==='playing')taps.add(a);});}
function input(){
 const i={left:false,right:false,up:false,down:false,strike:false,pulse:false,guard:false,dodge:false,rescue:false};
 for(const a of [...sources.values(),...taps])i[a]=true;taps.clear();
 const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');
 if(!pad)padArmed=false;else{
 const p={left:(pad.axes[0]??0)<-.35||!!pad.buttons[14]?.pressed,right:(pad.axes[0]??0)>.35||!!pad.buttons[15]?.pressed,up:(pad.axes[1]??0)<-.35||!!pad.buttons[12]?.pressed,down:(pad.axes[1]??0)>.35||!!pad.buttons[13]?.pressed,strike:!!pad.buttons[0]?.pressed,pulse:!!pad.buttons[2]?.pressed,guard:!!pad.buttons[4]?.pressed,dodge:!!pad.buttons[1]?.pressed,rescue:!!pad.buttons[3]?.pressed};
 if(!Object.values(p).some(Boolean))padArmed=true;if(padArmed)for(const k of Object.keys(i))i[k]||=p[k];
 }return i;
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function fighter(x,y,face,color,kind,attack=0,flash=0){
 ctx.fillStyle='#10131b88';ctx.beginPath();ctx.ellipse(x,y+2,18,5,0,0,Math.PI*2);ctx.fill();
 const stride=attack?4:0;line(x-4,y-17,x-9-stride,y,'#1c2734',7);line(x+4,y-17,x+9+stride,y,'#1c2734',7);
 rect(x-10,y-40,20,25,flash?'#fff6dc':color);rect(x-8,y-52,16,15,'#263044');rect(x-8,y-47,16,4,'#dcecf0');rect(x+face*4-2,y-47,4,4,'#171d27');
 line(x-8,y-33,x-face*12,y-20,color,7);line(x+face*8,y-32,x+face*(attack?31:15),y-24,color,7);
 if(kind==='G')rect(x+face*15-5,y-39,10,33,'#d5aa65');
 if(kind==='B')line(x-face*13,y-30,x+face*37,y-25,'#ead5a1',3);
 if(kind==='C'){rect(x-14,y-45,28,8,'#e5b8f0');rect(x-11,y-57,22,5,'#e5b8f0');}
}
function draw(){
 const l=STAGES[state.stage],p=state.body,room=l.rooms[state.room],cam=Math.max(0,Math.min(l.width-640,p.x-210));
 const bg=ctx.createLinearGradient(0,0,0,360);bg.addColorStop(0,'#101321');bg.addColorStop(1,'#29364b');ctx.fillStyle=bg;ctx.fillRect(0,0,640,360);
 rect(0,192,640,168,'#303a40');for(let x=-80;x<720;x+=80){const xx=x-(reduced?0:cam*.28%80);rect(xx,52,55,140,'#1b303e');for(let y=66;y<170;y+=22)rect(xx+8,y,9,10,l.color+'66');rect(xx+30,120,16,64,'#233d4e');}
 rect(0,TOP,640,BOTTOM-TOP,'#46515a');for(let y=TOP;y<=BOTTOM;y+=24)line(0,y,640,y,'#637079',1);
 ctx.save();ctx.translate(-cam,0);
 for(let x=Math.floor(cam/64)*64;x<cam+704;x+=64)line(x,TOP,x-35,BOTTOM,'#56626a',1);
 for(const rr of l.rooms){if(rr.gate<cam||rr.gate>cam+680)continue;rect(rr.gate-6,TOP-55,12,BOTTOM-TOP+55,rr===room&&(state.foes.some(e=>e.hp)||!state.rescued)?'#ad6b79':'#71bcae');}
 for(const c of state.cover)if(c.hp){rect(c.x-14,c.y-24,28,25,'#917451');rect(c.x-12,c.y-20,24,3,'#d7b57e');rect(c.x-12,c.y-7,24,3,'#d7b57e');}
 if(!state.supplyTaken){const {x,y}=room.supply;rect(x-10,y-17,20,15,'#69a6aa');rect(x-3,y-15,6,11,'#d8f2d3');}
 if(room.rescue&&!state.rescued){const {x,y}=room.rescue;rect(x-17,y-44,34,43,'#335f71');rect(x-13,y-40,26,35,'#9edbe4');rect(x-6,y-33,12,13,'#596e80');rect(x-7,y-19,14,12,'#d2c297');ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText('RESCUE',x-22,y-50);}
 if(state.trace){const t=state.trace;line(t.x,t.y-22,t.end,t.y-22,t.enemy?'#ffad7f':'#9bf7ed',3);}
 const actors=[...state.foes.filter(e=>e.hp).map(e=>({...e,enemy:true})),{x:p.x,y:p.y,face:state.face,enemy:false}].sort((a,b)=>a.y-b.y);
 for(const e of actors){if(e.enemy){
  if(e.windup){ctx.strokeStyle='#ffbd61';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,e.y+1,e.range,19,0,0,Math.PI*2);ctx.stroke();}
  fighter(e.x,e.y,e.face,{S:'#bd7779',R:'#d59e62',G:'#718ca7',B:'#a890c9',C:'#b968a1'}[e.type],e.type,e.windup&&e.windup<6,e.flash);
  rect(e.x-16,e.y-64,32,4,'#151822');rect(e.x-16,e.y-64,32*e.hp/e.maxHP,4,'#ed9c8d');
 }else{fighter(e.x,e.y,e.face,l.color,'player',state.attackAge,state.inv&&state.tick%4<2);if(state.guardAge)line(e.x-16,e.y-43,e.x+16,e.y-43,'#b0f7ec',4);if(state.attackAge){ctx.strokeStyle=state.attackKind==='pulse'?'#92f9ee':'#e8f7ff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.x+e.face*(state.attackKind==='pulse'?36:24),e.y-28,state.attackKind==='pulse'?29:18,15,0,0,Math.PI*2);ctx.stroke();}}}
 ctx.restore();$('stage-name').textContent=l.name;
 $('stats').textContent='Health '+state.hp+'/12 · District '+(state.room+1)+'/'+l.rooms.length+' · Defeated '+state.defeated+' · Charge '+state.charge+'/12 · Rescued '+state.rescues+' · Score '+state.score;
 const msg=({ready:'Clear the street, rescue civilians (E), and reach the gate.',paused:'Paused · resume or restart.',won:'District secured! Continue the campaign.',lost:'Mission failed · restart this district.'})[state.phase]??(state.noticeTime?state.notice:state.foes.some(e=>e.hp)?'Clear the street':!state.rescued?'Shelter unlocked · approach and press E':'Gate open · move right');
 if($('message').textContent!==msg)$('message').textContent=msg;
}
function frame(now){if(state.phase==='playing'){clock.advance(previous===null?0:Math.max(0,(now-previous)/1000),()=>{step(state,input());cue(state.event);if(state.phase!=='playing')phase(state.phase);});dirty=true;}if(dirty){draw();dirty=false;}previous=now;requestAnimationFrame(frame);}
window.cityReckoning=Object.freeze({inspect:()=>structuredClone(state)});phase('ready');registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
