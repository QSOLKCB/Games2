// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createTour} from './tour.js';
import {registerOffline} from './offline.js';
import {HZ, MISSIONS} from './charts.js';
import {CHARTS, FORMATIONS} from './routes.js';
import {TILE, RATIO} from './terrain.js';
import {TYPES} from './drones.js';
import {newRun, order, step, LABELS, liveMask, objective, group} from './mission.js';
import {CREW, COST, attributes, balance, openLog, recordReturn, refit} from './crew.js';
import {createControls} from './controls.js';
import {createDisplay} from './display.js';
import {portrait} from './sprites.js';
import {Sound} from './sound.js';

const byId = id => document.getElementById(id);
const html = document.documentElement;
const canvas = byId('field'), draw = createDisplay(canvas);
const clock = new FixedClock({step: 1 / HZ, maxFrame: 0.1, maxSteps: 3});
const sound = new Sound();
const storage = {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
};
const log = openLog(storage);
const manual = byId('manual'), yard = byId('yard');
const modal = () => manual.open || yard.open;
const sfx = ['won', 'lost', 'down', 'drop', 'complete', 'salvage', 'warning', 'pop', 'sting', 'pulse', 'heal'];
const regularHint = 'Select crew or drag a box · Tap ground to move · Tap a rogue to focus · Right-click to force a move';
const advice = {
  rescue: 'Stop at the yellow ring. A chick rides with the first rescuer who reaches it.',
  scan: 'Stay by the gauge until the survey finishes. Boost Pip to speed up fieldwork.',
  hold: 'Keep a rescuer in the ring. Protect the buoy from red machines. Try Line formation.',
  link: 'Clear the approaches together first. Split up to hold every yellow switch at once.',
  escort: 'Use Follow skiff or travel alongside. The skiff waits when nobody is near.',
  evac: 'Select All, then gather the crew and every chick at the blue launch.',
};

let s, slow = false, multi = false, latest = 0, message = '', expires = 0, earned = 0;
let lastFrame = null, lastSound = -10, dirty = true;
const controls = createControls(canvas, {game: () => s, issue, lifecycle, modal, multi: () => multi, hint});
const tour = createTour('squadcommand', MISSIONS, m => LABELS[m.steps[0].kind], choose);
const cards = CREW.map((def, i) => {
  const button = document.createElement('button');
  button.className = 'crew';
  button.id = 'crew-' + i;
  button.style.setProperty('--tone', def.color);
  button.innerHTML = '<span class="number"></span><canvas width="112" height="112"></canvas>' +
    '<span class="crew-info"><b></b><small></small><span class="hull"><i></i></span></span>';
  button.querySelector('.number').textContent = String(i + 1);
  button.querySelector('b').textContent = def.name;
  button.addEventListener('click', e => controls.action('crew' + i, e.shiftKey));
  byId('crew').append(button);
  return button;
});

function set(id, text) {
  if (byId(id).textContent !== text) byId(id).textContent = text;
}

function hint(text) {
  message = text;
  expires = s.tick + 90;
  set('hint', text);
}

function issue(command) {
  const ok = order(s, command);
  if (!ok) {
    hint(command.kind === 'move' ? 'No route there. Choose an open tile.' : 'Select an active crew member or use a patch.');
    return;
  }
  const call = {move: 'order', focus: 'focus', patch: 'heal', boost: 'boost', tow: 'order'};
  sound.play(call[command.kind] ?? 'select');
  if (command.kind === 'form') hint(FORMATIONS[s.formation] + ' formation on the next move.');
  if (command.kind === 'select' && command.mask === 15) multi = false;
  dirty = true;
  updateHUD();
}

