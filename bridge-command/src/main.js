// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {MISSIONS,HZ,logbook} from './missions.js';
import {STATIONS,COST,createGame,step,order,denied,task,distance,range,demand,barred,powered} from './game.js';
import {createTour} from './tour.js';
import {draw,portrait,labelAt} from './art.js';
import {createAudio} from './audio.js';
import {registerOffline} from './offline.js';
import {attach} from './input.js';

const $=id=>document.getElementById(id);
function text(id,value){
  if($(id).textContent!==value)$(id).textContent=value;
}
function make(type,parent,value=''){
  const node=document.createElement(type);
  if(value)node.textContent=value;
  parent.append(node);
  return node;
}
const board=$('chart'),ctx=board.getContext('2d',{alpha:false});
const data=document.documentElement.dataset,guide=document.querySelector('dialog');
const clock=new FixedClock({step:1/HZ,maxSteps:5,maxFrame:.25});
const audio=createAudio(),book=logbook(()=>window.localStorage);
let s,last,notice='',expires=0;
const controls=attach(action,()=>s?.phase);
const tour=createTour('bridge-command',MISSIONS,m=>'Complete '+m.sites.length+' tasks in '+m.limit/HZ+' s',index=>brief(index));
const play=()=>s.phase==='playing',done=()=>s.phase==='won'||s.phase==='lost';
const upper=name=>name[0].toUpperCase()+name.slice(1);
const names=['Eno','Mira','Kel','Uma'];
const colors=['#64f7df','#baa4ff','#ff728a','#ffcf63'];
const stations=[
  [['course','Course','Q'],['hold','Hold','W']],
  [['scan','Link','E'],['ping','Echo','F']],
  [['pulse','Pulse','Space'],['ward','Ward','D']],
  [['patch','Repair','H'],['equal','Balance','0']],
];
const buttons={},panels=[];
for(const [i,key] of STATIONS.entries()){
  const panel=make('div',$('stations'));
  panels.push(panel);
  panel.className='station';
  panel.style.setProperty('--accent',colors[i]);
  const row=make('div',panel),face=make('div',row),watch=make('div',$('watch'));
  row.className='officer';face.className='portrait';
  for(const parent of [face,watch]){
    const canvas=make('canvas',parent);
    canvas.width=canvas.height=100;
    portrait(canvas.getContext('2d'),key);
  }
  make('span',watch,names[i]);
  const name=make('div',face);
  make('strong',name,names[i]);
  make('span',name,upper(key));
  const power=make('button',row);
  power.dataset.do='focus'+i;
  power.className='power';
  power.setAttribute('aria-label','Power to '+key);
  make('span',power);
  power.append(' +');
  make('kbd',power,' '+(i+1));
  const details=make('div',panel);
  details.className='details';
  for(const [op,label,k] of stations[i]){
    const b=make('button',details);
    b.dataset.do=op;b.dataset.label=label;
    make('span',b,label);
    make('kbd',b,' '+k);
  }
}
for(const b of document.querySelectorAll('[data-do]')){
  const op=b.dataset.do;
  buttons[op]=b;
  b.onclick=()=>action(op);
}
const command=op=>op.startsWith('focus')?{op:'focus',id:Number(op.at(-1))}:{op};
function dispatch(cmd){
  if(!play()||guide.open)return;
  if(order(s,cmd)){
    notice='';
    audio.cue(s.event);
  }else{
    notice=denied(s,cmd);expires=s.tick+36;
  }
  present();
  board.focus({preventScroll:true});
}
function brief(stage){
  if(!Number.isInteger(stage)||!MISSIONS[stage]||$('stage-choice').options[stage].disabled)return;
  audio.stop();
  s=createGame(stage);
  s.phase='briefing';
  transition();
}
function start(){
  audio.stop();
  s=createGame(s.stage);
  transition();
  audio.play(s.stage);audio.cue('go');
}
function pause(){
  if(!play())return;
  s.phase='paused';
  audio.stop();
  transition();
}
function resume(){
  if(s.phase!=='paused')return;
  s.phase='playing';
  transition();
  audio.play(s.stage);
}
function action(op){
  if(op==='suspend'){pause();return;}
  if(guide.open)return;
  if(op==='pause'){
    if(play())pause();else resume();
  }else if(op==='retry'&&s.phase!=='briefing')start();
  else if(op==='back'&&!play())brief(s.stage);
  else if(op==='enter'){
    if(s.phase==='paused')resume();
    else if(done()&&!$('advance').hidden)brief(Number($('advance').value));
    else if(!play())start();
  }else if(op==='previous'||op==='following'){
    if(s.phase==='briefing')brief(s.stage+(op==='previous'?-1:1));
  }else if(play())dispatch(command(op));
}

