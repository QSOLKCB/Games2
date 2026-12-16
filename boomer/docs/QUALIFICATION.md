# Rift Blast · BOOMER-001

[Implementation review](https://github.com/QSOLKCB/Games2/pull/53) · [Player guide](../README.md) · [Fortress and source audit](../PROVENANCE.md) · [Package and replay digests](evidence.json) · [Measurements](measurements.json)

The implementation includes the ten keeps, package, tests and cabinet
integration. A separate evidence commit adds this directory. See the PR
for the exact review head, complete cabinet browser run and hosted results.

| Identity | Value |
| --- | --- |
| Accepted main after #52 | `70569d64eb71f4ff89935ef3037aa6275190cea8` |
| Accepted tree | `5737a74b170907c1b4ccfe1f7d7ce3190ea7a9fb` |
| Branch | `codex/implement-boomer` |
| Implementation | `d626cd7ff69b2f9324f5bc40bb1d186215adc893` |
| Implementation tree | `22f8e056b8ee47dee2e1b3226da79c6cc69a668f` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `46280f655760b5d1c8d7987395048c84cf351a687549d9b580587b04ecdd89e9` |
| Manifest SHA-256 | `2cb026959f4e2de01fcef5d2c78d5bb45a834764e18fbf563e77c4840649f179` |
| Package SHA-256 | `dd6173ea5092aec55b998cc0f82b7c442a264230b842a115caf52b956966ca33` |
| Cabinet identity | `5961c4ff47d0286de103424ee8f22f6684ac73f83517f8d54e6b25dc5b7ef0df` |
| Cabinet manifest SHA-256 | `9c1f3f63a650620e368e5397d63c57ffc1647d6e08904d51dd16794b07ec4f46` |

## The Ash Crown

![The eclipse over Coal Gate](rift-keyboard-brief.jpg)

Node 22.18.0 passed 983 root tests, 28 Strike Pixel tests and 19 Circuit Vice
tests. Bun 1.4.5 passed 53 overlapping game and campaign tests.
The [ordinary control plan](../../tests/rift-plan.mjs) builds a racing line
before play. The full tour uses 716 holds including two vault detours per
keep. It moves, turns, dashes, swaps and casts against the live simulation.
No teleports, inventory grants or clock extensions are used.

- The full routes recovered 60 keys and 20 relics in 327.25 seconds of
  simulation. All ten also succeeded with five ticks of hesitation before
  every hold.
- The direct routes won all ten in 5,565 ticks. All 20 vaults stayed sealed.
  They scored 136,105 points with 140 spirits defeated and 88 dashes.
- Keep limits range from 90 to 240 seconds. These are repeatable routes
  through known layouts. Human exploration time and difficulty remain open.

## Packaged play

Chromium 156.0.8078.4 with Playwright 1.64.0 installed the standalone game,
disabled networking, reloaded and rechecked offline file hashes. Each
input mode cleared all ten keeps, verified the debrief and reloaded all
ten bests. The keyboard tour counted 756 trusted keydowns. The emulated
touch tour counted 921 contacts including fresh contacts as the held
combination changed. The standard gamepad was scripted. The browser clock
was controlled for repeatable 250 ms holds.

| Keep | Ticks | Keys | Defeated | Relics | Dashes | Points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Coal Gate | 335 | 2 | 4 | 2 | 6 | 6,545 |
| Eye Harbour | 389 | 3 | 7 | 2 | 7 | 8,751 |
| Spine Mill | 460 | 4 | 10 | 2 | 8 | 11,040 |
| The Ember Fork | 515 | 5 | 12 | 2 | 9 | 12,825 |
| King of Cinders | 638 | 5 | 11 | 2 | 9 | 13,742 |
| Salt Catacomb | 570 | 6 | 16 | 2 | 10 | 16,450 |
| Witch Orbit | 763 | 7 | 16 | 2 | 11 | 17,807 |
| Saints of Glass | 869 | 8 | 19 | 2 | 12 | 20,171 |
| Nine Pyres | 938 | 9 | 21 | 2 | 13 | 22,342 |
| The Ash Crown | 1068 | 11 | 26 | 2 | 15 | 25,512 |
| **Each tour** | **6,545** | **60** | **142** | **20** | **100** | **155,185** |

Standing idle in Coal Gate ended the run at tick 662. Retry won, and a
later loss preserved the unlock. The [browser driver](../../tests/cartridges/boomer.mjs)
covered steering, three-finger input, cancellation, sound, guide, pause,
blur, page hide, native button releases, analog input and reconnect with
buttons held. Nineteen emulated viewport sizes exercised the first key,
dash, map, swap, guide, pause, restart and defeat.

[Recovery](../scripts/recovery.mjs) covered the picker, missing worker,
broken cache, blocked storage, quota denial and malformed records.
Both missing or corrupted offline files returned 503 and recovered online.
Node and Bun each rejected 14 mutations of disposable package copies.

## Corrections and boundaries

- Initial routes won but delayed controls depleted health on later keeps.
  Adjusted damage and key restoration. The delayed route regression now
  passes. A pause test that assumed survival after crossing lava was
  corrected to compare against actual uninterrupted play including defeat.
- In Coal Gate a low-mana Briar preview highlighted a spirit that the
  fallback Shard could not reach. The HUD now previews the next affordable
  cast including recharge. A regression repeats the original movement.
- Direct runs opened vaults with distant stray casts. Fractures now require
  a direct cast within five cells. An expanded map check saw zero, then
  one, then both vault floors after each opening in all ten keeps.
- A moving player beside the first west wall escaped a graze on tick 50
  when the red orb’s closest approach would have occurred inside stone.
  We reproduced it with analog and digital controls and limited contact
  to the segment before the wall. [Regression tests](../../tests/rift-game.test.mjs)
  verify both grazes and a neighbouring miss. All three packaged tours,
  stability, geometry, rendering and recovery checks ran again.

The [geometry audit](../PROVENANCE.md) includes 160 flow fields, 180 hound
journeys and 106,417 floor-to-creature paths checked both ways. Five pinned
modules cover math, time, collision, navigation and audio. Each map holds
at most 27 spirits. Bolts are capped at 96 and bursts at 32.

## Determinism and cost

Node and Bun each matched 1,000 replay pairs. Each pass covered 305,190
ticks, 7,855 checkpoints, 100 wins, 76 damage losses, 25 timeouts and 799
shorter runs still active. Each runtime rejected 10,000 malformed samples.
The traces included 13,180 lava ticks, 1,248 dashing over lava, 793 freeze
ticks and 221 wall openings.

| Observed SHA-256 | Value |
| --- | --- |
| Commands | `197d2d197efd7cbd0039059f25c999e9eac2734917550306398e60c0d1bc1bbd` |
| State | `5757e4192e2099216ef5b8f42a1773ec107accea109560991bfa6e1833f1269d` |

| Diagnostic | Node | Bun |
| --- | ---: | ---: |
| Step p95, 56,814 calls in the last two keeps | 0.00936 ms | 0.01096 ms |
| Eight or more orbs, 1,970 calls | 0.00722 ms | 0.00760 ms |
| Active hounds, 24,005 calls | 0.187241 ms | 0.319841 ms |
| The Ash Crown, 30,942 calls | 0.00808 ms | 0.00872 ms |
| Maximum process RSS | 117,388 KiB | 114,740 KiB |

In headless Chromium, 6,545 full-effect draws with a centre pixel readback
each averaged 2.271 ms. Median was 2.2 ms, p95 2.6 ms, p99 2.9 ms
and maximum 18 ms. Ten initial calls took up to 12.4 ms. All ten rendered
routes matched the simulation-only twins and reproduced their opening PNG
in the same browser session. These timings exclude DOM, input and display
composition. They do not establish hardware frame rates or universal pixel
or replay equality.

The fixed-height camera follows the floor. Spirits can pass through the
player. Short passages and compact maps may require stopping to look.
Physical controllers, real touch devices, human difficulty and accessibility
remain untested. A separate polish pass and owner release review remain due.

## Cabinet and reproduction

The cabinet has 39 games, 390 stages and 868 indexed files. The new
package has 23 files totalling 174,006 bytes. All 797 files and all 38
previous cartridge records matched. A disposable upgrade test installed
the prior collection, seeded three cleared stages in each old game and
switched to this site. It installed Rift Blast, stopped the server
and opened all 39 briefings offline. Progress, worker scopes and caches
were preserved. A fresh keep accepted movement and a dash.

Use a separate build of the accepted #52 commit. Set `BASE_MANIFEST` to
its `site/site-manifest.json` with SHA-256
`a1031d26905f5ce779566c576200e7be75631fc08cfb87afa2dce018251c982e`.
From the candidate root with the repository's browser tooling, run the following.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/rift-*.test.mjs tests/campaigns.test.mjs
node boomer/scripts/stability.mjs
bun boomer/scripts/stability.mjs
node boomer/scripts/build.mjs
node boomer/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node boomer/scripts/flight.mjs "$mode" || exit 1
done
node boomer/scripts/recovery.mjs
node boomer/scripts/renderer.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node boomer/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/rift-rebuilt.json
cmp /tmp/rift-rebuilt.json boomer/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd boomer/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
