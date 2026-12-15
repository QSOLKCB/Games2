# COVERFIRE-001 — implementation evidence

## Immutable source and original scope

- Merged Games2 PR #28 baseline: commit `b663dbb75e9efe3e4c8b1becdb7386398050fb1b`, tree `11336b613e09546605bd2c20b7cc87d8b68f069b`. Owner selected Redoubt next.
- Original single-player gallery defence: authored ten-mission campaign; eight screen formations; four outpost palettes; five original fictional machine types; game-owned movement, cover durability, telegraphed strikes, armor, art, score and progression; locally synthesized effects. No commercial code, layouts, art, characters, sound or ARCADE2 lab imports. Gallery genre reference only.
- Input lifecycle, campaign tour, offline wiring and scoped packaging adapted from Signal Response at the merged baseline. No retained game runtime modified.
- VANILLAJS pin `QSOLKCB/VANILLAJS` v3.1.0, immutable commit `d6da91b91374d28bdd7c201d214f5618b247904c`. Inspected `MODULES.json` (Git blob `49d6594036141b76d733db952eb3baf40995c559`) and selected only leaf modules (all dependency lists empty). Projection25d, sensing and weapon-feel not needed for fixed screen-space aim, caller-owned timing and barricades. Each local vendored file's Git blob checked against the upstream file fetched at the exact pin:

| Module | Git blob (upstream and local) | Actual use |
| --- | --- | --- |
| time | `60c1532aaaac36beceb3e81f1a935c59478976b2` | Fixed-step runtime, bounded catch-up |
| motion2d | `56174c2bc135239ff8677bd337665df54f0df4e5` | Independent bounded integer body and reticle motion |
| combat2d | `d24819bf1d3d7bca65a96625621c282038fae0f8` | Closed zero-delta point/AABB contact |

Screen-depth order and stable ID tie, warning locks, strike resolution, barricade geometry/durability, armored exposure, pulse cadence, score, health and front transitions are original game-owned rules. No local edits to upstream files. See `vendor/vanillajs/ENGINE_PIN.json`, LICENSE and NOTICE.

## Executed qualification

Node v24.24.0; Playwright 1.62.1 and Chromium headless shell 141.0.7390.37 (local explicit executable override, not hosted CI). Bun unavailable; used existing Node runner. No external runtime dependencies.

- PASS: new ten rules tests; final staged runtime snapshot root tests 162/162; Strike Pixel tests 28/28 and Circuit Vice tests 19/19, total 209 local tests. Tests cover input-only wins and exact replay for all missions, depth/tie/edge contact, fixed warning lock and evasion, cover bounds and gaps, breaker destruction and next-strike exposure, armor open/closed, reload/cover/cadence, movement/aim independence and bounds, waiting reinforcements, front transition, atomic malformed inputs including accessor refusal, loss and pause freeze.
- Deterministic single-tick input route: all ten wins, all 63 fronts and 233 machines (21 sentinels, 70 rovers, 60 breakers, 73 bulwarks, nine Horizon cores); 652–3292 simulation ticks per mission; every scripted shot an effective hostile hit. 117 absorbed strikes, 21 destroyed barriers and three evades across the routes. At 3-tick input cadence every mission still clears. First mission clears with 2/3/4-tick input cadence (655/657/661 ticks). Scripted timing is feasibility evidence, not human playtime, human difficulty or physical hardware parity.
- PASS: standalone source/build/verify, complete 15-cartridge source/build/verify (303 site files), deployment workflow policy and retained Strike Pixel/Circuit Vice source checks. Independently rebuilt exact baseline from Git archive and compared every retained site-manifest game row with the final staged snapshot; all fourteen matches include identical package and manifest SHA-256.
- PASS: initial packaged focused browser test, before improving the strike zone art. Actual final package independently built from staged source and re-tested with `play()` in `tests/cartridges/coverfire.mjs`. Cabinet and direct launch, controls after settings changes, mouse aim and click (including sampled quick click), reload while covering, absorbed strike and barricade wear, pause on blur, restart, standard virtual pad neutral-gating and independent sticks, emulated simultaneous touch aim + pulse, 320px/390px viewport width, offline installation and offline restart with repeated gameplay, first-mission normal-input clear (5 fronts/14 machines), persistent unlock/advance/reload/briefing. No external requests or page errors observed. The final art revision makes the warning visible above/below barricades and adds a countdown; no simulation changes.
- PASS: extended final-package `playFinal()` browser run, using a valid nine-cleared progress fixture (no simulation mutation); actual mouse aiming and keyboard movement, pulse, cover and reload. Mission 10 completes at tick 3287: 8 fronts, 33 machines, 90 hits/90 shots, 28 absorbed strikes, nine destroyed barriers, two evades, 6/6 integrity, persisted ten-cleared progress. No external requests or page errors. Reproduce by invoking the exported `playFinal({browser,url,artifacts})` with the verified hosted site, as with the existing cartridge `play()` helper.
- Screenshots from the final packaged browser runs, review evidence outside the runtime package:
  - [First mission — imminent Bulwark strike and covered player](docs/redoubt-cover.jpg), SHA-256 `5a1ff1ec215502ac6f8cf6478e424584ab19d78da9aa1e749c1564bebf9feff4`.
  - [Final mission — destroyed centre barricade, Horizon core and marked strike zone](docs/redoubt-breach.jpg), SHA-256 `45c511ea2978421dcd4fb49bbce7b6fb215bca0fd43080642469a255330ba951`.
- Full collection browser sweep on initial 15-cartridge site version `47e8224f68073db70dedd8c9070a8f45794c4d8ad65f3a2a63195de7581656eb`: all cabinet checks and cartridge paths through Shadow Raiders PASS (including Redoubt); stops at retained Starward Signal touch-ping assertion. Local overall browser command exit 1, not a clean full-suite PASS. Compared every published file between initial and final site: only `coverfire/src/app.js`, its manifest/worker and root site manifest differ. Final Redoubt tested separately as above.
- Retained Starward Signal local touch-ping discrepancy reproduced independently on exact PR #28 baseline: `tests/cartridges/starward-signal.mjs:56`, expected 1, actual 0. No assertion weakened and no retained game code changed.
- PASS: independently ran remaining Moonline and City Reckoning browser paths, all fifteen saved campaign briefings and replay, failed update preserves cache, reconnect refreshes menus and paused-run preservation on the initial site. Final runtime revision changes only Redoubt's warning presentation; source, manifest and package identities of the other fourteen unchanged.

## Final package identities

| Artifact | SHA-256 |
| --- | --- |
| Redoubt version | `e4f22d4e0000f938395ffd6fd68ddef5495a1b54785ee733c4f5bf7ebefd849a` |
| Redoubt manifest | `6d7480bd7a6c824c7f0e2f89a07314805922b7301ffcf0628b5aa4ca18885081` |
| Redoubt package | `b698aba36ea77aa67446da0727ecea032b3d053126222e012cd681cbfb245e84` |
| Complete cabinet version | `6f56ac63c9cc144600921ab0c480028f253f73275408c660f08a58b668f65b93` |

Runtime manifest contains 16 files. No claim of hosted CI or production deployment. Separate polish, human balance and accessibility review, physical device testing and broader frame-budget measurements remain pending. No multiplayer, network service, accounts or paid mechanics; owner release approval is held.
