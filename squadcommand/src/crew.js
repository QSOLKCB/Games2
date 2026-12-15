// SPDX-License-Identifier: Apache-2.0
import {combatRecord, combatArray, combatInteger} from '../vendor/vanillajs/modules/combat2d/index.js';
import {HZ, MISSIONS} from './charts.js';

export const CREW = [
  {name: 'Pip', role: 'Scout', boost: 'Rush', color: '#ffb641', hull: 76, speed: 6, reach: 305, power: 8, period: 17},
  {name: 'Sol', role: 'Guard', boost: 'Dome', color: '#60cdff', hull: 128, speed: 4, reach: 265, power: 14, period: 24},
  {name: 'Kite', role: 'Tracer', boost: 'Echo', color: '#ec98ff', hull: 82, speed: 5, reach: 432, power: 18, period: 30},
  {name: 'Mint', role: 'Medic', boost: 'Bloom', color: '#64ebb0', hull: 92, speed: 5, reach: 292, power: 7, period: 20},
];
export const BOOST = 7 * HZ, RECHARGE = 22 * HZ;
export const SAVE_KEY = 'games2.squadcommand.crew.v1';
export const COST = [2, 3, 4];
const spent = [0, 2, 5, 9];

export function newLog() {
  return {version: 1, parts: [0, 0, 0, 0], sorties: MISSIONS.map(() => null)};
}

// Only best results are stored. Replaying for a missing survivor or crate
// can improve a record, but no number of retries can farm extra parts.
export function balance(log) {
  let bank = 0;
  for (const sortie of log.sorties) if (sortie)
    bank += 2 + Number(sortie.intact) + Number(sortie.cargo);
  for (const level of log.parts) bank -= spent[level];
  return bank;
}

export function attributes(log, id) {
  const returns = log.sorties.filter(x => x && (x.crew & (1 << id))).length;
  const rank = Math.floor(returns / 3), level = log.parts[id], def = CREW[id];
  return {...def, rank, returns, level, max: def.hull + 5 * rank + 8 * level, power: def.power + level + rank};
}

export function checkLog(log) {
  combatRecord(log, ['version', 'parts', 'sorties']);
  if (log.version !== 1) throw RangeError('crew save version');
  if (combatArray(log.parts, 4).length !== 4 ||
      combatArray(log.sorties, MISSIONS.length).length !== MISSIONS.length) throw RangeError('log length');
  for (const level of log.parts) combatInteger(level, 'upgrade', 0, COST.length);
  log.sorties.forEach((s, i) => {
    if (s === null) return;
    combatRecord(s, ['crew', 'intact', 'cargo', 'best']);
    combatInteger(s.crew, 'survivors', 1, 15);
    combatInteger(s.best, 'return time', 1, HZ * MISSIONS[i].seconds);
    if (typeof s.intact !== 'boolean' || typeof s.cargo !== 'boolean' || (s.intact && s.crew !== 15))
      throw RangeError('sortie awards');
  });
  if (balance(log) < 0) throw RangeError('insufficient parts');
  return log;
}

export function recordReturn(log, stage, survivors, cargo, ticks) {
  combatInteger(stage, 'mission', 0, MISSIONS.length - 1);
  combatInteger(survivors, 'survivors', 1, 15);
  combatInteger(ticks, 'time', 1, HZ * MISSIONS[stage].seconds);
  if (typeof cargo !== 'boolean') throw TypeError('salvage flag');
  const next = structuredClone(checkLog(log)), previous = next.sorties[stage];
  next.sorties[stage] = {
    crew: (previous?.crew ?? 0) | survivors,
    intact: survivors === 15 || !!previous?.intact,
    cargo: cargo || !!previous?.cargo,
    best: Math.min(previous?.best ?? ticks, ticks),
  };
  return next;
}

export function refit(log, id) {
  combatInteger(id, 'crew id', 0, 3);
  const next = structuredClone(checkLog(log));
  const price = COST[next.parts[id]];
  if (!price || balance(next) < price) return null;
  next.parts[id]++;
  return next;
}

// Read fresh before a purchase or return. A stale tab must not silently undo
// a newer crew. A blocked or unsupported store leaves play available in memory.
export function openLog(storage) {
  let log = newLog(), status = 'saved';
  function refresh() {
    if (status !== 'saved') return;
    let raw;
    try { raw = storage.getItem(SAVE_KEY); }
    catch { status = 'session'; return; }
    if (raw === null) return;
    try {
      if (typeof raw !== 'string' || raw.length > 2048) throw RangeError('save size');
      log = checkLog(JSON.parse(raw));
    } catch { status = 'invalid'; }
  }
  refresh();
  return {
    get status() { return status; },
    read() { return structuredClone(log); },
    change(update) {
      refresh();
      const next = update(structuredClone(log));
      if (!next) return false;
      log = structuredClone(checkLog(next));
      if (status === 'saved') {
        try { storage.setItem(SAVE_KEY, JSON.stringify(log)); }
        catch { status = 'session'; }
      }
      return true;
    },
  };
}
