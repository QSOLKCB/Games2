// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {FIGHTERS, GRIP, ROUND, SCALE, STAGES, WIDTH} from '../arena-fighter/src/league.js';
import {
  KEY as K, PRACTICE_LIMIT, attack, boxes, chassis, floor, newMatch, pause, step, windowAt,
} from '../arena-fighter/src/world.js';
import {replayInputs} from './friction-driver.mjs';

function run(s, n, p1=0, p2=0) {
  for (let i=0; i<n; i++) step(s,p1,p2);
}

// Isolated geometry and frame tests may arrange a specific boundary. The
// campaign tests below only ever call the public constructor and button step.
function stand(distance=90, p1=0, p2=0, stage=0) {
  const s = newMatch({mode:'versus',p1,p2,stage});
  s.fighters[1].x = s.fighters[0].x + distance*SCALE;
  return s;
}

test('ten distinct chassis, rivals, rings and progressively shorter decision intervals', () => {
  for (const list of [FIGHTERS,STAGES]) {
    assert.equal(list.length,10);
    assert.equal(new Set(list.map(x=>x.name)).size,10);
  }
  for (const field of ['id','style','title']) assert.equal(new Set(FIGHTERS.map(f=>f[field])).size,10);
  for (const field of ['rival','rule']) assert.equal(new Set(STAGES.map(x=>x[field])).size,10);
  STAGES.forEach((stage,i)=>{
    if (i) assert.ok(stage.pace < STAGES[i-1].pace);
    const s=newMatch({stage:i});
    assert.equal(s.fighters[1].id,stage.rival);
    assert.equal(s.fighters[1].hp,FIGHTERS[stage.rival].hull);
  });
});

test('strict data admission and atomic rejection, including the second player', () => {
  for (const key of ['stage','p1','p2','drill','seed']) {
    for (const value of [-1,1.2,'2',NaN,Infinity,null,2**32]) {
      assert.throws(()=>newMatch({[key]:value}));
    }
  }
  for (const options of [{p1:10},{p2:10},{stage:10},{drill:4},{mode:'god'},{extra:1},[]]) {
    assert.throws(()=>newMatch(options));
  }
  let accessed=false;
  assert.throws(()=>newMatch({get p1(){accessed=true;return 0;}}));
  assert.equal(accessed,false);
  const s=newMatch(), before=structuredClone(s);
  for (const bad of [true,{},-1,256,1.2,'2',NaN,null,Infinity]) {
    assert.throws(()=>step(s,bad));
    assert.throws(()=>step(s,K.heavy,bad));
    assert.deepEqual(s,before);
  }
});

test('latched jab has five startup, three active and ten recovery samples with closed contact', () => {
  for (const offset of [0,1]) {
    const s=stand(128);
    const [a,b]=s.fighters;
    b.x+=offset;
    const times=[];
    for (let i=0;i<18;) {
      if (s.stop) { step(s); continue; }
      step(s,i===0 ? K.light : 0);
      times.push(windowAt(a));
      if (i===5) assert.equal(boxes(a).hit.maxX,boxes(b).hurt.minX-offset);
      i++;
    }
    assert.deepEqual(times,[...Array(5).fill('startup'),...Array(3).fill('active'),...Array(10).fill('recovery')]);
    assert.equal(s.stats[0].hits,offset?0:1);
    assert.equal(b.hp,chassis(b).hull-(offset?0:8));
    step(s);
    assert.equal(attack(a),null);
  }
});

test('stun blocks startup, hit stop freezes the clock and a queued tap expires', () => {
  const s=stand();
  run(s,6,K.light);
  const [a,b]=s.fighters;
  assert.equal(b.action,'stun');
  assert.equal(b.length,10);
  const time=s.time;
  run(s,3,0,K.special);
  assert.equal(s.time,time);
  assert.equal(a.age,5);
  assert.equal(b.age,0);
  run(s,9);
  assert.equal(b.action,'stun');
  step(s);
  assert.equal(b.action,'idle');
  assert.equal(b.charge,0);
});

test('simultaneous contacts trade, higher priority prevails for either side, grabs tech', () => {
  const s=stand();
  run(s,6,K.light,K.light);
  assert.deepEqual(s.stats.map(f=>f.hits),[1,1]);
  assert.deepEqual(s.fighters.map(f=>f.action),['stun','stun']);
  for (const side of [0,1]) {
    const clash=stand();
    run(clash,9,side ? 0 : K.heavy,side ? K.heavy : 0);
    run(clash,6,side ? K.light : 0,side ? 0 : K.light);
    assert.equal(clash.stats[side].damage,18);
    assert.equal(clash.stats[1-side].hits,0);
  }
  const tech=stand();
  run(tech,8,K.grab,K.grab);
  assert.deepEqual(tech.stats.map(f=>f.throws),[0,0]);
  assert.equal(tech.lastImpact.type,'clash');
});

