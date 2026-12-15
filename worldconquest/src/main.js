// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {MAPS,HOUSES,objective} from './maps.js';
import {createGame,step,inspect,owned,adjacent,income,score,offer,MAX_UNITS} from './game.js';
import {attach,offsets} from './input.js';
import {draw} from './render.js';
import {createAudio} from './audio.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const html=document.documentElement;
const el=id=>document.getElementById(id);
const text=(id,value)=>{el(id).textContent=value;};
const show=(id,on)=>{el(id).hidden=!on;};
const notify=message=>text('message',message);
const board=el('board'),ctx=board.getContext('2d'),guide=el('guide');
const sound=createAudio(),input=attach(board,guide,act);
const tour=createTour('worldconquest',MAPS,objective,choose);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new FixedClock({step:1/24,maxFrame:.125,maxSteps:3});
const focus=()=>board.focus({preventScroll:true});
const flags=['#47e2c2','#ff8874','#ceb1ff','#ffd274'];
const economic=['recruit','fort','market','buy','sell','pact1','pact2','pact3'];
let s,stage,map,practice,campaign=0,selected,cursor,target,n,transfer,hover=-1;
let time=0,then=null,flash=0,editing=false;
const source=()=>s.lands[selected];
const dest=()=>s.lands[target];
const owner=l=>HOUSES[l.owner]??'Free';
const locationName=i=>String.fromCharCode(65+i%6)+(1+Math.floor(i/6));
const describe=l=>[l.terrain,l.seat>=0?'capital':'',l.building,s.marks.includes(l.id)?'★':''].filter(Boolean).join(' · ');
const maxSend=to=>Math.min(source().units-1,s.lands[to].owner===0?MAX_UNITS-s.lands[to].units:MAX_UNITS);
const move=(to=target,count=n)=>({type:'move',from:selected,to,n:count});
function command(type) {
  if(type.startsWith('pact'))return {type:'pact',with:Number(type.at(-1))};
  return ['recruit','fort','market'].includes(type)?{type,at:selected}:{type};
}
function render() {
  const active=s.phase==='playing';
  const picks=active&&target<0?adjacent(s,selected).filter(i=>
    (s.lands[i].owner===0)===transfer&&inspect(s,0,move(i,1))):[];
  draw(ctx,s,{time:motion.matches?0:time,selected:active?selected:-1,target:active?target:-1,
    cursor:active?cursor:-1,objectives:map.marks,picks,flash:active&&flash?[selected]:[]});
}
function position() {
  html.dataset.cursor=String(cursor);
  const i=hover>=0?hover:cursor,l=s.lands[i];
  text('position',locationName(i)+(l?' · '+l.name+' · '+owner(l)+' · '+describe(l):' · Open sea'));
  render();
}
function weather() {
  if(!map.weather)return 'Fair winds';
  const next=Math.ceil(s.round/map.weather)*map.weather;
  if(next>s.limit)return 'Fair winds';
  const lane=map.lanes[(next/map.weather-1)%map.lanes.length].map(locationName).join('–');
  return next===s.round?lane+' closed':lane+' closes in round '+next;
}
function standings() {
  const box=el('standings');
  box.replaceChildren();
  for(const t of s.teams){
    const id=t.id,lands=owned(s,id).length;
    const card=document.createElement('div'),name=document.createElement('b');
    const count=document.createElement('span'),info=document.createElement('small');
    card.style.setProperty('--flag',flags[id]);
    name.textContent=HOUSES[id];
    count.textContent=lands?score(s,id)+' / '+s.need:'Out';
    info.textContent=(id?t.policy:'You')+' · '+lands+' land'+(lands===1?'':'s');
    card.append(count,name,info);
    box.append(card);
  }
}
function preview() {
  const q=inspect(s,0,move()).contest,l=dest();
  text('dest','→ '+l.name+' · '+owner(l));
  text('count','Send '+n+' of '+source().units);
  el('minus').disabled=n<=1;
  el('plus').disabled=n>=maxSend(target);
  show('chance',!!q);
  if(q){
    text('odds',q.wins+' / 64 wins · '+(100*q.wins/64).toFixed(1)+'%');
    el('chance').value=q.wins;
    const bonus=[q.ridge?'1 ridge':'',q.crown?'1 crown':'',q.fort?'2 fort':''].filter(Boolean);
    text('formula','Wind '+q.attack+' ('+n+' + '+q.support+' support) vs guard '+q.guard+
      ' ('+[l.units,...bonus].join(' + ')+'). Both roll 1–8. Ties defend.');
    text('stakes','Win with '+q.occupy+' here. Lose '+q.retreat+' on retreat, leaving '+q.defended+(q.defended===1?' guard.':' guards.'));
    text('commit','Contest · 1 grain');
  }else{
    text('odds','Friendly transfer · No roll');
    text('formula',source().name+' keeps '+(source().units-n)+'. '+l.name+' will have '+(l.units+n)+'.');
    text('stakes','One order · No grain cost');
    text('commit','Move units');
  }
}
function economy() {
  el('transfer').setAttribute('aria-pressed',String(transfer));
  el('transfer').disabled=!adjacent(s,selected).some(i=>s.lands[i].owner===0&&inspect(s,0,move(i,1)));
  for(const id of economic){
    const cmd=command(id),btn=el(id);
    btn.disabled=!inspect(s,0,cmd);
    if(cmd.type!=='pact')continue;
    const terms=offer(s,0,cmd.with);
    show(id,!!terms);
    if(!terms)continue;
    const info=document.createElement('small');
    info.textContent=terms.left?'Active · '+terms.left:terms.wait?'Wait · '+terms.wait:terms.price+' gold';
    btn.replaceChildren(HOUSES[cmd.with],info);
  }
}
function refresh() {
  const {phase,round,tick,skirmish}=s;
  const {gold,grain,actions}=s.teams[0];
  Object.assign(html.dataset,{phase,stage,round,tick,score:score(s,0),gold,grain,actions,
    selected,cursor,target,n,skirmish,seed:s.seed,style:s.style});
  text('title',String(stage+1).padStart(2,'0')+' · '+map.name);
  text('round','Round '+round+' / '+s.limit);
  text('weather',weather());
  text('mode',(skirmish?'Skirmish · '+s.style:'Campaign')+' · Seed '+s.seed);
  standings();
  if(phase==='playing'){
    const earnings=income(s,0);
    text('actions',actions+' / 3');
    for(const id of ['gold','grain']){
      const plus=document.createElement('i');
      plus.textContent=' +'+earnings[id];
      el(id).replaceChildren(String(s.teams[0][id]),plus);
    }
    text('source',source().name+' · '+source().units+(source().units===1?' unit':' units'));
    text('detail',describe(source())+(s.goal==='guild'?' · +'+earnings.seals+' seals':''));
    show('economy',target<0);show('preview',target>=0);
    if(target>=0)preview();else economy();
    text('pass',actions?'End round →':'Orders spent · End round →');
  }
  show('events',s.log.length>0);
  text('recent','Ledger · '+(s.log[0]??''));
  el('log').replaceChildren(...s.log.map(line=>{
    const li=document.createElement('li');
    li.textContent=line;
    return li;
  }));
  position();
}
function phase() {
  input.cancel();hover=-1;then=null;clock.reset();
  const play=s.phase==='playing',paused=s.phase==='paused',won=s.phase==='won';
  const end=won||s.phase==='lost',brief=end||s.phase==='ready';
  sound.stop();
  if(play)sound.play(stage);
  if(end)sound.cue(s.phase);
  tour(campaign,s.phase,won&&!practice);
  if(practice){
    show('advance',false);
    text('objective',objective(map));
  }
  show('brief',brief);show('picker',!practice);show('play',play);show('paused',paused);
  show('manage',play||paused||!!practice);show('restart',play||paused);show('pause',play);
  if(brief){
    text('edition',practice?'Skirmish · Practice only':'Chart '+(stage+1)+' of 10');
    text('headline',won?'Charter secured':end?'Charter lost':'The Wind League');
    text('story',end?s.reason+' Wind scored '+score(s,0)+' / '+s.need+' in round '+s.round+'.':map.story);
    text('start',won?'Replay chart':end?'Try again':'Play chart →');
    el('custom').open=false;
  }
  if(play||paused)focus();
  notify(paused?'Press Enter to resume.':play?'Choose a turquoise outline to preview a contest.':
    end&&practice?'Choose Charts to return to the campaign.':'');
  refresh();
}
function load(index,play,settings) {
  stage=index;map=MAPS[index];practice=settings;
  s=createGame(index,settings);
  if(!play)s.phase='ready';
  selected=cursor=s.teams[0].home;
  target=-1;transfer=false;n=0;flash=0;
  phase();
  if(play)sound.cue('start');
}
function choose(index,play) {
  campaign=index;
  load(index,play);
}
function reject(line) {
  sound.cue('reject');notify(line);
}
function clear() {
  target=-1;n=0;transfer=false;hover=-1;
}
function select(i) {
  clear();
  selected=cursor=i;
  sound.cue('select');
  notify(source().units>1?'Choose a turquoise outline to preview a contest.':'Keep one unit here. Recruit or choose another province.');
  focus();refresh();
}
function submit(cmd) {
  if(!step(s,cmd))return reject('Order unavailable. Check your stores, province and orders.');
  clear();
  if(s.phase!=='playing'){
    phase();
    if(s.last.faces)notify(s.log[1]+' · Rolls '+s.last.faces.join(' and '));
    return;
  }
  let cue=cmd.type,line=s.log[0];
  if(cmd.type==='move'){
    if(s.lands[cmd.to].owner===0)selected=cmd.to;
    cue=s.last.faces?(s.last.won?'claim':'retreat'):'march';
    if(s.last.faces)line+=' · Rolls '+s.last.faces.join(' and ');
  }else if(cmd.type==='pass'){
    if(source().owner!==0)selected=owned(s,0)[0].id;
    line+=' · Review league moves in the ledger.';
  }else if(cmd.type==='pact')cue='treaty';
  else if(cmd.type==='fort'||cmd.type==='market')cue='build';
  else if(cmd.type!=='recruit')cue='trade';
  cursor=selected;
  flash=motion.matches?0:9;
  sound.cue(cue);focus();refresh();notify(line);
}
function tap(i) {
  if(!s.lands[i])return reject('Open sea. Choose a province.');
  if(i===selected||(!transfer&&s.lands[i].owner===0))return select(i);
  if(i===target)return submit(move());
  if(transfer&&s.lands[i].owner!==0)return reject('Choose a Wind neighbour or cancel the transfer.');
  if(!s.teams[0].actions)return reject('End the round for three new orders.');
  if(!adjacent(s,selected).includes(i))return reject('No shared border or open lane from '+source().name+'.');
  if(source().units<2)return reject('Leave one unit at home. Recruit or choose another province.');
  if(!inspect(s,0,move(i,maxSend(i)))){
    if(transfer)return reject('This province is full.');
    return reject(s.teams[0].grain?'A trade pact protects this province.':'Buy grain for a contest.');
  }
  cursor=target=i;n=maxSend(i);hover=-1;
  focus();sound.cue('select');refresh();
  notify('Adjust the count, then confirm. Escape or pad B cancels.');
}

