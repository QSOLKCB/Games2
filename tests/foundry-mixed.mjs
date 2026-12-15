// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import {controlled} from './foundry-devices.mjs';

async function open(page, direct) {
  await page.goto(direct);
  await page.locator('html[data-ready="true"] #offline[data-state="ready"]').waitFor();
}

const point = (page, cell) => page.locator('#board').evaluate((board, i) => {
  board.scrollIntoView({block:'center', behavior:'instant'});
  const r = board.getBoundingClientRect();
  return [r.x+(80+100*(i%9))*r.width/960, r.y+(80+100*Math.floor(i/9))*r.height/760];
}, cell);

async function desktop({page, direct}) {
  await open(page, direct);
  const hover = async (cell, label) => {
    await page.mouse.move(...await point(page, cell));
    assert.equal(await page.textContent('#position'), label);
  };

  // Enter should spend the turn at the visible preview, even when the
  // last arrow-key position was somewhere else on the board.
  await page.click('#start');
  await hover(31, 'E4 · Seal');
  await page.keyboard.press('Enter');
  assert.equal(await page.getAttribute('html', 'data-tick'), '1');
  assert.equal(await page.getAttribute('html', 'data-score'), '1', 'Hare missed the previewed seal');

  await page.click('#back');
  await page.click('#workshop');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.textContent('#position'), 'F4 · Paper');
  await hover(28, 'B4 · Hare');
  await hover(24, 'G3 · Moth');
  await hover(46, 'B6 · Squid');
  await hover(2, 'C1 · Paper');
  await page.keyboard.press('Enter');
  await page.click('#exchange summary');
  await page.click('#share');
  const {rows} = JSON.parse(await page.inputValue('#code'));
  assert.equal(rows[0][2], 'o', 'paint the previewed C1');
  assert.equal(rows[3][5], '.', 'leave the previous cursor position F4 alone');

  // A legal, unbroken plate name must leave both counters readable.
  await page.fill('#name', 'W'.repeat(32));
  await page.click('#test');
  assert.equal(await page.getAttribute('html', 'data-phase'), 'playing');
  for (const width of [390, 851, 900]) {
    await page.setViewportSize({width, height:720});
    const clipped = await page.evaluate(() => {
      const atlas = document.querySelector('#atlas').getBoundingClientRect();
      return ['round', 'score'].filter(id => {
        const r = document.getElementById(id).getBoundingClientRect();
        return !r.width || !r.height || r.left < atlas.left || r.right > atlas.right;
      });
    });
    assert.deepEqual(clipped, [], 'visible round and score at '+width+'px');
  }
}

async function mobile({page, direct}) {
  await open(page, direct);
  await page.tap('#workshop');
  assert.equal(await page.textContent('#position'), 'E4 · Seal');
  // Tapping another existing seal is a no-op edit, but must visibly move
  // the cursor to the origin of the next keyboard step.
  await page.touchscreen.tap(...await point(page, 13));
  assert.equal(await page.textContent('#position'), 'E2 · Seal');
  assert.ok(await page.isDisabled('#undo'));
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.textContent('#position'), 'F2 · Paper');
}

export async function foundryMixed(options) {
  await controlled(options, desktop);
  await controlled(options, mobile, {hasTouch:true, isMobile:true, viewport:{width:390, height:844}});
  console.log('Scenario Foundry mixed-input previews, editor labels, touch cursor and long-name counters passed');
}