test('ordinary guard builds heat, a timed guard punishes, overheat stuns, grabs cross sides', () => {
  const blocked=stand();
  run(blocked,6,K.light,K.guard);
  assert.equal(blocked.stats[1].blocks,1);
  assert.equal(blocked.fighters[1].heat,19);
  assert.equal(blocked.stats[0].damage,0);
  const timed=stand();
  run(timed,5,K.light);
  step(timed,0,K.guard);
  assert.equal(timed.stats[1].perfect,1);
  assert.equal(timed.fighters[0].action,'stun');
  const cracked=stand();
  cracked.fighters[1].heat=GRIP-10;
  run(cracked,15,K.heavy,K.guard);
  assert.equal(cracked.stats[0].breaks,1);
  assert.equal(cracked.fighters[1].length,44);
  const swap=stand();
  run(swap,8,K.grab,K.guard);
  const [a,b]=swap.fighters;
  assert.ok(a.x>b.x && a.face<0 && b.face>0 && b.tossed);
  assert.equal(swap.stats[0].throws,1);
  assert.equal(swap.stats[1].blocks,0);
});

test('dodge spends a cooldown, evades once, exposes recovery and cannot be held indefinitely', () => {
  const s=stand();
  run(s,6,K.light,K.left|K.dodge);
  assert.equal(s.stats[1].evasions,1);
  assert.equal(s.stats[0].damage,0);
  assert.equal(s.fighters[1].slip,49);
  run(s,55,0,K.dodge);
  assert.equal(s.fighters[1].action,'idle');
  step(s);
  step(s,0,K.dodge);
  assert.equal(s.fighters[1].action,'dodge');
  const late=stand();
  run(late,15,K.heavy,K.left|K.dodge);
  assert.equal(late.stats[0].damage,18);
});

test('signature rush, long throw, phase slip, rail launch and guard overload', () => {
  const rush=stand(220);
  run(rush,20,K.special);
  assert.equal(rush.stats[0].damage,20);
  assert.ok(rush.fighters[0].charge>0);
  run(rush,100,0);
  step(rush,K.special);
  assert.equal(rush.stats[0].specials,1);
  const grab=stand(145,1);
  run(grab,14,K.special,K.guard);
  assert.equal(grab.stats[0].throws,1);
  const zip=stand(100,2);
  run(zip,13,K.special,K.light);
  assert.equal(zip.stats[0].evasions,1);
  assert.equal(zip.stats[0].damage,16);
  const launch=stand(150,3);
  launch.fighters[1].x=floor(launch).maxX-30*SCALE;
  launch.fighters[0].x=launch.fighters[1].x-150*SCALE;
  run(launch,35,K.special);
  assert.equal(launch.stats[0].slams,1);
  assert.equal(launch.stats[0].damage,24);
  const burn=stand(110,4);
  run(burn,20,K.special,K.guard);
  assert.equal(burn.stats[0].breaks,1);
});

test('signature repair, telescope, armour, pull and parry each change combat', () => {
  const heal=stand(120,5);
  heal.fighters[0].hp=100;
  run(heal,15,K.special);
  assert.equal(heal.fighters[0].hp,110);
  const extend=stand(278,6);
  run(extend,22,K.special);
  assert.equal(extend.stats[0].damage,21);
  const brace=stand(98,7);
  run(brace,6,K.special,K.light);
  assert.equal(brace.stats[1].damage,4);
  assert.equal(brace.fighters[0].action,'special');
  run(brace,30);
  assert.equal(brace.stats[0].damage,26);
  const pull=stand(190,8);
  run(pull,12,K.special);
  assert.ok(pull.fighters[1].x-pull.fighters[0].x<80*SCALE);
  const parry=stand(100,9);
  run(parry,6,K.special,K.light);
  assert.equal(parry.stats[0].damage,24);
  assert.equal(parry.stats[1].hits,0);
  for (const id of [7,9]) {
    const bypass=stand(88,id);
    run(bypass,8,K.special,K.grab);
    assert.equal(bypass.stats[1].throws,1);
  }
});

