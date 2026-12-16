// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as blade from '../cyber-ninja/src/world.js';
import * as flight from '../starward-signal/src/world.js';
import * as race from '../neon-apex/src/world.js';
import * as pin from '../pinball/src/world.js';
import {loadBest,recordBest} from '../pinball/src/record.js';
import {ViceMission, STAGES as districts} from '../narc/src/world.js';
import {StrikeMatch} from '../strikepixel/src/world.js';
import {ROUNDS, matchOptions} from '../strikepixel/src/league.js';
import {validateSettings, DEFAULT_SETTINGS} from '../strikepixel/src/settings.js';

test('all standalone copies of the campaign menu stay identical', async () => {
  const copies=await Promise.all(['cyber-ninja','starward-signal','neon-apex','pinball','narc','strikepixel','platformer','shadow-raiders','urban-vigilante','stealth-dancer','fantasy-brawler','ninja-combat','bubble-rescue','rail-enforcers','coverfire','arena-fighter','street-duel','squadcommand','space-arena','star-rail','tower-defence','star-command-rts','combined-arms-rts','mech-rts','scenario-foundry','worldconquest','future-detective','kart-racer','need4speed2','bridge-command','wing-squadron','mech-sim','voxel-sandbox','survival-frontier','immersive-fps','cyber-fps','futureshock','tacticalresponse','boomer']
    .map(slug=>readFile(new URL('../'+slug+'/src/tour.js',import.meta.url),'utf8')));
  assert.equal(new Set(copies).size,1);
});

test('all cartridges use the same safe update and reload policy',async()=>{
  const sources=await Promise.all(['cyber-ninja','starward-signal','neon-apex','pinball','narc','strikepixel','platformer','shadow-raiders','urban-vigilante','stealth-dancer','fantasy-brawler','ninja-combat','bubble-rescue','rail-enforcers','coverfire','arena-fighter','street-duel','squadcommand','space-arena','star-rail','tower-defence','star-command-rts','combined-arms-rts','mech-rts','scenario-foundry','worldconquest','future-detective','kart-racer','need4speed2','bridge-command','wing-squadron','mech-sim','voxel-sandbox','survival-frontier','immersive-fps','cyber-fps','futureshock','tacticalresponse','boomer']
    .map(async slug=>(await readFile(new URL('../'+slug+'/src/offline.js',import.meta.url),'utf8'))
      .replace("manifest.game!=='"+slug+"'","manifest.game!=='game'")));
  assert.equal(new Set(sources).size,1);
});

test('bad indices are rejected before starting a run',()=>{
  const mission=new ViceMission();
  for(const bad of [-1,10,1.5,'1',NaN,null]){
    for(const game of [blade,flight,race,pin])assert.throws(()=>game.newRun(bad),RangeError);
    assert.throws(()=>mission.reset(bad),RangeError);
    assert.throws(()=>matchOptions({match:'league'},bad),RangeError);
  }
  assert.deepEqual(mission.snapshot(),new ViceMission().snapshot());
  for(const stages of [blade.STAGES,flight.STAGES,race.STAGES,pin.STAGES,districts,ROUNDS]){
    assert.equal(stages.length,10);
    assert.equal(new Set(stages.map(level=>level.name)).size,10);
  }
});

test('every line and lift can be crossed using movement, guard and cut',()=>{
  for(const [stage,level] of blade.STAGES.entries()){
    const s=blade.newRun(stage);
    while(s.phase==='playing' && s.tick<6000){
      const gap=(s.foes.find(f=>f.hp)?.x??Infinity)-s.body.x;
      const guard=s.foes.some(f=>f.hp&&f.wind>=1&&f.wind<=3&&Math.abs(f.x-s.body.x)<53);
      blade.step(s,{attack:true,guard,right:gap>38,left:gap< -12});
    }
    assert.equal(s.phase,'won',level.name);
    assert.equal(s.sector+1,level.lines.length);
    assert.equal(s.body.x,level.exit);
  }
});

