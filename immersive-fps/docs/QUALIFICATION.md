# Chime Deep · IMMERSIVE_FPS-001

[Implementation review](https://github.com/QSOLKCB/Games2/pull/49) · [Player guide](../README.md) · [Sources and geometry checks](../PROVENANCE.md) · [Package and route receipts](evidence.json) · [Measurements](measurements.json)

The corrected implementation includes the playable cartridge and cabinet integration.
The evidence commit adds this directory. See the PR for the exact review head,
hosted checks and full cabinet browser result.

| Identity | Value |
| --- | --- |
| Accepted main after #48 | `e3ce4837b0663557ee8d52b8b7cccbf843accb0d` |
| Accepted tree | `569f333d201c0a07c872ac72db794b7733521ff7` |
| Branch | `codex/implement-immersive-fps` |
| Initial implementation | `171decb7f21c770ff085209aaaaa03c0145886a6` |
| Initial tree | `f638b3e531f339094ab0ccd92d1ac5d8d89fd5a1` |
| Corrected implementation | `522c992843488473bcfa7e7025eb5c887246773a` |
| Corrected tree | `473b7883b1f777083cdf381de0456bdfa6f61524` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `3b19abe2838b5991e4bc0880d2b7d49e81d9a3719d6776df9eeb0c8c6977edf4` |
| Manifest SHA-256 | `a4301069923ed31a8a138f3f4663adf8597d08993a13815d1cb373843bab2f72` |
| Package SHA-256 | `ae6a11f3515751d7338e6ba2efa453ce5c760ab0cd10061608000c2f40d4d9b8` |
| Cabinet identity | `81801473abaa80e8a36976abb54bd4a52bb9f875c7dc79a1218f7639ab2aee8f` |
| Cabinet manifest SHA-256 | `7316e8db69a5e7cfc47acc3b2e3417292853c002dfa670719c2e1c9d336cf229` |

## Campaign

Node 22.18.0 passed 853 root, 28 Strike Pixel and 19 Circuit Vice tests.
Bun 1.4.5 passed 43 overlapping Chime Deep and shared campaign tests. The
workflow policy, source, package and site verifiers passed.

The [pilot](../../tests/chime-plan.mjs) uses preplanned routes and ordinary
orders from new dives. It spends at least three ticks per pair of successive
orders. Idle ticks never advance the tide. Each browser run used an isolated
profile, Playwright 1.64.0 and packaged Chromium 156.0.8078.4. Installation
preceded network disconnection, cold navigation and a rehash of the installed
assets. A request outside worker scope failed. Each run advanced via the menus,
reloaded and verified all ten scores and unlocks.

| Run | Wins | Ticks | Beats | Chimes | Logs | Machines silenced | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Command replay | 10 | 3,178 | 1,066 | 27 | 10 | 37 | 66,297 |
| Keyboard | 10 | 3,808 | 1,066 | 27 | 10 | 37 | 66,297 |
| Emulated touch | 10 | 3,808 | 1,066 | 27 | 10 | 37 | 66,297 |
| Virtual standard controller | 10 | 4,838 | 1,066 | 27 | 10 | 37 | 66,297 |

The keyboard and touch tours each recorded 1,085 trusted presses including
menus. The virtual controller tour recorded zero keyboard, pointer or touch
presses. Final hull ranged from 12 to 100. The time source was controlled.
No human clear time or difficulty estimate was measured.

[Receiving Bell](chime-keyboard-brief.jpg) · [First dive](chime-keyboard-0-work.jpg) · [Condensers](chime-keyboard-2-work.jpg) · [The Dry Choir](chime-keyboard-5-work.jpg) · [The Listening Floor](chime-keyboard-9-work.jpg) · [Touch](chime-touch-8-work.jpg) · [Pad](chime-pad-4-work.jpg) · [Final lift](chime-keyboard-finish.jpg)

## Failure and recovery

- [Defeat](chime-defeat.jpg) after 36 exposed beats left progression empty.
  Restart restored the original hull, then the pilot completed the dive. The
  browser exercised held keys, mouse pulses, a long press, touch cancellation,
  guide, Web Audio, blur, page hiding, analog turns, a polled pad disappearing
  and reconnection with A, Y or Start held. Neutral input was required before
  resuming. Nineteen emulated [viewport sizes](chime-hall-390.jpg) covered the
  [map](chime-chart.jpg), controls, pause and results.
- An offline touch dive saved after 12 beats, [resumed after reload](chime-resumed.jpg)
  and won at beat 26. Tests rejected malformed or locked records, preserved a
  declined overwrite and handled quota failure. The optional bookmark stores
  versioned, bounded orders with a corruption checksum. Replay reconstructs
  the deck, enemies and inventory. Transient animations and the map overlay
  reset on load. The checksum offers no authentication.
- Six isolated recovery cases covered a missing worker, damaged and evicted
  cache entries, locked decks, malformed progress, denied storage and quota
  exhaustion. Twelve negative package probes rejected altered, extra, missing,
  unpinned or external members.
- Early geometry checks found a circular lock on the final deck and an
  unintended route around the seal on Double Entry. The lower corridor
  now connects both sides of the final deck and the second ledger requires
  the seal. The independent search checked 152,164 reachable states. It
  ignores damage and time, so the campaign tests separately exercised all
  hazards. An early Leasehold route lost its hull before reaching the lift.
  Collecting a patch and spending it during the crossing completed the route.
  A malformed bookmark missing its stage could select the default deck.
  The reader now checks the field before constructing the world.
- Packaged review found that a native Space release could activate a
  focused Restart button after disconnect while already paused. The
  regression failed on `492dd677` at beat 1. The corrected input handler
  records the original button and invalidates that press on cancellation.
  The browser stayed paused through disconnect, blur and page hiding.
  A fresh press restarted at beat 0. All five standalone browser modes,
  cache recovery, renderer checks, package mutations and cabinet upgrade
  were repeated on the corrected runtime. All seven files underlying
  the paired simulation trials retained their hashes.
- Synthetic fixtures isolate valve and dial changes, contact order, surge
  costs, the last lift beat and fatal damage. Campaign victories use no
  injected gear, extra turns or state edits.

## Stability and bounds

Simulation runs at 20 Hz, up to five ticks per frame and four queued orders.
The ten authored grids are at most 21 × 15 tiles with at most seven stationary
machines. Four finite rays find the nearest contacts. A dive ends by 230 spent
beats. The reader bounds a bookmark to 320 characters before parsing. A
single deck's procedural texture set is retained. The audio bank uses at most
10,342,656 bytes for its 20 stereo signals and longest active loop in the
test adapter. Actual browser memory includes other resources.

Both Node and Bun matched 1,000 replay pairs, 489,902 ticks per pass and
22,112 state checkpoints. Each runtime exercised 1,000 bookmark restorations,
8,000 malformed orders and 2,000 terminal no-ops. Each pass produced 500
wins, 53 hull losses and 447 tide losses.

| Observed SHA-256 | Value |
| --- | --- |
| Commands | `a4597118b43fd9c57460e6b347a32952751f54373afbfc92c2205871c35037e2` |
| State | `a82d17daa27718825d2aef299d7e1e5a35c53ce27f62e823f1c26a01259f26b3` |

| Diagnostic | Node | Bun |
| --- | ---: | ---: |
| Step p95, 142,025 calls on the final decks | 0.00085 ms | 0.00069 ms |
| Orders ending with an exposed machine p95, 2,581 calls | 0.00283 ms | 0.00147 ms |
| Restore p95, 1,000 calls | 0.09835 ms | 0.0584 ms |
| Sampled process RSS peak | 75.30 MiB | 89.53 MiB |
| Sampled heap peak | 17.81 MiB | 8.02 MiB |

Process samples include the harness and were taken every 512 ticks. The
[renderer check](../scripts/renderer.mjs) drew 3,178 frames in a detached
960 × 540 Canvas with effects and single-pixel readback. The median was
7.0 ms, p95 10.3 ms and maximum 18.2 ms. The ten initial draws averaged
35.12 ms while other browser suites were active. Final simulation states matched no-render controls and the ten
opening PNGs repeated in that browser session. This excludes the DOM and
display compositor. No hardware frame rate, universal pixel identity,
physical device, listening, accessibility or human balance result is inferred.
Small screens reduce map detail. Movement is on a flat grid with quarter
turns. Dedicated polish and owner release approval remain separate.

## Cabinet and reproduction

The verified cabinet contains 35 games, 350 stages and 772 indexed files.
The new package has 21 files and 141,699 bytes. Rehashing all 707 files from
the previous 34 games reproduced every retained package record. The upgrade
check installed the #48 cabinet and seeded three cleared stages per old game
in a disposable profile. It replaced the site, installed Chime Deep, stopped
the server and reopened 35 briefings offline with the expected progress and
isolated caches. Chime Deep collected a patch and silenced a mite on beat 3.

Use a separate build of the accepted #48 commit. Set `BASE_MANIFEST` to
its `site/site-manifest.json` with SHA-256
`51cf1ec2a0f6ea77b509fde7286955dd17e8c28c96e5e1faea2032d07bfd31a1`.
From the candidate root with the repository's browser tooling, run the following.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/chime-*.test.mjs tests/campaigns.test.mjs
node immersive-fps/scripts/stability.mjs
bun immersive-fps/scripts/stability.mjs
node immersive-fps/scripts/build.mjs
node immersive-fps/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node immersive-fps/scripts/flight.mjs "$mode" || exit 1
done
node immersive-fps/scripts/recovery.mjs
node immersive-fps/scripts/renderer.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node immersive-fps/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/chime-rebuilt.json
cmp /tmp/chime-rebuilt.json immersive-fps/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd immersive-fps/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
