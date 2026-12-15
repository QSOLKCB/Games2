// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HZ,W,H,MAX_HP,MAG,RELOAD,ENTRY,EXIT,ACTIONS,newRun,step,targetBox,attackIn,exposed,shelter} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const sources=new Map(),taps=new Set(),pad={identity:null,armed:false};
const keys={KeyA:'left',KeyD:'right',ArrowLeft:'aimLeft',ArrowRight:'aimRight',ArrowUp:'aimUp',ArrowDown:'aimDown',Space:'fire',KeyJ:'fire',KeyR:'reload',KeyL:'cover'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let pointerAim=null,fireAim=null,aimPointer=null;
let state=newRun(),previous=null,dirty=true,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clear(reset=false){sources.clear();taps.clear();pointerAim=fireAim=aimPointer=null;pad.armed=false;if(reset)pad.identity=null;}
function cue(event){
 if(!sound||!audio||!event)return;
 const hz={pulse:270,hit:460,disabled:680,shield:180,block:115,break:75,evade:400,reload:230,loaded:510,clear:810,advance:390,hurt:95,win:1050,lost:60,empty:85}[event];
 if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type=event==='block'||event==='break'?'sawtooth':'triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);
}
function focus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{focus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;focus();};
const tour=createTour('coverfire',STAGES,l=>l.fronts.length+' defensive fronts · '+l.fronts.flatMap(r=>r.targets).length+' rogue machines',(i,play)=>{state=newRun(i);clock.reset();phase(play?'playing':'ready',true);});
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
 return {x:Math.max(12,Math.min(708,x)),y:Math.max(63,Math.min(276,y))};
}
field.addEventListener('pointermove',e=>{
 if(state.phase==='playing'&&(e.pointerType!=='touch'||aimPointer===e.pointerId))pointerAim=position(e);
});
field.addEventListener('pointerdown',e=>{
 if(state.phase!=='playing'||e.button!==0||aimPointer!==null)return;
 e.preventDefault();focus();aimPointer=e.pointerId;field.setPointerCapture(e.pointerId);pointerAim=position(e);
 // Touch aims without firing, allowing unambiguous movement and cover. Mouse/pen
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
  const held=n=>!!device.buttons[n]?.pressed,x=device.axes[0]??0,ax=device.axes[2]??0,ay=device.axes[3]??0;
  const p={left:x<-.35||held(14),right:x>.35||held(15),aimLeft:ax<-.35,aimRight:ax>.35,aimUp:ay<-.35,aimDown:ay>.35,fire:held(0),reload:held(2),cover:held(4)};
  if(!Object.values(p).some(Boolean))pad.armed=true;if(pad.armed)for(const a of ACTIONS)i[a]||=p[a];
 }
 if(fireAim&&i.fire){i.aim=fireAim;fireAim=null;}else if(pointerAim){i.aim=pointerAim;pointerAim=null;}
 return i;
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function poly(p,c){ctx.fillStyle=c;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function ring(x,y,r,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
function disk(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function text(t,x,y,c='#e9e5d6',font='12px monospace'){ctx.fillStyle=c;ctx.font=font;ctx.fillText(t,x,y);}
const palettes={
 frost:['#728e97','#bcc8b7','#354c55','#53656b','#6c8687'],
 water:['#315c65','#9cb3a1','#263e44','#42635e','#6f9588'],
 cinder:['#80605b','#d6ae82','#40383a','#645654','#a58064'],
 night:['#292c4a','#747991','#252c38','#3c4955','#596a7d']
};
function scenery(level,layout){
 const [sky,haze,steel,ground,light]=palettes[level.biome],g=ctx.createLinearGradient(0,45,0,280);
 g.addColorStop(0,sky);g.addColorStop(1,haze);ctx.fillStyle=g;ctx.fillRect(0,45,W,240);
 disk(580-layout*19,88,33,'#d7cfb67b');
 // Original layered facility silhouette. Path geometry is presentation only.
 poly([[0,160],[0,119],[65,99],[122,137],[184,86],[250,140],[330,105],[419,155],[480,110],[552,140],[633,86],[720,139],[720,240],[0,240]],steel+'bc');
 for(let i=0;i<8;i++){
  const x=i*96-20,y=125+(layout*17+i*31)%56,w=48+(i%3)*17;
  rect(x,y,w,112,steel);rect(x+5,y+7,w-10,8,light);
  for(let j=0;j<3;j++)rect(x+11+j*13,y+26,7,14,haze+'75');
  line(x+w-3,y,x+w-3,y+105,'#19262c80',3);
 }
 rect(0,236,W,184,ground);
 poly([[282,236],[438,236],[720,420],[0,420]],'#25363b');
 for(let i=0;i<8;i++){
  const y=241+i*i*3.5;
  line(0,y,W,y,light+'65',i<3?1:2);
 }
 for(let x=-180;x<=900;x+=180)line(360+(x-360)*.18,236,x,420,'#82979754',2);
 // Mechanical staging line and inset lane markers.
 rect(0,285,W,5,'#17282c');rect(0,344,W,5,light+'95');rect(0,375,W,45,'#172529');
 for(let x=22;x<720;x+=72){rect(x,353,34,3,'#c3ac76a8');rect(x,381,22,4,'#718a85');}
}
function danger(s){
 for(const e of s.targets){
  if(e.lock===null||e.mode!=='active')continue;
  const near=attackIn(e)<=13,x=e.lock,r=e.radius+6;
  rect(Math.max(0,x-r),287,Math.min(W,x+r)-Math.max(0,x-r),85,near?'#ff956c65':'#e8ba6660');
  line(x-r,288,x-r,372,'#ffd08a',2);line(x+r,288,x+r,372,'#ffd08a',2);
  line(x-r,287,x+r,287,'#ffd08a',3);line(x-r,372,x+r,372,'#ffd08a',2);
  for(let j=-r;j<r;j+=14)line(x+j,368,Math.min(x+r,x+j+11),351,'#ffda90c0',2);
  rect(Math.max(0,x-29),273,58,13,'#3e3730');text('STRIKE',x-21,283,'#fff4d1','bold 10px monospace');
  if(!reduced)line(e.x,e.y+12,x,314,'#f2c17766',1);
 }
 for(const b of s.beams){line(b.from,b.y,b.x,316,'#fbd596',3);line(b.x-b.radius,316,b.x+b.radius,316,'#ff946d',3);}
}
function target(e){
 const b=targetBox(e),x=e.x,y=e.y,rx=(b.maxX-b.minX)/2,ry=(b.maxY-b.minY)/2,
  t=e.type,armor=!exposed(e),fill=e.flash?'#fff0d5':t==='B'?'#c2a46a':t==='H'?'#cf775e':t==='W'?'#ae8270':t==='R'?'#e0b88e':'#afc8bf';
 // A full opaque, bounded machine chassis. Distinct silhouettes, emissive cores.
 ctx.save();ctx.translate(x,y);
 poly([[-rx+3,ry-4],[-rx+7,-ry+2],[rx-7,-ry+2],[rx-3,ry-4]],'#1c272c');
 rect(-rx+5,-ry+6,2*rx-10,2*ry-12,'#3b484b');
 if(t==='R'){
  poly([[-rx+2,0],[-rx+9,-ry+4],[rx-9,-ry+4],[rx-2,0],[rx-7,ry-4],[-rx+7,ry-4]],fill);
  rect(-rx+4,ry-9,2*rx-8,5,'#263138');
 }else if(t==='B'){
  rect(-rx+4,-ry+7,2*rx-8,2*ry-14,fill);rect(-rx+2,-ry+9,8,2*ry-18,'#3b4444');rect(rx-10,-ry+9,8,2*ry-18,'#3b4444');
  for(let j=-rx+9;j<rx-8;j+=8)rect(j,ry-10,4,3,'#74634d');
 }else if(t==='W'||t==='H'){
  poly([[-rx+4,-ry+9],[-rx/2,-ry+2],[rx/2,-ry+2],[rx-4,-ry+9],[rx-4,ry-8],[rx/2,ry-2],[-rx/2,ry-2],[-rx+4,ry-8]],fill);
  ring(0,0,Math.min(rx,ry)-6,armor?'#7fe6ce':'#f2ba87',3);
  if(t==='H'){rect(-rx+3,-9,6,18,'#f0b78c');rect(rx-9,-9,6,18,'#f0b78c');}
 }else{poly([[-rx+6,ry-5],[-rx+9,-ry+8],[0,-ry+2],[rx-9,-ry+8],[rx-6,ry-5]],fill);}
 rect(-9,-5,18,10,'#17252a');rect(-7,-3,14,6,armor?'#7fe6ce':'#f5c78b');
 rect(-rx,-ry-7,rx*2,3,'#202b31');rect(-rx,-ry-7,rx*2*e.hp/e.maxHP,3,armor?'#83d1c0':'#f2bb8d');
 if(e.warning){ring(0,0,Math.max(rx,ry)+3,'#ffce82',2);rect(-rx,ry+2,rx*2,3,'#423730');rect(-rx,ry+2,rx*2*(e.lead-e.warning)/e.lead,3,'#ffce82');}
 ctx.restore();
 text(t==='H'?'CORE':t==='W'?'BULWARK':t==='B'?'BREAKER':t==='R'?'ROVER':'SENTINEL',b.minX,b.maxY+11,'#f0ebd8','bold 9px monospace');
}
function wall(w){
 const x=w.x-w.half,wide=w.half*2;
 if(!w.hp){poly([[x,342],[x+7,322],[x+19,335],[x+36,317],[x+45,337],[x+wide-14,327],[x+wide,342]],'#546261');line(x,341,x+wide,341,'#b77c65',2);return;}
 const c=w.flash?'#edbc82':'#81948f';
 poly([[x-4,304],[x,294],[x+wide,294],[x+wide+4,304],[x+wide,344],[x,344]],'#273b3c');
 poly([[x,294],[x+wide,294],[x+wide-5,303],[x+5,303]],'#c2c5a7');
 rect(x+5,303,wide-10,36,c);rect(x+8,306,wide-16,24,'#43595b');
 for(let k=0;k<3;k++){const q=x+9+k*(wide-18)/3;line(q,308,q+6,330,'#9aa89a',2);}
 if(w.hp<w.maxHP){line(x+wide*.38,304,x+wide*.46,317,'#263435',3);line(x+wide*.46,317,x+wide*.34,332,'#263435',3);}
 for(let j=0;j<w.maxHP;j++)rect(x+6+j*((wide-12)/w.maxHP),335,(wide-12)/w.maxHP-2,4,j<w.hp?'#a7edcb':'#583d3a');
}
function player(s){
 const x=s.body.x,y=s.cover&&shelter(s)?338:315;
 const color=s.inv&&!reduced&&Math.floor(s.tick/3)%2?'#f3a48b':'#97c7bc';
 poly([[x-20,y+23],[x-16,y-3],[x-7,y-9],[x+7,y-9],[x+16,y-3],[x+20,y+23]],'#1a272c');
 poly([[x-14,y+20],[x-12,y-1],[x+12,y-1],[x+14,y+20]],color);
 rect(x-9,y-15,18,15,'#364f51');rect(x-7,y-13,14,6,'#c9e5d3');rect(x-10,y+22,7,8,'#26373b');rect(x+3,y+22,7,8,'#26373b');
 if(s.cover&&shelter(s)){text('COVERED',x-26,393,'#a5eacb','bold 10px monospace');}
 else if(s.cover){text('NO COVER',x-27,393,'#ffbe92','bold 10px monospace');}
 else{line(x,y-6,x+(s.aim.x-x)*.05,y-13,'#8ddfd4',3);}
}
function hud(s){
 rect(0,0,W,46,'#16272e');line(0,45,W,45,'#aebaa4',1);
 text('FRONT '+(s.front+1)+' / '+STAGES[s.stage].fronts.length,14,17,'#dfe5d3','bold 13px monospace');
 for(let i=0;i<MAX_HP;i++)rect(14+i*15,27,12,8,i<s.hp?'#a8e5c4':'#594e4b');
 text('ROGUE '+s.targets.filter(e=>e.mode!=='disabled').length,185,17,'#dfe5d3','bold 13px monospace');
 text('BLOCK '+s.blocks+'  EVADE '+s.evades,185,34,'#a9bdb8','12px monospace');
 text('SCORE '+s.score,505,17,'#f1d3aa','bold 13px monospace');
 for(let j=0;j<MAG;j++)rect(505+j*14,25,11,9,j<s.mag?'#a9dbc7':'#526060');
 if(s.reload)rect(505,38,96*(RELOAD-s.reload)/RELOAD,3,'#ffcf8c');
 text(s.reload?'LOAD':'PULSE',614,33,'#abbfb8','10px monospace');
}
const notes={pulse:'Pulse discharged.',hit:'Target hit.',disabled:'Machine disabled.',shield:'Shield closed — wait for the exposed core.',block:'Barricade absorbed the strike.',break:'Barricade shattered — relocate!',evade:'Strike evaded.',reload:'Reloading. Cover and relocation remain available.',loaded:'Magazine ready.',hurt:'Integrity lost.',empty:'Empty magazine — reload.',clear:'Front secured.',advance:'New barricades supplied.',win:'Mission secured.',lost:'Defence failed — restart to try again.'};
function draw(){
 const s=state,l=STAGES[s.stage],f=l.fronts[s.front];scenery(l,f.layout);danger(s);
 for(const e of [...s.targets].sort((a,b)=>b.depth-a.depth||b.id-a.id))if(e.mode==='active')target(e);
 // Player is visibly behind the barrier when crouching, in front when exposed.
 if(s.cover&&shelter(s)){player(s);for(const w of s.walls)wall(w);}
 else{for(const w of s.walls)wall(w);player(s);}
 const a=s.aim;ring(a.x,a.y,11,'#e1fff1',1.5);line(a.x-17,a.y,a.x-6,a.y,'#e1fff1',1.5);line(a.x+6,a.y,a.x+17,a.y,'#e1fff1',1.5);line(a.x,a.y-17,a.x,a.y-6,'#e1fff1',1.5);line(a.x,a.y+6,a.x,a.y+17,'#e1fff1',1.5);
 if(s.pulse&&s.lastAim){ring(s.lastAim.x,s.lastAim.y,5+(6-s.pulse)*2,'#9fffea',2);if(!reduced)line(s.body.x,300,s.lastAim.x,s.lastAim.y,'#b3f6da73',1);}
 hud(s);
 if(s.entry||s.exit||s.phase!=='playing'){
  let label=s.phase==='ready'?'DEFEND THE FRONT':s.phase==='paused'?'PAUSED':s.phase==='won'?'MISSION SECURED':s.phase==='lost'?'DEFENCE FAILED':s.exit?'FRONT SECURED':'REINFORCING';
  rect(170,175,380,68,'#14282de6');line(170,175,550,175,'#91bfae',2);
  ctx.textAlign='center';text(label,360,204,'#f4dfbd','bold 22px system-ui');text(s.phase==='ready'?'Aim · pulse · duck behind intact cover':s.phase==='won'?'Continue or replay this mission':s.phase==='lost'?'Restart at the first front':s.phase==='paused'?'Resume to continue':'Prepare for the next engagement',360,226,'#d7e1d5','12px system-ui');ctx.textAlign='start';
 }
 $('stage-name').textContent=l.name;
 $('stats').textContent='Integrity '+s.hp+'/'+MAX_HP+' · Pulses '+s.mag+'/'+MAG+' · Accuracy '+(s.shots?Math.round(100*s.hits/s.shots):0)+'% · Barriers '+s.walls.filter(w=>w.hp>0).length+'/'+s.walls.length+' · Blocks '+s.blocks+' · Evades '+s.evades;
 const message=s.phase==='ready'?'Hold cover at a barricade or leave the marked strike zone.':s.phase==='paused'?'Paused. Input released.':s.phase==='won'?notes.win:s.phase==='lost'?notes.lost:s.event?notes[s.event]??'':s.reload?notes.reload:s.cover?(shelter(s)?'Behind intact cover.':'No barricade here — move to safety.'):s.targets.some(e=>e.lock!==null)?'Incoming strike — duck at an intact barricade or leave the marked zone.':'Track enemy warning zones and exposed cores.';
 if($('message').textContent!==message)$('message').textContent=message;
}
function frame(now){
 const delta=previous===null?0:(now-previous)/1000;previous=now;
 if(state.phase==='playing'){
  const result=clock.advance(Math.max(0,delta),()=>{
   const old=state.phase;step(state,input());if(state.event)cue(state.event);
   if(state.phase!==old)phase(state.phase);
  });
  dirty||=result.steps>0;
 }
 if(dirty){draw();dirty=false;}requestAnimationFrame(frame);
}
phase('ready',true);
registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});
window.redoubt=Object.freeze({inspect:()=>structuredClone(state)});
document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
