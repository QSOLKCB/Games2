# Prism Debt · CYBER_FPS-001

[Implementation review](https://github.com/QSOLKCB/Games2/pull/50) · [Player guide](../README.md) · [Source and geometry audit](../PROVENANCE.md) · [Package and replay hashes](evidence.json) · [Measurements](measurements.json)

The implementation commit contains the playable cartridge, its tests and
cabinet integration. The following evidence commit adds this directory.
The pull request records the review head, full cabinet browser outcome,
review and hosted verification.

| Identity | Value |
| --- | --- |
| Accepted main after #49 | `6e8cd4b6fa520818d9577b49d82e1f931d5eb846` |
| Accepted tree | `29dea2384e28ddf0f6fa623adb8572aa990c5b16` |
| Branch | `codex/implement-cyber-fps` |
| Implementation | `f1b6737303002aedfb3d8ed832c72c8dfb8cca84` |
| Implementation tree | `82ec4b40a2e1c3426b835ad87fcdcd7999ef01fe` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `7646b93cc590592be7f33bca7fea5c0659f9dc4e3f13407c3b5b81c8eee4fed6` |
| Manifest SHA-256 | `817c4012bb2db224c291b55ae8b2adc397439e95c2f7b028d0dc06063147cb4e` |
| Package SHA-256 | `2cc4ea004e30c9b073b1fe96d1ae51f3f3c3de71e240e038d89dbb48ac07f438` |
| Cabinet identity | `f2b3887fe99bbf7eaaf568f94fb6a824d6e23197e4ffeb7e54ce7b93e8602f08` |
| Cabinet manifest SHA-256 | `612487ff58b8970f85b4b45fe5ddffc23d8bec0d14205e5ba0e237688fa2220a` |

## Rooftop trials

Node 22.18.0 passed 884 root tests, 28 Strike Pixel tests and 19 Circuit
Vice tests. Bun 1.4.5 passed 48 overlapping Prism Debt and campaign tests.
Workflow policy, source, package and site verification passed.

Playwright 1.64.0 drove Chromium 156.0.8078.4. Each tour installed the
standalone package in a fresh profile, disconnected the network, navigated
from a blank page and rehashed the worker's installed assets. An unscoped
request failed. The [route plan](../../tests/prism-plan.mjs) specifies
direction and action holds in 250 ms blocks. The browser used those inputs
and the normal menus under a controlled clock. No gameplay state was inserted.
After the final lift, each tour reloaded and verified all scores and unlocks.

| Run | Wins | Ticks | Prisms | Drones dispersed | Shifts | Echoes | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Serialized simulation | 10 | 6,045 | 42 | 37 | 37 | 3 | 91,320 |
| Keyboard | 10 | 6,045 | 42 | 37 | 37 | 3 | 91,320 |
| Emulated touch | 10 | 6,045 | 42 | 37 | 37 | 3 | 91,320 |
| Virtual standard controller | 10 | 6,045 | 42 | 37 | 37 | 3 | 91,320 |

The keyboard tour recorded 191 trusted key presses. Touch recorded 343
trusted contacts. The pad tour recorded zero keyboard, mouse or touch
presses. Final HP ranged from 43 to 100. Each district matched individually.

[Briefing](prism-keyboard-brief.jpg) · [Morning Lease](prism-keyboard-0-work.jpg) · [Reversal](prism-keyboard-2-work.jpg) · [The Dividend](prism-keyboard-5-work.jpg) · [Common Light](prism-keyboard-9-work.jpg) · [Touch](prism-touch-8-work.jpg) · [Controller](prism-pad-4-work.jpg) · [Final lift](prism-keyboard-finish.jpg)

## Recovery and corrections

- In the first packaged touch tour on version `329e4149`, changing to gold
  reflowed the status panel at tick 45. A second finger missed Fire at its
  old position. The courier finished with 91 HP and one drone dispersed
  instead of 100 HP and two. Fixed meter rows and reserved message space
  held the buttons in place. The same tour passed with unchanged coordinates.
  [Viewport checks](../../tests/prism-devices.mjs) tested stable controls
  through label changes, play, guide, pause, restart and results at 19 sizes.
  See [portrait](prism-roof-390.jpg), [landscape map](prism-map.jpg)
  and [desktop map](prism-chart.jpg).
- [Defeat](prism-defeat.jpg) after 363 idle ticks left progression empty.
  Restart restored HP and a new timer. The courier then won Morning Lease
  and reloaded at the next briefing. Tests exercised Web Audio, mouse drag,
  three simultaneous touch contacts, cancellation, stuck keys, blur, page
  hiding, an analog stick, silent removal and held A, Y or Start across
  reconnect. A focused Restart button ignored a stale Space release after
  cancellation and accepted a new press.
- Six recovery scenarios covered missing worker, damaged and evicted cache
  entries, locked districts, malformed progress, blocked storage and quota
  failure. Offline misses failed closed and online reload restored the files.
  Thirteen negative package checks rejected changes to the file set, modules,
  pin, worker and manifest under both Node and Bun.
- The independent geometry search covered 183 reachable pickup subsets and
  506,167 reachable position and channel pairs with tolls open. Both directions
  of all 34 curtains and 28 tolls were checked. This finite grid omits damage
  and time. The tours tested live hazards. Early routes through The Dividend
  and Pension Sky failed. The successful routes use ordinary controls.
- Focused fixtures isolate impact ordering, an echo's position, the 60-tick
  slow window, a newly closed curtain, fortuitous last-tick exits, fatal
  damage, scoring and the spark cap. Fixtures do not contribute campaign wins.

## Stability and costs

The fixed clock admits at most five 20 Hz ticks per frame. A district lasts
at most 2,900 ticks and spans at most 50 × 55 m. Maxima are 16 partitions,
six prisms, four repairs, ten drones, 64 sparks and one active echo. The
player and machines move on a level plane. The renderer projects geometry
at 960 × 540. Pitch and vertical travel are outside this campaign.

The first Node and Bun comparison found small differences in drone angles
and spark velocity. The simulation now rounds these stored values to eight
decimal places. Visibility rays use the pinned segment API. Swept boxes
require positive extent. Replaying the same inputs after the segment change
preserved the digests. Both runtimes matched 1,000 replay pairs, each pass
covering 333,614 ticks and 8,190 checkpoints. Each had 100 victories,
50 damage losses, 50 expiries and 800 shorter runs still active. The gate
also rejected 10,000 malformed samples per runtime.

| Observed SHA-256 | Value |
| --- | --- |
| Commands | `0ead5c2a546415bcb4bc6787b72439a29eb583e1da1dc8336f078366aaeb0a27` |
| State | `88307cc073afb499d91c34fe4ca29dd05a3992108c3775a2b702a60424b175bc` |

| Diagnostic | Node | Bun |
| --- | ---: | ---: |
| Step p95, 75,914 calls in the last two districts | 0.01654 ms | 0.01601 ms |
| Step p95, 28,435 calls in Common Light | 0.01973 ms | 0.01869 ms |
| Maximum process RSS | 107,024 KiB | 88,472 KiB |

In headless Chromium, 6,045 full-effect Canvas draws with one pixel readback
each averaged 5.129 ms. Median was 5.2 ms, p95 7.3 ms, p99 8.6 ms and maximum
12.3 ms. Ten separate initial calls took up to 47.5 ms. All ten rendered
routes matched their simulation-only twins and reproduced the opening PNG
within the same session. This diagnostic excludes DOM and display composition.
It cannot establish physical frame rates, memory on other devices or universal
cross-browser equality. No physical controller, real touchscreen, human
difficulty or accessibility assessment was performed. Small screens reduce
map detail. Dedicated polish and owner release approval remain separate.

## Cabinet and reproduction

The cabinet contains 36 games, 360 stages and 795 indexed files.
Prism Debt adds 22 package files totalling 163,204 bytes. All 728 files
belonging to the 35 previously accepted cartridges and every package
record matched. The upgrade check installed each old cartridge and seeded
three cleared stages per game in a disposable profile. It replaced the site,
installed Prism Debt, stopped the server and reopened all 36 briefings offline
with the expected progress, worker scopes and isolated caches. A new rooftop
run moved forward and shifted to gold.

Use a separate build of the accepted #49 commit. Set `BASE_MANIFEST` to
its `site/site-manifest.json` with SHA-256
`7316e8db69a5e7cfc47acc3b2e3417292853c002dfa670719c2e1c9d336cf229`.
From the candidate root with the repository's browser tooling, run the following.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/prism-*.test.mjs tests/campaigns.test.mjs
node cyber-fps/scripts/stability.mjs
bun cyber-fps/scripts/stability.mjs
node cyber-fps/scripts/build.mjs
node cyber-fps/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node cyber-fps/scripts/flight.mjs "$mode" || exit 1
done
node cyber-fps/scripts/recovery.mjs
node cyber-fps/scripts/renderer.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node cyber-fps/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/prism-rebuilt.json
cmp /tmp/prism-rebuilt.json cyber-fps/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd cyber-fps/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
