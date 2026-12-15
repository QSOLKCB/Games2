// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {STAGES,HEROES,HZ,TOP,BOTTOM,MAX_HP,MAX_RUNES,REVIVE,ACTIONS,newRun,step} from './world.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d'),modeChoice=$('mode-choice');
const controls=[...document.querySelectorAll('[data-control]')],sources=new Map(),taps=new Set();
const primary={KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',KeyJ:'light',Space:'light',KeyK:'heavy',KeyL:'guard',KeyF:'magic',KeyE:'revive'};
const directions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
const secondary={...directions,KeyU:'light',Numpad1:'light',KeyI:'heavy',Numpad2:'heavy',KeyO:'guard',Numpad3:'guard',KeyM:'magic',Numpad0:'magic',KeyN:'revive',NumpadEnter:'revive'};
const clock=new FixedClock({step:1/HZ,maxFrame:.1,maxSteps:6});
let state=newRun(),previous=null,dirty=true,audio=null,sound=false,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pads=[{identity:null,armed:false},{identity:null,armed:false}];
function clear(reset=false){sources.clear();taps.clear();for(const p of pads){p.armed=false;if(reset)p.identity=null;}}
function cue(event){if(!sound||!audio||!event)return;const hz={light:380,heavy:190,hit:260,block:145,parry:820,magic:620,break:940,empty:110,revive:790,spring:740,seal:880,gate:540,hurt:132,win:980}[event];if(!hz)return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=event==='magic'?'sine':'triangle';o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.19);}
function restoreGameplayFocus(){if(state.phase==='playing')field.focus({preventScroll:true});}
$('sound').onclick=async()=>{restoreGameplayFocus();try{if(!sound){audio??=new AudioContext();await audio.resume();sound=true;}else{sound=false;await audio.suspend();}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));}catch{$('sound').textContent='Audio unavailable';}};
$('motion').setAttribute('aria-pressed',String(reduced));$('motion').onclick=()=>{reduced=!reduced;$('motion').setAttribute('aria-pressed',String(reduced));dirty=true;restoreGameplayFocus();};
const tour=createTour('fantasy-brawler',STAGES,l=>l.rooms.length+' arenas · '+l.rooms.length+' seals',(i,play)=>{state=newRun(i,modeChoice.value);clock.reset();phase(play?'playing':'ready',true);});
function phase(next,reset=false){
 state.phase=next;tour(state.stage,next,next==='won');clear(reset);clock.setPaused(next!=='playing');previous=null;dirty=true;
 $('start').hidden=next!=='ready';$('restart').hidden=next==='ready';$('pause').disabled=!['playing','paused'].includes(next);$('pause').textContent=next==='paused'?'Resume':'Pause';
 modeChoice.disabled=['playing','paused'].includes(next);$('p2-controls').hidden=state.mode!=='coop';$('p2-help').hidden=state.mode!=='coop';
 document.documentElement.dataset.phase=next;if(next==='playing')field.focus({preventScroll:true});
}
function begin(){state=newRun(state.stage,modeChoice.value);clock.reset();phase('playing',true);}
function pause(){if(state.phase==='playing')phase('paused');else if(state.phase==='paused')phase('playing');}
modeChoice.onchange=()=>{if(!modeChoice.disabled){state=newRun(state.stage,modeChoice.value);clock.reset();phase('ready',true);}};
$('start').onclick=begin;$('restart').onclick=begin;$('pause').onclick=pause;
function stop(){if(state.phase==='playing')phase('paused');else clear();}
window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
const action=(player,a)=>player+':'+a;
function press(id,a){if(state.phase==='playing'&&!sources.has(id)){sources.set(id,a);taps.add(a);}}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){e.preventDefault();pause();}return;}
 const p=primary[e.code]??(state.mode==='solo'?directions[e.code]:undefined),q=state.mode==='coop'?secondary[e.code]:undefined;
 if((!p&&!q)||state.phase!=='playing'||((e.code==='Space'||e.code.startsWith('Arrow')||e.code==='NumpadEnter')&&e.target.closest?.('button,a,select')))return;
 e.preventDefault();if(!e.repeat)press('k:'+e.code,action(p?0:1,p??q));
});
window.addEventListener('keyup',e=>sources.delete('k:'+e.code));
for(const b of controls){
 const a=action(Number(b.dataset.player),b.dataset.control);
 b.addEventListener('pointerdown',e=>{if(e.button!==0||state.phase!=='playing'||(b.dataset.player==='1'&&state.mode!=='coop'))return;e.preventDefault();b.setPointerCapture(e.pointerId);press('p:'+e.pointerId,a);});
 b.addEventListener('pointerup',e=>sources.delete('p:'+e.pointerId));
 const cancel=e=>{if(sources.delete('p:'+e.pointerId)&&![...sources.values()].includes(a))taps.delete(a);};
 b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);
 b.addEventListener('click',e=>{if(e.detail===0&&state.phase==='playing'&&(b.dataset.player==='0'||state.mode==='coop'))taps.add(a);});
}
function readPad(p){
 return {left:(p.axes[0]??0)<-.35||!!p.buttons[14]?.pressed,right:(p.axes[0]??0)>.35||!!p.buttons[15]?.pressed,
 up:(p.axes[1]??0)<-.35||!!p.buttons[12]?.pressed,down:(p.axes[1]??0)>.35||!!p.buttons[13]?.pressed,
 light:!!p.buttons[0]?.pressed,heavy:!!p.buttons[2]?.pressed,guard:!!p.buttons[4]?.pressed,magic:!!p.buttons[1]?.pressed,revive:!!p.buttons[3]?.pressed};
}
function input(){
 const players=Array.from({length:state.heroes.length},()=>Object.fromEntries(ACTIONS.map(a=>[a,false])));
 for(const a of [...sources.values(),...taps]){const [p,k]=a.split(':');if(players[p])players[p][k]=true;}taps.clear();
 const devices=Array.from(navigator.getGamepads?.()??[]).filter(p=>p?.connected&&p.mapping==='standard');
 const key=p=>p.index+':'+p.id,available=new Map(devices.map(p=>[key(p),p]));
 // Preserve assignments for still-connected partners. A new or replaced device is neutral-gated.
 for(const slot of pads)if(!available.has(slot.identity)){slot.identity=null;slot.armed=false;}
 for(let i=0;i<players.length;i++){
  const slot=pads[i];
  if(!slot.identity){const p=devices.find(d=>!pads.some(q=>q.identity===key(d)));if(p)slot.identity=key(p);}
  const device=available.get(slot.identity);if(!device)continue;
  const p=readPad(device);if(!Object.values(p).some(Boolean))slot.armed=true;
  if(slot.armed)for(const a of ACTIONS)players[i][a]||=p[a];
 }
 return players.length===1?{p1:players[0]}:{p1:players[0],p2:players[1]};
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function line(x,y,x2,y2,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function text(t,x,y,c='#f6ead7',font='12px system-ui'){ctx.fillStyle=c;ctx.font=font;ctx.fillText(t,x,y);}
const palettes={
 woods:['#172a31','#536c54','#263d37','#45523b','#9eae72'],
 dunes:['#453348','#bd8865','#735448','#86644c','#ddae70'],
 cavern:['#201d37','#533b5c','#392b49','#4e3e59','#bb97cb'],
 ruins:['#263849','#718e9b','#405663','#55666a','#b2c6be'],
 frost:['#203448','#829eb5','#4d677b','#6d8999','#d6e0e3']
};
function scenery(stage,cam){
 const [sky,horizon,distant,earth,edge]=palettes[stage.biome],bg=ctx.createLinearGradient(0,0,0,360);
 bg.addColorStop(0,sky);bg.addColorStop(.67,horizon);bg.addColorStop(1,earth);ctx.fillStyle=bg;ctx.fillRect(0,0,640,360);
 if(stage.biome!=='cavern')circle(484,76,35,stage.biome==='dunes'?'#f4c184':'#d7ded0');
 const offset=reduced?0:cam*.23;
 for(let i=-2;i<11;i++){
  const x=i*92-offset%92,h=64+((i+16)*37%94);
  poly([[x-36,207],[x+30,205-h],[x+110,207]],distant);
  if(stage.biome==='woods'){
   rect(x+19,100,9,116,'#20352b');poly([[x-19,175],[x+22,58+(i%3)*14],[x+61,175]],'#294538');poly([[x-10,142],[x+22,43+(i%3)*14],[x+52,142]],'#355346');
  }else if(stage.biome==='cavern'){
   poly([[x-30,0],[x+31,h],[x+69,0]],'#29243d');poly([[x-14,205],[x+20,149-i%3*9],[x+37,205]],'#805999');
   line(x+20,149-i%3*9,x+21,200,'#b894c9',2);
  }else if(stage.biome==='ruins'){
   rect(x+15,97-(i%3)*13,18,112,'#516977');rect(x+9,94-(i%3)*13,30,9,'#a0b6b6');rect(x+9,199,30,10,'#91a4a3');
  }else if(stage.biome==='frost'){
   poly([[x+9,205-h+h*.25],[x+30,205-h],[x+49,205-h+h*.25]],'#c4d9df');
  }else{
   poly([[x-32,205],[x+23,175],[x+58,169],[x+105,205]],'#b38661');
  }
 }
 rect(0,TOP-8,640,360-TOP+8,earth);rect(0,TOP,640,BOTTOM-TOP,edge+'55');
 line(0,TOP,640,TOP,edge,2);line(0,BOTTOM,640,BOTTOM,edge,2);
}
function figure(x,y,face,color,kind,attack,flash,guard,fallen=false){
 if(fallen){ellipse(x,y,22,6,'#151b26a0');rect(x-17,y-8,34,8,color);text('DOWN',x-16,y-16,'#ffd7a1','bold 10px monospace');return;}
 const giant=kind==='C',h=giant?68:46,w=giant?17:10;
 ellipse(x,y+2,giant?25:16,6,'#151b2677');
 line(x-w*.4,y-17,x-w*.9,y,'#282b35',giant?10:6);line(x+w*.4,y-17,x+w*.9,y,'#282b35',giant?10:6);
 poly([[x-face*w,y-h+10],[x-face*w*2,y-8],[x+face*5,y-17],[x+face*5,y-h+14]],'#34494e');
 rect(x-w,y-h+15,w*2,h-26,flash?'#fff5cf':color);
 circle(x,y-h+6,giant?13:9,'#343b43');rect(x+face*4-4,y-h+3,8,5,kind==='C'?'#f7cc8a':'#e6dbba');
 line(x-face*w,y-h+19,x-face*(w+5),y-17,color,7);
 line(x+face*w,y-h+19,x+face*(attack?29:16),y-h+25,color,7);
 if(kind==='B'||guard){ellipse(x+face*(w+10),y-h+24,10,17,'#a68d60');line(x+face*(w+10),y-h+12,x+face*(w+10),y-h+36,'#dbc995',3);}
 if(kind==='H'){line(x+face*14,y-2,x+face*14,y-h-9,'#b9a1cb',4);circle(x+face*14,y-h-11,5,'#d6b5f2');}
 if(kind==='C'){rect(x-19,y-h+19,38,9,'#d0ad86');line(x+face*w,y-h+24,x+face*40,y-h+19,'#b4ac99',8);}
 if(kind==='Aster'||kind==='Bracken'){
  const end=attack?43:26,hand=attack?29:16;
  line(x+face*hand,y-h+25,x+face*end,y-h+(attack?11:2),'#e8e3d0',kind==='Bracken'?5:3);
  if(kind==='Bracken')rect(x+face*end-6,y-h+(attack?6:-3),12,9,'#c5d7ce');
 }
}
function warning(e){
 if(!e.windup)return;
 let x,y,w,h;
 if(e.windKind==='hex'){x=e.aim.x-29;y=e.aim.y-21;w=58;h=42;}
 else if(e.windKind==='quake'){x=e.x-88;y=e.y-36;w=176;h=72;}
 else{x=e.face<0?e.x-e.range:e.x-8;y=e.y-22;w=e.range+8;h=44;}
 rect(x,y,w,h,'#f2ad6740');ctx.strokeStyle='#f4c27d';ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);
 text(e.windKind==='quake'?'QUAKE':e.windKind==='hex'?'HEX':'STRIKE',x+4,y-4,'#ffdb9e','bold 10px monospace');
}
function draw(){
 const l=STAGES[state.stage],room=l.rooms[state.room],party=state.heroes.filter(p=>p.hp),view=party.length?party:state.heroes;
 const center=view.reduce((n,p)=>n+p.body.x,0)/view.length;
 const cam=Math.max(room.start-26,Math.min(room.gate-615,center-(view.length===2?320:210)));
 scenery(l,cam);ctx.save();ctx.translate(-cam,0);
 const edge=palettes[l.biome][4];
 for(let x=Math.floor(cam/68)*68;x<cam+700;x+=68){line(x,TOP,x-24,BOTTOM,edge+'44',1);rect(x+9,TOP+32,14,3,edge+'55');rect(x+34,BOTTOM-22,9,2,edge+'55');}
 const {x:ax,y:ay}=room.altar;
 // The seal appears only after all enemies fall; the stone pedestal remains readable.
 poly([[ax-16,ay+4],[ax+16,ay+4],[ax+11,ay-13],[ax-11,ay-13]],'#65635e');rect(ax-16,ay-15,32,5,'#ab9a7a');
 if(!state.sealed)text('SEAL TAKEN',ax-27,ay-24,'#b2e4bf','10px monospace');
 else if(!state.foes.some(e=>e.hp)){poly([[ax,ay-47],[ax+12,ay-28],[ax,ay-16],[ax-12,ay-28]],'#f6d28a');line(ax,ay-45,ax,ay-18,'#fff0bd',2);text('SEAL',ax-14,ay-54,'#ffe2a0','bold 11px monospace');}
 else text('ALTAR',ax-17,ay-24,'#d8c9a4','10px monospace');
 if(room.spring&&!state.springTaken){const {x,y}=room.spring;ellipse(x,y,18,7,'#425b6b');ellipse(x,y-4,14,5,'#82d1cf');circle(x,y-12,5,'#b2e7dc');text('SPRING',x-21,y-24,'#c7f6e9','10px monospace');}
 rect(room.gate-11,TOP-46,11,BOTTOM-TOP+46,state.sealed?'#a78367':'#92c1a4');
 for(let y=TOP-40;y<BOTTOM;y+=21)rect(room.gate-9,y,7,11,'#3c4350');
 for(const e of state.foes)if(e.hp)warning(e);
 for(const fx of state.effects){ctx.strokeStyle='#f6db92';ctx.globalAlpha=reduced?.6:Math.min(1,fx.age/12);ctx.lineWidth=3;ctx.strokeRect(fx.x-126,fx.y-47,252,94);ctx.globalAlpha=1;}
 const actors=[...state.foes.filter(e=>e.hp).map(e=>({...e,enemy:true})),...state.heroes.map(p=>({...p,x:p.body.x,y:p.body.y,enemy:false}))].sort((a,b)=>a.y-b.y);
 for(const a of actors)if(a.enemy){
  const col={T:'#abbe83',R:'#caa27a',B:'#a3b4b8',H:'#bda1ce',C:'#c6b19c'}[a.type];
  figure(a.x,a.y,a.face,col,a.type,a.windup>0&&a.windup<7,a.flash,false);
  if(a.type==='C'&&!a.open){ctx.strokeStyle='#f5d390';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(a.x,a.y-34,26,41,0,0,Math.PI*2);ctx.stroke();}
  const yy=a.y-(a.type==='C'?90:65);rect(a.x-20,yy,40,4,'#292d37');rect(a.x-20,yy,40*a.hp/a.maxHP,4,a.type==='C'?'#e2bd87':'#e4a390');
  if(a.type==='C')text(a.open?'EXPOSED':'WARD',a.x-20,yy-4,a.open?'#b7edb7':'#ffdb9e','10px monospace');
 }else{
  const hero=HEROES[a.id],partner=state.heroes.find(p=>p.id!==a.id&&p.hp);
  // At overlap, separate the silhouettes a few pixels cosmetically. The
  // coloured foot marker stays at the true simulation position.
  const overlap=a.hp&&partner&&Math.abs(partner.body.x-a.x)<18&&Math.abs(partner.body.y-a.y)<16;
  const drawX=a.x+(overlap?(a.id===0?-9:9):0);
  if(a.hp){ellipse(a.x,a.y+2,10,3,hero.color+'bd');}
  figure(drawX,a.y,a.face,hero.color,hero.name,a.attackAge,a.inv&&!reduced&&state.tick%6<3,a.guardAge,!a.hp);
  if(a.hp){text(String(a.id+1),drawX-3,a.y-60-(overlap&&a.id===0?8:0),hero.color,'bold 12px monospace');
   if(a.attackAge&&a.attackKind!=='magic'){ctx.strokeStyle=a.attackKind==='heavy'?'#f8c982':'#e8eed5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x+a.face*21,a.y-22,23,Math.PI*.9,Math.PI*1.75,a.face<0);ctx.stroke();}
   if(a.reviveProgress){rect(a.x-20,a.y-70,40,4,'#303747');rect(a.x-20,a.y-70,40*a.reviveProgress/REVIVE,4,'#a5e3b7');}
  }
 }
 ctx.restore();
 rect(0,0,640,30,'#192531df');text('ARENA '+(state.room+1)+' / '+l.rooms.length,12,20,'#f4dfb9','bold 13px monospace');
 text(state.sealed?'GATE SEALED':'GATE OPEN',270,20,state.sealed?'#f4cb90':'#b9e4bc','bold 13px monospace');
 text('SEALS '+state.seals+' / '+l.rooms.length,500,20,'#e6d6b5','bold 13px monospace');
 $('stage-name').textContent=l.name;
 $('stats').textContent='Seals '+state.seals+'/'+l.rooms.length+' · Defeated '+state.defeated+' · Colossi '+state.bosses+' · Score '+state.score;
 $('heroes').textContent=state.heroes.map(p=>HEROES[p.id].name+' · '+(p.hp?'Vitality '+p.hp+'/'+MAX_HP:'DOWN')+' · Runes '+p.runes+'/'+MAX_RUNES).join('     |     ');
 const msg=({ready:'Defeat the guardians, recover each altar seal, and cross the gate.',paused:'Paused · resume or restart.',won:'Trial complete! Continue the pilgrimage.',lost:'Party fallen · restart this trial.'})[state.phase]??
  (state.noticeTime?state.notice:state.sealed?state.foes.some(e=>e.hp)?'Guard against strikes; move clear of hexes and quakes.':'Recover the glowing altar seal.':'Gate open · bring every living hero right.');
 if($('message').textContent!==msg)$('message').textContent=msg;
}
function frame(now){
 if(state.phase==='playing'){clock.advance(previous===null?0:Math.max(0,(now-previous)/1000),()=>{step(state,input());cue(state.event);if(state.phase!=='playing')phase(state.phase);});dirty=true;}
 if(dirty){draw();dirty=false;}previous=now;requestAnimationFrame(frame);
}
window.relicRoad=Object.freeze({inspect:()=>structuredClone(state)});
phase('ready',true);registerOffline({canReload:()=>state.phase==='ready',onStatus:({state,message})=>{$('offline').textContent=message;$('offline').dataset.state=state;}});
document.documentElement.dataset.ready='true';requestAnimationFrame(frame);
