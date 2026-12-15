# RAIL_ENFORCERS-001 — implementation evidence

## Scope and immutable source

- Merged Games2 baseline: PR #27, commit `90d75a3448fd4823c04f174c763e2b28d1b9dd86`, tree `ed18b19511bdabc7396f2753ea0e21327b8271aa`.
- Signal Response is the original single-player rail/gallery action design selected next in the implementation-first schedule. Original authored missions, fictional robot enemies, service drones, rescue beacons, environment art, cabinet illustration and procedural synthesized audio. Historical genre reference only; no commercial code, art, maps, characters, soundtrack or ARCADE2 lab imports.
- Input lifecycle, tour and offline wiring adapted from Cloudbound Rescue at the merged baseline. Shared packaging and scoped worker infrastructure retained; separate game rules and local artwork.
- VANILLAJS: `QSOLKCB/VANILLAJS`, release pin `v3.1.0`, immutable commit `d6da91b91374d28bdd7c201d214f5618b247904c`. Source catalogue inspected at that commit; each selected module is a leaf with empty dependency list. Each local file's Git blob was checked against the upstream file fetched at the exact commit:

| Module | Upstream/local Git blob | Actual use |
| --- | --- | --- |
| time | `60c1532aaaac36beceb3e81f1a935c59478976b2` | Fixed-step clock with bounded catch-up |
| motion2d | `56174c2bc135239ff8677bd337665df54f0df4e5` | Bounded integer digital reticle motion |
| combat2d | `d24819bf1d3d7bca65a96625621c282038fae0f8` | Zero-delta closed point/AABB contact |

Depth ordering and stable ID tie-breaking, target motion, shield/attack schedules, health, cover, score, magazine, rescue and rail progression are game-owned. No local changes to upstream modules. See `vendor/vanillajs/ENGINE_PIN.json`, LICENSE and NOTICE.

## Executed local qualification

Node v24.24.0, Playwright 1.62.1, headless Chromium 141.0.7390.37; Bun unavailable in this executor. Existing Node test runner used without runtime dependencies.

- PASS: root tests, 151/151; Strike Pixel 28/28; Circuit Vice 19/19; total 198 tests. The ten new rules tests include input-only clears and exact replay for every mission; contact depth/tie/edge, neutral and rescue fault, shield timing, continuous occlusion-aware scan, ammo cadence and reload, incoming pulse cover/invulnerability, rail transition and future objective, aim bounds, malformed input and loss/freeze.
- Input-only route: ten mission wins, 74 stops, 204 rogue machines (80 wardens), 93 rescue beacons, no faults and every scripted pulse a hostile hit. Mission completion spans 1097–3982 simulation ticks; later routes use 47 actual cover blocks. First mission also cleared using 2-, 3- and 4-tick input sampling (1099, 1103 and 1107 ticks). Scripted route is feasibility evidence, not a human playtime or difficulty claim.
- PASS: standalone source, build and package verification; entire fourteen-cartridge collection source/build/verify, 286 files; deployment workflow policy; retained Strike Pixel and Circuit Vice source/provenance checks.
- PASS: independently build the exact baseline from `git archive` and compare package SHA-256 for every previously shipped cartridge; all thirteen match the candidate. No retained game runtime changes.
- PASS: focused packaged Chromium Signal Response test. Cabinet launch; keyboard after motion/sound settings; mouse aim/click and quick click coordinate retention; reload; actual continuous rescue; pause on focus loss; bounded restart. Controller neutral gating using virtual standard pad. Touch aim-only and simultaneous touch aim/pulse using emulated touch. No horizontal overflow at 320 and 390 CSS px. Input-only browser clear of mission 1 (6 stops, 11 hostile units, 7 rescues, zero faults), unlock, saved briefing and reload. Scoped offline install and offline restart; no external requests or page errors observed.
- [Actual browser screenshot](docs/signal-warden.jpg): first mission's final checkpoint with relay warden and rescue beacon visible. SHA-256 `b625d303039b107ee4c5e0208902db64a493e329a930f00b0b19367880264079`; review evidence only, excluded from runtime.
- Full collection browser sweep: PASS all cabinet checks through Circuit Vice, Cloudbound Rescue, Blade Circuit, Relic Road, Neon Apex, Lantern Strike, Orbital Pinball, Spiral Spring, Signal Response (again), and Shadow Raiders. The sweep then stops at the retained Starward Signal assertion below; overall local browser command exit 1, not a clean full-suite PASS.
- Exact-baseline independent Chromium regression: retained Starward Signal test fails at `tests/cartridges/starward-signal.mjs:56`: expected 1, actual 0 (touch ping). Reproduced on the untouched baseline build with same local browser. Existing test and cartridge remain unchanged.

- PASS: separately executed retained Moonline and City Reckoning browser paths; all fourteen saved cabinet briefings and replay; failed update preserves cache, reconnect refreshes menus, and paused-run preservation.

## Package identities

| Artifact | SHA-256 |
| --- | --- |
| Signal Response version | `ef7e331eb891c5f83bda50ae4a23879efe58dd6494a2e5e7d0d8a7f167b1afae` |
| Signal Response manifest | `4b803e676881b7bd4191d7667c8000160a8eead38517295432b9fad031bfaab4` |
| Signal Response package | `19a7c8b99be323bdc1d25ab0b8a0efc7467aba33baf50b1a734884e7c05951f2` |
| Complete cabinet version | `d9e2057bca76af85a41bd0b855db4c6cb2aab892350a7daacc3a2b2d95f6a34c` |

Runtime is 16 manifest files. No remote CI result or production deployment claimed. Physical devices, human balance/accessibility review and broader rendering/performance measurements remain pending. Separate polish and owner release approval remain held. No multiplayer, accounts or paid mechanics.
