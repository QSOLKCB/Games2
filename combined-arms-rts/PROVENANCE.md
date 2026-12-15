# Frontline Works · COMBINED_ARMS_RTS-001

Games2 owns the scenarios, field logistics, power and manufacturing rules, AI, interface, art and score. The [ideas catalogue](../docs/GAME_IDEAS.md) supplies the genre reference. The package includes no commercial game assets, third-party tracks, engine demos or ARCADE2 source.

## Games2 source

[Stellar Command from #36](https://github.com/QSOLKCB/Games2/tree/50cea41f22cf1f9fabb88573dab29a5ce1dd643a/star-command-rts) is the accepted starting point at `50cea41f22cf1f9fabb88573dab29a5ce1dd643a`, tree `b8a83537d4c4cf83e1303b321bae06376db014d3`. The Games2 source remains under [Apache-2.0](LICENSE) with [attribution](NOTICE).

- [Campaign selection](src/tour.js), [build](scripts/build.mjs), [verification](scripts/verify.mjs) and the [engine receipt](vendor/vanillajs/ENGINE_PIN.json) match #36 byte for byte. The [package definition](scripts/package.mjs) and [installer](src/offline.js) change only the slug. The [Games2 packager](../scripts/cartridge-package.mjs) generates a worker scoped to `combined-arms-rts/`. Campaign progress uses `games2.combined-arms-rts.cleared.v1`.
- [Input](src/input.js) adapts the pointer, keyboard and controller lifecycle. [Spatial rules](src/spatial.js) and [unit orders](src/game.js) draw on Stellar Command's grid navigation and group command validation. The [control panel](src/main.js) adapts the campaign, input and timing loop. The [renderer](src/render.js) borrows hit testing and presentation patterns. Games2 implements weighted A* on a fixed grid. VANILLAJS provides immutable grids, formation slots and connectivity checks. Frontline Works owns its terrain effects, construction, supply and recovery rules.
- [Sound](src/sound.js) adapts the Web Audio lifecycle and stereo mixing techniques of [Stellar Command](https://github.com/QSOLKCB/Games2/blob/50cea41f22cf1f9fabb88573dab29a5ce1dd643a/star-command-rts/src/sound.js). The industrial tracks in 4/4 swing, instruments and cues are original to Frontline Works.

## VANILLAJS v3.1.0

The [source pin](vendor/vanillajs/ENGINE_PIN.json) records the complete set of runtime modules and their Git blobs. The [release](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) resolves to `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. [MODULES.json](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) retains its internal release field of `1.0.0`, blob `49d6594036141b76d733db952eb3baf40995c559`, SHA-256 `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`.

The three experimental pure JavaScript modules have Apache-2.0 headers, empty declared dependency lists and no imports. Their source files, licence and full notices match the upstream Git objects byte for byte. Copyright 2026 QSOL–IMC / Trent Slade and contributors.

| Shipped path under `vendor/vanillajs/` | SHA-256 |
| --- | --- |
| [modules/navigation/index.js](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [modules/time/index.js](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [modules/chip-audio/index.js](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

### Public contracts

- [Navigation](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md) uses immutable grids of up to 65,536 cells. Four-way A* minimises uniform grid steps. Terrain-specific travel times belong to the game. A search budget counts settled cells, with a default of 4,096. A failed A* search returns an empty path. Formation search accepts 1 to 256 slots and can return a partial result. The caller must validate every assigned route and reconsider paths when structures change. The [RTS Lab](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c/demos/rts-lab) demonstrates these responsibilities.
- [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) accepts finite nonnegative seconds and time scales from 0 to 4. It bounds catch-up work. The game owns input cancellation and wall-clock sampling on resume.
- [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit voices into 48 kHz stereo PCM. Limits per score are 128 events, 262,144 input samples and 384,000 output frames. The caller owns device activation and playback.

### Other engine modules evaluated

| Candidate | Reason for exclusion |
| --- | --- |
| [terrain](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TERRAIN_BALLISTICS.md) | Uses `math` to sample a triangulated heightfield of at most 128 × 128 cells and find 3D segment crossings. Frontline Works needs discrete surface types with different effects on travel and visibility. |
| [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) | Uses `sensing` and `navigation` for fixed-turn orders, with up to 12 actors, 24 cover blocks and one objective. The game needs continuous simulation of production, supply and multiple mobile groups. |
| [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | Uses `geometry`, `math` and `render-lit` to select camera-visible batches from at most 128 static 3D meshes. The game determines each side's knowledge independently of rendering. |

## ARCADE2 qualification review

GitHub [main after #13](https://github.com/QSOLKCB/ARCADE2/commit/7f3b3f62d70e56703faed738d9649e0d36ea16d7) had [no changed paths](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) against the inspected Generation I candidate `5b5c6687800c49255b82be2ce02bd49427383f8c`, tree `3edc7ce17ea043f3c33820f715d79a0232e5ebde`. The [roadmap](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/ROADMAP.md) still places selection, pathfinding, formations, economy, production, fog and AI in future A2-011 through A2-017. Classic RTS qualification A2-020 and integrated qualification A2-030 remain planned. The [Games2 transfer study](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md) grants no import approval.

- [KINETIC](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/kinetic/machines.js) conserves charge by transferring each token between the world, a hand and a socket. The machinery assumes individual pickups and switches. This game needs producers, consumers, storage and continuous transport.
- [BREACH](https://github.com/QSOLKCB/ARCADE2/tree/5b5c6687800c49255b82be2ce02bd49427383f8c/breach) tracks pickups and spending in `sim.js` and `world.js`. Its director schedules encounters against a threat budget. A Frontline Works opponent must construct and supply its own forces through ordinary orders.
- [VOID LANCER](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/lancer/formation.js) steers flight patterns with authored offsets. Ground movement here needs reachable positions around changing obstacles.

## Executed donor checks

Git object comparisons verified 167 files in the selected VANILLAJS export and all 314 files in the ARCADE2 archive. All 104 VANILLAJS checks passed on Node 22.18.0 and again on Bun 1.4.5. They include terrain sampling and crossings, formation and route searches, obstacle edits, sensing, tactical rejection, rendering with a test device, timing and audio. Reproduce from the engine pin in Bash.

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,navigation,navigation-pool,flow-fields,rts-lab,flow-lab,sensing,sensing-mission,tactics,world-vis,terrain}.test.js
bun test tests/{time,chip-audio,navigation,navigation-pool,flow-fields,rts-lab,flow-lab,sensing,sensing-mission,tactics,world-vis,terrain}.test.js
```

All 48 comparison checks passed on Bun 1.4.5 at the ARCADE2 Generation I candidate.

```sh
bun test tests/{breach-director,breach-economy,breach-adversarial,kinetic-conservation,kinetic-machines,lancer-flight,lancer-adversarial}.test.js
```

These results cover the donors. See the [game guide](README.md) for separate cartridge checks.
