// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createGame,step,moves,printArea,ROLES,held,majority,due,danger,preview} from './game.js';
import {W,H,EVENTS,GOALS,LETTERS} from './format.js';
import {MAPS,STORIES,objective} from './scenarios.js';
import {attach,offsets} from './input.js';
import {workshop} from './editor.js';
import {draw} from './render.js';
import {printer,moth} from './art.js';
import {createAudio} from './audio.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';

const el=id=>document.getElementById(id);
const text=(id,value)=>{el(id).textContent=value;};
const show=(id,on)=>{el(id).hidden=!on;};
const notify=message=>text('message',message);
const board=el('board'),ctx=board.getContext('2d'),guide=el('guide');
const sound=createAudio(),input=attach(board,guide,act);
const tour=createTour('scenario-foundry',MAPS,objective,choose);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const clock=new FixedClock({step:1/24,maxFrame:.125,maxSteps:3});
const editor=workshop(edit,map=>load(map,true,true),notify);
const html=document.documentElement;
const advice={calm:'No events',flood:'Pools cost 1 pip',gust:'Moths move up to two',hatch:'Open nests refill'};
const feedback={tag:'Ink hit',pass:'Moths moved',gate:'Gates open',tide:'Event resolved',
  move:'Printed',stamp:'Seal restored',pickup:'Mail collected',deliver:'Mail delivered'};
let stage=0,s,map,custom=false,usedWorkshop=false;
let selected,cursor,hover=-1,threat=false,flash=0,time=0,then=null;
const available=()=>s.crew.filter(u=>u.hp&&!u.done);
const focus=()=>board.focus({preventScroll:true});
function member(c,u,x,y,k) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  if(u)printer(c,u,0);else moth(c,{stunned:false},0);
  c.restore();
}
function cast() {
  const c=el('cast').getContext('2d');
  c.clearRect(0,0,640,180);
  c.fillStyle='#ffc440';
  c.beginPath();c.arc(458,80,70,0,2*Math.PI);c.fill();
  const actors=[...s.crew,null];
  actors.forEach((u,i)=>member(c,u,320+(i-(actors.length-1)/2)*155,98,i%2?1.72:1.95));
}
function roster() {
  const group=el('crew');
  group.replaceChildren();
  for(const u of s.crew){
    const meta=ROLES[u.role],btn=document.createElement('button');
    const canvas=document.createElement('canvas'),detail=document.createElement('span');
    const hp=document.createElement('b'),tip=document.createElement('small');
    canvas.width=canvas.height=100;
    member(canvas.getContext('2d'),u,50,52,1);
    detail.textContent=meta.name+(u.carrying?' ✉':'');
    tip.textContent=meta.stride+' steps · '+meta.tip;
    detail.append(tip);
    hp.className='hp';
    hp.textContent=u.hp?(u.done?'✓ ':'')+u.hp+'/'+u.max:'Out';
    btn.append(canvas,detail,hp);
    btn.disabled=u.done||!u.hp;
    btn.dataset.role=u.role;
    btn.setAttribute('aria-pressed',String(selected===u));
    btn.onclick=()=>act(u.role);
    group.append(btn);
  }
}
function weather() {
  const now=due(s);
  const next=s.round+(s.period-s.round%s.period)%s.period;
  if(s.event==='calm'||next>s.rounds)return 'Calm water';
  return EVENTS[s.event]+' '+(now?'this round':'in round '+next)+' · '+advice[s.event];
}

