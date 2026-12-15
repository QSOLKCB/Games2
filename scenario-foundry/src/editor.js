// SPDX-License-Identifier: Apache-2.0
import {LETTERS,GOALS,EVENTS,W,encode,decode,validate,validCell} from './format.js';
import {MAPS,objective} from './scenarios.js';

export const SLOT='games2.scenario-foundry.plate.v1';
const el=id=>document.getElementById(id);

// The draft never aliases a template or running game. Validated plates
// are frozen and installed only after the entire decode has succeeded.
export function workshop(redraw,launch,notify) {
  const fields=['name','goal','rounds','quota','event','period'];
  let rows,tool='o',tested='',populated=false;
  const edits=[];
  for(const [id,list] of [['goal',GOALS],['event',EVENTS],['template',MAPS.map(m=>m.name)]]){
    for(const [value,label] of Object.entries(list))el(id).add(new Option(label,value));
  }
  for(const [id,lo,hi] of [['rounds',3,20],['quota',1,20],['period',2,6]]){
    for(let i=lo;i<=hi;i++)el(id).add(new Option(String(i),String(i)));
  }
  function read() {
    const goal=el('goal').value;
    return {version:1,rows:rows.slice(),name:el('name').value,goal,
      event:el('event').value,rounds:+el('rounds').value,period:+el('period').value,
      quota:goal==='hold'?+el('quota').value:1};
  }
  function status(message,ok) {
    el('admission').textContent=message;
    el('admission').dataset.ok=String(ok);
  }
  function refresh() {
    const draft=read();
    el('period').disabled=draft.event==='calm';
    el('quota').disabled=draft.goal!=='hold';
    el('undo').disabled=!edits.length;
    let valid=false;
    try {
      const code=encode(draft);
      valid=true;
      status((code===tested?'Cleared this session. ':'Layout valid · unproven. ')+objective(draft),true);
    }catch(e){status(e.message,false);}
    for(const id of ['test','save','share'])el(id).disabled=!valid;
    redraw(draft);
  }
  function replace(map) {
    const admitted=validate(map);
    rows=admitted.rows.slice();
    for(const id of fields)el(id).value=admitted[id];
    edits.length=0;
    populated=true;
    refresh();
  }
  function paint(i) {
    if(!validCell(i))return;
    const y=Math.floor(i/W),x=i%W;
    if(rows[y][x]===tool)return;
    edits.push(rows.slice());
    if(edits.length>64)edits.shift();
    // Moving a unique piece replaces its previous position with paper.
    if('HSB>'.includes(tool))rows=rows.map(row=>row.replaceAll(tool,'.'));
    rows[y]=rows[y].slice(0,x)+tool+rows[y].slice(x+1);
    refresh();
    notify(LETTERS[tool]+' placed · Select paper to erase.');
  }
  for(const [letter,label] of Object.entries(LETTERS)){
    const b=document.createElement('button');
    b.textContent=label;
    b.dataset.tool=letter;
    b.setAttribute('aria-pressed',String(letter===tool));
    b.onclick=()=>{
      tool=letter;
      for(const other of el('tools').children)other.setAttribute('aria-pressed',String(b===other));
      notify(label+' · Tap a tile to print.');
    };
    el('tools').append(b);
  }
  for(const id of fields)el(id).addEventListener('input',refresh);
  el('undo').onclick=()=>{if(edits.length){rows=edits.pop();refresh();notify('Tile restored.');}};
  el('copy').onclick=()=>{replace(MAPS[+el('template').value]);notify('Template copied.');};
  el('test').onclick=()=>launch(validate(read()));
  el('share').onclick=()=>{
    const box=el('code');
    box.value=encode(read());
    box.focus();
    box.select();
    status('Plate selected. Copy the text to share it offline.',true);
  };
  el('save').onclick=()=>{
    try {
      localStorage.setItem(SLOT,encode(read()));
      status('Saved in this browser’s plate slot.',true);
    }catch{status('Could not save here. Export a copy instead.',false);}
  };
  function install(load) {
    try {
      const raw=load?localStorage.getItem(SLOT):el('code').value;
      if(raw===null){status('No saved plate in this browser.',false);return;}
      const next=decode(raw);
      replace(next);
      notify(load?'Saved plate restored.':'Imported '+next.name+'.');
    }catch(e){status('Draft unchanged. '+(e instanceof RangeError?e.message:'Storage unavailable.'),false);}
  }
  el('ingest').onclick=()=>install(false);
  el('load').onclick=()=>install(true);
  return {
    paint,
    open(index){
      el('template').value=String(index);
      if(!populated)replace(MAPS[index]);
      else refresh();
    },
    cleared(map){tested=encode(map);},
  };
}
