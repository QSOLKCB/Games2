// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {createGame,step,here,remaining,missing} from '../voxel-sandbox/src/game.js';

// Unmarked bridges chosen by this player. No changes to world or inventory.
const bridges=[
  [],[],[],[],
  [[6,4,9]],
  [[7,4,8]],
  [[8,7,8]],
  [[6,4,6],[8,4,8]],
  [[6,6,8],[8,6,6],[10,6,8]],
  [[8,4,8],[8,7,8],[6,8,8],[8,3,10],[10,5,8]],
];
export function playRoute(stage){
  const s=createGame(stage),inputs=[];
  function press(op){
    assert.ok(inputs.length<400);
    const cmd={op};
    assert.ok(step(s,cmd),s.note);
    assert.notEqual(s.event,'error',s.note);
    inputs.push(cmd);
  }
  function supply(){
    if(s.bag[s.id])return;
    while(missing(s)){
      press('scan');press('dig');
    }
    press('craft');
  }
  while(remaining(s)){
    press('next');
    if(s.cells[here(s)])press('dig');
    supply();
    press('next');press('build');
  }
  for(const [x,y,z] of bridges[stage]){
    const id=s.bag.findIndex((count,i)=>i>=7&&count);
    const target=id<7?7:id;
    while(s.id!==target)press('cycle');
    supply();
    while(x!==s.x)press(x>s.x?'right':'left');
    while(z!==s.z)press(z>s.z?'down':'up');
    while(y!==s.y)press(y>s.y?'raise':'lower');
    if(s.cells[here(s)])press('dig');
    press('build');
  }
  assert.equal(s.phase,'won',JSON.stringify({stage,left:s.energy,done:s.done,lit:s.lit}));
  return {s,inputs};
}