function act(action,i) {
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
  if(action==='restart'&&s.phase!=='ready'){load(stage,true,practice);return;}
  if(s.phase!=='playing'){
    if(action==='use'){
      if(!el('advance').hidden)el('advance').click();
      else load(stage,true,practice);
    }
    return;
  }
  if(action==='hover'){
    if(hover!==i){hover=i;position();}
    return;
  }
  hover=-1;
  if(Object.hasOwn(offsets,action)){
    const [dx,dy]=offsets[action];
    cursor=(cursor%6+dx+6)%6+6*((Math.floor(cursor/6)+dy+4)%4);
    focus();position();return;
  }
  if(action==='tap'||action==='use')return tap(action==='tap'?i:cursor);
  if(action==='cancel')return select(selected);
  if(action==='next'){
    const lands=owned(s,0);
    return select((lands.find(l=>l.id>selected)??lands[0]).id);
  }
  if(action==='pass')return submit({type:'pass'});
  if(target>=0){
    if(action==='commit')return submit(move());
    if(action==='minus'||action==='plus'){
      n=Math.min(maxSend(target),Math.max(1,n+(action==='plus'?1:-1)));
      cursor=target;focus();refresh();return;
    }
    return reject('Confirm or cancel your preview first.');
  }
  if(action==='transfer'&&!el('transfer').disabled){
    transfer=!transfer;
    focus();refresh();
    notify(transfer?'Choose a neighbouring Wind province to reinforce.':'Transfer cancelled.');
  }
  if(economic.includes(action))submit(command(action));
}
for(const id of ['pause','restart','pass','next','commit','minus','plus','cancel','transfer',...economic])
  el(id).onclick=()=>act(id);
