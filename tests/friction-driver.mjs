// SPDX-License-Identifier: Apache-2.0
// Only visible state. No seed lookup, future CPU commands, health or clock edits.
import {KEY, attack, chassis, free, windowAt} from '../arena-fighter/src/world.js';

export function pilot(s) {
  const [a, b] = s.fighters;
  if (!free(a) || s.rest || s.stop) return 0;
  const foe = chassis(b), kit = chassis(a);
  const range = Math.abs(a.x-b.x);
  const reach = range - foe.radius;
  const rush = b.x>a.x ? KEY.right : KEY.left;
  const away = rush === KEY.right ? KEY.left : KEY.right;
  const danger = attack(b);
  if (danger && !b.spent && windowAt(b) !== 'recovery') {
    const remaining = danger.spec.windup - b.age;
    if (reach <= kit.grab.spec.reach && remaining > 7 && (danger.armor || danger.parry)) return KEY.grab;
    if (reach <= kit.light.spec.reach && remaining >= kit.light.spec.windup && !danger.parry && !danger.armor) return KEY.light;
    if (range <= danger.spec.reach + kit.radius + 6 * (danger.drive || 0)) {
      if (!a.charge && kit.special.slip && remaining < kit.special.slip) return KEY.special;
      if (danger.throw || a.heat >= 55 || danger.heat >= 90) {
        if (!a.slip && remaining < 9) return KEY.dodge | (kit.speed > 22 ? away : rush);
        return away;
      }
      if (remaining <= 3 || a.action === 'guard') return KEY.guard;
      return reach > kit.light.spec.reach ? rush : 0;
    }
  }
  if (b.action === 'guard' || b.action === 'block') return reach <= kit.grab.spec.reach ? KEY.grab : rush;
  if (reach <= kit.heavy.spec.reach && b.length-b.age >= kit.heavy.spec.windup-3) return KEY.heavy;
  if (kit.speed >= 24 && reach <= kit.heavy.spec.reach && b.action === 'walk') return KEY.heavy;
  if (!a.charge && reach <= kit.special.spec.reach + 5*(kit.special.drive || 0)) return KEY.special;
  if (reach <= kit.light.spec.reach) return KEY.light;
  return rush;
}

export function replayInputs(s, step, cadence=4) {
  const tape = [];
  let keys = 0;
  while (s.phase === 'playing' && s.tick < 14000) {
    if (s.tick % cadence === 0) keys = pilot(s);
    tape.push(keys);
    step(s, keys);
  }
  return tape;
}
