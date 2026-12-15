// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {CASES,SITES,CAST,traits,card,describe,objective} from './cases.js';
import {createGame,step,quote,available,complete,cost} from './game.js';
import {attach,offsets} from './input.js';
import {draw,portrait} from './render.js';
import {createAudio} from './audio.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const text=(id,v)=>{el(id).textContent=v;};
const show=(id,on)=>{el(id).hidden=!on;};
const pressed=(btn,on)=>btn.setAttribute('aria-pressed',String(on));
const notify=v=>text('message',v);
const board=el('board'),ctx=board.getContext('2d'),guide=el('guide');
const html=document.documentElement;
const sound=createAudio(),input=attach(board,guide,act);
const tour=createTour('future-detective',CASES,objective,choose);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new FixedClock({step:1/24,maxFrame:.125,maxSteps:3});
const panels=['map','book','cast','line','file'];
const pages=['city','journal','lineup','timeline','filing'];
let stage,s,m,panel,who,pins,crossing,ruled,opinion;
let cursor,index,hover=-1,time=0,then=null;
el('workspace').tabIndex=-1;
const focus=()=>el(panel==='map'?'board':'workspace').focus({preventScroll:true});
const found=id=>s.found.includes(id);
const current=()=>card(m,s.at);
const ready=()=>complete(s)&&who>=0&&pins.length===m.cards.length;
const noteAt=id=>m.rules.find(r=>r.site===id);
const report=type=>({type,who,events:pins.slice()});

function node(tag,value,style='') {
  const n=document.createElement(tag);
  n.textContent=value;
  n.className=style;
  return n;
}
function reject(message) {
  sound.cue('reject');
  notify(message);
}
const pointed=()=>hover>=0?hover:cursor;
function render() {
  draw(ctx,{stage,time:motion.matches?0:time,at:s.at,cursor:pointed(),edges:m.edges,visited:s.visited,
    open:m.cards.filter(c=>available(s,c.id)).map(c=>c.id),goal:s.checked?-1:m.lab});
}
function position() {
  html.dataset.cursor=String(cursor);
  const id=pointed(),price=cost(m,s.at,id);
  const route=id===s.at?'Current stop':price?'Direct · '+price+' h':'Change trains to get here';
  const entry=card(m,id);
  const status=!entry?'Transit only':found(id)?'Logged':available(s,id)?'New record':'Needs '+SITES[entry.requires];
  text('position',SITES[id]+' · '+route+' · '+status);
  render();
}
function clueAt(id) {
  return m.clues.filter(c=>c.site===id&&(c.checked?s.checked:found(id)));
}
function status(entry) {
  if(!entry)return 'Transit only. Choose a direct connection.';
  if(found(entry.id))return entry.body;
  if(!available(s,entry.id))return 'Sealed. Investigate '+SITES[entry.requires]+' to open this record.';
  return 'A station record is waiting for inspection.';
}
function field() {
  const entry=current(),done=complete(s),local=found(s.at);
  text('where',done?'Evidence complete':'Current station');
  text('station',SITES[s.at]+(local?' · '+entry.title:''));
  text('local',status(entry));
  text('sensor',clueAt(s.at).map(c=>c.statement).join(' · '));
  text('timing',local?describe(m,noteAt(s.at)):'');
  show('search',!!entry&&!local);
  el('search').disabled=quote(s,{type:'search'})<0;
  show('check',s.at===m.lab&&!s.checked);
  el('check').disabled=quote(s,{type:'check'})<0;
  const box=el('trains');
  box.replaceChildren();
  text('routes',done?'Reconstruct the delivery':'Direct trains');
  if(done){
    const next=who<0?'cast':pins.length<m.cards.length?'line':'file';
    const btn=node('button',({cast:'Choose a courier',line:'Arrange the events',file:'Open report'})[next]+' →','primary');
    btn.onclick=()=>act(next);
    box.append(btn);
    return;
  }
  SITES.forEach((name,id)=>{
    const price=cost(m,s.at,id);
    if(!price)return;
    const cmd={type:'go',to:id},btn=node('button',''),label=node('span',name);
    const entry=card(m,id);
    const tip=id===m.lab&&!s.checked;
    label.append(node('small',!entry?'Transit':found(id)?(tip?'Check tip':'Logged'):
      available(s,id)?(tip?'File + tip':'New record'):'Sealed'));
    btn.append(label,node('b',price+' h'));
    btn.dataset.to=String(id);btn.disabled=quote(s,cmd)<0;
    btn.onclick=()=>act('tap',id);
    box.append(btn);
  });
}