function duration(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function quantity(count, noun) {
  return count + ' ' + noun + (count === 1 ? '' : 's');
}

function crewInfo() {
  const crew = log.read();
  set('bank', quantity(balance(crew), 'part'));
  set('save', log.status === 'saved' ? '' : log.status === 'invalid' ?
    'Unreadable crew log preserved. Session only.' : 'Storage unavailable. Session only.');
  const route = byId('route');
  route.replaceChildren();
  for (const [i, leg] of MISSIONS[s.stage].steps.entries()) {
    const part = document.createElement('span');
    part.title = LABELS[leg.kind];
    part.className = i < s.leg || s.phase === 'won' ? 'done' : i === s.leg ? 'current' : '';
    route.append(part);
  }
  route.setAttribute('aria-label', 'Step ' + (s.leg + 1) + ' of ' + route.childElementCount);
}

const notes = [
  'Give me a head start with Rush. I can pick up our little passenger twice as fast.',
  'Look for a shield in the reeds. Stop there to cut incoming damage in half.',
  'Watch the causeways. I can reach a rogue from over four tiles away.',
  'Give each switch its own pair. I can patch up a buddy between waves.',
  'Assign an escort from the crew cards. The rest can clear the route.',
  'My dome can cover the whole line. Keep close when the Moths arrive.',
  'Those crabs mark the ground first. Move away before the circle closes.',
  'Look for SOS if a carrier goes down. Another crew member can collect the chick.',
  'Take the crossing together, then send a crew member to each mirror.',
  'One more beacon. Save a patch for the last dash to the launch.',
];

let speaker = -1, oldHover = null;
function radio() {
  const device = controls.device;
  const p = device.hover ?? (device.cursor && {x: (device.cursor.x + 0.5) * TILE, y: (device.cursor.y + 0.5) * TILE});
  const id = s.phase === 'ready' ? s.stage % 4 : (group(s)[0]?.id ?? 0);
  const bot = s.bots[id];
  let title = bot.name + ' · ' + bot.role;
  let note = s.phase === 'ready' ? notes[s.stage] :
    bot.hp + '/' + bot.max + ' hull · ' + bot.power + ' power · ' + bot.damage + ' dealt';
  if (p) {
    const rogue = s.rogues.find(r => Math.hypot(r.x * RATIO - p.x, r.y * RATIO - p.y) <= 24);
    const key = CHARTS[s.stage].rows[Math.floor(p.y / TILE)]?.[Math.floor(p.x / TILE)];
    if (rogue) {
      title = TYPES[rogue.type].name + ' · ' + rogue.hp + '/' + rogue.max + ' hull';
      note = ({k: 'Rushes straight up to the crew.', m: 'Follows us at medium range.',
        o: 'Stationary, with a wide reach.', j: 'Slows movement for two seconds.',
        g: 'Move out of the red pool before it bursts.'})[rogue.type];
    } else {
      note = ({'#': 'Basalt stops pulses. We’ll route around it.', '+': 'Shield reeds halve damage while we’re stationary.',
        '~': 'Deep water blocks our route. Choose dry ground.', ':': 'Soft silt cuts our travel speed in half.',
        '$': s.cargo ? 'Case collected.' : 'Collect the case for a patch and an extra part on return.',
        X: 'Return all surviving crew here after the final task.'})[key] ?? note;
    }
  }
  if (speaker !== id) { portrait(byId('portrait'), bot); speaker = id; }
  set('speaker', title);
  set('note', note);
}

function updateHUD() {
  radio();
  const {phase, bots, tick, stage, mask} = s;
  const playing = phase === 'playing';
  const team = group(s);
  cards.forEach((card, id) => {
    const bot = bots[id];
    const text = !bot.hp ? 'Offline' : phase === 'ready' ? bot.role :
      bot.boost ? CREW[id].boost + ' ' + Math.ceil(bot.boost / HZ) :
        bot.recharge ? Math.ceil(bot.recharge / HZ) + 's to boost' : CREW[id].boost + ' ✓';
    card.setAttribute('aria-pressed', String(!!(mask & (1 << id))));
    card.disabled = !playing;
    card.title = bot.name + ' · ' + bot.role + ' · ' + bot.hp + '/' + bot.max + ' hull · Rank ' + bot.rank + ' · Refit ' + bot.level;
    card.setAttribute('aria-label', card.title + ' · ' + text);
    card.querySelector('.hull').classList.toggle('low', bot.hp * 3 < bot.max);
    card.querySelector('i').style.width = bot.hp / bot.max * 100 + '%';
    const status = card.querySelector('small');
    if (status.textContent !== text) status.textContent = text;
  });
  const leg = objective(s);
  const amount = s.ferry ? 1 - s.ferry.path.length / s.ferry.length : s.progress / leg.ticks;
  const percent = Math.floor(amount * 100) + '%';
  set('clock', duration(Math.ceil((s.limit - tick) / HZ)));
  set('objective', LABELS[leg.kind]);
  set('percent', amount > 0 ? percent : '');
  byId('work').style.width = percent;
  byId('work').toggleAttribute('data-idle', !amount);
  const missing = s.chicks.some(c => c.rider === null);
  const total = MISSIONS[stage].steps.filter(l => l.kind === 'rescue').length;
  set('brief', phase === 'ready' ? MISSIONS[stage].brief : phase === 'lost' ? s.reason + '. Retry with a fresh crew.' :
    phase === 'won' ? 'Return recorded. Replay to improve your time or recover missed parts.' :
    missing ? 'A chick needs help at SOS. Send another rescuer to collect it.' : advice[leg.kind]);
  let state = s.disabled + ' disabled' + (total ? ' · ' + s.chicks.length + '/' + total + (total === 1 ? ' chick' : ' chicks') : '') +
    (s.cargo ? ' · Case found' : '');
  if (s.relay?.active) state = 'Buoy ' + s.relay.hp + '% · ' + Math.ceil((leg.ticks - s.progress) / HZ) + 's left';
  if (leg.kind === 'link') state = s.posts.filter(p => p.lit).length + '/' + s.posts.length + ' switches occupied';
  set('status', phase === 'ready' ? '' : state);
  set('selection', mask === 15 ? 'Full crew' : bots.filter(b => (1 << b.id) & mask).map(b => b.name).join(' + '));
  for (const id of ['multi', 'all', 'form', 'stop', 'tow']) byId(id).disabled = !playing;
  byId('multi').setAttribute('aria-pressed', String(multi));
  byId('tow').hidden = !s.ferry;
  byId('form').querySelector('span').textContent = FORMATIONS[s.formation];
  byId('patch').querySelector('span').textContent = 'Patch ' + s.packs;
  byId('patch').disabled = !playing || !s.packs || !bots.some(b => b.hp < b.max && (1 << b.id) & mask);
  byId('boost').disabled = !playing || !team.some(b => !b.recharge);
  set('hint', message && s.tick < expires ? message : regularHint);
  set('region', 'Sunwake / ' + MISSIONS[stage].region);
}

function transition() {
  html.dataset.phase = s.phase;
  const paused = s.phase === 'paused', playing = s.phase === 'playing';
  const ready = s.phase === 'ready', won = s.phase === 'won';
  clock.setPaused(!playing);
  lastFrame = null;
  controls.cancel();
  multi = false;
  sound.stop();
  if (playing) {
    canvas.focus({preventScroll: true});
    sound.play(Math.floor(s.stage / 4) * 2);
  }
  tour(s.stage, s.phase, won);
  byId('start').hidden = !ready;
  byId('pause').hidden = !(paused || playing);
  byId('restart').hidden = ready;
  byId('refit').disabled = playing || paused;
  set('shop', playing || paused ? 'Refit at base' : 'Refit crew →');
  set('pause', paused ? 'Resume' : 'Pause');
  byId('report').hidden = playing || ready;
  if (!playing && !ready) {
    set('report-tag', paused ? 'Orders suspended' : won ? 'Mission complete' : 'Mission failed');
    set('result', paused ? 'Paused' : s.reason);
    set('return', paused ? 'Crew and clock on hold.' : won ?
      duration(Math.ceil(s.tick / HZ)) + ' · ' + s.bots.filter(b => b.hp).length + '/4 aboard · +' + quantity(earned, 'part') :
      'Retry from launch. Your parts and ranks are safe.');
    set('report-action', paused ? 'Resume' : won && s.stage < 9 ? 'Next mission' : 'Play again');
    if (!paused) sound.play(s.phase);
  }
  crewInfo();
  updateHUD();
  dirty = true;
}

function choose(index, play) {
  clock.reset();
  s = newRun(index, log.read());
  if (!play) s.phase = 'ready';
  cards.forEach((card, i) => portrait(card.querySelector('canvas'), s.bots[i]));
  message = '';
  earned = 0;
  lastSound = -10;
  transition();
}

function lifecycle(name) {
  if (name === 'rate') {
    slow = !slow;
    set('rate', slow ? '½×' : '1×');
    byId('rate').setAttribute('aria-pressed', String(slow));
  } else if (name === 'restart') choose(s.stage, true);
  else if (s.phase === 'paused' || s.phase === 'playing') {
    s.phase = s.phase === 'paused' ? 'playing' : 'paused';
    transition();
  } else if (s.phase === 'won' && s.stage < 9) choose(s.stage + 1, true);
  else choose(s.stage, true);
}

function workshop() {
  const saved = log.read();
  set('stores', quantity(balance(saved), 'part') + ' available');
  byId('upgrades').replaceChildren();
  CREW.forEach((def, id) => {
    const member = attributes(saved, id);
    const row = document.createElement('article'), column = document.createElement('div');
    const name = document.createElement('b'), stats = document.createElement('small');
    const buy = document.createElement('button');
    name.textContent = def.name + ' · Rank ' + member.rank;
    stats.textContent = quantity(member.returns, 'return') + ' · ' + member.max + ' hull · ' + member.power + ' power';
    const cost = COST[member.level];
    buy.id = 'refit-' + id;
    buy.disabled = !cost || cost > balance(saved);
    buy.textContent = cost ? 'Refit ' + (member.level + 1) + ' · ' + quantity(cost, 'part') : 'Fully fitted';
    buy.addEventListener('click', () => {
      if (log.change(old => refit(old, id))) {
        sound.play('salvage');
        if (s.phase === 'ready') choose(s.stage, false);
        else crewInfo();
      }
      workshop();
    });
    column.append(name, stats);
    row.append(column, buy);
    byId('upgrades').append(row);
  });
}

function freeze() {
  controls.cancel();
  if (s.phase === 'playing') lifecycle('pause');
  sound.stop();
}

window.addEventListener('blur', freeze);
window.addEventListener('pagehide', freeze);
document.addEventListener('visibilitychange', () => { if (document.hidden) freeze(); });
byId('guide').addEventListener('click', () => { freeze(); manual.showModal(); });
byId('refit').addEventListener('click', () => { freeze(); workshop(); yard.showModal(); });
byId('start').addEventListener('click', () => choose(s.stage, true));
byId('report-action').addEventListener('click', () => lifecycle('start'));
byId('multi').addEventListener('click', () => { multi = !multi; updateHUD(); });
for (const id of ['all', 'form', 'boost', 'patch', 'stop', 'tow', 'pause', 'restart', 'rate']) {
  byId(id).addEventListener('click', () => controls.action(id));
}
byId('sound').addEventListener('click', async () => {
  const button = byId('sound');
  button.disabled = true;
  try {
    await sound.toggle();
    button.setAttribute('aria-pressed', String(sound.enabled));
    button.querySelector('span').textContent = sound.enabled ? 'Sound on' : 'Sound off';
    if (sound.enabled && s.phase === 'playing') sound.play(Math.floor(s.stage / 4) * 2);
  } catch { hint('Sound unavailable. Play continues.'); }
  finally { button.disabled = false; }
});

function tick() {
  const leg = s.leg;
  step(s);
  if (s.phase === 'won') {
    log.change(old => {
      const next = recordReturn(old, s.stage, liveMask(s), s.cargo, s.tick);
      earned = balance(next) - balance(old);
      return next;
    });
  }
  if (s.phase !== 'playing') transition();
  else if (leg !== s.leg) crewInfo();
  if (sound.enabled && s.phase === 'playing' && s.tick - lastSound >= 4) {
    const cue = sfx.find(key => s.events.some(e => e.tick === s.tick && e.type === key));
    if (cue) { sound.play(cue); lastSound = s.tick; }
  }
}

function frame(now) {
  const dt = lastFrame === null ? 0 : Math.max(0, (now - lastFrame) / 1000);
  lastFrame = now;
  controls.poll(Math.min(0.1, dt));
  const {steps} = clock.advance(dt, tick, slow ? 0.5 : 1);
  if (steps && (s.tick - latest >= 3 || latest > s.tick)) {
    updateHUD();
    latest = s.tick;
  }
  if (dirty || steps) {
    draw(s, controls.device);
    dirty = false;
  }
  requestAnimationFrame(frame);
}

choose(0, false);
draw(s, controls.device);
window.sectionNine = Object.freeze({
  inspect: () => structuredClone({...s, cursor: controls.device.cursor, dragging: !!controls.device.drag,
    slow, multi, career: log.read(), save: log.status, audio: sound.enabled, music: !!sound.loop}),
});
registerOffline({
  canReload: () => s.phase === 'ready' && !modal(),
  onStatus: ({state, message}) => {
    const node = byId('offline');
    node.dataset.state = state;
    node.title = message;
    node.textContent = state === 'ready' ? 'Offline ready' : state === 'installing' ? 'Installing' :
      state === 'update' ? 'Update ready' : 'Online only';
  },
});
html.dataset.ready = 'true';
requestAnimationFrame(frame);
