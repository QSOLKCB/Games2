// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {MAPS,at,X,Y,W,H,hearth,objective} from './maps.js';
import {RATE,FRAMES,KITS,MODS,BASES,price,names,refitCost,LIMITS} from './rules.js';
import {createGame,step,order,owned,squad,keep,baseAt,online,factory,population,ringing,mapOf} from './game.js';
import {renderer,position,pick} from './render.js';
import {drawMech} from './art.js';
import {attach,point} from './input.js';
import {createAudio} from './audio.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const board=el('board'),guide=el('guide'),html=document.documentElement;
const sound=createAudio(), paint=renderer(board,matchMedia('(prefers-reduced-motion: reduce)').matches);
const input=attach(board,guide,act);
const clock=new FixedClock({step:1/RATE,maxFrame:.12,maxSteps:6});
const tour=createTour('mech-rts',MAPS,objective,choose);
const parts=['frame','kit','mod'], choices=[FRAMES,KITS,MODS], speeds=[1,2,4,.5];
const orders={march:'March',rush:'Rush',hold:'Hold',vent:'Vent'};
const offsets={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
let s,v,then,padChoice;
function text(id,value) {
  if(el(id).textContent!==String(value))el(id).textContent=value;
}
const info=value=>text('message',value);
function clear() {
  input.cancelDrag();
  v.box=null;v.build=null;v.command=null;v.assign=false;
  padChoice?.classList.remove('pad');padChoice=null;
}
function portrait() {
  const art=el('portrait'),c=art.getContext('2d');
  c.clearRect(0,0,art.width,art.height);
  c.fillStyle='#ffe6a1';c.beginPath();c.arc(152,86,77,0,Math.PI*2);c.fill();
  for(const [x,y,k,frame,kit,mod,side] of [[54,86,1.8,'swift','arc','jets',0],
    [243,82,2,'spire','beam','sink',1],[146,79,2.8,'atlas','arc','veil',0]]){
    c.save();c.translate(x,y);c.scale(k,k);
    drawMech(c,{frame,kit,mod,side,moving:false,facing:side?-1:1},0);c.restore();
  }
}
function design() {
  const d=v.design,[frame,kit,mod]=d;
  const c=el('model').getContext('2d');
  c.clearRect(0,0,90,92);c.save();c.translate(45,46);c.scale(1.6,1.6);
  drawMech(c,{frame,kit,mod,side:0,moving:false,facing:1},0);c.restore();
  parts.forEach((id,i)=>text(id,choices[i][d[i]].name));
  const f=FRAMES[frame],k=KITS[kit];
  text('stats',f.hp+' HP · '+(k.reach+f.reach)+' range · '+k.heat+' heat · '+({veil:'+55 shield',jets:'Quick',sink:'Cool'})[mod]);
  text('train','Assemble '+price(d));text('refit','Refit '+refitCost(d));
}
function choose(stage,play){
  const settings=el('mode').value==='skirmish'?{skirmish:true,stock:+el('stock').value,style:el('style').value}:{};
  s=createGame(stage,settings);
  if(!play)s.phase='ready';
  v={cursor:hearth(0),factory:keep(s,0).id,design:['swift','arc','jets'],speed:1};
  clock.reset();design();phase();
}
function phase(){
  input.cancel();clear();then=null;
  const {stage}=s,m=mapOf(s),playing=s.phase==='playing',paused=s.phase==='paused',won=s.phase==='won';
  const end=won||s.phase==='lost';
  sound.stop();
  if(playing)sound.play(stage);
  if(end)sound.cue(won?'win':'lose');
  tour(stage,s.phase,won&&!s.skirmish);
  if(s.skirmish)el('advance').hidden=true;
  el('options').hidden=!s.skirmish;
  el('brief').hidden=playing||paused;el('controls').hidden=!el('brief').hidden;
  el('pause-panel').hidden=!paused;
  for(const id of ['pause','speed','restart','back'])el(id).disabled=s.phase==='ready';
  el('pause').disabled=!playing&&!paused;
  el('speed').disabled=!playing;
  text('pause',paused?'Resume':'Pause');
  text('island',(stage+1)+' · '+m.name);
  text('title',end?(won?'Island won':'Island lost'):m.name);
  text('story',end?s.reason+'. Notes '+s.teams[0].notes+' to '+s.teams[1].notes+'.':m.story);
  text('start',won?'Play again':end?'Retry':'Launch');
  info(end?s.reason:paused?'Paused':playing?m.story:'Command the jade machines. Outscore the coral choir.');
  if(playing)board.focus({preventScroll:true});
  refresh();
}
function workshops() {
  return s.bases.filter(b=>factory(s,0,b.id)&&online(b));
}
function refresh(){
  const t=s.teams[0],r=s.teams[1],units=owned(s,0),list=squad(s,0);
  const count=population(s,0);
  let b=factory(s,0,v.factory);
  if(!b&&keep(s,0)){b=keep(s,0);v.factory=b.id;}
  const q=b?.queue[0];
  const data={phase:s.phase,stage:s.stage,tick:s.tick,speed:v.speed,selected:list.length,glass:t.glass,
    notes:t.notes,rival:r.notes,units:units.length,queue:count-units.length,workshop:v.factory,beat:s.beat,
    hp:keep(s,0)?.hp??0,bases:s.bases.filter(a=>!a.side).length,heat:units.reduce((n,u)=>n+u.heat,0)};
  for(const [name,value] of Object.entries(data))html.dataset[name]=value;
  text('us',t.notes);text('them',r.notes);text('speed',v.speed+'×');
  text('time',Math.floor((s.limit-s.tick)/600)+':'+String(Math.floor((s.limit-s.tick)%600/10)).padStart(2,'0'));
  text('beat','Next bell · '+(ringing(s)/RATE).toFixed(1)+'s');
  el('ring').style.width=100*(1-ringing(s)/s.period)+'%';
  text('glass','◆ '+t.glass+' glass');text('pop',count+' / '+LIMITS.frames+' frames');
  text('roster',!list.length?'Choose a squad or tap a machine':list.length===1?
    names([list[0].frame,list[0].kit,list[0].mod])+' · '+list[0].hp+' HP':
    list.length+' selected · '+list.filter(u=>u.lock).length+' overheated');
  text('vent',t.vent?'Vent '+Math.ceil(t.vent/RATE)+'s':'Vent 15');
  for(let i=0;i<2;i++)text('wing'+i,'Wing '+(i+1)+' · '+t.wings[i].length);
  for(const id of ['march','rush','hold','vent','assign','refit'])
    el(id).disabled=!list.length||(id==='refit'&&list.length!==1)||(id==='vent'&&t.vent>0);
  if(b){
    text('factory',BASES[b.kind].name+' '+(X(b.cell)+1)+'/'+(Y(b.cell)+1)+' ›');
    text('job',!online(b)?'Link broken':q?FRAMES[q.design[0]].name+' '+Math.floor(100*(1-q.left/q.work))+'% · '+b.queue.length+'/3':'Queue empty');
    el('cancel').disabled=!q;
  }
  for(const id of ['march','rush','tap','prism','bay','aegis','assign'])
    el(id).setAttribute('aria-pressed',String(v.command===id||v.build===id||(id==='assign'&&v.assign)));
  paint(s,v);
}
function select(ids){
  if(!order(s,0,{kind:'select',ids}))return;
  clear();if(ids.length)sound.cue('select');
  info(ids.length?'Tap a destination, or choose an order.':'Selection cleared');
}
function send(kind,cell){
  const ids=s.teams[0].ids;
  if(order(s,0,{kind,cell,ids})){
    clear();sound.cue(kind==='vent'?'mend':'move');
    info(orders[kind]+' · '+ids.length+' machines');
  }else info(kind==='vent'?'Vent needs heat, a ready coil and 15 glass.':'Choose connected ground and a live squad.');
}
function tap(p){
  v.cursor=p.cell;
  if(v.build){
    if(!order(s,0,{kind:'build',type:v.build,cell:p.cell})){
      info('Use a highlighted site with enough glass. Taps require violet vents.');return;
    }
    info(BASES[v.build].name+' under construction');clear();sound.cue('build');return;
  }
  if(v.command)return send(v.command,p.cell);
  const ids=s.teams[0].ids;
  const b=baseAt(s,p.cell);
  if(!p.alternate&&b&&!b.side){
    if(factory(s,0,b.id))v.factory=b.id;
    clear();info(BASES[b.kind].name+' · '+b.hp+' HP · '+(b.building?'Building':online(b)?'Linked':'Link broken'));return;
  }
  const id=pick(s,p);
  if(id&&!p.alternate)return select(p.add?[...new Set([...ids,id])]:[id]);
  if(ids.length)return send('march',p.cell);
  info('Select a machine or press All to command the squad.');
}
function group({a,b,add}){
  const ids=owned(s,0).filter(u=>{
    const {x,y}=position(u);
    return (x-a.x)*(x-b.x)<=0&&(y-a.y)*(y-b.y)<=0;
  }).map(u=>u.id);
  select(add?[...new Set([...s.teams[0].ids,...ids])]:ids);
}
function focusPad(action){
  const buttons=[...document.querySelectorAll('main button:enabled')].filter(b=>b.offsetWidth>0&&b.id!=='help');
  if(!buttons.length)return;
  if(action==='action'){
    if(buttons.includes(padChoice))padChoice.click();
    return;
  }
  const index=buttons.indexOf(padChoice);
  padChoice?.classList.remove('pad');
  padChoice=buttons[(buttons.length+index+(action==='next'?1:index<0?0:-1))%buttons.length];
  padChoice.classList.add('pad');padChoice.scrollIntoView({block:'nearest'});
}
function act(action,p){
  if(guide.open&&action!=='suspend')return;
  if(action==='suspend'){
    if(s.phase==='playing'){s.phase='paused';phase();}
    return;
  }
  if(['previous','next','action'].includes(action)){focusPad(action);return;}
  if(action==='pause'||(action==='use'&&s.phase==='paused')){
    if(['playing','paused'].includes(s.phase)){s.phase=s.phase==='paused'?'playing':'paused';phase();}
    return;
  }
  if(action==='restart'&&s.phase!=='ready'){choose(s.stage,true);return;}
  if(action==='use'&&s.phase!=='playing'){
    if(!el('advance').hidden)el('advance').click();else choose(s.stage,true);
    return;
  }
  if(s.phase!=='playing')return;
  if(action==='hover'){v.cursor=p;return;}
  const ids=s.teams[0].ids;
  if(action==='box')v.box=p;
  else if(action==='tap'&&p?.cell!==undefined)tap(p);
  else if(action==='use')tap(point(v.cursor));
  else if(action==='group')group(p);
  else if(Object.hasOwn(offsets,action)){
    const [dx,dy]=offsets[action];
    v.cursor=at(Math.min(W-1,Math.max(0,X(v.cursor)+dx)),Math.min(H-1,Math.max(0,Y(v.cursor)+dy)));
    board.focus({preventScroll:true});
  }else if(action==='rally')select(owned(s,0).map(u=>u.id));
  else if(action==='clear'){input.cancelDrag();select([]);}
  else if(action==='speed')v.speed=speeds[(speeds.indexOf(v.speed)+1)%speeds.length];
  else if(action==='assign'){clear();v.assign=true;info('Choose a wing to remember the current selection.');}
  else if(action==='wing0'||action==='wing1'){
    const wing=+action.at(-1);
    if(v.assign||p===true){
      info(order(s,0,{kind:'assign',wing,ids})?'Wing saved':'Select machines first.');clear();
    }else select(s.teams[0].wings[wing]);
  }else if(action==='factory'){
    const list=workshops();
    const b=list[(list.findIndex(a=>a.id===v.factory)+1)%list.length];
    if(b){v.factory=b.id;v.cursor=b.cell;info('Workshop · '+BASES[b.kind].name);}
  }else if(parts.includes(action)){
    const n=parts.indexOf(action),values=Object.keys(choices[n]);
    v.design[n]=values[(values.indexOf(v.design[n])+1)%values.length];design();
    info(names(v.design));
  }else if(['train','cancel','refit'].includes(action)){
    const a=action==='refit'?{kind:action,ids,design:v.design}:{kind:action,id:v.factory,design:v.design};
    if(order(s,0,a)){
      sound.cue('build');info(({train:'Assembly paid',cancel:'Last job cancelled',refit:'Machine refitted'})[action]);
    }else info(action==='refit'?'Match one nearby frame, change its tool or module and check glass.':'Check glass, workshop link, queue and frame capacity.');
  }else if(Object.hasOwn(BASES,action)){
    clear();v.build=action;
    info(BASES[action].name+' · '+BASES[action].cost+' glass · '+(action==='tap'?'Pick a violet vent.':'Choose a marked site.'));
  }else if(Object.hasOwn(orders,action)&&ids.length){
    if(action==='vent'||action==='hold')send(action);
    else{clear();v.command=action;info(orders[action]+' · Choose a destination.');}
  }
  refresh();
}

for(const key of ['tap','bay','prism','aegis']){
  const button=document.createElement('button');
  button.id=key;button.textContent=BASES[key].name+' '+BASES[key].cost;
  el('structures').append(button);
}
for(const id of ['pause','restart','speed',...Object.keys(orders),'rally','clear','assign','wing0','wing1',
    'factory','train','refit','cancel',...parts,'tap','bay','prism','aegis'])el(id).onclick=()=>act(id);
for(const id of ['mode','style','stock'])el(id).onchange=()=>choose(s.stage,false);
el('start').onclick=()=>choose(s.stage,true);
el('back').onclick=()=>choose(s.stage,false);
el('resume').onclick=()=>act('pause');
el('help').onclick=()=>{input.cancel();act('suspend');guide.showModal();};
guide.addEventListener('close',input.cancel);
el('sound').onclick=async()=>{
  if(sound.enabled)sound.disable();
  else if(await sound.enable()){if(s.phase==='playing')sound.play(s.stage);}
  else info('Sound could not start on this device.');
  el('sound').setAttribute('aria-pressed',String(sound.enabled));
  text('sound',sound.enabled?'♫ On':'♫ Sound');
};
function frame(now){
  input.poll(now);
  const seconds=then===null?0:Math.max(0,(now-then)/1000);
  then=now;
  if(s.phase==='playing'){
    const tick=s.tick,count=s.teams[0].ids.length;
    clock.advance(seconds,()=>step(s,sound.cue),v.speed);
    if(s.phase!=='playing')phase();
    else if(s.tick!==tick){
      if(count&&!s.teams[0].ids.length)clear();
      refresh();
    }
  }
  requestAnimationFrame(frame);
}
portrait();choose(0,false);html.dataset.ready='true';requestAnimationFrame(frame);
registerOffline({
  canReload:()=>s.phase==='ready'&&!guide.open,
  onStatus:({state,message})=>{
    el('offline').dataset.state=state;el('offline').title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  }
});