test('every chart can be flown in order, including deep signals and the return leg',()=>{
  for(const [stage,level] of flight.STAGES.entries()){
    const s=flight.newRun(stage);
    while(s.phase==='playing' && s.tick<=level.seconds*flight.HZ){
      const pt=flight.position(s),t=flight.target(s),dx=t.x-pt.x,dy=t.y-pt.y;
      flight.step(s,{left:dx< -8,right:dx>8,up:dy< -8,down:dy>8,ping:true});
    }
    assert.equal(s.phase,'won',level.name);
    assert.equal(s.recovered,level.relays.length);
    assert.ok(flight.range(flight.position(s),flight.PORT)<=55);
  }
});

test('all course clocks allow a driven line through three ordered timing gates',()=>{
  for(const [stage,level] of race.STAGES.entries()){
    const s=race.newRun(stage);
    while(s.phase==='playing' && s.tick<12000){
      const steer=level.road.sample(s.distance)*s.car.speed*s.car.speed*.07+(3.7-s.car.offset)*2;
      race.step(s,{throttle:true,left:steer<-.7,right:steer>.7});
    }
    assert.equal(s.phase,'won',level.name);
    assert.equal(s.distance,level.road.length);
    assert.equal(s.splits.length,3);
    assert.ok(s.splits[0]<s.splits[1] && s.splits[1]<s.splits[2]);
  }
});

test('all ten score targets are reachable with launches, flippers and nudges',()=>{
  for(const [stage,level] of pin.STAGES.entries()){
    const s=pin.newRun(stage);
    while(s.phase==='playing' && s.score<level.goal && s.tick<60*pin.HZ){
      pin.step(s,{launch:s.serving&&s.charge<50,left:s.ball.y>371&&s.ball.x<170,
        right:s.ball.y>371&&s.ball.x>=170,nudge:!s.nudgeWait&&s.tick%360===0});
    }
    assert.ok(s.score>=level.goal,level.name);
    assert.equal(s.lastHits.length,level.bumpers.length);
  }
  const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,v)=>data.set(key,v)};
  recordBest(0,4000,storage);
  recordBest(0,3500,storage,1);
  assert.equal(loadBest(storage),4000);
  assert.equal(loadBest(storage,1),3500);
});

for(const [stage,level] of districts.entries()){
  test('Circuit Vice input-only clear through every block of '+level.name,()=>{
    const mission=new ViceMission();
    mission.reset(stage);
    let s=mission.start();
    const visited=new Set();
    while(s.phase==='playing'&&s.tick<level.blocks.length*3600){
      visited.add(s.block);
      const plan=level.blocks[s.block];
      const {x,y}=s.player.body;
      const stops=[plan.grid&&!s.switch.disabled&&s.switch,plan.rescue&&s.civilian.state==='waiting'&&s.civilian,
        ...s.signals.filter(signal=>!signal.online)]
        .filter(Boolean).sort((a,b)=>a.x-b.x);
      const target=stops[0]??{x:s.exitOpen?plan.exit:plan.width-70,y:335};
      const dy=(Math.abs(x-target.x)<28?target.y:335)-y;
      const ahead=s.enemies.filter(e=>e.hp&&!e.captured&&e.x>x&&e.x-x<370&&Math.abs(e.y-335)<60);
      const moveX=ahead.length&&ahead[0].x-x<164?0:Math.sign(target.x-x);
      s=mission.step({moveX,moveY:Math.abs(dy)>3?Math.sign(dy):0,fire:ahead.length>0,interact:s.tick%2===0});
    }
    assert.equal(s.phase,'victory',level.name);
    assert.equal(visited.size,level.blocks.length);
    assert.ok(s.counters.rescues>=level.blocks.filter(b=>b.rescue).length);
    assert.deepEqual(mission.step(),s);
  });
}

test('each league fixture and marathon respects match bounds and preserves crew selection',()=>{
  for(const [round,fixture] of ROUNDS.entries()){
    const settings=validateSettings({...DEFAULT_SETTINGS,match:'league',difficulty:'standard'});
    const match=new StrikeMatch(matchOptions(settings,round));
    const s=match.start();
    assert.equal(s.difficulty,'standard');
    assert.equal(s.scoreLimit,fixture.scoreLimit);
    assert.equal(s.timeRemaining,fixture.durationTicks/60);
    assert.equal(match.step({}).tick,1);
  }
  const settings=validateSettings({...DEFAULT_SETTINGS,match:'marathon'});
  const s=new StrikeMatch(matchOptions(settings)).start();
  assert.equal(s.scoreLimit,25);
  assert.equal(s.timeRemaining,300);
});