function journal() {
  const box=el('notes');
  box.replaceChildren();
  for(const entry of m.cards){
    const a=node('article','');
    a.append(node('small',SITES[entry.id]));
    if(found(entry.id))a.append(node('b',entry.title));
    a.append(node('p',status(entry)));
    for(const c of clueAt(entry.id))a.append(node('p',c.statement,'verified'));
    if(found(entry.id))a.append(node('p',describe(m,noteAt(entry.id)),'order'));
    box.append(a);
  }
}
function evidence() {
  const box=el('clues');
  box.replaceChildren();
  const sequence=panel==='line';
  text('category',sequence?'Time clues':'Verified observations');
  for(const id of s.found){
    const a=node('article','');
    a.append(node('small',SITES[id]));
    if(sequence)a.append(node('p',describe(m,noteAt(id)),'order'));
    else{
      const clues=clueAt(id);
      if(!clues.length)continue;
      for(const clue of clues)a.append(node('b',clue.statement));
    }
    box.append(a);
  }
  if(!box.childElementCount)box.append(node('p','Investigate the gold files on the map.'));
  if(panel==='book')box.append(node('p',m.brief));
}
function cast() {
  pressed(el('cross'),crossing);
  text('cross',crossing?'Choose mode':'Rule out');
  text('instruction',crossing?'Select a courier to strike or restore. Switch to Choose mode to nominate.':
    'Select the courier matching all three observations. You can change your choice.');
  const box=el('people');
  box.replaceChildren();
  CAST.forEach((name,id)=>{
    const btn=node('button',''),picture=node('canvas',''),info=node('div','');
    picture.width=picture.height=96;
    portrait(picture.getContext('2d'),id);
    info.append(node('b',(who===id?'✓ ':'')+name),node('span',traits(id).join(' · ')));
    btn.append(picture,info);
    btn.classList.toggle('out',ruled.has(id));
    btn.classList.toggle('focus',index===id);
    btn.dataset.who=String(id);
    pressed(btn,who===id);
    btn.onclick=()=>act('pick',id);
    box.append(btn);
  });
}
function list(id) {
  const box=el(id);
  box.replaceChildren(...pins.map(i=>node('li',card(m,i).title+' · '+SITES[i])));
}
function timeline() {
  list('sequence');
  el('undo').disabled=!pins.length;
  const box=el('records');
  box.replaceChildren();
  m.cards.forEach(({id,title},i)=>{
    const b=node('button',''),pos=pins.indexOf(id);
    b.append(node('b',(pos<0?'':(pos+1)+' · ')+(found(id)?title:'Missing')),node('span',SITES[id]));
    b.disabled=!found(id);
    b.dataset.event=String(id);
    b.classList.toggle('focus',i===index);
    pressed(b,pos>=0);
    b.onclick=()=>act('pin',i);
    box.append(b);
  });
}
function filing() {
  text('suspect',who<0?'No courier nominated':CAST[who]+' · '+traits(who).join(' · '));
  list('account');
  text('missing',!complete(s)?'Collect all records and check the witness tip.':
    who<0?'Choose a courier from the registry.':pins.length!==m.cards.length?
    'Pin every record on the timeline.':'Filing closes this case. An incorrect report ends the attempt.');
  el('submit').disabled=!ready();
  el('review').disabled=!ready()||!s.time;
  text('opinion',opinion);
}

