// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createControls} from '../star-rail/src/input.js';

test('a paused sortie requires neutral gamepad input after disconnect and reconnect', () => {
  const saved = Object.fromEntries(['window', 'document', 'navigator'].map(key =>
    [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const pad = {index:0, id:'Fixture', mapping:'standard', connected:true, axes:[0,0,0,0],
    buttons:Array.from({length:17}, () => ({pressed:false, value:0}))};
  const s = {phase:'playing', aim:{x:480,y:270}};
  const calls = {launch:0, pause:0, restart:0};
  let controls;
  const pause = () => {
    calls.pause++;
    s.phase = s.phase==='playing' ? 'paused' : 'playing';
    controls.cancel();
  };
  const launch = () => {
    calls.launch++;
    if (s.phase==='paused') pause();
  };
  const press = (buttons = [], axes = [0,0,0,0]) => {
    pad.axes = axes;
    pad.buttons.forEach((button, i) => {
      button.pressed = buttons.includes(i);
      button.value = Number(button.pressed);
    });
    controls.poll();
  };

  try {
    for (const [key, value] of Object.entries({
      window:new EventTarget(),
      document:{hasFocus:() => true, hidden:false},
      navigator:{getGamepads:() => [pad]},
    })) Object.defineProperty(globalThis, key, {configurable:true, value});
    controls = createControls({
      field:new EventTarget(), barrier:new EventTarget(), guide:{open:false},
      state:() => s, launch, pause,
      restart:() => { calls.restart++; s.phase='playing'; controls.cancel(); },
    });
    controls.cancel();
    press();
    press([9]); // Start pauses the sortie.
    press();   // Release long enough for the neutral latch to clear.
    assert.equal(s.phase, 'paused');
    const parked = {...calls};

    // Each command must remain locked after a disconnect while paused.
    for (const button of [0,9,3]) { // A (resume), Start (resume), Y (restart)
      pad.connected = false;
      controls.poll();
      pad.connected = true;
      press([button], [.8,-.7,0,0]);
      assert.equal(s.phase, 'paused', 'reconnect with button '+button);
      assert.deepEqual(calls, parked);
      assert.deepEqual(controls.sample(), {x:480,y:270,fire:false,guard:false});
      press([button]); // Held for more than one poll.
      assert.deepEqual(calls, parked);
      press([], [.8,0,0,0]); // Releasing buttons alone is not neutral.
      press([0], [.8,0,0,0]);
      assert.deepEqual(calls, parked);
      press(); // Full neutral sample, without a launch.
      assert.deepEqual(calls, parked);
    }
    press([0]); // Only a fresh press after neutral may resume.
    assert.equal(s.phase, 'playing');
    assert.deepEqual(calls, {launch:1,pause:2,restart:0});
    assert.deepEqual(controls.sample(), {x:480,y:270,fire:false,guard:false});
    press();
    press([0,1], [.8,-.7,0,0]); // Normal flight input recovers.
    assert.deepEqual(controls.sample(), {x:492,y:260,fire:true,guard:true});
  } finally {
    for (const [key, desc] of Object.entries(saved)) {
      if (desc) Object.defineProperty(globalThis,key,desc);
      else delete globalThis[key];
    }
  }
});
