// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,createWild,step,here} from '../survival-frontier/src/game.js';
import {index,inside} from '../survival-frontier/src/world.js';

// Player's field notes. Numeric pairs are columns and rows to visit and
// interact with. From 10 east, use letters A through I.
const notes=[
  '25 35 camp 85 E5',
  '25 35 camp 24 34 kit 44 fire 53 63 73 raft 83 D7 H5',
  '25 35 camp 45 55 72 76 D8 fire G3 H2',
  '25 35 camp 24 34 wrap kit 44 45 55 65 fire 68 98 raft D3 E2 E3 fire H8',
  '25 35 camp 24 34 kit kit 44 45 53 62 84 97 A8 D4 D3 E3 fire G5 camp H7',
  '25 35 camp 24 34 kit 44 45 55 75 raft 67 A5 A3 B2 A2 C3 D6 raft F7 F6 camp F8 G8 fire H3 I3',
  '25 35 camp 24 34 wrap kit kit 44 45 53 62 74 75 76 77 88 fire 98 camp raft D3 E2 E3 fire G7 H8',
  '25 35 camp 24 34 kit 44 45 55 66 fire 68 77 83 92 B4 raft F8 G8 fire H7 H3 G3 G2 fire G1 camp I8',
  '25 35 camp 24 34 wrap kit kit 44 45 53 62 72 fire raft 95 96 97 A8 99 kit C3 C7 fire raft E3 F2 G5 camp G6 G7 H8 fire I6 I3',
  '25 35 camp 24 34 wrap kit kit 44 45 55 58 fire raft 83 92 A3 fire B3 A5 A7 B8 C7 C4 camp raft E3 F3 fire G2 camp H3 H2 H8 I2',
];
const symbol='0123456789ABCDEFGHIJ';
const dirs=[['up',0,-1],['left',-1,0],['right',1,0],['down',0,1]];
function route(s,tx,tz){
  // Known cliffs and channels cost travel. One raft spans one cell.
  const q=[{x:s.x,z:s.z,cmds:[],cost:0,rafts:0}],seen=new Set();
  while(q.length){
    q.sort((a,b)=>a.cost-b.cost);
    const {x,z,cmds,cost,rafts}=q.shift();
    if(x===tx&&z===tz)return cmds;
    const id=index(x,z)+220*rafts;
    if(seen.has(id))continue;
    seen.add(id);
    for(const [op,dx,dz] of dirs){
      const a=x+dx,b=z+dz,t=s.cells[index(a,b)],r=Number(t==='water');
      if(!inside(a,b)||t==='rock'||rafts+r>s.bag.raft)continue;
      q.push({x:a,z:b,cmds:[...cmds,op],cost:cost+1+Number(t==='mud')+30*r,rafts:rafts+r});
    }
  }
  throw Error('No walk to '+tx+','+tz+' from '+s.x+','+s.z);
}
export function playRoute(stage){
  const inputs=[],s=createGame(stage);
  function send(op){
    const cmd={op};
    assert.ok(step(s,cmd),s.note);
    inputs.push(cmd);
    assert.ok(s.event!=='error'&&s.phase!=='lost',stage+' '+op+' '+s.x+','+s.z+' '+here(s)+' '+s.hour+
      'h '+s.hp+'hp '+s.note+' '+JSON.stringify(s.bag)+' camps '+s.camps+' fires '+s.signals);
  }
  for(const word of notes[stage].split(' ')){
    const ops=word.length===2?[...route(s,symbol.indexOf(word[0]),Number(word[1])),'use']:[word];
    for(const op of ops){
      if(s.food<=36&&s.bag.fruit)send('eat');
      if(s.water<=24&&s.bag.flask&&here(s)!=='spring')send('drink');
      send(op);
    }
  }
  assert.equal(s.phase,'won');
  return {s,inputs};
}

export function playWild(seed){
  const s=createWild(seed),inputs=[];
  function press(op){
    if(s.phase!=='playing')return;
    assert.ok(inputs.length<800);
    const cmd={op};
    inputs.push(cmd);step(s,cmd);
    assert.notEqual(s.event,'error',s.note+' '+s.hour);
  }
  for(const op of ['use','right','use','left','camp'])press(op);
  while(s.phase==='playing'){
    if(s.water<45){
      press('down');press('use');press('up');
    }
    if(s.food<45){
      if(!s.bag.fruit){
        press('down');press('right');press('use');press('left');press('up');
      }
      press('eat');
    }
    press('rest');
  }
  assert.equal(s.phase,'won');
  return {s,inputs};
}
