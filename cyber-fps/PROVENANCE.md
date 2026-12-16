# Prism Debt source record

CYBER_FPS-001 follows the near-future infiltration concept in the [Games2 ideas catalogue](../docs/GAME_IDEAS.md). The rooftop districts, daylight story, machines, prism rules, artwork, instruments, music and sound cues are original Games2 work. Everything loads locally. See the [licence](LICENSE), [notice](NOTICE), [donor list](../docs/DONOR_CATALOGUE.md) and [engine integration rules](../docs/ENGINE_INTEGRATION.md).

## Games2 sources

The accepted baseline is [Chime Deep, PR #49](https://github.com/QSOLKCB/Games2/pull/49), commit [`6e8cd4b6fa520818d9577b49d82e1f931d5eb846`](https://github.com/QSOLKCB/Games2/commit/6e8cd4b6fa520818d9577b49d82e1f931d5eb846), tree `29dea2384e28ddf0f6fa623adb8572aa990c5b16`. QSOL-IMC and Games2 contributors supply the following sources under Apache-2.0.

- [Chime Deep](https://github.com/QSOLKCB/Games2/tree/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/immersive-fps) supplied campaign, persistence, input cancellation, packaging, offline recovery and browser test patterns. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) retain their original bytes. [offline.js](src/offline.js) changes the cartridge slug. The [inventory](scripts/package.mjs) and [shared packager](../scripts/cartridge-package.mjs) isolate the worker and cache. Input handling retains the [held Space correction](https://github.com/QSOLKCB/Games2/commit/522c992843488473bcfa7e7025eb5c887246773a) for native buttons.
- Chime Deep's [audio adapter](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/immersive-fps/src/audio.js), [audio tests](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/tests/chime-audio.test.mjs), [stability script](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/immersive-fps/scripts/stability.mjs) and [stability tests](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/tests/chime-stability.test.mjs) supplied PCM handling, playback lifecycle, timing and test helpers.
- [Titan Relay](https://github.com/QSOLKCB/Games2/tree/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/mech-sim/src) demonstrated continuous movement, control sampling and near-plane clipping. Its [device harness](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/tests/titan-devices.mjs) and [browser routes](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/tests/cartridges/mech-sim.mjs) supplied the basis for the timed input checks. Its four engine files match this cartridge's selection exactly.
- The renderer draws on Titan Relay's skyline projection and Chime Deep's display and gallery techniques. The [renderer audit](scripts/renderer.mjs) adapts [Chime Deep's script](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/immersive-fps/scripts/renderer.mjs).

The accepted cabinet manifest SHA-256 is `7316e8db69a5e7cfc47acc3b2e3417292853c002dfa670719c2e1c9d336cf229`. All 772 files of the local baseline build matched the manifest, including 728 files across the 35 accepted packages. Its registry digest matched [cartridges.json](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/cartridges.json). [evidence.mjs](scripts/evidence.mjs) compares every retained package and per-file record, hashes the new cabinet's game files and replays each district's serialized inputs from its initial state.

## VANILLAJS v3.1.0

The [immutable source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field remains `1.0.0`. The [pin](vendor/vanillajs/ENGINE_PIN.json) records the actual Git release, file blobs and dependencies. All four modules are experimental pure JavaScript. Collision imports math. The other three modules have no dependencies. The selected sources and attribution match the release byte for byte. A separate check against [upstream a44fba9](https://github.com/QSOLKCB/VANILLAJS/tree/a44fba969df9af058d778e92fea87824ffb574f8) found the same four module blobs.

| Source | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [collision](vendor/vanillajs/modules/collision/index.js) | `99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) admits at most five 20 Hz steps and 250 ms per frame. Slow advances machine actions and sparks once every four steps for 60 ticks. Player movement, prism charging and the deadline keep their usual pace. [Cadence tests](../tests/prism-package.test.mjs) replay all ten winning input streams with long gaps during pauses, partial frames and late frames.

[World coordinates](src/world.js) use metres with X east, Z north and Y up. Prism Debt owns its yaw convention. Zero faces +Z and positive angles in radians turn toward +X. The game supplies world-space vectors and axis-aligned boxes to the [collision API](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#collision). Movement is horizontal at 1.55 m eye height and at most 5 m/s. The player occupies a cube of half-width 0.35 m. Each call to `moveAndSlide` permits six slides, resolves equal contact times in wall order and separates contacts by 0.000001 m. The game rejects truncated motion and rounds accepted coordinates to 0.00000001 m. Channel changes cannot close a curtain on the player.

The game filters walls by the current channel and the swept bounds of each query. A start inside a solid returns immediate contact. Point queries use `castSegment`. Sparks use `sweepBox` with positive half-width 0.08 m. Contact time represents a fraction of a segment. The earliest wall wins a tie with player contact.

[Art](src/art.js) uses seeded skyline details, near-plane clipping and depth ordering on Canvas. [Math](vendor/vanillajs/modules/math/index.js) supplies the seeded generator and clamps. [Audio](src/audio.js) renders district phrases with [chip-audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md), four sample channels into 48 kHz stereo PCM. Each render admits up to 128 events and 384,000 frames. Graphics and browser audio stay outside replay state. Device output and pixels may vary.

## District geometry audit

The [independent search](../tests/prism-navigation.test.mjs) expands walls by the player's half-width and walks 25 cm cardinal edges in both channels. An edge never spans the thinnest expanded partition. The largest district needs at most 201 × 221 × 2 cells for each of seven toll states. Each flood begins at the mint start. Moves and shifts are reversible, and collecting a prism can only remove tolls. This makes the start a valid reference point after each collection. The search checks every attainable subset of prism centres for another pickup or access to the lift.

Node and Bun passed the geometry checks. Across all ten districts the search visited 183 pickup subsets and found 506,167 reachable position and channel pairs with tolls open. Both directions of all 34 curtains and 28 tolls passed open and blocked crossing tests using the live player solver. The optional pack in Blue Hour becomes accessible after the third prism. All patrols clear the walls, landings, pickups and one another. Neither channel has an isolated pocket with all tolls open. The contact check compares 34,272 corner, tangent, overlap and seeded queries against [unfiltered segment casts](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#finite-queries-020) with half-widths of 0 and 0.08 m.

The grid tests measure geometric access to centres. They ignore charging time, moving threats, health and deadlines. The [campaign replays](../tests/prism-plan.mjs) exercise the full rules separately.

## Alternatives examined

These comparisons supplied no game assets or code.

| Source | Relevance |
| --- | --- |
| VANILLAJS [character and combat3d](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/FPS_FOUNDATION_001.md) and [weapon-feel](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WEAPON_FEEL.md) | The grounded controller, body regions, equipped profiles and buffered aim suit a different movement model. Prism Debt uses planar movement, one emitter and a single centre per machine. |
| VANILLAJS [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) and [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Tactics handles squad orders on a turn grid. Sensing snapshots up to 256 static blockers and 64 point targets. Here machines follow authored lines and check the live channel and tolls for each sight query. |
| VANILLAJS [render-lit](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/RENDER_LIT_API.md) and Games2 [Strike Pixel](https://github.com/QSOLKCB/Games2/blob/6e8cd4b6fa520818d9577b49d82e1f931d5eb846/strikepixel/src/render.js) | Their WebGL paths support mesh lighting and static arenas. Prism Debt projects its changing glass, reflections and skyline directly onto Canvas. |
| VANILLAJS [time-domains](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/time-domains/index.js) and [Bullet-Time](https://github.com/QSOLKCB/Bullet-Time/blob/03d4af42107124b581e3404b2396f53cdca52016/src/game.js) | The module adapts independent time rates from the [Apache-2.0 game](https://github.com/QSOLKCB/Bullet-Time/blob/03d4af42107124b581e3404b2396f53cdca52016/NOTICE). Its maximum step is 1/30 s. Slow requires a discrete cadence on 1/20 s steps. |
| [ARCADE2 Breach](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/breach/world.js) | Its two-axis movement and encounter director control room access. Reviewed its Apache-2.0 [notice](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/NOTICE) and [handoff limits](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/docs/GAMES2-TRANSFER.md). |
| [CorpoWars3d](https://github.com/QSOLKCB/CorpoWars3d/blob/5701949e4ef7047b715db808b777450c3bf49d53/src/fps.js) | Its [Apache-2.0 adaptation](https://github.com/QSOLKCB/CorpoWars3d/blob/5701949e4ef7047b715db808b777450c3bf49d53/NOTICE) binds a continuous first-person controller to squad orders and a procedural city. |

## Executed donor checks

A local audit matched the Git blobs of all 558 files in the original VANILLAJS export, a fresh 121-file subset, 314 ARCADE2 files, 23 CorpoWars3d files and 29 Bullet-Time files. Node 22.18.0 and Bun 1.4.5 each passed 103 VANILLAJS tests, 51 accepted Games2 tests, 29 CorpoWars3d tests and 29 Bullet-Time tests. Bun passed 28 Breach tests. Run each group from its respective repository root at the commit above.

```bash
# VANILLAJS v3.1.0
files=(tests/{math,time,chip-audio,collision,moving-collision,character,combat3d,tactics,sensing,weapon-feel,render-lit,time-domains}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Games2 at the merge of #49
files=(strikepixel/tests/{world,art}.test.mjs tests/{chime-*,titan-walker,titan-routes}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# CorpoWars3d
node --test --experimental-test-isolation=none tests/{physics,fps}.test.js
bun test tests/{physics,fps}.test.js

# Bullet-Time
node --test --experimental-test-isolation=none tests/game.test.mjs
bun test tests/game.test.mjs

# ARCADE2
bun test tests/breach-{director,economy,input,adversarial}.test.js
```

The [cartridge checks](../tests/prism-package.test.mjs) verify the distributed closure, donor hashes, deterministic rebuild and rejection of tampering. See the [guide](README.md) for game-specific verification.
