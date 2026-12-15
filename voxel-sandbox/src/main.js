// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,createWorld,encode,decode,here,step,HZ} from './game.js';
import {MISSIONS,MATERIALS,RECIPES,scores} from './missions.js';
import {draw,pick} from './art.js';
import {attach} from './input.js';
import {createAudio} from './audio.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const write=(id,value)=>{el(id).textContent=value;};
const ctx=el('sky').getContext('2d',{alpha:false});
const data=document.documentElement.dataset;
const guide=document.querySelector('dialog');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new FixedClock({step:1/HZ,maxFrame:.25,maxSteps:5});
const log=scores(()=>localStorage);
const audio=createAudio();
const tour=createTour('voxel-sandbox',MISSIONS,m=>m.name+' · '+m.plan.length+' sockets',i=>brief(i));
let s,chart=0,time=0,last=0,dirty=false,initial='',reading=false;
const controls=attach(act,()=>s.phase,(x,y)=>pick(s,x,y));
const button=op=>document.querySelector('[data-op="'+op+'"]');
const colors=['#a0d970','#b0a9b5','#ffc44d','#40e1ff','#ff77ac','#ff9637','#f2ffff','#57ecc8','#ff43bd'];
const materials=colors.map((color,i)=>{
  const b=document.createElement('button');
  b.dataset.id=i+2;
  b.style.setProperty('--color',color);
  el('satchel').append(b);
  return b;
});

function display(){
  const {tick,stage,phase,energy,score,x,y,z,id,rotation,full,free,dug,crafted,built,done,lit,seed}=s;
  const cell=s.cells[here(s)];
  Object.assign(data,{tick,stage,phase,energy,score,x,y,z,id,rotation,full,free,dug,crafted,built,done,lit,seed,cell,dirty});
  if(phase!=='playing')return;
  write('charge',free?'∞ · '+seed:energy+' charge');
  write('goals',free?built+' built · '+dug+' dug':done+'/'+s.plan.length+' set · '+lit+'/'+MISSIONS[stage].ends.length+' lit');
  write('cell',x+','+z+' · Lv '+y+' · '+MATERIALS[cell]);
  const recipe=RECIPES[id]?.map(i=>MATERIALS[i]+(s.bag[i]?' ✓':'')).join(' + ');
  write('item',MATERIALS[id]+(free?' · ∞':' ×'+s.bag[id]+(recipe?' · '+recipe:'')));
  write('message',s.note||(free?'Dig or build anywhere. Pause to save.':
    s.done===s.plan.length?'Fill gaps between plates with any forged block.':
    'Plan selects the next socket · Scan finds ingredients'));
  button('slice').textContent=full?'Slice':'Full';
  button('next').textContent=free?'Top':'Plan';
  button('craft').textContent=free?'Stock':'Craft';
  for(const [i,b] of materials.entries()){
    b.textContent=MATERIALS[i+2]+(free?'':' '+s.bag[i+2]);
    b.setAttribute('aria-pressed',String(id===i+2));
  }
}
function transition(){
  controls.clear();
  clock.reset();
  last=performance.now();
  document.activeElement?.blur();
  const {phase,free}=s,m=MISSIONS[chart];
  const won=phase==='won',result=won||phase==='lost';
  const game=phase==='playing',paused=phase==='paused';
  if(won)log.save(s);
  tour(chart,phase,won);
  const best=log.read(chart);
  write('record',(best?'Best '+best:'No score')+(log.temporary?' · session only':''));
  el('dock').hidden=game;
  el('launch').hidden=game||paused;
  el('briefing').hidden=phase!=='briefing';
  el('results').hidden=el('back').hidden=!result;
  el('pit').hidden=!paused;
  el('panel').hidden=el('pause').hidden=!game;
  el('studio').hidden=!(phase==='briefing'||free&&paused);
  el('new-world').hidden=el('load').hidden=el('restore').hidden=free;
  el('save').hidden=el('export').hidden=!free;
  write('storage',free?(dirty?'Unsaved edits · save or export before leaving.':'Save here or export a portable copy.'):'Unlimited blocks · separate from chart progress.');
  if(game)window.scrollTo(0,0);
  write('start',result?'Retry':'Begin chart');
  write('serial','Chart '+String(chart+1).padStart(2,'0')+' / '+m.energy+' charge');
  write('name',m.name);write('story',m.story);write('rule',m.rule);
  write('recap',free?'Island '+s.seed:m.name);
  write('reminder',free?'Restart restores the last save or opening layout.':m.rule);
  if(result){
    write('report',m.name);
    write('result',won?chart===9?'The sky forge sings':'Circuit lit':'Battery empty');
    write('reason',s.note);
    write('score',s.score+' points · '+s.dug+' dug · '+s.crafted+' batches · '+s.built+' placed');
    audio.cue(s.event);
  }else if(game){
    audio.play(free?10:chart);
    audio.cue('start');
  }else audio.stop();
  display();draw(ctx,s,time,reduced.matches);
}
function brief(i){
  chart=i;dirty=false;initial='';
  s=createGame(i);
  s.phase='briefing';transition();
}
function openWorld(world){
  initial=encode(world);dirty=false;s=world;
  transition();
}
function discard(){
  return !dirty||confirm('Discard unsaved changes to this world?');
}
function launch(){
  if(!discard())return;
  if(s.free)openWorld(decode(initial));
  else{s=createGame(chart);transition();}
}
function act(key){
  const phase=s.phase;
  if(key==='suspend'){
    if(phase==='playing'){s.phase='paused';transition();}
    audio.stop();
    return;
  }
  if(guide.open||reading)return;
  if(phase==='playing'){
    if(key==='pause')act('suspend');
  }else if(key==='retry')launch();
  else if(key==='back'){if(discard())brief(chart);}
  else if(phase==='paused'){
    if(key==='pause'||key==='enter'){s.phase='playing';transition();}
  }else if(key==='enter'){
    if(phase==='won'&&!el('advance').hidden)el('advance').click();
    else launch();
  }else if(key==='previous'||key==='following'){
    const next=chart+(key==='previous'?-1:1);
    const option=el('stage-choice').options[next];
    if(option&&!option.disabled)brief(next);
  }
}
el('start').onclick=el('restart').onclick=launch;
el('back').onclick=el('exit').onclick=()=>act('back');
el('resume').onclick=el('pause').onclick=()=>act('pause');
el('help').onclick=()=>{
  controls.clear();act('suspend');
  guide.showModal();guide.scrollTop=0;
};
el('close').onclick=()=>guide.close();
guide.addEventListener('close',()=>{controls.clear();el('help').blur();});
el('sound').onclick=async()=>{
  const button=el('sound');
  button.blur();button.disabled=true;
  if(audio.enabled)audio.disable();
  else if(await audio.enable()&&s.phase==='playing')audio.play(s.free?10:chart);
  write('sound',audio.enabled?'Sound on':'Sound off');
  button.setAttribute('aria-pressed',String(audio.enabled));
  button.disabled=false;
};

