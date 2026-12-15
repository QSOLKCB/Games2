// SPDX-License-Identifier: Apache-2.0
// Geometry uses logical screen pixels. A relay charges for two seconds.
// The final tournament legs combine objectives in the same arena.
function sector(name, seconds, kills, shards, gates, ace, fleet, count, rocks, tip) {
  return {name, seconds, kills, shards, ace, fleet, count, tip,
    relays: gates.map(([x,y]) => ({x,y,r:56})),
    rocks: rocks.map(([x,y,w,h]) => ({x,y,w,h}))};
}

export const ARENAS = [
  sector('Blue Meridian', 90, 8, 2, [], false, ['dart','sentry','dart'], 3,
    [[342,94,114,46],[488,392,122,48]],
    'Hold fire to track rivals. Fly close to collect the gold shards they drop.'),
  sector('Solar Sluice', 100, 0, 0, [[470,270],[805,148],[148,406]], false, ['sentry','dart'], 3,
    [[320,160,60,186],[594,220,60,186]],
    'Fly into the gold rings in order. Brake to hold each for two seconds.'),
  sector('Honeycomb', 100, 0, 6, [], false, ['dart','dart','brute'], 3,
    [[230,120,86,56],[230,364,86,56],[640,120,86,56],[640,364,86,56],[440,228,80,84]],
    'Collect gold shards from wrecks before they fade. Green cells repair your ship.'),
  sector('Redshift', 105, 13, 4, [], false, ['brute','sentry','dart','dart'], 4,
    [[165,100,234,50],[570,390,234,50],[435,205,90,130]],
    'Brutes fire in fans. Reflect as a volley arrives to return it.'),
  sector('Ion Crown', 110, 0, 0, [[148,132],[795,135],[480,410]], true, ['dart','sentry','brute'], 3,
    [[320,198,106,56],[550,198,106,56],[448,314,64,42]],
    'Lock all three relays to draw out the first ace. Its fan widens at half hull.'),
  sector('Razorwake', 120, 0, 9, [], false, ['dart','dart','sentry','brute'], 4,
    [[304,80,50,210],[604,254,50,206],[437,360,82,54],[437,126,82,54]],
    'Coast between the fins and let loose shards drift into your tractor field.'),
  sector('Ghost Port', 125, 12, 0, [[450,110],[138,390],[820,390],[470,290]], false, ['sentry','sentry','dart','brute'], 4,
    [[228,162,160,46],[578,162,160,46],[228,332,160,46],[578,332,160,46]],
    'Capture the port while fighting the blockade. Kills count from launch.'),
  sector('Cold Forge', 130, 17, 0, [], true, ['brute','dart','brute','sentry'], 4,
    [[164,112,90,70],[164,358,90,70],[690,112,90,70],[690,358,90,70],[440,142,74,256]],
    'Slide past the spine for cover. Your pulses can bank off one surface.'),
  sector('Perihelion', 135, 0, 10, [[822,270],[475,430],[138,270],[475,110]], false, ['sentry','dart','brute','dart'], 5,
    [[340,180,86,52],[536,308,86,52],[536,180,86,52],[340,308,86,52]],
    'Run the diamond and gather shards. Each locked ring restores shield charge.'),
  sector('Last Light', 160, 16, 8, [[152,390],[820,138],[482,270]], true, ['brute','dart','sentry','dart','brute'], 5,
    [[242,124,138,56],[580,362,138,56],[280,338,62,98],[620,104,62,98]],
    'Break the patrol, secure the cores and lock three relays. Then face the champion.'),
];

export function goals(a) {
  return [
    a.kills && a.kills + ' rivals',
    a.shards && a.shards + ' shards',
    a.relays.length && a.relays.length + ' relays',
    a.ace && 'Ace duel',
  ].filter(Boolean).join(' · ');
}

// Both ships can be destroyed in the same step. The result still needs a HUD.
export function aceStatus(s) {
  if (!s.duel) return 'Locked';
  if (s.phase==='won') return 'Clear';
  return (s.enemies[0]?.hp ?? 0)+' HP';
}