test('surface effects change spacing, heat, guard anchoring, special recovery and late risk', () => {
  const arena=stage=>newMatch({mode:'versus',stage});
  const belt=arena(1);
  run(belt,240);
  const x=belt.fighters[0].x;
  step(belt);
  assert.equal(belt.fighters[0].x,x-6);
  const ice=stand(90,0,0,2), regular=stand();
  for (const s of [ice,regular]) run(s,20,K.light);
  assert.ok(ice.fighters[1].x>regular.fighters[1].x);
  const hot=stand(90,0,0,3);
  run(hot,6,K.light,K.guard);
  assert.equal(hot.fighters[1].heat,33);
  const garden=arena(4);
  garden.fighters[0].x=WIDTH/2;
  for (const f of garden.fighters) f.heat=50;
  run(garden,10,K.guard,K.guard);
  assert.deepEqual(garden.fighters.map(f=>f.heat),[30,50]);
  const coil=arena(5);
  step(coil,K.special);
  run(coil,15);
  assert.equal(coil.fighters[0].charge,FIGHTERS[0].recharge-30);
  const vice=arena(6);
  run(vice,1250,K.left,K.right);
  assert.equal(vice.fighters[0].x,266*SCALE);
  assert.equal(vice.fighters[1].x,WIDTH-266*SCALE);
  const wind=arena(7);
  run(wind,130,K.guard);
  assert.deepEqual(wind.fighters.map(f=>f.x),[320*SCALE,704*SCALE+150]);
  const rush=stand(90,0,0,8);
  rush.fighters[1].hp=40;
  run(rush,6,K.light);
  assert.equal(rush.stats[0].damage,16);
  const crown=arena(9);
  assert.equal(floor(crown).rule,'vice');
  run(crown,900);
  assert.equal(floor(crown).rule,'hot');
  run(crown,900);
  assert.equal(floor(crown).rush,true);
});

test('pause clears two held directions, queued attacks and all simulation debt', () => {
  const s=stand();
  run(s,6,K.light);
  step(s,K.special,K.grab);
  assert.ok(s.fighters.every(f=>f.queue));
  pause(s,true);
  assert.ok(s.fighters.every(f=>!f.last && !f.queue));
  const before=structuredClone(s);
  run(s,200,K.left,K.right);
  assert.deepEqual(s,before);
  pause(s,false);
  run(s,60);
  assert.ok(s.fighters.every(f=>f.action==='idle' && f.charge===0));
});

test('tournament defeat, terminal freeze and deterministic restart', () => {
  for (let stage=0;stage<10;stage++) {
    const s=newMatch({stage});
    run(s,6000);
    assert.equal(s.phase,'lost');
    assert.deepEqual(s.score,[0,2]);
    const lost=structuredClone(s);
    pause(s,true);
    run(s,40,K.special);
    assert.deepEqual(s,lost);
    const fresh=newMatch({stage});
    run(fresh,lost.tick);
    assert.deepEqual(fresh,lost);
  }
});

test('timeout compares remaining hull fraction, draws are finite and never a win', () => {
  const s=stand(300,0,7);
  run(s,ROUND*2+90);
  assert.equal(s.phase,'draw');
  assert.deepEqual(s.score,[2,2]);
  const other=stand(300,0,7);
  other.fighters[1].hp--;
  run(other,ROUND);
  assert.equal(other.winner,0);
  assert.equal(other.verdict,'Time');
});

test('training ignores the timer, recycles a KO and caps a session', () => {
  const s=newMatch({mode:'training'});
  run(s,ROUND);
  assert.equal(s.time,ROUND);
  for (let i=0;!s.rest && i<1800;i++) step(s,s.fighters[1].x-s.fighters[0].x>140*SCALE ? K.right : K.heavy);
  assert.equal(s.rest,60);
  run(s,60);
  assert.equal(s.fighters[1].hp,chassis(s.fighters[1]).hull);
  assert.deepEqual(s.score,[0,0]);
  s.tick=PRACTICE_LIMIT-1;
  step(s);
  assert.equal(s.phase,'drilled');
});

test('adversarial two-seat inputs keep both fighters finite and inside the rails', () => {
  let n=4529;
  const bits=()=>{n=(Math.imul(1103515245,n)+12345)>>>0;return (n>>>16)&255;};
  for (let i=0;i<10;i++) {
    const s=newMatch({mode:'versus',p1:i,p2:9-i,stage:i});
    for (let frame=0; frame<9000 && s.phase==='playing'; frame++) {
      const bounds=floor(s);
      step(s,bits(),bits());
      const published=floor(s);
      const [a,b]=s.fighters;
      assert.ok(Math.abs(a.x-b.x)>=chassis(a).radius+chassis(b).radius);
      assert.ok(s.fx.length<=8);
      for (const f of s.fighters) {
        assert.ok(Number.isSafeInteger(f.x) && f.x>=bounds.minX && f.x<=bounds.maxX);
        assert.ok(f.x>=published.minX && f.x<=published.maxX);
        assert.ok(f.hp>=0 && f.hp<=chassis(f).hull && f.heat>=0 && f.heat<GRIP);
      }
    }
  }
});

