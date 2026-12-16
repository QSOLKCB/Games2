# Entry Protocol · TACTICALRESPONSE-001

[Implementation review](https://github.com/QSOLKCB/Games2/pull/52) · [Stage guide](../README.md) · [Theatre and source audit](../PROVENANCE.md) · [Package and replay digests](evidence.json) · [Measurements](measurements.json)

The implementation includes the ten trials, package, tests and cabinet
integration. A separate evidence commit adds this directory. See the PR
for the exact review head, complete cabinet browser run and hosted results.

| Identity | Value |
| --- | --- |
| Accepted main after #51 | `06d8c9e5a68f7dc22b78c9ccace5f55649348a7c` |
| Accepted tree | `36edb35848a17d524e6eb5ea72016f22c5f784be` |
| Branch | `codex/implement-tacticalresponse` |
| Implementation | `9c1a03e9a284ad787f671ce9db4142b971e32bf4` |
| Implementation tree | `d123c24bb52820c1735be7995d1bd5308e523e3a` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `581bc62a6123759e0c48ee202a6c055de4319b2528955f6e324398a9099069ba` |
| Manifest SHA-256 | `801923b9cefe130398602b0bb1b8326d3041eafaeb4d7db29f933d4c4ce4d716` |
| Package SHA-256 | `17d5dfec9663a0728836a45d1cd2a30c2dc3c88605ca7284be0edd43cc0e982c` |
| Cabinet identity | `2992fd66c7bf73c2423626f75d38c4aba58a4a34cc94984a5523bab9f3f4ceb9` |
| Cabinet manifest SHA-256 | `a1031d26905f5ce779566c576200e7be75631fc08cfb87afa2dce018251c982e` |

## The Lantern Trials

![Pip and Lune in House Lights](entry-keyboard-0-work.jpg)

Node 22.18.0 passed 947 root tests, 28 Strike Pixel tests and 19 Circuit Vice
tests. Bun 1.4.5 passed 48 overlapping game and campaign tests.
The [ordinary control plan](../../tests/entry-plan.mjs) compiles 457 holds
from the floor plans before play. It routes the crew, walks, turns, swaps
symbols and casts against the active chorus. It changes no game state or
deadlines. Adding ten idle ticks before **every** hold still won all ten
trials. Human timing and balance remain open.

Packaged Chromium 156.0.8078.4 with Playwright 1.64.0 installed the direct
game, disabled networking and rechecked offline file hashes. Separate
keyboard, emulated touch and simulated standard controller runs cleared all
ten trials apiece. The keyboard run counted 421 trusted keydowns, touch
counted 421 contacts and the pad used a scripted browser gamepad.
The browser clock was controlled for reproducible holds. Each tour verified
the debrief, persisted progress and reloaded all ten bests offline.

| Trial | Ticks | Films | Settled | Orders | Points |
| --- | ---: | ---: | ---: | ---: | ---: |
| House Lights | 182 | 2 | 2 | 4 | 4,918 |
| Paper Moon | 262 | 2 | 4 | 4 | 6,238 |
| The Roundabout | 387 | 3 | 5 | 6 | 8,063 |
| Velvet Weather | 377 | 3 | 5 | 6 | 9,273 |
| Box Seats | 492 | 3 | 8 | 6 | 10,808 |
| Clockwork Matinee | 622 | 4 | 7 | 8 | 12,328 |
| The False Wing | 597 | 4 | 9 | 8 | 13,853 |
| Blue Interval | 682 | 4 | 11 | 8 | 15,368 |
| The Copper Maze | 862 | 5 | 13 | 10 | 17,288 |
| Closing Night | 922 | 5 | 15 | 10 | 18,928 |
| **Each tour** | **5,385** | **35** | **79** | **70** | **117,065** |

Every finish had 100 focus and zero misses. Repeated wrong symbols caused
a loss at tick 96. Retry won and a subsequent failure left the first unlock
intact. The [lifecycle probe](../../tests/cartridges/tacticalresponse.mjs)
covered steering, simultaneous touch, cancellation, sound, guide, pause,
blur, page hide, native button release after interruption, analog movement
and reconnect with buttons held. Nineteen emulated viewport sizes reached
a first recording and a deliberate failure.

[Recovery](../scripts/recovery.mjs) exercised the trial picker, missing
worker, broken cache, unavailable storage, quota denial and malformed
records. Two offline file misses returned 503 and recovered online. Both
runtimes rejected 15 package mutations in disposable copies. The geometry
tests compared 7,382 crew routes to shortest paths and 9,071 light paths
to independent intersections. See the [audit](../PROVENANCE.md).

## Corrections before registration

- In early play Blue Interval and Closing Night exhausted focus even on
  accurate routes. We extended opening cues and adjusted chorus intervals
  and the damping from a posted assistant. The delayed route regression
  exercises the resulting timing.
- The first recovery probe started before the shared browser driver existed.
  A crew timing probe initially counted from the start of the trial instead
  of the room. Both were corrected and rerun.
- The first complete build passed the tours, but a side trip in Box Seats
  exposed a selection bug. Walk 15 ticks, slide right eight, turn left 15
  and cast. The cast went to the Imp 0.4 cells behind the player and cost
  five focus. The centred Duet should accept the Star. A shared projection
  now excludes puppets behind the near plane or outside the central third.
  Both [failing cases](../../tests/entry-game.test.mjs) passed after the
  change. The package, three tours, rendering, stability, input, recovery
  and geometry checks were run again.

## Determinism and cost

Node and Bun each matched 1,000 replay pairs. Each pass covered 347,897
ticks, 8,979 checkpoints, 100 wins, 92 focus losses, 54 timeouts and 754
shorter runs still active. Each runtime rejected 10,000 malformed samples.
There were 9,756 orders including 3,943 recalls and 57,587 ticks with both
helpers on their marks.

| Observed SHA-256 | Value |
| --- | --- |
| Commands | `cc8938273628d4e500ddc574a12bcd5ed7402109d6b0a3ec9d9f46b8d4797562` |
| State | `d3ac9a81ff8f7d993f2e739d51df7429d132ecf7b944c563d2a1aacee1a804bc` |

| Diagnostic | Node | Bun |
| --- | ---: | ---: |
| Step p95, 84,421 calls in the last two trials | 0.00584 ms | 0.00525 ms |
| Order step p95, 1,538 calls | 0.02950 ms | 0.04652 ms |
| Recording step p95, 150 calls | 0.00296 ms | 0.00242 ms |
| Closing Night p95, 43,727 calls | 0.00608 ms | 0.00563 ms |
| Maximum process RSS | 98,748 KiB | 89,748 KiB |

In headless Chromium, 5,385 full-effect draws with a centre pixel readback
each averaged 5.993 ms. Median was 4.2 ms, p95 10.6 ms, p99 11.9 ms
and maximum 22.3 ms. Ten initial calls took up to 106.5 ms. All ten rendered
routes matched the simulation-only twins and reproduced their opening PNG
in the same browser session. These timings exclude DOM, input and display
composition. They do not establish hardware frame rates or universal pixel
or replay equality.

The holograms share floor space with the player. Light follows the selected
symbol at a fixed camera height. Small screens reduce map detail.
Physical controllers, real touch devices, human difficulty and accessibility
remain untested. A separate polish pass and owner release review remain due.

## Cabinet and reproduction

The cabinet has 38 games, 380 stages and 844 indexed files. The new
package has 24 files totalling 181,169 bytes. All 773 files and all 37
previous cartridge records matched. A disposable upgrade test installed
the prior collection, seeded three cleared stages in each old game and
switched to this site. It installed Entry Protocol, stopped the server
and opened all 38 briefings offline. Progress, worker scopes and caches
were preserved. A fresh trial accepted movement and a Pip order.

Use a separate build of the accepted #51 commit. Set `BASE_MANIFEST` to
its `site/site-manifest.json` with SHA-256
`5b8f1293fb77eb1107931c362c3e5ce8578de97cb010a650d49cb96a39b74f6a`.
From the candidate root with the repository's browser tooling, run the following.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/entry-*.test.mjs tests/campaigns.test.mjs
node tacticalresponse/scripts/stability.mjs
bun tacticalresponse/scripts/stability.mjs
node tacticalresponse/scripts/build.mjs
node tacticalresponse/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node tacticalresponse/scripts/flight.mjs "$mode" || exit 1
done
node tacticalresponse/scripts/recovery.mjs
node tacticalresponse/scripts/renderer.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node tacticalresponse/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/entry-rebuilt.json
cmp /tmp/entry-rebuilt.json tacticalresponse/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd tacticalresponse/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