function render() {
  const active=s.phase==='playing',editing=s.phase==='editor';
  const legal=active&&selected?moves(s,selected):[];
  const cell=hover===-1?cursor:hover;
  const targets=legal.includes(cell)?printArea(s.board[cell]==='+'?{...s,open:true}:s,selected.role,cell):[];
  draw(ctx,s,{time:motion.matches?0:time,editing,selected:active&&selected?selected.at:-1,
    cursor:active||editing?cell:-1,moves:legal,targets,
    danger:active&&threat?danger(s):[],flash:active&&flash?s.flash:[]});
}
function updateCursor() {
  html.dataset.cursor=String(cursor);
  const i=hover===-1?cursor:hover;
  const label=String.fromCharCode(65+i%W)+(1+Math.floor(i/W));
  const actor=s.crew.find(u=>u.at===i&&u.hp);
  const piece=actor?ROLES[actor.role].name:s.moths.some(m=>m.at===i)?'Moth':null;
  const tile=(s.phase==='editor'&&piece)||(s.parcels.includes(i)?'Parcel':LETTERS[s.board[i]]);
  text('position',['playing','editor'].includes(s.phase)?label+' · '+tile:'');
  render();
}
function refresh() {
  const {phase,round,score,need,goal,tick}=s;
  Object.assign(html.dataset,{phase,stage,round,score,tick,custom,selected:selected?.role??''});
  text('plate',(custom?'Workshop':String(stage+1).padStart(2,'0'))+' · '+(s.name||'Untitled'));
  text('round',phase==='editor'?'Draft':'Round '+round+'/'+s.rounds);
  text('score',phase==='editor'?'9 × 7':score+' / '+need);
  if(phase!=='editor'){
    text('weather',weather());
    text('goal-name',GOALS[goal]+(goal==='hold'?' · '+held(s)+' / '+majority(s)+' teal':''));
    if(phase==='playing'){
      roster();
      text('hint',selected?ROLES[selected.role].name+' · '+ROLES[selected.role].tip+
        '. Choose a teal dot or stamp in place.':'No moves left. End the round for the moth turn.');
      el('threat').setAttribute('aria-pressed',String(threat));
      text('pass',selected?'End round':'End round →');
    }
  }
  updateCursor();
}
function phase() {
  input.cancel();hover=-1;then=null;clock.reset();
  const play=s.phase==='playing',paused=s.phase==='paused',won=s.phase==='won';
  const end=won||s.phase==='lost',editorMode=s.phase==='editor';
  const brief=end||s.phase==='ready';
  sound.stop();
  if(play)sound.play(stage);
  if(end)sound.cue(s.phase);
  show('campaign',!editorMode);show('editor',editorMode);
  if(!editorMode){
    tour(stage,s.phase,won&&!custom);
    if(custom){
      show('advance',false);
      text('objective',objective(map));
      if(won)editor.cleared(map);
    }
    show('picker',brief&&!custom);
    show('brief',brief);show('launch',brief);
    show('paused',paused);show('play',play);show('manage',play||paused||end);
    show('pause',play);show('back',!end||custom);
    text('back',custom?'Editor':'Charts');
    if(brief){
      cast();
      text('edition',custom?'Workshop · playtest':'Chart '+(stage+1)+' of 10');
      text('title',won?'Fresh off the press':end?'Last impression':s.name);
      text('story',end?s.reason+' · '+scoreLine()+(custom?' · Practice only':''):STORIES[stage]);
      text('start',won?'Replay chart':end?'Try again':'Play chart →');
      text('workshop',custom?'Return to workshop':'✎ Make a scenario');
      show('restart',!end);
    }else show('restart',true);
  }
  if(play||paused)focus();
  notify(play?'Choose a teal dot. Each printer moves once per round.':
    paused?'Paused · Press Enter to resume.':end?s.reason:
    editorMode?'Select a tool, then tap a tile.':'Restore the atlas before the moths drink the ink.');
  refresh();
}
function scoreLine() {
  return s.score+' of '+s.need+' in '+s.round+' rounds · '+s.tags+' moth hits';
}
function load(plate,play,practice) {
  map=plate;custom=practice;s=createGame(map);
  if(!play)s.phase='ready';
  selected=play?s.crew[0]:null;
  cursor=s.crew[0].at;
  threat=false;flash=0;
  phase();
  if(play)sound.cue('start');
}
function choose(index,play) {
  stage=index;
  load(MAPS[stage],play,false);
}
function edit(draft) {
  s=preview(draft);
  refresh();
}
function enterEditor() {
  custom=true;usedWorkshop=true;
  cursor=31;hover=-1;selected=null;
  editor.open(stage);
  phase();
}
function select(u) {
  if(!u?.hp||u.done)return;
  selected=u;cursor=u.at;hover=-1;
  focus();
  sound.cue('select');
  notify(ROLES[u.role].name+' selected. Choose a destination.');
  refresh();
}
function order(command) {
  if(!step(s,command)){
    sound.cue('reject');
    notify('Out of reach. Try a teal dot or another printer.');
    return;
  }
  hover=-1;flash=motion.matches?0:9;
  if(s.phase!=='playing'){
    selected=null;phase();return;
  }
  focus();
  sound.cue(s.last);
  selected=available()[0];
  if(selected)cursor=selected.at;
  refresh();
  const line=s.last==='tide'?EVENTS[s.event]:feedback[s.last];
  const suffix=command.type==='pass'&&s.flash.length&&s.last!=='tide'?' · '+s.flash.length+' pips lost':'';
  notify(line+suffix+' · '+(selected?ROLES[selected.role].name+' ready.':'End the round.'));
}
function tap(i) {
  const u=s.crew.find(p=>p.hp&&p.at===i);
  if(u&&u!==selected){
    if(u.done)notify('Already printed this round.');
    else select(u);
    return;
  }
  if(selected)order({type:'move',role:selected.role,cell:i});
  else notify('End the round to refresh your printers.');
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
  if(action==='restart'&&s.phase!=='ready'&&s.phase!=='editor'){
    load(map,true,custom);return;
  }
  if(!['playing','editor'].includes(s.phase)){
    if(action==='use'){
      if(!el('advance').hidden)el('advance').click();
      else load(map,true,custom);
    }
    return;
  }
  if(action==='hover'){
    if(hover!==i){hover=i;updateCursor();}
    return;
  }
  if(Object.hasOwn(offsets,action)){
    const [dx,dy]=offsets[action];
    hover=-1;
    cursor=Math.max(0,Math.min(W-1,cursor%W+dx))+
      W*Math.max(0,Math.min(H-1,Math.floor(cursor/W)+dy));
    focus();updateCursor();
    return;
  }
  if(action==='tap'||action==='use'){
    const target=action==='tap'?i:hover>=0?hover:cursor;
    if(s.phase==='editor'){cursor=target;hover=-1;editor.paint(target);updateCursor();}
    else tap(target);
    return;
  }
  if(s.phase!=='playing')return;
  if(action==='next'){
    const choices=available();
    if(choices.length)select(choices[(choices.indexOf(selected)+1)%choices.length]);
  }else if(Object.hasOwn(ROLES,action))select(s.crew.find(u=>u.role===action));
  else if(action==='pass')order({type:'pass'});
  else if(action==='threat'){
    threat=!threat;focus();refresh();
    notify(threat?'Striped corners mark possible danger.':'Danger hidden.');
  }
}
for(const id of ['pause','restart','threat','pass'])el(id).onclick=()=>act(id);
el('resume').onclick=()=>act('pause');
el('start').onclick=()=>load(map,true,custom);
el('back').onclick=()=>custom?enterEditor():choose(stage,false);
el('workshop').onclick=enterEditor;
el('leave').onclick=()=>choose(stage,false);
el('help').onclick=()=>{input.cancel();act('suspend');guide.showModal();};
guide.addEventListener('close',input.cancel);
el('sound').onclick=async()=>{
  if(sound.enabled)sound.disable();
  else if(await sound.enable()){if(s.phase==='playing')sound.play(stage);}
  else notify('Sound unavailable. You can keep playing.');
  el('sound').setAttribute('aria-pressed',String(sound.enabled));
  text('sound',sound.enabled?'♫ On':'♫ Sound');
};

// Only the illustrated board needs a wall clock. Waiting between turns
// cannot change a route, trigger weather, or exhaust a round.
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
  canReload:()=>s.phase==='ready'&&!guide.open&&!usedWorkshop,
  onStatus:({state,message})=>{
    el('offline').dataset.state=state;el('offline').title=message;
    text('offline',({ready:'Offline ready',installing:'Installing',update:'Update ready'})[state]??'Online only');
  },
});
