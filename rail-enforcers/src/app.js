// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HZ,MAX_HP,MAG,RELOAD,SCAN,APPROACH,DEPART,ACTIONS,newRun,step,targetBox,attackIn,exposed} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const sources=new Map(),taps=new Set(),pad={identity:null,armed:false};
const keys={KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'fire',KeyJ:'fire',KeyR:'reload',KeyE:'scan',KeyL:'cover'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let pointerAim=null,fireAim=null,aimPointer=null;
let state=newRun(),previous=null,dirty=true,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clear(reset=false){sources.clear();taps.clear();pointerAim=fireAim=aimPointer=null;pad.armed=false;if(reset)pad.identity=null;}
function cue(event){
 if(!sound||!audio||!event)return;
 const hz={pulse:520,hit:640,disabled:780,shield:190,fault:115,cover:235,reload:280,loaded:520,rescued:960,clear:890,travel:410,hurt:145,win:1175,lost:100,empty:95}[event];
 if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type=event==='rescued'?'sine':'triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);
}
function focus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{focus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;focus();};
const tour=createTour('rail-enforcers',STAGES,l=>l.stops.length+' rail stops · '+l.stops.flatMap(r=>r.targets).filter(t=>t.type==='R').length+' rescue beacons',(i,play)=>{state=newRun(i);clock.reset();phase(play?'playing':'ready',true);});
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
function position(e){
 const r=field.getBoundingClientRect(),x=Math.round((e.clientX-r.left-field.clientLeft)*field.width/field.clientWidth),y=Math.round((e.clientY-r.top-field.clientTop)*field.height/field.clientHeight);
 return {x:Math.max(12,Math.min(628,x)),y:Math.max(52,Math.min(318,y))};
}
field.addEventListener('pointermove',e=>{
 if(state.phase==='playing'&&(e.pointerType!=='touch'||aimPointer===e.pointerId))pointerAim=position(e);
});
field.addEventListener('pointerdown',e=>{
 if(state.phase!=='playing'||e.button!==0||aimPointer!==null)return;
 e.preventDefault();focus();aimPointer=e.pointerId;field.setPointerCapture(e.pointerId);pointerAim=position(e);
 // Touch aims without firing, allowing unambiguous rescue scans. Mouse/pen
 // clicks retain their original sampled aim even if moved before the next tick.
 if(e.pointerType!=='touch'){fireAim=pointerAim;press('field:'+e.pointerId,'fire');}
});
field.addEventListener('pointerup',e=>{
 sources.delete('field:'+e.pointerId);if(aimPointer===e.pointerId)aimPointer=null;
});
const cancelAim=e=>{
 if(aimPointer===e.pointerId){aimPointer=null;pointerAim=null;fireAim=null;if(sources.delete('field:'+e.pointerId)&&![...sources.values()].includes('fire'))taps.delete('fire');}
};
field.addEventListener('pointercancel',cancelAim);field.addEventListener('lostpointercapture',cancelAim);
function input(){
 const i=Object.fromEntries(ACTIONS.map(a=>[a,false]));
 for(const a of [...sources.values(),...taps])i[a]=true;taps.clear();
 const devices=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected&&p.mapping==='standard');
 const key=p=>p.index+':'+p.id,device=devices.find(p=>key(p)===pad.identity)??devices[0];
 if((device?key(device):null)!==pad.identity){pad.identity=device?key(device):null;pad.armed=false;}
 if(device){
  const held=n=>!!device.buttons[n]?.pressed,x=device.axes[0]??0,y=device.axes[1]??0;
  const p={left:x<-.35||held(14),right:x>.35||held(15),up:y<-.35||held(12),down:y>.35||held(13),fire:held(0),reload:held(2),scan:held(3),cover:held(4)};
  if(!Object.values(p).some(Boolean))pad.armed=true;if(pad.armed)for(const a of ACTIONS)i[a]||=p[a];
 }
 if(fireAim&&i.fire){i.aim=fireAim;fireAim=null;}else if(pointerAim){i.aim=pointerAim;pointerAim=null;}
 return i;
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function ring(x,y,r,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
function text(t,x,y,c='#eefcf2',font='12px system-ui'){ctx.fillStyle=c;ctx.font=font;ctx.fillText(t,x,y);}
const palettes={
 harbor:['#263e55','#698a95','#8db6bd','#345365','#c4d9d9'],
 industrial:['#342f40','#806a62','#b89176','#45404b','#d9bc91'],
 terminal:['#203b48','#4f929c','#91bfc2','#334d5a','#e4e8cd'],
 rain:['#262c4d','#566780','#8197b9','#333d58','#a8cfe1']
};
function scenery(l,r){
 const [sky,horizon,far,wall,light]=palettes[l.biome],bg=ctx.createLinearGradient(0,42,0,320);
 bg.addColorStop(0,sky);bg.addColorStop(.65,horizon);bg.addColorStop(1,wall);ctx.fillStyle=bg;ctx.fillRect(0,0,640,360);
 const shift=reduced?0:state.travel?state.travel/APPROACH*19:state.depart?(DEPART-state.depart)/DEPART*19:0,vx=320+shift*(r.layout%2?-1:1),vy=151;
 poly([[0,42],[vx-102,111],[vx-102,223],[0,320]],wall);
 poly([[640,42],[vx+102,111],[vx+102,223],[640,320]],wall);
 poly([[0,42],[640,42],[vx+102,111],[vx-102,111]],sky);
 poly([[0,320],[vx-102,223],[vx+102,223],[640,320]],'#203746');
 rect(vx-102,111,204,112,far+'40');rect(vx-75,120,150,95,'#254453');
 for(let i=0;i<7;i++){
  const k=(i+1)/8,dx=(vx-102)*k,dy=42+(111-42)*k,ey=320+(223-320)*k;
  line(dx,dy,dx,ey,light+'43',2);line(640-dx,dy,640-dx,ey,light+'43',2);
  const lx=dx+8,rx=640-dx-8;line(lx,dy+14,lx+16,dy+14,light+'bb',3);line(rx-16,dy+14,rx,dy+14,light+'bb',3);
 }
 for(let i=0;i<5;i++){
  const y=226+i*i*4.5+shift%4;
  line(vx-(y-vy)*1.17,y,vx+(y-vy)*1.17,y,'#637d8a',2);
 }
 line(vx-31,218,164,320,'#aac1c3',4);line(vx+31,218,476,320,'#aac1c3',4);
 line(vx-26,218,196,320,'#577f89',2);line(vx+26,218,444,320,'#577f89',2);
 if(l.biome==='harbor'||l.biome==='rain'){
  for(let i=0;i<9;i++){const x=12+i*73,h=29+(i*43+r.layout*9)%80;rect(x,101-h/3,45,h,far+'45');rect(x+7,108-h/3,5,9,light+'88');rect(x+18,108-h/3,5,9,light+'66');}
 }
 rect(0,45,640,6,'#172b39');rect(0,316,640,44,'#162a39');
 // Physical ride console; its indicator never doubles as a target.
 rect(228,325,184,35,'#2a4556');rect(247,334,146,5,'#77c9cf55');rect(247,334,146*(state.stop+1)/l.stops.length,5,'#80d6d3');text('RAIL LINK',288,352,'#b9d9e5','bold 10px monospace');
}
const colors={hostile:'#ff9c73',neutral:'#8cbcf6',rescue:'#a8efcf'};
function bracket(b,c){
 const w=5;
 for(const [x,y,sx,sy] of [[b.minX,b.minY,1,1],[b.maxX,b.minY,-1,1],[b.minX,b.maxY,1,-1],[b.maxX,b.maxY,-1,-1]]){
  line(x,y,x+w*sx,y,c,1.5);line(x,y,x,y+w*sy,c,1.5);
 }
}
function target(e){
 const b=targetBox(e),x=e.x,y=e.y,rx=(b.maxX-b.minX)/2,ry=(b.maxY-b.minY)/2,c=colors[e.role],flash=e.flash>0;
 // Draw actual target bounds and opaque silhouettes scaled by depth.
 if(e.type==='R'){
  rect(b.minX+3,b.minY+6,rx*2-6,ry*2-12,'#254d50');rect(b.minX+7,b.minY+10,rx*2-14,ry*2-20,flash?'#e6fbda':'#64b6a3');
  poly([[x-10,y-11],[x+10,y-11],[x+10,y-5],[x-10,y-5]],'#eaffec');
  line(x,y-13,x,y+10,'#eaffec',5);line(x-10,y-1,x+10,y-1,'#eaffec',5);ring(x,y,17,'#a8efcf',1);
 }else if(e.type==='N'){
  ellipse(x,y,rx-3,ry-7,flash?'#e3f2ff':'#5f89bb');rect(x-rx+5,y-6,rx*2-10,12,'#24445f');rect(x-9,y-3,18,6,'#c8e7ff');
  ellipse(x-rx+2,y,5,9,'#9fc7f1');ellipse(x+rx-2,y,5,9,'#9fc7f1');
 }else{
  const fill=flash?'#ffebcc':e.type==='V'?'#c57a6c':e.type==='W'?'#944b57':'#b16b53';
  poly([[x-rx+2,y-ry+5],[x+rx-2,y-ry+5],[x+rx,y-3],[x+rx-7,y+ry-2],[x-rx+7,y+ry-2],[x-rx,y-3]],fill);
  rect(x-rx+7,y-8,2*rx-14,15,'#303947');rect(x-10,y-5,20,6,'#ffb17e');line(x-rx+6,y+11,x+rx-6,y+11,'#e4a282',2);
  if(e.type==='S'||e.type==='W'){ring(x,y,Math.min(rx,ry)-4,exposed(e)?'#ffd3a3':'#7de6e7',exposed(e)?1:3);}
  if(e.type==='W'){poly([[x-rx+7,y-ry+5],[x-10,y-ry-6],[x+10,y-ry-6],[x+rx-7,y-ry+5]],'#e7b97c');}
  for(let i=0;i<e.maxHP;i++)rect(x-e.maxHP*4+i*8,b.maxY-4,6,4,i<e.hp?'#ffe7ab':'#63474b');
 }
 bracket(b,c);
 const label=e.role==='rescue'?'SCAN':e.role==='neutral'?'SERVICE':e.type==='W'?'WARDEN':e.type==='S'?(exposed(e)?'OPEN':'SHIELD'):e.type==='V'?'SURGE':'ROGUE';
 ctx.font='bold 9px monospace';const tw=ctx.measureText(label).width;
 rect(x-tw/2-3,b.minY-14,tw+6,12,'#142b38df');text(label,x-tw/2,b.minY-5,c,'bold 9px monospace');
 const remaining=attackIn(e);
 if(remaining<=28){rect(b.minX,b.maxY+6,b.maxX-b.minX,4,'#573b44');rect(b.minX,b.maxY+6,(b.maxX-b.minX)*(28-remaining)/28,4,'#ffb16e');text('PULSE',x-14,b.maxY+19,'#ffe5b3','bold 9px monospace');}
 if(state.scanId===e.id){rect(b.minX,b.maxY+6,b.maxX-b.minX,4,'#315653');rect(b.minX,b.maxY+6,(b.maxX-b.minX)*state.scanHold/SCAN,4,'#aef9ba');}
}
function draw(){
 const l=STAGES[state.stage],r=l.stops[state.stop];
 scenery(l,r);
 for(const e of state.targets.filter(e=>e.mode==='active').sort((a,b)=>b.depth-a.depth||b.id-a.id))target(e);
 if(state.cover){poly([[0,220],[155,275],[485,275],[640,220],[640,360],[0,360]],'#152d41cc');line(0,220,155,275,'#78b9cb',4);line(155,275,485,275,'#78b9cb',4);line(485,275,640,220,'#78b9cb',4);text('COVER ACTIVE',267,300,'#b2edf8','bold 12px monospace');}
 if(state.inv&&!reduced){ctx.strokeStyle='#e39673a0';ctx.lineWidth=4;ctx.strokeRect(2,44,636,312);}
 const {x,y}=state.aim;
 ring(x,y,13,'#dffff3',1.5);line(x-20,y,x-6,y,'#dffff3',1.5);line(x+6,y,x+20,y,'#dffff3',1.5);line(x,y-20,x,y-6,'#dffff3',1.5);line(x,y+6,x,y+20,'#dffff3',1.5);ellipse(x,y,1.5,1.5,'#fff1b7');
 if(state.pulse&&state.lastAim){const a=state.lastAim;ring(a.x,a.y,18+(7-state.pulse)*2,'#f9d5a9',2);}
 rect(0,0,640,43,'#142c3deb');text('STOP '+(state.stop+1)+' / '+l.stops.length,12,17,'#dff7f4','bold 12px monospace');
 const threats=state.targets.filter(e=>e.role==='hostile'&&e.mode!=='disabled').length,rescues=state.targets.filter(e=>e.role==='rescue'&&e.mode!=='rescued').length;
 text('ROGUE '+threats+'   SCAN '+rescues,228,17,'#dff7f4','bold 12px monospace');text('SCORE '+state.score,495,17,'#dff7f4','bold 12px monospace');
 for(let i=0;i<MAX_HP;i++)rect(12+i*14,25,11,7,i<state.hp?'#8ce4c7':'#466071');
 for(let i=0;i<MAG;i++)rect(495+i*17,25,13,7,i<state.mag?'#f4b78d':'#466071');
 if(state.reload){rect(495,35,102*(RELOAD-state.reload)/RELOAD,3,'#a4e5d4');}
 if(state.travel||state.depart){rect(178,142,284,60,'#132b3ddf');text(state.depart?'CHECKPOINT SECURE':'APPROACHING CHECKPOINT',state.depart?235:196,176,'#ecf9d8','bold 16px monospace');}
 if(state.phase==='ready'){rect(188,135,264,76,'#142c3dde');text('RESPONSE UNIT READY',214,166,'#d8f7ee','bold 16px monospace');text('Press Start to begin the route',218,189,'#c3dce6','13px system-ui');}
 const accuracy=state.shots?Math.round(state.hits/state.shots*100):100;
 $('stage-name').textContent=l.name;
 $('stats').textContent='Integrity '+state.hp+'/'+MAX_HP+' · Pulses '+state.mag+'/'+MAG+' · Accuracy '+(state.shots?accuracy+'%':'—')+' · Rescued '+state.rescued+' · Faults '+state.faults;
 const msg=({ready:'Disable rogue machines, scan rescue beacons, and protect neutral service drones.',paused:'Paused · resume or restart.',won:'Mission complete. The rail link is secure!',lost:'Mission failed · restart this route.'})[state.phase]??(state.travel?'Traveling to the next checkpoint.':state.depart?'Checkpoint secure · rail advancing.':state.reload?'Reloading pulse magazine.':state.cover?'In cover · incoming pulses do not damage the unit.':state.targets.some(e=>attackIn(e)<=28)?'Incoming pulse warning · hold Cover (L).':'Orange rogue units: pulse. Green rescue beacons: hold Scan. Blue service drones: protect.');
 if($('message').textContent!==msg)$('message').textContent=msg;
}
function frame(now){
 if(state.phase==='playing'){clock.advance(previous===null?0:Math.max(0,(now-previous)/1000),()=>{step(state,input());cue(state.event);if(state.phase!=='playing')phase(state.phase);});dirty=true;}
 if(dirty){draw();dirty=false;}previous=now;requestAnimationFrame(frame);
}
window.signalResponse=Object.freeze({inspect:()=>structuredClone(state)});
phase('ready',true);registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});
document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
