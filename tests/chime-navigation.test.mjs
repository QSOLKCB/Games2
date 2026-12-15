// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from '../immersive-fps/src/missions.js';

// Independent geometry reference. Cardinal steps include strafing and backing
// up. Ignore machines, steam, healing and damage. Track every possible order
// of collecting chimes and moving dials, including walking away mid-puzzle.
// An optimistic route is a lower bound. Separate gameplay replays must win.
function survey({name,rows,target,links}){
  const width=rows[0].length;
  assert.ok(width<=21 && rows.length<=15,name);
  assert.ok(rows.every(r=>r.length===width && /^#.*#$/.test(r)),name);
  for(const row of [rows[0],rows.at(-1)])assert.match(row,/^#+$/,name);
  const tiles=rows.join('');
  const cells=tiles.length;
  function positions(c){
    return Array.from(tiles,(_,i)=>i).filter(i=>tiles[i]===c);
  }
  const bells=positions('t');
  assert.ok(bells.length>=1 && bells.length<=4,name);
  const n=target.length;
  assert.match(target,/^[012]{1,3}$/,name);
  assert.ok(+target>0,name);
  assert.equal(links.length,n,name);
  assert.ok(links.every(link=>/^[ABC]{1,3}$/.test(link)),name);
  for(const extra of 'ABC'.slice(n))assert.ok(!tiles.includes(extra)&&!links.join('').includes(extra),name);
  for(const token of '@X'+'ABC'.slice(0,n))assert.equal(positions(token).length,1,name);
  assert.equal(positions('k').length,tiles.includes('L')?1:0,name);

  // Encode the leftmost letter as the most significant base-three digit.
  // Each dial changes a subset of digits independently without carrying.
  const chords=3**n,goal=parseInt(target,3),full=(1<<bells.length)-1;
  const turns=links.map(line=>Array.from({length:chords},(_,pitch)=>{
    let next=pitch;
    for(let i=0;i<n;i++)if(line.includes('ABC'[i])){
      const place=3**(n-1-i);
      next+=Math.floor(pitch/place)%3===2 ? -2*place : place;
    }
    return next;
  }));

  // Vertex identity includes the brass key and one bit per recovered chime.
  // First visit gives the shortest distance from the closed deck. Keep the
  // reverse edges so we can also ask if *any* reachable state is a trap.
  const bound=cells*chords*2*(full+1);
  const parents=new Array(bound),queue=[],exits=[],reached=new Set();
  const depth=new Int32Array(bound);
  let earlyKey=false;
  function enter(i,pitch,key,mask,from){
    const tile=tiles[i];
    if(tile==='#'||(tile==='L'&&!key)||(tile==='D'&&pitch!==goal))return;
    if(tile==='k'){
      if(pitch!==goal)earlyKey=true;
      key=1;
    }
    if(tile==='t')mask|=1<<bells.indexOf(i);
    const id=i+cells*(pitch+chords*(key+2*mask));
    if(!parents[id]){
      parents[id]=[];
      reached.add(i);
      queue.push(id);
      depth[id]=from===undefined?0:depth[from]+1;
      if(tile==='X'&&pitch===goal&&mask===full)exits.push(id);
    }
    if(from!==undefined)parents[id].push(from);
  }
  enter(tiles.indexOf('@'),0,0,0);
  for(let j=0;j<queue.length;j++){
    const id=queue[j],i=id%cells,rest=Math.floor(id/cells);
    const pitch=rest%chords,items=Math.floor(rest/chords);
    const key=items&1,mask=items>>1;
    for(const next of [i-1,i+1,i-width,i+width])enter(next,pitch,key,mask,id);
    const dial='ABC'.indexOf(tiles[i]);
    if(dial>=0 && pitch!==goal)enter(i,turns[dial][pitch],key,mask,id);
  }
  assert.ok(queue.length<=bound && exits.length>0,name);
  assert.equal(reached.size,cells-positions('#').length,name+' has an isolated tile');
  const escapable=new Set(exits);
  for(const id of escapable)for(const parent of parents[id])escapable.add(parent);
  assert.equal(escapable.size,queue.length,name+' has a stranded lock state');
  // Using the lift consumes one final beat.
  return {minimum:depth[exits[0]]+1,earlyKey,states:queue.length,cells:reached.size};
}

test('Chime Deep has routes out of every reachable lock state on all ten decks',()=>{
  const results=MISSIONS.map(survey);
  assert.deepEqual(results.map(r=>r.minimum),[17,44,43,69,69,77,99,93,139,85]);
  assert.equal(results.reduce((sum,r)=>sum+r.states,0),152164);
  assert.equal(results.reduce((sum,r)=>sum+r.cells,0),944);
  for(const [i,m] of MISSIONS.entries()){
    assert.ok(results[i].minimum<m.limit,m.name);
    // The Dry Choir and Double Entry promise a key behind the pitch seal.
    if(m.rows.join('').includes('k'))assert.equal(results[i].earlyKey,i!==5&&i!==8,m.name);
  }
});

test('Chime Deep gates connect separated areas or save at least eight steps',()=>{
  let gates=0;
  for(const {name,rows} of MISSIONS){
    const tiles=rows.join(''),width=rows[0].length;
    const adjacent=i=>[i-1,i+1,i-width,i+width].filter(j=>tiles[j]!=='#');
    // Close just one hatch with every other hatch open. A crossing takes
    // two steps. Search for shorter alternatives than the promised detour.
    for(let i=0;i<tiles.length;i++){
      if(!'DL'.includes(tiles[i]))continue;
      gates++;
      const sides=adjacent(i);
      const description=name+' hatch '+i%width+','+Math.floor(i/width);
      assert.ok(sides.length>=2,description);
      for(const side of sides){
        const distance=new Int16Array(tiles.length).fill(-1),queue=[side];
        distance[side]=0;
        for(let j=0;j<queue.length;j++){
          const from=queue[j];
          for(const next of adjacent(from)){
            if(next===i || distance[next]!==-1)continue;
            distance[next]=distance[from]+1;
            queue.push(next);
          }
        }
        for(const other of sides)if(side!==other)
          assert.ok(distance[other]===-1||distance[other]>=10,description);
      }
    }
  }
  assert.equal(gates,34);
});
