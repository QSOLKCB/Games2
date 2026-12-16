# Rift Blast source record

BOOMER-001 implements the final concept in the [portfolio register](../docs/FUTURE_GAME_DIRECTORIES.md). Games2 owns the ruined citadels, characters, spells, campaigns, artwork, music and effects. The cartridge runs locally with native JavaScript, Canvas and Web Audio. See the [licence](LICENSE), [notice](NOTICE), [ideas catalogue](../docs/GAME_IDEAS.md), [donors](../docs/DONOR_CATALOGUE.md) and [integration rules](../docs/ENGINE_INTEGRATION.md).

## Games2 sources

The source baseline is [Entry Protocol, PR #52](https://github.com/QSOLKCB/Games2/pull/52), accepted commit [`70569d64eb71f4ff89935ef3037aa6275190cea8`](https://github.com/QSOLKCB/Games2/commit/70569d64eb71f4ff89935ef3037aa6275190cea8), tree `5737a74b170907c1b4ccfe1f7d7ce3190ea7a9fb`. These Games2 sources are Apache-2.0 work by QSOL-IMC and Games2 contributors.

- [Entry Protocol](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/src/game.js) supplied the command boundary and patterns for campaign, scoring and interface transitions. [Input](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/src/input.js) supplied held and fresh action handling, cancellation and controller neutral checks.
- [World queries](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/src/world.js) and the [renderer](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/src/art.js) supplied movement, wall traversal, projection and sprite clipping. The painted column technique originates in [Chime Deep](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/immersive-fps/src/art.js). The volcanic landscape, structures, monsters, hands and spell effects are new work.
- [Audio](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/src/audio.js), the [PCM tests](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tests/entry-audio.test.mjs), [stability harness](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/scripts/stability.mjs) and [timing checks](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tests/entry-stability.test.mjs) supplied playback, mixing and test helpers.
- The [browser routes](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tests/cartridges/tacticalresponse.mjs), [device checks](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tests/entry-devices.mjs), [renderer audit](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/scripts/renderer.mjs) and [offline recovery checks](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/tacticalresponse/scripts/recovery.mjs) informed the new package tests. The [campaign adapter](src/tour.js), [build](scripts/build.mjs) and [verifier](scripts/verify.mjs) match Entry Protocol byte for byte. [Offline registration](src/offline.js) changes the slug. The [inventory](scripts/package.mjs) supplies the shared [cartridge packager](../scripts/cartridge-package.mjs) with the standalone module list.

The accepted site manifest has SHA-256 `a1031d26905f5ce779566c576200e7be75631fc08cfb87afa2dce018251c982e`. All 844 files in the retained local build matched it, including the 797 files of 38 cartridges. Its registry digest matched [cartridges.json](https://github.com/QSOLKCB/Games2/blob/70569d64eb71f4ff89935ef3037aa6275190cea8/cartridges.json). The [evidence script](scripts/evidence.mjs) compares the original package and file records, recomputes cartridge digests from disk and replays each new level's serialized inputs from the initial state.

## VANILLAJS v3.1.0

The [immutable source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field remains `1.0.0`. The [pin](vendor/vanillajs/ENGINE_PIN.json) records the actual Git release, file blobs and dependencies. All five modules are experimental pure JavaScript. Collision imports math. The other four modules have no dependencies. The selected sources and attribution match the release byte for byte. A separate check against [upstream a44fba9](https://github.com/QSOLKCB/VANILLAJS/tree/a44fba969df9af058d778e92fea87824ffb574f8) found the same five module blobs.

| Source | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [collision](vendor/vanillajs/modules/collision/index.js) | `99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1` |
| [navigation](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

## Integration boundaries

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) admits at most five 20 Hz steps and 250 ms per frame. The [cartridge tests](../tests/rift-package.test.mjs) exercise cadence, long pauses and irregular frame times. The game uses Float64 positions in unit cells with +Y up. Camera yaw zero faces +Z and positive yaw turns towards +X. The game computes those vectors directly. No conversion through the engine's −Z camera convention is needed.

[Movement](src/world.js) uses [moveAndSlide](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#collision) with fixed height, 0.2-cell half-width, six slides and 0.000001-cell contact separation. Speed is capped at eight cells per second, doubled for a dash. The furthest step plus half-width is one cell, so each query covers the player's cell and eight neighbours. A truncated move is discarded. Accepted positions are rounded to 0.00000001 cells. Only basalt and unbroken vault walls are solid.

The [navigation grid](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#navigation) owns a copy of each layout. A [flow field](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/FLOW_FIELDS.md) gives the shortest cardinal distance to the player's current tile. All hounds share it. Opening a vault or crossing to a new tile requires a new field on the next query. The search budget is width × depth, at most 4,225 here and 65,536 in the engine. A hound finishes each edge before choosing another. The field treats lava as walkable and represents individual creatures as points. Spells, items, encounters and rewards belong to [the game](src/game.js).

The [art](src/art.js) uses [math](vendor/vanillajs/modules/math/index.js) for clamps and seeded randomness. The [score](src/audio.js) uses [chip-audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) to synthesise stereo PCM at 48 kHz from four channels. The mixer allows up to 128 events and 384,000 frames per render. Audio playback and graphics stay outside replay state. Display pixels and device output can vary.

## Independent geometry checks

The [navigation tests](../tests/rift-navigation.test.mjs) search the authored rows directly, then compare distance and occupancy against the engine. With both vaults closed, all 60 keyholders and ten exits are reachable. Opening either vault exposes exactly one hidden relic. Every spell opens every vault from the adjacent floor in the isolated tests.

- Compared 328,144 samples from 160 fields, including changing destinations and opening vaults in both orders.
- Checked 103,792 walk and dash steps from cell centres. Compared 106,417 paths to original creature positions in both directions against independent square intersections.
- Checked 60 headings and three spells from each start, exit and courtyard centre, giving 17,820 selections.
- Sent all 45 hounds separately to four goals each. The 180 journeys matched the expected 6,496 shortest-path edges. The longest used 122 edges. Checks include contact times and damage.

These fixtures isolate geometry, creature movement and spell selection. [Campaign inputs](../tests/rift-plan.mjs) exercise the actual encounters in order.

## Sources examined for comparison

No code or assets were imported from these alternatives.

| Source | Compatibility |
| --- | --- |
| [QwakeTF renderer](https://github.com/QSOLKCB/QwakeTF/blob/3852d20c9744350b883e38560f492a5683f2e492/src/renderer.js) | The WebGL2 renderer expects brush geometry, indexed textures, model formats and lightmaps. The citadels use a single-height grid and draw directly to Canvas. |
| [QwakeTF player movement](https://github.com/QSOLKCB/QwakeTF/blob/3852d20c9744350b883e38560f492a5683f2e492/src/pmove.js) | Its Z-up movement depends on world queries, gravity, steps and water. The new game has horizontal movement with a short dash. |
| VANILLAJS [combat3d](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/FPS_FOUNDATION_001.md) and [weapon-feel](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WEAPON_FEEL.md) | Both target a 3D arena with its own actor and timing rules. The three spells consume renewable mana and share the game's projected view. |
| VANILLAJS [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | The retained renderer works with static mesh batches and GPU buffers. The game's changing wall rows are the authoritative scenery. |
| VANILLAJS [trajectory](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TRAJECTORY_001.md) | Its 120 Hz guidance model adds a separate simulation step. The game's magical orbs travel in straight lines at the campaign's 20 Hz. |

The QwakeTF comparison used commit [`3852d20c9744350b883e38560f492a5683f2e492`](https://github.com/QSOLKCB/QwakeTF/tree/3852d20c9744350b883e38560f492a5683f2e492), tree `4ec11e31ea523480ce0497d6339eca7d753daaf5`. Its [Apache-2.0 licence](https://github.com/QSOLKCB/QwakeTF/blob/3852d20c9744350b883e38560f492a5683f2e492/LICENSE) and [separate asset terms](https://github.com/QSOLKCB/QwakeTF/blob/3852d20c9744350b883e38560f492a5683f2e492/ASSET_LICENSES.md) were reviewed. Renderer Git blob `d7b5b7ff38d4d0036fde2534b8935e6d10c517d5` has SHA-256 `7375455c2e3e31efa7cca600066476170b853bd90197aad8dd3ac80d2907dce3`. Movement blob `371cd81bffce47ce461ff599d5210b09dd827e55` has SHA-256 `cd01820ce918bcf08177691702d49d919992341bf7075a06d8f108ef414da846`.

## Executed donor checks

A local audit compared all 558 files of the earlier VANILLAJS source export and a fresh 160-file subset with their Git blobs. Node 22.18.0 and Bun 1.4.5 each passed 87 VANILLAJS tests and 48 accepted Games2 tests. Reproduce each group at its stated commit in the corresponding repository.

```bash
# VANILLAJS v3.1.0
files=(tests/{math,time,chip-audio,navigation,flow-fields,collision,combat3d,weapon-feel,world-vis,trajectory}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Games2 at the merge of #52
files=(tests/{entry-*,wastes-navigation,farland-ecology,chime-navigation,prism-navigation}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"
```

See the [game guide](README.md) for standalone qualification. The [package tests](../tests/rift-package.test.mjs) check the distributed dependency list, file digests, repeat build and rejection of altered files.
