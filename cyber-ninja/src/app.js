// SPDX-License-Identifier: Apache-2.0
import {FixedClock} from '../vendor/vanillajs/modules/time/index.js';
import {createTour} from './tour.js';
import {STAGES, HZ, DASH_RECHARGE, newRun, step} from './world.js';
import {FoundryAudio} from './synth.js';
import {draw} from './view.js';
import {registerOffline} from './offline.js';

const field = document.querySelector('#field'), pen = field.getContext('2d');
const start = document.querySelector('#start'), pause = document.querySelector('#pause');
const restart = document.querySelector('#restart'), sound = document.querySelector('#sound');
const message = document.querySelector('#message');
const stats = [0, 1, 2].map(i => document.querySelector('#stat' + i));
const controls = [...document.querySelectorAll('[data-control]')];
const bindings = {KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyJ: 'attack', KeyK: 'guard', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash'};
const clock = new FixedClock({step: 1 / HZ, maxFrame: .1, maxSteps: HZ / 10});
const sources = new Map(), taps = new Set();
let state = newRun(), previous = null, dirty = true;
const synth = new FoundryAudio();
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
  state.guardAge = 0; state.dashHeld = false;
}
function press(id, action) {
  if (state.phase !== 'playing' || sources.has(id)) return;
  sources.set(id, action); taps.add(action);
}
const updateTour = createTour('cyber-ninja', STAGES, level =>
  level.lines.length+' lines · '+level.lines.reduce((n,line)=>n+line.posts.length,0)+' foes', (stage, play) => {
    if (play) begin(stage);
    else { prepare(stage); changePhase('ready'); }
  });
function prepare(stage) {
  state = newRun(stage);
}
function changePhase(phase) {
  updateTour(state.stage, phase, phase === 'won');
  state.phase = phase;
  if (phase !== 'playing') synth.quiet();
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
  };
  button.addEventListener('pointercancel', cancel);
  button.addEventListener('lostpointercapture', cancel);
  button.addEventListener('click', e => { if (e.detail === 0 && state.phase === 'playing') taps.add(action); });
}

const meter = document.querySelector('#meter'), instrument = document.querySelector('#instrument-value');
function ui() {
  const energy = DASH_RECHARGE - state.cooldown;
  const status = state.riposte ? 'Riposte ready' : energy === DASH_RECHARGE ? 'Ready' : 'Charging';
  if (meter.value !== energy) meter.value = energy;
  if (instrument.textContent !== status) instrument.textContent = status;
  const values = [state.hp + ' / 8', (state.sector + 1) + ' / ' + STAGES[state.stage].lines.length, String(state.score).padStart(6, '0')];
  values.forEach((value, i) => { if (stats[i].textContent !== value) stats[i].textContent = value; });
  const info = PHRASES[state.phase] ?? (state.noticeTime ? state.notice : state.foes.some(foe => foe.hp) ? 'Clear the wardens' : 'Move right to the lift');
  if (message.textContent !== info) message.textContent = info;
}
const PHRASES = {ready: 'At the intake gate', paused: 'Run paused', won: 'Foundry cleared · lift secured', lost: 'Chassis offline · restart the run'};

function frame(now) {
  if (state.phase === 'playing') {
    clock.advance(previous === null ? 0 : Math.max(0, (now - previous) / 1000), () => {
      const input = {};
      for (const action of sources.values()) input[action] = true;
      for (const action of taps) input[action] = true;
      taps.clear();
      step(state, input);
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
window.bladeCircuit = Object.freeze({inspect: () => structuredClone(state)});
changePhase('ready');
registerOffline({canReload:()=>state.phase==='ready',onStatus: ({state, message}) => {
  const node = document.querySelector('#offline');
  node.textContent = message; node.dataset.state = state;
}});
document.documentElement.dataset.ready = 'true';
requestAnimationFrame(frame);
