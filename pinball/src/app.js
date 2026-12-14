// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createTour} from './tour.js';
import {STAGES, HZ, skillCharge, newRun, step} from './world.js';
import {RelayAudio} from './synth.js';
import {loadBest, recordBest} from './record.js';
import {draw} from './view.js';
import {registerOffline} from './offline.js';

const field = document.querySelector('#field'), pen = field.getContext('2d');
const start = document.querySelector('#start'), pause = document.querySelector('#pause');
const restart = document.querySelector('#restart'), sound = document.querySelector('#sound');
const message = document.querySelector('#message');
const stats = [0, 1, 2].map(i => document.querySelector('#stat' + i));
const controls = [...document.querySelectorAll('[data-control]')];
const bindings = {KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'launch', KeyN: 'nudge'};
const clock = new FixedClock({step: 1 / HZ, maxFrame: .1, maxSteps: HZ / 10});
const sources = new Map(), taps = new Set();
let state = newRun(), previous = null, dirty = true;
const synth = new RelayAudio();
const motion = document.querySelector('#motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = preference.matches;
let motionChosen = false;
function showMotion() {
  motion.setAttribute('aria-pressed', String(reduced));
  motion.textContent = reduced ? 'Motion reduced' : 'Motion full';
  dirty = true;
}
preference.addEventListener('change', () => { if (!motionChosen) { reduced = preference.matches; showMotion(); } });
motion.addEventListener('click', () => {
  motionChosen = true; reduced = !reduced; showMotion();
  if (state.phase === 'playing') field.focus({preventScroll:true});
});
showMotion();
state.phase = 'ready';
sound.addEventListener('click', async () => {
  sound.disabled = true;
  try {
    await synth.toggle();
    sound.setAttribute('aria-pressed', String(synth.enabled));
    sound.textContent = synth.enabled ? 'Sound on' : 'Sound off';
  } catch { sound.textContent = 'Audio unavailable'; }
  finally { sound.disabled = false; }
  if (state.phase === 'playing') field.focus({preventScroll:true});
});

function clearControls() {
  sources.clear(); taps.clear();
  controls.forEach(button => button.classList.remove('active'));
  state.charging = false; state.charge = 0; state.nudgeHeld = false;
}
function press(id, action) {
  if (state.phase !== 'playing' || sources.has(id)) return;
  sources.set(id, action); taps.add(action);
}
const updateTour = createTour('pinball', STAGES, level =>
  level.goal+' points · '+level.bumpers.length+' beacons', (stage, play) => {
    if (state.phase === 'playing' || state.phase === 'paused') {
      recordBest(best, state.score, undefined, state.stage);
    }
    if (play) begin(stage);
    else { prepare(stage); changePhase('ready'); }
  });
function prepare(stage) {
  state = newRun(stage);
  best = loadBest(undefined, stage);
  document.querySelector('header p').textContent = STAGES[stage].name + ' Relay';
}
function changePhase(phase) {
  updateTour(state.stage, phase, state.score >= STAGES[state.stage].goal);
  state.phase = phase;
  if (phase !== 'playing') synth.quiet();
  if (phase === 'over') best = recordBest(best, state.score, undefined, state.stage);
  clearControls(); previous = null; clock.setPaused(phase !== 'playing'); dirty = true;
  start.hidden = phase !== 'ready'; restart.hidden = phase === 'ready';
  pause.disabled = !['playing', 'paused'].includes(phase);
  pause.textContent = phase === 'paused' ? 'Resume' : 'Pause';
  document.documentElement.dataset.phase = phase;
  if (phase === 'playing') field.focus({preventScroll: true});
}
function begin(stage = state.stage) {
  synth.quiet(); prepare(stage); clock.reset(); changePhase('playing'); synth.cue('start');
}
function togglePause() {
  if (state.phase === 'playing') changePhase('paused');
  else if (state.phase === 'paused') changePhase('playing');
}
start.addEventListener('click', () => begin());
restart.addEventListener('click', () => begin());
pause.addEventListener('click', togglePause);
window.addEventListener('blur', () => { if (state.phase === 'playing') changePhase('paused'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state.phase === 'playing') changePhase('paused'); });
window.addEventListener('pagehide', () => { if (state.phase === 'playing') changePhase('paused'); });
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) togglePause(); return; }
  const action = bindings[e.code];
  if (!action || state.phase !== 'playing') return;
  if (e.code === 'Space' && e.target.closest?.('button,a')) return;
  e.preventDefault();
  if (!e.repeat) press(e.code, action);
});
window.addEventListener('keyup', e => sources.delete(e.code));
for (const button of controls) {
  const action = button.dataset.control;
  button.addEventListener('pointerdown', e => {
    if (e.button !== 0 || state.phase !== 'playing') return;
    e.preventDefault(); button.setPointerCapture(e.pointerId); press(e.pointerId, action);
  });
  button.addEventListener('pointerup', e => sources.delete(e.pointerId));
  const cancel = e => {
    if (!sources.delete(e.pointerId) || [...sources.values()].includes(action)) return;
    taps.delete(action);
    if (action === 'launch') { state.charging = false; state.charge = 0; }
  };
  button.addEventListener('pointercancel', cancel);
  button.addEventListener('lostpointercapture', cancel);
  button.addEventListener('click', e => { if (e.detail === 0 && state.phase === 'playing') taps.add(action); });
}

