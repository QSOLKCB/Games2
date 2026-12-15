# Forge Frontier source record

VOXEL_SANDBOX-001 is an original Games2 cartridge. The [ideas catalogue](../docs/GAME_IDEAS.md) provided a genre reference. The islands, materials, networks, charts, visual identity, music and local world format belong to this game. See the [licence](LICENSE), [notice](NOTICE), [donor catalogue](../docs/DONOR_CATALOGUE.md) and [engine policy](../docs/ENGINE_INTEGRATION.md).

## Accepted Games2 sources

The base is [Titan Relay, PR #46](https://github.com/QSOLKCB/Games2/pull/46), merge [`2528a2875cfd2223ce300f262d321d5a255c9146`](https://github.com/QSOLKCB/Games2/commit/2528a2875cfd2223ce300f262d321d5a255c9146), tree `ada179247962ae1e9e5f1dc919fda7190eb0e56e`.

- [Titan Relay](https://github.com/QSOLKCB/Games2/tree/2528a2875cfd2223ce300f262d321d5a255c9146/mech-sim) supplied campaign, input, main loop, score storage, installation, package and browser test patterns under Apache-2.0. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) preserve those bytes. [offline.js](src/offline.js) changes the expected slug. [package.mjs](scripts/package.mjs) lists the approved source inventory and engine identities for the [packager](../scripts/cartridge-package.mjs). The generated offline worker keys its cache by game, scope and package version.
- The [Titan Relay audio module](https://github.com/QSOLKCB/Games2/blob/2528a2875cfd2223ce300f262d321d5a255c9146/mech-sim/src/audio.js) and [device tests](https://github.com/QSOLKCB/Games2/blob/2528a2875cfd2223ce300f262d321d5a255c9146/tests/titan-audio.test.mjs) supplied playback and mixing helpers. Forge Frontier has new 6/8 music, wave tables and ten cues.

The accepted cabinet manifest SHA-256 is `1a136ba4c337888c347292b1bd6a6d1f32d4f3c8f1ef3dcf447bb37bfa7c6034`. The registry digest matches [cartridges.json](https://github.com/QSOLKCB/Games2/blob/2528a2875cfd2223ce300f262d321d5a255c9146/cartridges.json) at the merge. [evidence.mjs](scripts/evidence.mjs) compares all 32 prior packages and their file lists, hashes every built game file and replays ten charts from serialized orders. It reports dig, build and craft totals, energy, scores, command digests and final state digests.

## Immutable VANILLAJS v3.1.0

The [pinned source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. The four selected modules are experimental pure JavaScript. `terrain` imports `math`. The other three modules have no dependencies. The [receipt](vendor/vanillajs/ENGINE_PIN.json) lists each Git blob. The shipped modules, licence and notices match their original bytes.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [terrain](vendor/vanillajs/modules/terrain/index.js) | `500756acf093f44e2e6c7e993a4b8f3f6f720abaf32db99fe0189d9b65fdc186` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

### Terrain origin

VANILLAJS [documents its extraction](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TERRAIN_BALLISTICS.md) of triangular terrain queries from [Ski-Shooter site/src/world.js](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/site/src/world.js), Git blob `9098fbb3c0374fbdb50bb7de2309d79fba4a6c39`. The original terrain code is by QSOL–IMC, Trent Slade and contributors under [Apache-2.0](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/LICENSE). The game and [vendor notices](vendor/vanillajs/NOTICE) preserve that credit. Ski-Shooter's [separately credited assets](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/NOTICE), terrain recipe and game logic stay outside this package.

## Building the islands

[world.js](src/world.js) takes 36 values from `seededRandom` and constructs a 5 × 5 heightfield with cell size 3. The engine accepts 1 to 128 cells on each axis and snapshots a dense row-major vertex array. Coordinates include both edges. Each square has two planar triangles meeting on the local diagonal `u + v = 1`.

Each of 256 horizontal columns samples that surface. Forge Frontier lowers the rim, rounds to a layer and generates deposits, pockets and prospecting terraces. The result is a 16 × 12 × 16 array. The immutable surface has finished its work at this point. Excavation, overhangs, new blocks and connections through six neighbouring faces operate on the game's array.

Creative saves contain the material IDs, seed, cursor and view settings. The loader validates a bounded, canonical representation and checks its round trip before installation. Its checksum catches accidental changes. Anyone can recompute it. The separate package SHA-256 checks concern the distributed cartridge.

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) bounds the 20 Hz simulation. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four sample voices at 48 kHz. [audio.js](src/audio.js) owns device playback separately from game state.

## Alternatives reviewed

| Candidate | Decision |
| --- | --- |
| [cuboid-stream](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/cuboid-stream/index.js) | Packs up to 16,384 instances with 12 floats per box. It credits the [CorpoWars3d renderer](https://github.com/QSOLKCB/CorpoWars3d/blob/8e86066686a575402ee2818378f1ec9323fb9ee6/src/renderer.js). This game draws visible faces directly in Canvas 2D, so GPU instancing or conversion would add work. |
| [creator-interop](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CREATOR_INTEROP_001.md) | Handles portable scene assets, up to 64 placements and tactical metadata. Its nine-module dependency closure includes CAD and sensing. The [visual editor model](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/demos/editor/model.js) also uses a bounded object hierarchy. Each island instead holds up to 3,072 directly addressable cells. |
| [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | Plans detail levels for retained static meshes. [art.js](src/art.js) rotates the view by quarter turns, projects blocks and picks a cell in the selected horizontal layer. The scene can change on each edit. |

These additional comparisons contributed no runtime code or assets.

- [Scenario Foundry](https://github.com/QSOLKCB/Games2/blob/2528a2875cfd2223ce300f262d321d5a255c9146/scenario-foundry/src/editor.js) separates an editable draft from a validated tactical board. [Apex Vista](https://github.com/QSOLKCB/Games2/blob/2528a2875cfd2223ce300f262d321d5a255c9146/need4speed2/vendor/vanillajs/modules/scenic3d/index.js) packages the same four VANILLAJS blobs. Its scenery module uses a heightfield to generate triangles around roads.
- [ARCADE2 Kinetic](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/kinetic/physics.js) updates broken solids, crates and mechanisms in two dimensions. The [source comparison](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) showed zero changed files from the 314-file Apache-2.0 archive verified against Git.
- [Blackstar AGA](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/BLACKSTAR_AGA/renderer.js) uses a sector-based perspective stage. The [GAMES root licence](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/LICENSE) is MIT.

## Executed checks

The 558-file VANILLAJS export and a fresh 136-file test subset matched the immutable Git objects. Seven upstream suites passed 50/50 checks each in Node 22.18.0 and Bun 1.4.5. Selected tests of earlier Games2 games passed 60/60 in each. Bun runs on isolated donor sources passed 20/20 Ski-Shooter checks and 44/44 ARCADE2 Kinetic checks.

```sh
# VANILLAJS v3.1.0 root, Bash
files=(tests/{time,math,chip-audio,terrain,cuboid-stream,creator-interop,world-vis}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Accepted Games2 root
files=(tests/{foundry-*,titan-*,vista-package}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Ski-Shooter and ARCADE2 roots respectively
bun test tests/game.test.mjs
bun test tests/kinetic-*.test.js
```

A separate local probe checked 1,000 seeds in each runtime. All 256,000 column heights matched an independent interpolation and rim calculation, including 8,000 fixed terrace columns. The largest difference before rounding was below 4.45 × 10⁻¹⁵. Each world was edited, saved, decoded and encoded again. The canonical save digests matched across these two runtimes on the sampled worlds. The same run checked clock interruption and bounded chip buffers.

[Cartridge checks](../tests/forge-package.test.mjs) exercise source identities, package mutations, a reference plane, diagonal sampling, invalid bounds and the ten chart islands. See the [guide](README.md) for controls and gameplay qualification.
