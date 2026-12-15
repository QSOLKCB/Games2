// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,createWild,step,decode,encode,here,stop,tasks} from '../survival-frontier/src/game.js';
import {index,safe,prowl,route} from '../survival-frontier/src/world.js';
import {pick} from '../survival-frontier/src/art.js';
import {recipes,MISSIONS,scores} from '../survival-frontier/src/missions.js';
import {playRoute,playWild} from './farland-plan.mjs';

function orders(s,...names){
  for(const op of names)assert.ok(step(s,{op}));
}
test('All campaign steps pay recipe, consumption, rescue and crossing costs exactly once',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage);
    for(const cmd of playRoute(stage).inputs){
      const b={...s.bag},type=here(s);
      const count=s.rescued,c=s.crafted,old=s.hour;
      step(s,cmd);
      const op=cmd.op;
      assert.notEqual(s.event,'error');
      assert.equal(s.hour-old,op==='camp'||(['left','right','up','down'].includes(op)&&here(s)==='mud')?2:1);
      if(Object.hasOwn(recipes,op)){
        for(const [k,n] of Object.entries(recipes[op]))b[k]-=n;
        if(op==='raft'||op==='kit')b[op]++;
        assert.equal(s.crafted,c+1);
      }else if(op==='use'){
        const deposit={fruit:['fruit',3],reed:['reed',3],herb:['herb',2],tree:['wood',3],wreck:['part',1]}[type];
        if(deposit){
          const [k,n]=deposit;
          b[k]=Math.min(12,b[k]+n);
        }else if(type==='survivor'){
          b.kit--;assert.equal(s.rescued,count+1);
        }else if(type==='spring')b.flask=3;
        else assert.equal(type,'dock');
      }else if(op==='drink')b.flask--;
      else if(op==='eat')b.fruit--;
      else if(here(s)==='bridge'&&type!=='bridge')b.raft--;
      assert.deepEqual(s.bag,b);
    }
    assert.deepEqual(tasks(s),[]);
    assert.equal(s.cells.filter(t=>t==='bridge').length,m.waters.length);
    assert.equal(s.cells.includes('survivor'),false);
    assert.equal(s.cells.includes('wreck'),false);
  }
});

test('Ferries require every objective, accept the last hour and close after departure',()=>{
  const {inputs}=playRoute(0),s=createGame();
  for(const cmd of inputs.slice(0,-1))step(s,cmd);
  assert.equal(here(s),'dock');
  const missing=structuredClone(s);
  missing.camps=0;
  orders(missing,'use');
  assert.equal(missing.event,'error');assert.equal(missing.hour,s.hour);
  const late=structuredClone(s);
  s.limit=late.limit=s.hour+1;
  orders(s,'use');assert.equal(s.phase,'won');
  orders(late,'wait');assert.equal(late.phase,'lost');assert.equal(late.hour,s.hour);
  const after=structuredClone(s);
  assert.equal(step(s,{op:'use'}),false);assert.deepEqual(s,after);
});

test('Fruit regrows at its actual due hour, while camps permanently retire their patch',()=>{
  const s=createWild(10);
  orders(s,'use','right','use','camp','right','use');
  const site=index(3,5),fruit=index(4,5);
  assert.equal(s.growth.some(g=>g.i===site),false);
  const due=s.growth.find(g=>g.i===fruit).due;
  orders(s,'left','rest','rest','right');
  assert.equal(s.hour,due-3);
  assert.notEqual(here(s),'fruit');
  orders(s,'wait');
  assert.equal(s.hour,due);assert.equal(here(s),'fruit');
  orders(s,'left','rest','rest');
  assert.equal(here(s),'shelter');
  assert.equal(s.hp,100);
});

