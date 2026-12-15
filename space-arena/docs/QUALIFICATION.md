# Void Circuit implementation checks

SPACE_ARENA-001 · December 15, 2026 · [Section Nine merge](https://github.com/QSOLKCB/Games2/commit/a946aee9b18ab70af7090f8801c2471d67456370) · [Engine audit](../PROVENANCE.md)

## Packaged play

Chromium 156.0.8078.4 and Playwright 1.64.0 ran the [standalone checks](../../tests/cartridges/space-arena.mjs) using a fresh profile. The game installed, reloaded offline, returned matching byte counts and SHA-256 digests for every cached runtime asset, and completed the Starfall Cup using keyboard input. A reload after win one opened the second arena through the campaign link. The test compared simulation state with Node at each decision and finish, excluding display angles. A separate loss in Last Light preserved all ten clears. Retry restored a fresh flight.

| Arena | Ticks | Rivals down | Shards | Points | Hull left |
| --- | ---: | ---: | ---: | ---: | ---: |
| Blue Meridian | 418 | 8 | 2 | 5,645 | 100 |
| Solar Sluice | 468 | 6 | 0 | 5,430 | 100 |
| Honeycomb | 442 | 7 | 6 | 5,125 | 100 |
| Redshift | 700 | 13 | 4 | 7,820 | 100 |
| Ion Crown | 662 | 7 | 0 | 9,190 | 100 |
| Razorwake | 532 | 9 | 9 | 6,415 | 100 |
| Ghost Port | 751 | 12 | 0 | 10,105 | 100 |
| Cold Forge | 1,326 | 18 | 0 | 9,900 | 100 |
| Perihelion | 814 | 17 | 10 | 13,890 | 100 |
| Last Light | 1,059 | 17 | 9 | 14,280 | 60 |

The [pilot](../../tests/void-pilot.mjs) uses visible targets and chart geometry, choosing new inputs every ten ticks. Its 722 decisions took 7,172 ticks or 239.1 simulated seconds. The [receipt](evidence.json) includes 51 reflections and the per-arena input stream digests. Scripted routes establish reachability. Completion time and challenge for human pilots remain unmeasured.

[Launch](void-launch.jpg) · [First skirmish](void-arena-1.jpg) · [Relay](void-arena-2.jpg) · [Touch](void-touch.jpg) · [Duel](void-arena-10.jpg) · [Victory](void-cup.jpg) · [Image digests](screenshots.sha256)

## Interaction and recovery

- The [device checks](../../tests/void-devices.mjs) exercised thrust, drift, brake, manual aim, timed reflection, simultaneous touches and cancellation. The standard controller emulator tested neutral gating, axes, buttons, pause, resume and disconnection. Blur and the guide cancelled held input.
- Real taps and restarts checked the controls, HUD and objectives at 13 viewport sizes from 320×480 through 1366×768. The last arena used a stored-progress layout fixture. The campaign earned its own advances separately.
- Invalid saved progress opened the first arena. With storage unavailable the pilot cleared Blue Meridian and advanced in memory. The Web Audio check observed stereo buffers, music, effects, pause and mute. Controlled runs checked page exceptions and requests outside the serving origin.
- A separate cabinet test installed Friction Arena, Rival Circuit, Section Nine and Void Circuit from four successive site builds under the same local origin. All four worker scopes and caches remained independent. With the server stopped and networking disabled, all four reopened and registered gameplay.

## Collection and reproducibility

Node 22.18.0 passed 258 root tests, 28 Strike Pixel tests and 19 Circuit Vice tests. Bun 1.4.5 passed 42 overlapping campaign and Void Circuit tests. The 24 Void Circuit checks include replay, invalid input, collisions, shield recovery, bounded pools, simultaneous destruction, audio and a stationary-fire loss in each arena. Source inventory, both workflows and site verification passed. The two earlier standalone suites passed 14 and 12 browser checks respectively.

The 402-file cabinet contains 19 campaigns and 190 stages. All 18 earlier game package records matched. A separate byte comparison against the expedition builds preserved all 352 earlier game files, 2,295,381 bytes. On disposable copies, the verifier rejected an extra module, missing campaign selector, changed game module and forged manifest digest. The clean package passed before and after.

| Record | SHA-256 |
| --- | --- |
| Void Circuit worker version | `66f9c42ab49827e4dd52902c2f2ccabb2f0321ec8132ef52e2c27c70806d8baf` |
| Void Circuit manifest | `29f1763ff65cd882b6b1ddf0353cef53afec9939767e737e429841aaa0be9d23` |
| Void Circuit package | `ed3cae79bc5997200261186a6ba29e814cc0c02d7a076858b6087614467955cc` |
| Full site version | `4c6a48bacbe1e6e845673a18dea7e36bc36e8a4125dc6fc0fe6b4186de57f36c` |

To reproduce, build the base site at the merge above in a separate clean checkout. Save its `site/site-manifest.json` as `../base-site-manifest.json` relative to the candidate checkout. Use the [existing external browser tooling](../../docs/DEPLOYMENT.md) and run from the candidate root.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/void*.test.mjs tests/campaigns.test.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node space-arena/scripts/evidence.mjs ../base-site-manifest.json | diff - space-arena/docs/evidence.json
(cd space-arena/docs && sha256sum -c screenshots.sha256)
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
```

The full cabinet result is tracked on the implementation PR. No manual deployment or release is part of this work.

## Findings

- Early skirmishes could be won by holding fire alone. Blue Meridian and Redshift now require collecting dropped shards as well. The first test pilot also stopped short of two paths around wrecks. Reducing its steering dead zone let it complete the turns.
- Short windows could clip the stick or the HUD. Compact landscape now places controls beside the arena and the short portrait layout reserves control height. A supplementary sweep of 206 sizes, two arenas and two font configurations passed 824 layout cases before the final score-panel correction.
- If the last shot destroyed both ships together, the ace health readout could dereference an empty roster. The corrected display reports zero and preserves the loss. Rebuilding the game during an earlier cabinet run triggered the stale-site verifier as intended. The earlier site is excluded from these package records.
- Tests used software-rendered Chromium. Physical controllers, mobile hardware, other browser engines, balance with human players and the deployed Void Circuit preview remain unverified. Dedicated polish and owner release review are separate stages.