el('resume').onclick=()=>act('pause');
el('start').onclick=()=>load(stage,true,practice);
el('back').onclick=()=>choose(campaign,false);
MAPS.forEach((m,i)=>el('chart').add(new Option((i+1)+' · '+m.name,String(i))));
el('custom').addEventListener('toggle',()=>{if(el('custom').open)editing=true;});
el('sail').onclick=()=>{
  const raw=el('seed').value;
  if(!/^[1-9][0-9]{0,9}$/.test(raw)||Number(raw)>0xffffffff){
    notify('Choose a whole seed from 1 to 4294967295.');
    el('seed').focus();return;
  }
  load(el('chart').selectedIndex,true,{style:el('style').value,seed:Number(raw)});
};
el('help').onclick=()=>{input.cancel();act('suspend');guide.showModal();};
guide.addEventListener('close',input.cancel);
el('sound').onclick=async()=>{
  if(sound.enabled)sound.disable();
  else if(await sound.enable()){if(s.phase==='playing')sound.play(stage);}
  else notify('Sound unavailable. You can keep playing.');
  el('sound').setAttribute('aria-pressed',String(sound.enabled));
  text('sound',sound.enabled?'♫ On':'♫ Sound');
};

// Wall time drives presentation only. An accepted order is one simulation tick.
function frame(now) {
  input.poll(now);
  const seconds=then===null?0:Math.max(0,(now-then)/1000);
  then=now;
  if(s.phase==='playing'&&(!motion.matches||flash)){
    const ticks=clock.advance(seconds,()=>{
      time=(time+1000/24)%120000;
      if(flash)flash--;
    });
    if(ticks.steps)render();
  }
  requestAnimationFrame(frame);
}
choose(0,false);
html.dataset.ready='true';
requestAnimationFrame(frame);
registerOffline({
  canReload:()=>s.phase==='ready'&&!guide.open&&!editing,
  onStatus:({state,message})=>{
    el('offline').dataset.state=state;el('offline').title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  },
});
