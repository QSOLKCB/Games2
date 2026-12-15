// SPDX-License-Identifier: Apache-2.0
import {clamp} from '../vendor/vanillajs/modules/math/index.js';
import {MISSIONS,HZ,MATERIALS,RECIPES} from './missions.js';
import {within,index,point,island,prepare,circuit,unpack} from './world.js';
export {encode} from './world.js';
export {HZ};

const ops=['up','left','right','down','raise','lower','turn','slice','dig','build','craft','next','scan','cycle','prev'];
export function accepted(cmd){
  if(cmd===null||typeof cmd!=='object'||Object.getPrototypeOf(cmd)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(cmd);
  if(!keys.length)return true;
  if(keys.length>3||!keys.includes('op')||!keys.every(k=>{
    const d=Object.getOwnPropertyDescriptor(cmd,k);
    return d.enumerable&&Object.hasOwn(d,'value');
  }))return false;
  if(cmd.op==='select')return keys.length===2&&keys.includes('id')&&within(cmd.id,2,10);
  if(cmd.op==='point')return keys.length===3&&keys.includes('x')&&keys.includes('z')&&
    within(cmd.x,0,15)&&within(cmd.z,0,15);
  return keys.length===1&&ops.includes(cmd.op);
}

function base(seed,biome,stage,free){
  return {phase:'playing',tick:0,stage,seed,biome,free,energy:0,score:0,
    cells:island(seed,biome),plan:[],powered:[],lit:0,done:0,
    bag:new Array(13).fill(0),dug:0,crafted:0,built:0,
    x:2,y:4,z:4,rotation:0,full:true,id:7,event:'',note:''};
}
export function createGame(stage=0){
  if(!within(stage,0,9))throw new RangeError('chart');
  const m=MISSIONS[stage],s=base(m.seed,stage,stage,false);
  prepare(s.cells,m);
  s.energy=m.energy;
  s.id=m.plan[0].id;
  s.plan=m.plan.map(({x,y,z,id})=>({x,y,z,id}));
  s.powered=circuit(s.cells,m.core);
  s.note=m.rule;
  return s;
}
export function createWorld(seed){
  if(!within(seed,1,999999))throw new RangeError("island");
  return base(seed,seed%10,0,true);
}
export function decode(raw){
  const w=unpack(raw);
  return Object.assign(createWorld(w.seed),w);
}
export const here=s=>index(s.x,s.y,s.z);
export const missing=s=>RECIPES[s.id]?.find(id=>!s.bag[id]);
export function remaining(s){
  return s.plan.find(p=>s.cells[index(p.x,p.y,p.z)]!==p.id);
}
function say(s,event,note){s.event=event;s.note=note;}
function focus(s,p){
  s.x=p.x;s.y=p.y;s.z=p.z;s.full=false;
}
function prospect(s){
  // Find the closest missing ingredient, breaking ties by flat index.
  const id=missing(s)??RECIPES[s.id]?.[0]??s.id;
  let best=Infinity,found;
  for(let i=256;i<s.cells.length;i++){
    if(s.cells[i]!==id)continue;
    const p=point(i);
    const d=Math.abs(s.x-p.x)+Math.abs(s.y-p.y)+Math.abs(s.z-p.z);
    if(d<best){found=p;best=d;}
  }
  if(!found)return say(s,'error','No '+MATERIALS[id]+' left. Try another material.');
  focus(s,found);
  say(s,'move',MATERIALS[id]+' vein · Dig to collect');
}
function locate(s){
  if(s.free){
    for(let y=11;y>=1;y--){
      if(s.cells[index(s.x,y,s.z)]){s.y=y;break;}
      s.y=1;
    }
    s.full=false;
    return say(s,'move','Surface of this column');
  }
  const p=remaining(s);
  if(p){
    focus(s,p);s.id=p.id;
    say(s,'move',s.cells[here(s)]?'Dig to clear this socket':
      s.bag[p.id]?'Build '+MATERIALS[p.id]:missing(s)?'Scan then dig for ingredients':'Craft '+MATERIALS[p.id]);
    return;
  }
  const end=MISSIONS[s.stage].ends.find(a=>!s.powered.includes(index(...a)));
  if(end)focus(s,point(index(...end)));
  say(s,'move','Bridge dark gaps with any forged block. Faces must touch.');
}
function craft(s){
  const recipe=RECIPES[s.id];
  if(s.free)return say(s,'move','Unlimited palette · use Build');
  if(!recipe)return say(s,'error','Choose a forged material from Brass through Flare');
  if(missing(s))return say(s,'error','Scan for '+MATERIALS[missing(s)]);
  for(const id of recipe)s.bag[id]--;
  s.bag[s.id]+=2;s.crafted++;
  say(s,'craft','Forged two '+MATERIALS[s.id]+' · Plan finds the next socket');
}
const bump=v=>Math.min(999999999,v+1);
function edit(s,op){
  const i=here(s),before=s.cells[i];
  if(op==='craft')craft(s);
  else if(op==='dig'){
    if(!before||before>=11)return say(s,'error',before?'Fixed terminal':'Air · nothing to dig');
    if(!s.free)s.bag[before]++;
    s.cells[i]=0;s.dug=bump(s.dug);
    say(s,'dig','Excavated '+MATERIALS[before]);
  }else{
    if(before)return say(s,'error','Occupied · dig or move first');
    if(!s.free&&!s.bag[s.id])return say(s,'error',s.id>=7?'Craft this material first':'Scan and dig for this material');
    if(!s.free)s.bag[s.id]--;
    s.cells[i]=s.id;s.built=bump(s.built);
    say(s,'build','Placed '+MATERIALS[s.id]);
  }
  if(s.free||s.event==='error')return;
  s.energy--;
  const m=MISSIONS[s.stage];
  s.powered=circuit(s.cells,m.core);
  s.done=s.plan.filter(p=>s.cells[index(p.x,p.y,p.z)]===p.id).length;
  s.lit=m.ends.filter(a=>s.powered.includes(index(...a))).length;
  if(s.done===s.plan.length&&s.lit===m.ends.length){
    s.phase='won';s.score=(s.stage+1)*1000+s.energy*75;
    say(s,'win','All receivers lit');
  }else if(!s.energy){
    s.phase='lost';
    say(s,'lose','No charge left. Each dig, build or forge costs one.');
  }else if(!remaining(s))s.note='Bridge the gaps with any forged conductor';
}

const directions=['right','down','left','up'];
export function step(s,cmd={}){
  if(s.phase!=='playing'||!accepted(cmd))return false;
  s.tick=bump(s.tick);
  s.event='';
  const op=Object.hasOwn(cmd,"op")?cmd.op:null;
  if(!op)return true;
  s.note='';
  s.event='move';
  if(directions.includes(op)){
    const d=(directions.indexOf(op)+4-s.rotation)%4;
    s.x=clamp(s.x+[1,0,-1,0][d],0,15);
    s.z=clamp(s.z+[0,1,0,-1][d],0,15);
  }else switch(op){
    case 'point': s.x=cmd.x;s.z=cmd.z;break;
    case 'raise': case 'lower': s.y=clamp(s.y+(op==='raise'?1:-1),1,11);s.full=false;break;
    case 'turn': s.rotation=(s.rotation+1)%4;s.event='turn';break;
    case 'slice': s.full=!s.full;break;
    case 'select': s.id=cmd.id;break;
    case 'cycle': case 'prev': s.id=2+(s.id-2+(op==='cycle'?1:8))%9;break;
    case 'next': locate(s);break;
    case 'scan': prospect(s);break;
    default: edit(s,op);
  }
  return true;
}