const meter = document.querySelector('#meter'), instrument = document.querySelector('#instrument-value');
const bestNode = document.querySelector('#best');
let best = loadBest();
function ui() {
  if (meter.value !== state.charge) meter.value = state.charge;
  const status = state.serving ? state.charge + '%' + (skillCharge(state.charge) ? ' · skill shot' : '') :
    state.saveTicks ? 'Save ' + Math.ceil(state.saveTicks / HZ) + 's' : 'Ball in play';
  if (instrument.textContent !== status) instrument.textContent = status;
  const bestText = String(best).padStart(6, '0');
  if (bestNode.textContent !== bestText) bestNode.textContent = bestText;
  const values = [String(state.score).padStart(6, '0'), Math.min(3, 4 - state.stock) + ' / 3', String(state.banks)];
  values.forEach((value, i) => { if (stats[i].textContent !== value) stats[i].textContent = value; });
  const info = PHRASES[state.phase] ?? (state.noticeTime ? state.notice : state.serving ? 'Hold launch, then release' : 'Light every beacon');
  if (message.textContent !== info) message.textContent = info;
}
const PHRASES = {ready: 'Table on standby', paused: 'Table paused', over: 'Flight complete · final score locked'};

function frame(now) {
  if (state.phase === 'playing') {
    clock.advance(previous === null ? 0 : Math.max(0, (now - previous) / 1000), () => {
      const input = {};
      for (const action of sources.values()) input[action] = true;
      for (const action of taps) input[action] = true;
      taps.clear();
      const goal = STAGES[state.stage].goal;
      const previousScore = state.score;
      step(state, input);
      if (previousScore < goal && state.score >= goal) {
        best = recordBest(best, state.score, undefined, state.stage);
        updateTour(state.stage, state.phase, true);
      }
      synth.tick(state);
      if (state.phase !== 'playing') changePhase(state.phase);
    });
    for (const button of controls) {
      const held = [...sources.values()].includes(button.dataset.control);
      if (button.classList.contains('active') !== held) button.classList.toggle('active', held);
    }
    dirty = true;
  }
  if (dirty) { draw(pen, state, reduced); ui(); dirty = false; }
  previous = now;
  requestAnimationFrame(frame);
}
window.orbitalPinball = Object.freeze({inspect: () => structuredClone(state)});
changePhase('ready');
registerOffline({canReload:()=>state.phase==='ready',onStatus: ({state, message}) => {
  const node = document.querySelector('#offline');
  node.textContent = message; node.dataset.state = state;
}});
document.documentElement.dataset.ready = 'true';
requestAnimationFrame(frame);