test('Fire guards nearby ground, expires and cannot pad the unique signal count when relit',()=>{
  const s=createGame(0);
  orders(s,'use','fire');
  assert.equal(s.signals,1);assert.equal(safe(s),true);
  orders(s,'right','right');assert.equal(safe(s),true);
  orders(s,'right');assert.equal(safe(s),false);
  orders(s,'left','left','left','wait','wait','wait','right');
  assert.equal(s.hour,18);assert.equal(s.fires.length,1);
  orders(s,'left');
  assert.equal(s.fires.length,0);assert.equal(here(s),'grass');
  orders(s,'fire');assert.equal(s.signals,1);
  assert.equal(s.bag.wood,1);
});

test('Nocturnal prowlers avoid occupied camps and fire, and group damage stays bounded',()=>{
  const s=createGame(0);
  s.beasts=[{x:3,z:5},{x:2,z:6},{x:2,z:4},{x:1,z:5}];
  assert.equal(prowl(s),0);
  s.night=true;s.hour=15;
  assert.equal(prowl(s),12);
  s.fires=[{x:2,z:5,until:30}];
  assert.equal(prowl(s),0);
  s.fires=[];s.cells[index(s.x,s.z)]='shelter';
  assert.equal(prowl(s),0);
});

test('No materials or travel time lost on blocked orders, and interrupting travel prevents delayed movement',()=>{
  const s=createGame(0),bag={...s.bag};
  for(const op of ['rest','fire','kit','camp','wrap','raft']){
    orders(s,op);assert.equal(s.event,'error');
    assert.deepEqual(s.bag,bag);assert.equal(s.hour,0);
  }
  assert.deepEqual(route(s,0,5),[]);
  assert.deepEqual(route(s,14,5),[]);
  assert.ok(step(s,{op:'point',x:5,z:5}));
  assert.equal(s.path.length,3);
  step(s);assert.equal(s.x,3);assert.equal(s.hour,1);
  stop(s);
  for(let i=0;i<100;i++)step(s);
  assert.equal(s.x,3);assert.equal(s.hour,1);
});

test('Canonical journals reject stale, impossible, oversized and post-terminal histories',()=>{
  const pack=(seed,history,extra={})=>{
    let h=2166136261;
    for(const c of seed+'/'+history)h=Math.imul(h^c.charCodeAt(0),16777619);
    return JSON.stringify({farland:1,seed,history,check:h>>>0,...extra});
  };
  assert.equal(encode(createWild(8)),pack(8,''));
  for(const raw of [pack(8,'?',{}),pack(8,'C'),pack(8,'TTTT'.repeat(180)),pack(8,'X',{hp:50}),
    pack(8,'',{farland:2}),pack(8,'S'),pack(0,''),pack(undefined,''),pack(8,null),
    pack(8,'X',{check:0}),pack(8,'')+' ','x'.repeat(841),{},1,null])
    assert.throws(()=>decode(raw));
  assert.throws(()=>encode(createGame()));
  for(let seed=1;seed<=10;seed++){
    const {s,inputs}=playWild(seed);
    assert.ok(inputs.length>=190);assert.equal(s.hour,720);
    assert.equal(s.hp,100);
    assert.equal(s.score,30000+10*s.hp+20*s.seen.filter(Boolean).length);
    assert.throws(()=>decode(pack(seed,s.history)));
  }
});

test('Every tile centre can be picked, and the decorative map frame is inert',()=>{
  for(let x=0;x<20;x++)for(let z=0;z<11;z++)assert.deepEqual(pick({},48*x+24,48*z+30),{x,z});
  for(const [x,z] of [[1,5],[5,534],[-1,12],[960,24],[NaN,24]])assert.equal(pick({},x,z),null);
});

test('Per-route score writes preserve the best on storage exhaustion',()=>{
  const log=scores(()=>({getItem:()=>null,setItem(){throw Error('quota');}})),{s}=playRoute(3);
  log.save(s);log.save({...s,score:s.score-10});
  assert.equal(log.read(3),s.score);assert.equal(log.temporary,true);assert.equal(log.read(1),0);
});
