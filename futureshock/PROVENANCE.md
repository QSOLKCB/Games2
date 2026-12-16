# Sentinel Wastes source record

FUTURESHOCK-001 follows the ruined-world shooter concept in the [Games2 ideas catalogue](../docs/GAME_IDEAS.md). The basins, story, rain engines, skimmer rules, machines, artwork, instruments, music and sound cues are original Games2 work. Everything loads locally. See the [licence](LICENSE), [notice](NOTICE), [donor list](../docs/DONOR_CATALOGUE.md) and [engine integration rules](../docs/ENGINE_INTEGRATION.md).

## Games2 sources

The accepted baseline is [Prism Debt, PR #50](https://github.com/QSOLKCB/Games2/pull/50), commit [`23f29e02adc6329eb9bab871a9ec225ab5af8df4`](https://github.com/QSOLKCB/Games2/commit/23f29e02adc6329eb9bab871a9ec225ab5af8df4), tree `1bb031083d5a65afc345f1ad0f66eb8647ec9457`. QSOL-IMC and Games2 contributors supply the following sources under Apache-2.0.

- [Prism Debt](https://github.com/QSOLKCB/Games2/tree/23f29e02adc6329eb9bab871a9ec225ab5af8df4/cyber-fps) supplied campaign, persistence, command validation, movement, input cancellation, packaging, offline recovery and browser test patterns. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) retain their original bytes. [offline.js](src/offline.js) changes the cartridge slug. The [inventory](scripts/package.mjs) and [shared packager](../scripts/cartridge-package.mjs) isolate the worker and cache. Input handling retains the [held Space correction](https://github.com/QSOLKCB/Games2/commit/522c992843488473bcfa7e7025eb5c887246773a) for native buttons.
- Prism Debt's [audio adapter](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/cyber-fps/src/audio.js), [audio tests](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/tests/prism-audio.test.mjs), [stability script](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/cyber-fps/scripts/stability.mjs) and [stability tests](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/tests/prism-stability.test.mjs) supplied PCM handling, playback lifecycle, timing and test helpers.
- The [browser routes](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/tests/cartridges/cyber-fps.mjs), [device harness](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/tests/prism-devices.mjs) and [renderer audit](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/cyber-fps/scripts/renderer.mjs) supplied the basis for the packaged checks. The sky projection, Canvas helpers and chart conventions draw on Prism Debt and [Titan Relay](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/mech-sim/src/art.js). The mesh clipper and depth rasterizer are new.
- [Forge Frontier](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/voxel-sandbox/src/world.js) samples a heightfield to generate voxel islands. Its four engine modules, including terrain, match the selected blobs. Prism Debt ships identical time, math, collision and chip-audio files.

The accepted cabinet manifest SHA-256 is `612487ff58b8970f85b4b45fe5ddffc23d8bec0d14205e5ba0e237688fa2220a`. All 795 files of the local baseline build matched the manifest, including 750 files across the 36 accepted packages. Its registry digest matched [cartridges.json](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/cartridges.json). [evidence.mjs](scripts/evidence.mjs) compares every retained package and per-file record, hashes the new cabinet's game files and replays each basin's serialized inputs from its initial state.

## VANILLAJS v3.1.0

The [immutable source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field remains `1.0.0`. The [pin](vendor/vanillajs/ENGINE_PIN.json) records the actual Git release, file blobs and dependencies. All five modules are experimental pure JavaScript. Collision and terrain import math. The other three modules have no dependencies. The selected sources and attribution match the release byte for byte. A separate check against [upstream a44fba9](https://github.com/QSOLKCB/VANILLAJS/tree/a44fba969df9af058d778e92fea87824ffb574f8) found the same five module blobs.

| Source | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [collision](vendor/vanillajs/modules/collision/index.js) | `99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1` |
| [terrain](vendor/vanillajs/modules/terrain/index.js) | `500756acf093f44e2e6c7e993a4b8f3f6f720abaf32db99fe0189d9b65fdc186` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

VANILLAJS [documents the terrain extraction](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TERRAIN_BALLISTICS.md) from [Ski-Shooter site/src/world.js](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/site/src/world.js), blob `9098fbb3c0374fbdb50bb7de2309d79fba4a6c39`. QSOL–IMC, Trent Slade and contributors provided that source under [Apache-2.0](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/LICENSE). The game and vendor notices preserve that credit. The [separately credited assets](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/NOTICE), terrain recipe and game logic from Ski-Shooter remain outside this package.

## Simulation and presentation

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) admits at most five 20 Hz steps and 250 ms per frame. [Cadence tests](../tests/wastes-package.test.mjs) replay all ten winning command streams with pauses, partial frames and delayed frames.

[World coordinates](src/world.js) use metres with X east, Z north and Y up. The game owns the yaw convention. Zero faces +Z and positive angles in radians turn toward +X. Maps span 200 to 320 metres on each horizontal axis. The [heightfield](vendor/vanillajs/modules/terrain/index.js) snapshots row-major vertex heights rounded to centimetres. Each basin uses at most 32 × 32 ten-metre cells within the 128 × 128 engine bound. Heights are affine within each triangle, split at local u + v = 1. The game uses the same surface for camera height, machine altitude, visibility, spark contact and [terrain rendering](src/art.js).

The [collision adapter](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#collision) accepts world-space vectors and axis-aligned boxes. Skimmer movement runs in the horizontal plane with a one-metre half-width and a 10 m/s limit, doubled while boosting. `moveAndSlide` permits six slides, resolves equal contact times in ruin order and separates contacts by 0.000001 m. The game rejects truncated motion, bounds the centre and samples the new ground height plus 2.5 m. Coordinates round to 0.00000001 m. The skimmer follows slopes without vertical momentum.

Point segments query both the terrain and the ruins. Contact time is the earliest fraction along the segment. Ruin tops use the height at the centre of the footprint plus the authored height. The horizon and spark paths clip at the map edge to keep both endpoints inside the finite terrain. No overhangs or arbitrary mesh collisions are modelled.

[Art](src/art.js) clips triangles at the near plane and interpolates reciprocal depth in software. [Math](vendor/vanillajs/modules/math/index.js) supplies the seeded generator and clamps. [Audio](src/audio.js) renders basin phrases with [chip-audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md), four sample channels into 48 kHz stereo PCM. Each render admits up to 128 events and 384,000 frames. Graphics and browser audio stay outside replay state. Device output and pixels may vary.

## Basin geometry audit

The [navigation tests](../tests/wastes-navigation.test.mjs) expand ruins by one metre and search each basin in one-metre cardinal steps. All 644,316 open grid positions across ten basins are connected. The tests replayed 148 paths through the live movement solver, reaching 33 engines, 34 seed pods, 71 patrol anchors and ten arches in 29,468 steps. The spatial test ignores boost cost, hostile activity, engine activation time and deadlines. [Campaign replays](../tests/wastes-plan.mjs) exercise the full rules separately.

The audit checked 14,400 triangle centroids against the sampler. An independent projected triangle and box intersection test agreed with the game on all 1,280 seeded segments. Of these, 384 were clear, 269 hit terrain first and 627 hit a ruin first. A further 5,400 horizon queries tested clipping near the basin boundaries. These are finite regression checks on the ten authored maps.

## Alternatives examined

The following comparisons supplied no game assets or code.

| Source | Relevance |
| --- | --- |
| VANILLAJS [character and combat3d](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/FPS_FOUNDATION_001.md) and Games2 [Strike Pixel](https://github.com/QSOLKCB/Games2/blob/23f29e02adc6329eb9bab871a9ec225ab5af8df4/strikepixel/src/world.js) | The grounded character and arena combat systems support stances, damage regions and respawns. Sentinel Wastes follows a continuous surface with a single skimmer, machine centres and engine-linked encounters. |
| VANILLAJS [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) and [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Tactics issues squad orders on a turn grid. Sensing snapshots up to 256 static boxes and 64 point targets. Here each machine follows its own policy with occlusion by intervening ridges as well as ruins. |
| VANILLAJS [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | This system tracks up to 128 static LitRenderer batches and selects retained GPU buffers. Each basin here has a local software-rendered mesh and animated weather. |
| [ARCADE2 Breach](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/breach/world.js) | Its two-axis movement and encounter director control room access. Reviewed the Apache-2.0 [notice](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/NOTICE) and [handoff limits](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/docs/GAMES2-TRANSFER.md). |

## Executed donor checks

A local audit matched the Git blobs of all 558 files in the original VANILLAJS export, a fresh 158-file subset, 314 ARCADE2 files and 11 Ski-Shooter files. Node 22.18.0 and Bun 1.4.5 each passed 97 VANILLAJS tests, 57 accepted Games2 tests and 20 Ski-Shooter tests. Bun passed 28 Breach tests. Run each group from its respective repository root at the commit above.

```bash
# VANILLAJS v3.1.0
files=(tests/{math,time,chip-audio,terrain,collision,moving-collision,character,combat3d,tactics,sensing,world-vis}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Games2 at the merge of #50
files=(strikepixel/tests/{world,art}.test.mjs tests/{prism-*,forge-world,forge-package}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Ski-Shooter
node --test --experimental-test-isolation=none tests/game.test.mjs
bun test tests/game.test.mjs

# ARCADE2
bun test tests/breach-{director,economy,input,adversarial}.test.js
```

The [cartridge checks](../tests/wastes-package.test.mjs) verify the distributed closure, donor hashes, deterministic rebuild and rejection of tampering. See the [guide](README.md) for game-specific verification.