for (const [p1,cadence] of [[0,4],[2,6]]) {
  test(FIGHTERS[p1].name+' clears ten bouts and replays exactly with decisions every '+cadence+' ticks', () => {
    const totals={};
    for (const [stage, level] of STAGES.entries()) {
      const s=newMatch({stage,p1});
      const tape=replayInputs(s,step,cadence);
      assert.equal(s.phase,'won',level.name);
      assert.equal(s.score[0],2);
      const replay=newMatch({stage,p1});
      for (const buttons of tape) step(replay,buttons);
      assert.deepEqual(replay,s);
      for (const [k,v] of Object.entries(s.stats[0])) totals[k]=(totals[k]??0)+v;
    }
    for (const key of ['hits','throws','blocks','specials','evasions','slams']) assert.ok(totals[key]>0,key);
  });
}

test('retained taps, real cancellation and device independence before sampling', async () => {
  const {Buttons,padMask}=await import('../arena-fighter/src/input.js');
  const b=new Buttons();
  b.press(1,0,K.guard);
  b.press(2,1,K.right);
  b.press('KeyF',0,K.light);
  b.release('KeyF');
  b.cancel(1);
  assert.deepEqual(b.read(),[K.light,K.right]);
  assert.deepEqual(b.read(),[0,K.right]);
  b.press(3,1,K.right);
  b.cancel(3);
  assert.deepEqual(b.read(),[0,K.right]);
  b.clear();
  assert.deepEqual(b.read(),[0,0]);
  const pad={connected:true,mapping:'standard',axes:[-.43],buttons:[{pressed:true}]};
  assert.equal(padMask(pad),K.left|K.light);
  for (const value of [undefined,null,{...pad,connected:false},{...pad,axes:[NaN]},{...pad,mapping:''}]) {
    assert.equal(padMask(value),null);
  }
});

test('CPU commits before seeing new commands and punishes a repeated swing across the roster', () => {
  const wins = {light:[], heavy:[]};
  for (const [stage, arena] of STAGES.entries()) {
    const a = newMatch({stage}), b = newMatch({stage});
    step(a, K.guard);
    step(b, K.special);
    assert.equal(a.cpu.keys, b.cpu.keys);
    assert.equal(a.cpu.wait, b.cpu.wait);
    assert.equal(a.seed, b.seed);
    for (const attack of ['light', 'heavy']) {
      let won = 0;
      for (const p1 of FIGHTERS.keys()) {
        const s = newMatch({p1, stage});
        while (s.phase === 'playing' && s.tick < 14000) step(s, K[attack]);
        assert.notEqual(s.phase, 'playing', arena.name);
        if (s.phase === 'won') won++;
      }
      wins[attack].push(won);
    }
  }
  const sum = rows => rows.reduce((total, n) => total+n, 0);
  assert.ok(wins.heavy[0] > 0);
  assert.ok(sum(wins.heavy.slice(0, 5)) > sum(wins.heavy.slice(5)));
  assert.equal(wins.light.at(-1) + wins.heavy.at(-1), 0);
});

test('published rails contain both bodies on the impact tick and throughout hit stop', () => {
  for (const side of [0, 1]) {
    const s = stand(100, 0, 0, 6);
    const edge = floor(s);
    const x = side ? edge.maxX - 100*SCALE : edge.minX;
    s.fighters[0].x = x;
    s.fighters[1].x = x + 100*SCALE;
    // Rivet connects on the sixth tick, exactly when the rail first advances.
    run(s, 6, side ? K.light : 0, side ? 0 : K.light);
    const ring = floor(s);
    assert.equal(ring.minX, edge.minX + SCALE);
    assert.ok(s.stop > 0);
    assert.equal(s.fighters[side].x, side ? ring.maxX : ring.minX);
    const positions = s.fighters.map(f => f.x);
    run(s, s.stop);
    assert.deepEqual(floor(s), ring);
    assert.deepEqual(s.fighters.map(f => f.x), positions);
  }
});

test('the practice deck freezes on impact and restarts with each pair', () => {
  const s = newMatch({mode:'training', stage:6});
  s.fighters[1].x = s.fighters[0].x + 100*SCALE;
  run(s, 11);
  step(s, K.light);
  run(s, 5);
  const ring = floor(s);
  assert.ok(s.stop > 0);
  run(s, s.stop);
  assert.deepEqual(floor(s), ring);
  for (let i=0; !s.rest && i<1800; i++) step(s,s.fighters[1].x-s.fighters[0].x>140*SCALE ? K.right : K.heavy);
  assert.equal(s.rest,60);
  run(s,60);
  assert.deepEqual(floor(s),floor(newMatch({stage:6})));
});
