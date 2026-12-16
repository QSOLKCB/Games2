# Entry Protocol source record

TACTICALRESPONSE-001 follows the room-based team challenge concept in the [Games2 ideas catalogue](../docs/GAME_IDEAS.md). The theatre, cast, stories, stage puzzles, light rules, toy companions, artwork, instruments, music and sound cues are original Games2 work. Everything loads locally. See the [licence](LICENSE), [notice](NOTICE), [donor list](../docs/DONOR_CATALOGUE.md) and [engine integration rules](../docs/ENGINE_INTEGRATION.md).

## Games2 sources

The accepted baseline is [Sentinel Wastes, PR #51](https://github.com/QSOLKCB/Games2/pull/51), commit [`06d8c9e5a68f7dc22b78c9ccace5f55649348a7c`](https://github.com/QSOLKCB/Games2/commit/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c), tree `36edb35848a17d524e6eb5ea72016f22c5f784be`. QSOL-IMC and Games2 contributors supply the following sources under Apache-2.0.

- [Sentinel Wastes](https://github.com/QSOLKCB/Games2/tree/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/futureshock) supplied campaign, persistence, command validation, movement, input cancellation, packaging, offline recovery and browser test patterns. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) retain their original bytes. [offline.js](src/offline.js) changes the cartridge slug. The [inventory](scripts/package.mjs) and [shared packager](../scripts/cartridge-package.mjs) isolate the worker and cache. Input handling retains the [held Space correction](https://github.com/QSOLKCB/Games2/commit/522c992843488473bcfa7e7025eb5c887246773a) for native buttons.
- Sentinel Wastes's [audio adapter](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/futureshock/src/audio.js), [audio tests](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/tests/wastes-audio.test.mjs), [stability script](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/futureshock/scripts/stability.mjs) and [stability tests](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/tests/wastes-stability.test.mjs) supplied PCM handling, playback lifecycle, timing and test helpers.
- The [browser routes](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/tests/cartridges/futureshock.mjs), [device harness](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/tests/wastes-devices.mjs) and [renderer audit](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/futureshock/scripts/renderer.mjs) informed the packaged checks.
- [Chime Deep](https://github.com/QSOLKCB/Games2/tree/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/immersive-fps/src) supplied the grid traversal and painted column projection techniques. The theatre uses continuous angles and motion and a new cast of animated puppets. [Farland](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/survival-frontier/src/world.js) demonstrated the same immutable navigation module for single-traveller paths. Sentinel Wastes ships matching time, math, collision and chip-audio modules.

The accepted cabinet manifest SHA-256 is `5b8f1293fb77eb1107931c362c3e5ce8578de97cb010a650d49cb96a39b74f6a`. All 819 files of the local baseline build matched the manifest, including 773 files across the 37 accepted packages. Its registry digest matched [cartridges.json](https://github.com/QSOLKCB/Games2/blob/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c/cartridges.json). [evidence.mjs](scripts/evidence.mjs) compares every retained package and per-file record, hashes the new cabinet's game files and replays each trial's serialized inputs from its initial state.

## VANILLAJS v3.1.0

The [immutable source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field remains `1.0.0`. The [pin](vendor/vanillajs/ENGINE_PIN.json) records the actual Git release, file blobs and dependencies. All six modules are experimental pure JavaScript. Collision imports math. The other five modules have no dependencies. The selected sources and attribution match the release byte for byte. A separate check against [upstream a44fba9](https://github.com/QSOLKCB/VANILLAJS/tree/a44fba969df9af058d778e92fea87824ffb574f8) found the same six module blobs.

| Source | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [collision](vendor/vanillajs/modules/collision/index.js) | `99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1` |
| [navigation](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [interactions](vendor/vanillajs/modules/interactions/index.js) | `ac7e3fa91c6b89c7a34da84b869c02d12bbdd62805cd9dd252abfbf5274ed13b` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

## Simulation and presentation

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) admits at most five 20 Hz steps and 250 ms per frame. [Cadence tests](../tests/entry-package.test.mjs) replay winning inputs under irregular frame intervals and pauses. All trial rules use simulation ticks.

[The stage](src/world.js) uses unit cells in X and Z. At zero yaw the player looks along +Z. Positive rotation in radians turns toward +X. Movement uses the [collision module](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#collision) with a 0.2-cell half-width, a 4-cell-per-second speed cap and a fixed vertical coordinate. A step can touch only the player's cell and its immediate neighbours. `moveAndSlide` allows six slides and separates contacts by 0.000001 cells. The game rejects truncated movement and rounds accepted coordinates to 0.00000001 cells. The cast and toys can share floor space.

Pip and Lune use [NavigationGrid and findPath](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#navigation). Each stage has an immutable occupancy snapshot of its current layout. Opening a curtain produces new floor rows and triggers a fresh snapshot. A search may visit at most the map's cell count, bounded by 41 × 41 here and 65,536 in the engine. The game follows cardinal steps between centres, preserves fractional endpoints and discards old orders after recording a film. Unavailable paths return no partial orders.

The [lantern rules](src/game.js) use [createInteractionResolver](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#interactions). One declaration per puppet kind compares the requested symbol and, for Maestros, both crew marks. The resolver returns flat effects or reasons. The game applies accepted changes to the puzzle and records the result. Neither the rule data nor the navigation module owns progression.

[Art](src/art.js) draws the theatre on Canvas. [Math](vendor/vanillajs/modules/math/index.js) supplies a seeded generator and clamps. [Audio](src/audio.js) uses [chip-audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) for four sample channels and 48 kHz stereo PCM. Each render admits up to 128 events and 384,000 frames. Graphics and browser audio remain outside replay state. Device output and pixels may vary.

## Theatre geometry audit

The [navigation tests](../tests/entry-navigation.test.mjs) walk the literal floor rows independently of the engine. The audit covers 35 rooms, 79 actors and 25 opening curtains across ten trials. Each new film preserves access to the previous rooms. A fresh trial starts with all curtains closed.

For each active room the audit compares both toy routes from every accessible tile against a breadth-first search from each mark. All 7,382 routes matched the minimum, spanning 92,632 edges. The longest needed 44 steps. Mid-cell rerouting, blocked destinations and ownership of returned paths are checked separately.

A second comparison checked 9,071 stage-light paths against independent intersections with the painted squares. Movement tests checked 12,236 steps between cell centres or into obstructions, including 50 approaches to closed curtains from opposite sides. These geometry tests omit puzzle timing, focus and companion actions. [Campaign replays](../tests/entry-plan.mjs) exercise the full rules separately.

## Alternatives examined

The following comparisons supplied no game assets or code.

| Source | Compatibility |
| --- | --- |
| VANILLAJS [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) | This module expects two teams and fixed turns. The theatre uses two friendly toys moving continuously while a scene plays. |
| VANILLAJS [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Its static 3D snapshot would duplicate the changing theatre grid shared by movement, art and light. |
| VANILLAJS [combat3d](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/FPS_FOUNDATION_001.md) | Arena scoring and respawns do not apply to a lantern matching game. The four puppet types use game-owned interaction declarations. |
| [ARCADE2 Foundry](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/foundry/schema.js) | The editorial and replay adapters target configurable 2D scenes. The theatre has authored trials with fixed layouts. Reviewed the Apache-2.0 [notice](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/NOTICE) and [handoff terms](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/docs/GAMES2-TRANSFER.md). |

## Executed donor checks

A local audit matched the Git blobs of all 558 files in the original VANILLAJS export, a fresh 118-file subset and 314 ARCADE2 files. Node 22.18.0 and Bun 1.4.5 each passed 88 VANILLAJS tests and 51 accepted Games2 tests. Bun passed 41 ARCADE2 checks. Run each group from its respective repository root at the commit above.

```bash
# VANILLAJS v3.1.0
files=(tests/{math,time,chip-audio,navigation,flow-fields,interactions,collision,tactics,sensing,combat3d}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Games2 at the merge of #51
files=(tests/{wastes-*,farland-ecology,farland-package,chime-navigation,prism-navigation}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# ARCADE2
bun test tests/{foundry-schema,foundry-adapters,foundry-replay,standard-input}.test.js
```

The [cartridge checks](../tests/entry-package.test.mjs) verify the distributed modules, donor hashes, deterministic rebuild and rejection of tampering. See the [guide](README.md) for game-specific verification.