function refresh() {
  const {phase,tick,time:hours,at,checked}=s;
  Object.assign(html.dataset,{phase,tick,time:hours,stage,at,checked,who,panel,index,cursor,
    found:s.found.join(','),pins:pins.join(',')});
  text('time',hours);
  text('count',s.found.length+' / '+m.cards.length);
  text('truth',checked?'Checked':'Open');
  text('lead',checked?'Tip corrected':'Check at '+SITES[m.lab]);
  el('witness').classList.toggle('checked',checked);
  text('rumor',checked?m.reveal+' '+m.clues.find(c=>c.checked).statement+'.':m.rumor);
  const play=phase==='playing';
  panels.forEach((name,i)=>{
    show(pages[i],name===panel);
    pressed(el(name),panel===name);
  });
  show('field',play&&panel==='map');
  show('evidence',play&&panel!=='map');
  if(panel==='map'){
    position();
    if(play)field();
  }else{
    evidence();
    if(panel==='book')journal();
    if(panel==='cast')cast();
    if(panel==='line')timeline();
    if(panel==='file')filing();
  }
}
function phase() {
  input.cancel();hover=-1;then=null;clock.reset();
  const play=s.phase==='playing',paused=s.phase==='paused',won=s.phase==='won';
  const end=won||s.phase==='lost',brief=end||s.phase==='ready';
  sound.stop();
  if(play)sound.play(stage);
  if(end)sound.cue(s.phase);
  tour(stage,s.phase,won);
  text('title',m.name);
  text('number','Case '+String(stage+1).padStart(2,'0'));
  show('workspace',!paused);
  show('brief',brief);show('tabs',play);show('paused',paused);show('manage',play||paused);
  show('pause',play);show('witness',play||s.phase==='ready');
  if(brief){
    text('tag',end?'Bureau decision':'Dispatch · Vela');
    text('headline',won?'Case closed':end?'Case unresolved':'Night assignment');
    text('story',end?s.reason:m.brief);
    text('start',won?'Replay case':end?'Try again':'Open case →');
  }
  notify(play?'Investigate gold files. Numbers on rail lines give travel hours.':
    paused?'Press Enter to resume.':end?'':m.cards.length+' station files · '+m.limit+' hours available');
  refresh();
  if(paused)el('resume').focus();
  if(play)focus();
}
function choose(i,play) {
  stage=i;m=CASES[stage];s=createGame(i);
  panel='map';who=-1;pins=[];ruled=new Set();crossing=false;opinion='';
  cursor=m.start;index=0;
  if(!play)s.phase='ready';
  phase();
  if(play)sound.cue('start');
}
function submit(cmd) {
  if(!step(s,cmd)){
    const line=cmd.type==='go'?'Choose an affordable direct train.':cmd.type==='check'?
      'Investigate '+SITES[m.lab]+' first. Check the tip there.':cmd.type==='search'?
      'No open record at this stop. See Notes for requirements.':'Complete your evidence, courier and timeline first.';
    reject(complete(s)&&panel==='map'?'Evidence complete. Choose a courier and reconstruct the timeline.':line);
    return;
  }
  cursor=s.at;hover=-1;
  if(s.phase!=='playing'){panel='map';phase();return;}
  let line,cuename;
  if(cmd.type==='go'){
    line='Arrived at '+SITES[s.at]+'.';
    cuename='travel';
  }else if(cmd.type==='review'){
    line='Theory checked against the verified records.';
    cuename='verify';opinion=s.tip;
  }else if(cmd.type==='search'){
    const lab=s.at===m.lab;
    line=lab?'Check the tip here before you leave.':'Record added to Notes.';
    cuename=lab?'rumor':'clue';
  }else{
    line='Witness tip corrected. Read the verified observation in Couriers.';
    cuename='verify';
  }
  if(complete(s)&&cmd.type!=='review')line='Evidence complete. Choose a courier, build the timeline and open Report.';
  sound.cue(cuename);notify(line);
  refresh();focus();
}