function recap(){
  const m=MISSIONS[s.stage],won=s.phase==='won';
  if(won)book.save(s);
  const {best,echo}=book.read(s.stage);
  text('chapter',done()?s.note:'Captain’s orders');
  text('briefing',won?m.report:s.phase==='lost'?'The watch ended at '+s.sites[s.goal].name+'. You can retry from the start of this sector.':m.brief);
  text('tip',won&&s.sites.at(-1).done?'Echo · '+m.find:m.tip);
  text('record',(best?'Best · '+best+' points':'No crossing logged')+
    (echo?' · Echo recovered':' · Optional Echo +450')+(book.temporary?' · session only':''));
  $('results').hidden=!done();
  $('results').replaceChildren();
  if(done()){
    for(const [k,v] of [['Time',(s.tick/HZ).toFixed(1)+' s'],['Groups saved',s.saved],
      ['Drones disabled',s.kills],['Hull',Math.ceil(s.ship.hull)+'%'],['Score',s.score]]){
      const row=make('div',$('results'));
      row.append(k);make('b',row,String(v));
    }
  }
  $('route').replaceChildren();
  for(const [i,site] of m.sites.entries()){
    const item=make('span',$('route'),(i+1)+' · '+site.name);
    item.className=s.sites[i].done?'past':s.goal===i?'now':'';
  }
}
function transition(){
  controls.clear();clock.reset();notice='';
  const pauseOpen=s.phase==='paused',duty=play()||pauseOpen;
  tour(s.stage,s.phase,s.phase==='won');
  for(const id of ['crew','meters','tools'])$(id).hidden=!duty;
  for(const id of ['brief','info','route'])$(id).hidden=duty;
  $('watch').hidden=done();
  $('back').hidden=!done();
  $('pause').hidden=!play();
  $('pit').hidden=!pauseOpen;
  text('number','Watch '+String(s.stage+1).padStart(2,'0'));
  text('name',MISSIONS[s.stage].name);
  text('start',done()?'Retry sector':'Take command →');
  if(!duty)recap();
  present();
  if(play()){
    board.focus({preventScroll:true});
    scrollTo(0,0);
  }else if(pauseOpen)$('resume').focus({preventScroll:true});
  else if(done())$('chapter').scrollIntoView({block:'nearest'});
  last=performance.now();
}
function instruments(){
  const p=s.ship,site=s.sites[s.goal];
  for(const [id,value] of [['hull',p.hull],['shield',p.shield],['charge',s.charge]]){
    text(id,String(Math.ceil(value)));
    const cell=$(id).parentNode;
    cell.classList.toggle('low',value<25);
    cell.style.setProperty('--level',value+'%');
  }
  for(const [op,b] of Object.entries(buttons)){
    const reason=denied(s,command(op));
    b.setAttribute('aria-disabled',String(!!reason));
    b.title=reason||'';
    if(op.startsWith('focus')){
      const i=Number(op.at(-1)),n=s.power[i];
      b.firstChild.textContent='▰'.repeat(n)+'▱'.repeat(4-n);
      b.setAttribute('aria-label',upper(STATIONS[i])+' power '+n+' of 4. Add a cell');
      panels[i].classList.toggle('need',i===demand(s)&&!powered(s));
    }else if(b.dataset.label){
      const remaining=s.cool[op];
      const cost=COST[op];
      b.firstChild.textContent=op==='scan'?(s.link?site.progress+'%':task(s)[0]):
        b.dataset.label+(remaining?' '+Math.ceil(remaining/HZ)+'s':cost?' '+cost:'');
      b.classList.toggle('ready',!reason&&(op==='scan'||op==='pulse'||op==='ping'||
        op==='course'&&s.course!==s.target));
    }
  }
  const f=s.foes[s.lock];
  const nearest=s.foes.filter(f=>f.hp).map(f=>distance(f,p));
  text('contact',f?'Lock · '+f.kind+' '+Math.ceil(distance(p,f))+' km':
    nearest.length?'Nearest · '+Math.ceil(Math.min(...nearest))+' km':'All clear');
  const zone=s.zones.find(z=>distance(p,z)<=z.r);
  text('telemetry','Selected · '+s.sites[s.target].name+'   /   Pulse '+range(s)+' km'+
    (s.field?'   /   Ward '+Math.ceil(s.field/HZ)+' s':'')+
    (s.tow?'   /   Passengers aboard':'')+(zone?'   /   '+upper(zone.kind):''));
}
function advice(){
  const site=s.sites[s.goal],[verb,,reach]=task(s);
  if(s.target!==s.goal)return 'Selected '+s.sites[s.target].name+'. Choose Objective to return to '+site.name+'.';
  if(s.course!==s.goal&&!s.link)return 'Choose Course to approach '+site.name+'.';
  if(!powered(s))return 'Add power to '+upper(STATIONS[demand(s)])+' until it has 3 cells.';
  if(barred(s))return 'Pulse drones within 195 km of '+site.name+' to open the link.';
  if(distance(s.ship,site)>reach)return (s.link?'Link held · ':'')+'Follow '+site.name+' within '+reach+' km.';
  if(!s.link)return 'In range · Choose '+verb+' at Science.';
  if(site.kind==='ark')return 'Protect the ark · '+site.health+'% integrity. Stay close.';
  if(site.kind==='anomaly'&&site.progress<50)return 'Surge at 50% · Raise a Ward.';
  return 'Link open · Stay within '+reach+' km.';
}
function present(){
  const p=s.ship,site=s.sites[s.goal];
  draw(ctx,s);
  Object.assign(data,{stage:s.stage,phase:s.phase,tick:s.tick,hull:p.hull,shield:p.shield,charge:s.charge,
    x:p.x,y:p.y,course:s.course,target:s.target,lock:s.lock,goal:s.goal,need:demand(s),power:s.power.join(''),
    link:s.link,kind:site.kind,progress:site.progress,score:s.score,field:s.field,saved:s.saved,kills:s.kills});
  const seconds=Math.ceil((s.limit-s.tick)/HZ);
  text('timer',Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
  $('timer').style.color=seconds<=20?'var(--pink)':'';
  $('bar').style.setProperty('--level',site.progress+'%');
  text('orders',task(s)[0]+' · '+site.name);
  text('readout',Math.ceil(distance(p,site))+' km · '+site.progress+'%');
  if(play()||s.phase==='paused'){
    instruments();
    text('hint',advice());
    text('message',notice&&s.tick<expires?notice:s.note);
  }else{
    text('hint',done()?s.note:'Follow the gold marker. Your ship is the mint arrow.');
    text('message',done()?'Hull '+Math.ceil(p.hull)+'% · Shield '+Math.ceil(p.shield)+'%':s.note);
    const zones=[...new Set(s.zones.map(z=>z.kind))];
    text('info',s.foes.length+' drone'+(s.foes.length===1?'':'s')+' · '+
      (zones.length?zones.map(upper).join(' · '):'Clear space')+' · '+(s.limit/HZ)+' second window');
  }
}

board.addEventListener('click',e=>{
  if(!play()||e.detail===0)return;
  const rect=board.getBoundingClientRect();
  const scale=Math.min(rect.width/960,rect.height/540);
  const x=Math.round((e.clientX-rect.x-rect.width/2)/scale+480);
  const y=Math.round((e.clientY-rect.y-rect.height/2)/scale+270);
  if(x<0||y<0||x>960||y>540)return;
  const point={x,y};
  // Captions sit above the markers. For overlapping marker radii use
  // the nearest centre, then the drawing order for equally near drones.
  const id=labelAt(x,y);
  if(id!==-1)return dispatch({op:'select',id});
  const sites=s.sites.map((site,i)=>({site,i,d:distance(site,point)})).filter(r=>r.d<33);
  sites.sort((a,b)=>a.d-b.d||Number(a.site.done)-Number(b.site.done));
  let best=sites[0]?.d??Infinity,foe=-1;
  s.foes.forEach((f,i)=>{
    if(!f.hp)return;
    const d=distance(f,point);
    if(d<27&&d<=best){foe=i;best=d;}
  });
  if(foe!==-1)return dispatch({op:'track',id:foe});
  if(sites.length)return dispatch({op:'select',id:sites[0].i});
  dispatch({op:'plot',x,y});
});

function frame(now){
  controls.poll();
  if(play()){
    const elapsed=Math.max(0,now-last)/1000;
    last=Math.max(now,last);
    const {steps}=clock.advance(elapsed,()=>{
      if(step(s)&&s.event)audio.cue(s.event);
    });
    if(done())transition();
    else if(steps)present();
  }
  requestAnimationFrame(frame);
}
$('start').onclick=()=>{if(done()||s.phase==='briefing')start();};
$('restart').onclick=start;
$('pause').onclick=pause;
$('resume').onclick=resume;
$('back').onclick=$('exit').onclick=()=>brief(s.stage);
$('help').onclick=()=>{pause();controls.clear();guide.showModal();};
$('close').onclick=()=>guide.close();
guide.onclose=()=>{controls.clear();if(s.phase==='paused')$('resume').focus();};
$('sound').onclick=async()=>{
  if(audio.enabled)audio.disable();
  else if(await audio.enable()&&play())audio.play(s.stage);
  $('sound').setAttribute('aria-pressed',String(audio.enabled));
  if(play())board.focus({preventScroll:true});
};
brief(0);
data.ready='true';
requestAnimationFrame(frame);
registerOffline({canReload:()=>s.phase==='briefing',onStatus:({state,message})=>{
  $('offline').dataset.state=state;
  text('offline',state==='ready'?'Offline ready':message);
}});
