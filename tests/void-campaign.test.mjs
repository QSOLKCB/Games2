// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {ARENAS} from '../space-arena/src/arenas.js';
import {newRun,step,IDLE,HZ} from '../space-arena/src/game.js';
import {pilot} from './void-pilot.mjs';

test('fly the Starfall Cup from fresh starts with normal flight input, then replay each input stream',()=>{
  for (const [stage,a] of ARENAS.entries()) {
    const run=newRun(stage), replay=newRun(stage), history=[];
    while(run.phase==='playing' && run.tick<=a.seconds*HZ) {
      const cmd=pilot(run);
      history.push({...cmd});
      for(let i=0;i<10 && run.phase==='playing';i++) {
        step(run,cmd);
        cmd.guard=false;
      }
    }
    assert.equal(run.phase,'won',a.name);
    assert.ok(run.player.hull>0 && run.kills>=a.kills && run.shards>=a.shards);
    assert.equal(run.target,-1);
    assert.equal(run.duel,a.ace);
    for(const cmd of history) {
      step(replay,cmd);
      for(let i=1;i<10;i++) step(replay,{...cmd,guard:false});
    }
    assert.deepEqual(replay,run);
  }
});

test('holding fire without piloting cannot earn a clear',()=>{
  for (const [stage,a] of ARENAS.entries()) {
    const s=newRun(stage);
    const input={...IDLE,fire:true};
    for(let t=0;t<a.seconds*HZ && s.phase==='playing';t++) step(s,input);
    assert.equal(s.phase,'lost',a.name);
  }
});