const slot=()=>'games2.voxel-sandbox.world.v1.'+el('slot').value;
el('creative').onclick=()=>{
  const seed=el('seed').value;
  if(!/^[1-9][0-9]{0,5}$/.test(seed))return write('storage','Use a seed from 1 to 999999.');
  openWorld(createWorld(Number(seed)));
};
el('save').onclick=()=>{
  const key=slot(),text=encode(s);
  try{
    const old=localStorage.getItem(key);
    if(old!==null&&old!==text&&!confirm('Replace the world in slot '+el('slot').value+'?'))return;
    if(localStorage.getItem(key)!==old)throw Error('Slot changed');
    localStorage.setItem(key,text);
  }catch{return write('storage','Save failed. Keep this world open and use Export.');}
  initial=text;dirty=false;display();audio.cue('save');
  write('storage','Saved in slot '+el('slot').value+'.');
};
el('load').onclick=()=>{
  let world;
  try{
    const text=localStorage.getItem(slot());
    if(text===null)return write('storage','This slot is empty.');
    world=decode(text);
  }catch{return write('storage','Cannot read this slot. Existing data left in place.');}
  openWorld(world);
};
el('export').onclick=()=>{
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([encode(s)],{type:'application/json'}));
  a.href=url;a.download='forge-'+s.seed+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  write('storage','Download requested. Check your files before leaving.');
};
el('restore').onclick=()=>el('file').click();
el('file').onchange=async e=>{
  const file=e.target.files[0],owner=s;
  e.target.value='';
  if(!file||reading||s.phase!=='briefing')return;
  reading=true;
  try{
    if(file.size>3600)throw Error('Too large');
    const world=decode(await file.text());
    if(owner===s&&s.phase==='briefing'&&!guide.open)openWorld(world);
  }catch{
    if(owner===s)write('storage','Invalid world. Import cancelled.');
  }finally{reading=false;}
};
window.addEventListener('beforeunload',e=>{
  if(dirty){e.preventDefault();e.returnValue=true;}
});

function frame(now){
  controls.poll();
  const elapsed=Math.max(0,now-last)/1000;
  last=now;
  if(s.phase==='playing'){
    clock.advance(elapsed,()=>{
      if(s.phase!=='playing')return;
      const cmd=controls.sample();
      step(s,cmd);
      if(s.free&&(s.event==='build'||s.event==='dig'))dirty=true;
      if(s.phase==='playing'&&s.event)audio.cue(s.event);
      if(cmd.op)display();
      else data.tick=s.tick;
    });
    if(s.phase!=='playing')transition();
    else{
      time+=Math.min(elapsed,.2);
      draw(ctx,s,time,reduced.matches);
    }
  }else if(s.phase==='briefing'&&!guide.open&&!reduced.matches){
    time+=Math.min(elapsed,.1);
    draw(ctx,s,time);
  }
  requestAnimationFrame(frame);
}
brief(0);
data.ready='true';
registerOffline({canReload:()=>s.phase==='briefing'&&!guide.open&&!reading,
  onStatus:({state,message})=>{el('offline').dataset.state=state;write('offline',message);}});
requestAnimationFrame(frame);