function switchTo(name) {
  panel=name;index=0;crossing=false;hover=-1;
  if(panel==='map')cursor=s.at;
  sound.cue('select');
  notify('');
  refresh();focus();
}
function pick(id,strike) {
  index=id;
  if(strike){
    if(ruled.has(id))ruled.delete(id);else ruled.add(id);
    if(who===id)who=-1;
  }else{
    ruled.delete(id);who=id;
  }
  opinion='';sound.cue('mark');refresh();focus();
  notify(who<0?'No courier selected.':CAST[who]+' selected.');
}
function pin(i) {
  index=i;
  const entry=m.cards[i];
  if(!found(entry.id))return reject('Investigate '+SITES[entry.id]+' to unlock this event.');
  if(pins.includes(entry.id)){
    pins.splice(pins.indexOf(entry.id),1);sound.cue('undo');
  }else{pins.push(entry.id);sound.cue('pin');}
  opinion='';notify('');refresh();focus();
}
function act(action,id) {
  if(guide.open&&action!=='suspend')return;
  if(action==='suspend'){
    if(s.phase==='playing'){s.phase='paused';phase();}
    return;
  }
  if(action!=='hover')input.release();
  if(action==='pause'||(action==='use'&&s.phase==='paused')){
    if(s.phase==='playing'||s.phase==='paused'){
      s.phase=s.phase==='playing'?'paused':'playing';
      phase();
    }
    return;
  }
  if(action==='restart'&&s.phase!=='ready'){choose(stage,true);return;}
  if(s.phase!=='playing'){
    if(action==='use'){
      if(!el('advance').hidden)el('advance').click();else choose(stage,true);
    }
    return;
  }
  if(panels.includes(action))return switchTo(action);
  if(action==='cancel')return switchTo('map');
  if(action==='hover'){
    if(panel==='map'&&hover!==id){hover=id;position();}
    return;
  }
  const destination=action==='tap'?id:pointed();
  hover=-1;
  if(Object.hasOwn(offsets,action)){
    const [dx,dy]=offsets[action];
    if(panel==='map'){
      cursor=(cursor%3+dx+3)%3+3*((Math.floor(cursor/3)+dy+2)%2);
      position();focus();
    }else if(panel==='cast'||panel==='line'){
      const count=panel==='cast'?CAST.length:m.cards.length;
      index=(index+dx+dy+count)%count;
      refresh();focus();
    }
    return;
  }
  if(panel==='map'){
    if(action==='tap'||action==='use'){
      const to=destination;
      cursor=to;position();
      if(to===s.at)return notify('You are here. Use Investigate to collect a record.');
      return submit({type:'go',to});
    }
    if(action==='search'||action==='check')return submit({type:action});
  }else if(panel==='cast'){
    if(action==='cross'){crossing=!crossing;refresh();focus();}
    else if(action==='pick'||action==='use'||action==='search')
      pick(action==='pick'?id:index,crossing||action==='search');
  }else if(panel==='line'){
    if(action==='pin'||action==='use')return pin(action==='pin'?id:index);
    if((action==='undo'||action==='search')&&pins.length){
      pins.pop();opinion='';sound.cue('undo');refresh();focus();
    }
  }else if(panel==='file'){
    if(action==='use'||action==='submit')submit(report('file'));
    else if(action==='review'||action==='search'){
      if(!s.time)return reject('No hours left for a review. You can still file.');
      submit(report('review'));
    }
  }
}
for(const id of [...panels,'pause','restart','search','check','cross','undo','review','submit'])
  el(id).onclick=()=>act(id);
el('return').onclick=()=>act('map');
el('resume').onclick=()=>act('pause');
el('start').onclick=()=>choose(stage,true);
el('back').onclick=()=>choose(stage,false);
el('help').onclick=()=>{input.cancel();act('suspend');guide.showModal();};
guide.addEventListener('close',input.cancel);
el('sound').onclick=async()=>{
  if(sound.enabled)sound.disable();
  else if(await sound.enable()){if(s.phase==='playing')sound.play(stage);}
  else notify('Sound unavailable. The investigation can continue.');
  el('sound').setAttribute('aria-pressed',String(sound.enabled));
  text('sound',sound.enabled?'♫ On':'♫ Sound');
};

function frame(now) {
  input.poll(now);
  const seconds=then===null?0:Math.max(0,(now-then)/1000);
  then=now;
  if(s.phase==='playing'&&panel==='map'&&!motion.matches){
    const ticks=clock.advance(seconds,()=>{time=(time+1000/24)%120000;});
    if(ticks.steps)render();
  }
  requestAnimationFrame(frame);
}
choose(0,false);
html.dataset.ready='true';
requestAnimationFrame(frame);
registerOffline({
  canReload:()=>s.phase==='ready'&&!guide.open,
  onStatus:({state,message})=>{
    el('offline').dataset.state=state;el('offline').title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  },
});
