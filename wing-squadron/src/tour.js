// SPDX-License-Identifier: Apache-2.0
// Each standalone package owns its own copy. The cabinet tests check parity.
export function createTour(slug, stages, describe, choose) {
  const key = 'games2.' + slug + '.cleared.v1';
  const picker = document.querySelector('#stage-choice');
  const advance = document.querySelector('#advance');
  const progress = document.querySelector('#progress');
  const objective = document.querySelector('#objective');
  let temporary = false;
  function read() {
    try {
      const raw = localStorage.getItem(key);
      if (/^[1-9][0-9]?$/.test(raw) && Number(raw) <= stages.length) return Number(raw);
    } catch { temporary = true; }
    return 0;
  }
  let cleared = read();
  // Cabinet campaign links open the next unlocked stage at its briefing.
  // The ordinary Play link and direct URLs keep the original entry point.
  if(location.hash==='#campaign' && cleared>0 && cleared<stages.length){
    queueMicrotask(()=>choose(cleared,false));
  }
  stages.forEach(({name}, i) => picker.add(new Option((i + 1) + ' · ' + name, String(i))));
  picker.addEventListener('change', () => {
    if (!picker.disabled && picker.selectedIndex >= 0 && picker.selectedIndex <= cleared) {
      choose(picker.selectedIndex, false);
    }
  });
  advance.addEventListener('click', () => {
    if (!advance.hidden) choose(Number(advance.value), true);
  });

  return function update(index, phase, won) {
    cleared = Math.max(cleared, read());
    if (won && index === cleared) {
      cleared++;
      try { localStorage.setItem(key, String(cleared)); } catch { temporary = true; }
    }
    picker.selectedIndex = index;
    picker.disabled = phase === 'playing' || phase === 'paused';
    for (const option of picker.options) option.disabled = option.index > cleared;
    const complete = cleared === stages.length;
    progress.textContent = (complete ? '· Complete' : '· ' + cleared + '/' + stages.length + ' cleared') +
      (temporary ? ' · session only' : '');
    objective.textContent = describe(stages[index]) + (won ? ' · Cleared' : '');
    const next = won ? index + 1 : cleared;
    advance.hidden = (picker.disabled && !won) || next <= index || next >= stages.length;
    if (!advance.hidden) {
      advance.value = String(next);
      advance.textContent = (won ? 'Next' : 'Continue') + ' · ' + stages[next].name;
    }
  };
}
