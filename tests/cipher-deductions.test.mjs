// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {CASES,CAST,describe,traits} from '../future-detective/src/cases.js';
import {audit,createGame,matches,step} from '../future-detective/src/game.js';
import {plan} from './cipher-plan.mjs';

// Read the player-facing descriptions without consulting the solution,
// the observation masks or the simulation's comparison functions.
const profiles = [
  ['Mint shell','One antenna','Round lens'],
  ['Mint shell','One antenna','Square lens'],
  ['Mint shell','Two antennae','Round lens'],
  ['Mint shell','Two antennae','Square lens'],
  ['Amber shell','One antenna','Round lens'],
  ['Amber shell','One antenna','Square lens'],
  ['Amber shell','Two antennae','Round lens'],
  ['Amber shell','Two antennae','Square lens'],
];
const qualities = {'an amber shell':'Amber shell','two antennae':'Two antennae','a square lens':'Square lens'};

function agrees(text,profile) {
  const pair = /^(Exactly one|Both or neither) of (.+) and (.+)$/.exec(text);
  if (!pair) {
    assert.ok(profiles.some(p => p.includes(text)),text);
    return profile.includes(text);
  }
  const [,kind,left,right] = pair;
  assert.ok(qualities[left] && qualities[right] && left!==right,text);
  const count = [left,right].filter(part => profile.includes(qualities[part])).length;
  return kind==='Exactly one' ? count===1 : count===0 || count===2;
}

// Each witness claims one trait. The checked observation should rule out
// that specific claim even before considering the other two observations.
function rumor(text) {
  const claims = {
    'Amber shell':/amber/i, 'Mint shell':/mint/i, 'One antenna':/one antenna/i,
    'Two antennae':/two antennae/i, 'Round lens':/round lens/i, 'Square lens':/square/i,
  };
  const hits = Object.keys(claims).filter(label => claims[label].test(text));
  assert.equal(hits.length,1,text);
  return hits[0];
}

function timelineTest(text,cards) {
  // Replace the printed titles with references in reading order. In
  // particular, "B came immediately after A" mentions B first.
  let template = text;
  const ids = [];
  for (const {title,id} of [...cards].sort((a,b) => b.title.length-a.title.length))
    template = template.replaceAll(title,'@'+id+'@');
  const parts = template.replace(/@(\d+)@/g,(_,id) => {
    ids.push(Number(id));
    return '#';
  });
  const [left,right] = ids;
  switch (parts) {
    case '# was first.':return order => order[0]===left;
    case '# was last.':return order => order.at(-1)===left;
    case '# happened before #.':return order => order.indexOf(left)<order.indexOf(right);
    case '# came immediately after #.':return order => order.indexOf(left)===order.indexOf(right)+1;
    default: {
      const gap = /^Exactly (one event|[2-9] events) between # and #\.$/.exec(parts);
      assert.ok(gap,text);
      const n = gap[1]==='one event' ? 1 : Number(gap[1][0]);
      return order => Math.abs(order.indexOf(left)-order.indexOf(right))-1===n;
    }
  }
}

function* permutations(list) {
  if (!list.length) yield [];
  for (const head of list)
    for (const tail of permutations(list.filter(x => x!==head))) yield [head,...tail];
}

test('Cipher Atlas distinguishes all eight portrait profiles in the line-up',()=>{
  assert.equal(new Set(CAST).size,8);
  assert.deepEqual(CAST.map((_,i)=>traits(i)),profiles);
});

for (const [stage,m] of CASES.entries()) test('Cipher Atlas deduces a single report from the words in '+m.name,()=>{
  const checks = m.clues.map(clue => profiles.map(profile => agrees(clue.statement,profile)));
  assert.deepEqual(checks,m.clues.map(c => c.allows));
  const claim = rumor(m.rumor);
  const checked = m.clues.filter(c => c.checked);
  assert.equal(checked.length,1);
  assert.equal(checked[0].site,m.lab);
  for (const profile of profiles)
    assert.notEqual(agrees(checked[0].statement,profile),profile.includes(claim),m.rumor);

  const identities = CAST.map((_,i)=>i);
  for (const observations of permutations(checks)) {
    let remaining = identities;
    const counts = [remaining.length];
    for (const match of observations) {
      remaining = remaining.filter(i => match[i]);
      counts.push(remaining.length);
    }
    assert.deepEqual(counts,[8,4,2,1]);
  }
  const suspects = identities.filter(i => checks.every(row => row[i]));
  assert.equal(suspects.length,1);

  const ids = m.cards.map(c => c.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(new Set(m.cards.map(c => c.title)).size,ids.length);
  const readings = m.rules.map(rule => timelineTest(describe(m,rule),m.cards));

  // Only use the route to gather the records. Independently construct and
  // file every possible report on a fresh copy of that ordinary position.
  const s = createGame(stage);
  for (const cmd of plan(stage)) {
    if (cmd.type==='file') break;
    assert.ok(step(s,cmd));
  }
  assert.ok(s.checked);
  assert.deepEqual(new Set(s.found),new Set(ids));
  let timelines = 0, winners = 0, attempts = 0;
  for (const events of permutations(ids)) {
    const expected = readings.map(test => test(events));
    assert.deepEqual(m.rules.map(r => matches(r,events)),expected);
    const coherent = expected.every(Boolean);
    if (coherent) timelines++;
    for (const who of identities) {
      const trial = structuredClone(s);
      assert.ok(step(trial,{type:'file',who,events}));
      const solved = coherent && suspects.includes(who);
      assert.equal(trial.phase,solved?'won':'lost');
      assert.equal(trial.time,s.time);
      assert.equal(trial.tick,s.tick+1);
      assert.ok(audit(trial));
      if (trial.phase==='won') winners++;
      attempts++;
    }
  }
  assert.equal(timelines,1);
  assert.equal(winners,1);
  assert.equal(attempts,ids.reduce((n,_,i)=>n*(i+1),CAST.length));
});
