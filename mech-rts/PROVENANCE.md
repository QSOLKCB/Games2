# Iron Citadel · MECH_RTS-001 source record

Games2 owns the islands, bell objectives, construction and mech rules, rival AI, art and score. The [catalogue](../docs/GAME_IDEAS.md) supplied the genre. This package contains no commercial assets, lab levels or ARCADE2 source.

## Games2

[Frontline Works at #37](https://github.com/QSOLKCB/Games2/tree/33d984cb6fae6e02ba3887df63734836d92b2a53/combined-arms-rts) is the accepted reference at `33d984cb6fae6e02ba3887df63734836d92b2a53`, tree `b1afdb331fdf55b2db7ad7173a9018d3c008d022`. The [licence](LICENSE) and [notice](NOTICE) cover the Games2 contributions.

- The [campaign helper](src/tour.js), [build](scripts/build.mjs) and [verification](scripts/verify.mjs) entry points and [engine receipt](vendor/vanillajs/ENGINE_PIN.json) match #37 byte for byte. Campaign links use the shared cabinet entry pattern and a game-specific key, `games2.mech-rts.cleared.v1`.
- The [installer](src/offline.js) changes the game identifier. The [package definition](scripts/package.mjs) also specifies Iron Citadel's source inventory. The [Games2 packager](../scripts/cartridge-package.mjs) checks the approved files and Git blob identities, generates a worker for this directory and records the SHA-256 and length of every package member except the manifest itself.
- Controller and drag cancellation adapt the [Frontline Works input lifecycle](https://github.com/QSOLKCB/Games2/blob/33d984cb6fae6e02ba3887df63734836d92b2a53/combined-arms-rts/src/input.js). The [audio module](src/audio.js) adapts the [Web Audio lifecycle and stereo mixing](https://github.com/QSOLKCB/Games2/blob/33d984cb6fae6e02ba3887df63734836d92b2a53/combined-arms-rts/src/sound.js) for Iron Citadel's own compositions and cues.

## VANILLAJS v3.1.0

The local tag and GitHub both resolved to [`d6da91b91374d28bdd7c201d214f5618b247904c`](https://github.com/QSOLKCB/VANILLAJS/commit/d6da91b91374d28bdd7c201d214f5618b247904c), tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) has Git blob `49d6594036141b76d733db952eb3baf40995c559`, SHA-256 `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field still reads `1.0.0`.

All three selected modules are experimental pure JavaScript. Each declares zero dependencies and imports no other modules. Their Apache-2.0 sources, licence and notices match the upstream Git objects and the accepted copies in #37. No local engine changes. Copyright 2026 QSOL–IMC / Trent Slade and contributors.

| Shipped upstream file | SHA-256 |
| --- | --- |
| [navigation](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

### Runtime boundaries

- [Navigation](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L84-L198) uses immutable occupancy maps of up to 65,536 cells. Four-way A* returns both endpoints on success and no partial route on failure. It minimises uniform steps. Formation searches accept 1–256 slots and may return fewer than requested. Only the game can validate the complete order, check each origin and recalculate after construction. The [RTS Lab](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/RTS_LAB.md) demonstrates individual paths, squads and shared fields.
- [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/time/index.js) takes finite nonnegative elapsed seconds and a time scale from 0 to 4. It bounds catch-up per frame and clears accumulated time on pause changes. Input cancellation and sampling a fresh timestamp on resume belong to the game.
- [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) renders four signed 8-bit voices to 48 kHz stereo. A score accepts up to 128 events and 262,144 copied sample bytes, with at most 384,000 output frames. The game owns activation and playback.

### Evaluated without importing

| Module | Why the game keeps this work local |
| --- | --- |
| [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) | Its fixed turns admit 2–12 actors across both teams, 24 cover blocks and one objective. Iron Citadel has continuous construction, multiple simultaneous bells and up to 12 frames per side. The module depends on sensing and navigation. |
| [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Point queries against up to 256 stationary 3D boxes and 64 targets require new snapshots when targets move. Island positions use discrete cells. The module would bring collision, geometry and math into the package. |
| [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | The camera selects from up to 128 static 3D mesh batches using geometry, math and render-lit. This cannot decide who controls a bell or which orders the simulation admits. |

## ARCADE2

On 15 December 2026 GitHub main resolved to [`7f3b3f62d70e56703faed738d9649e0d36ea16d7`](https://github.com/QSOLKCB/ARCADE2/commit/7f3b3f62d70e56703faed738d9649e0d36ea16d7). The [comparison](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) showed zero changed paths against the inspected Generation I candidate `5b5c6687800c49255b82be2ce02bd49427383f8c`, tree `3edc7ce17ea043f3c33820f715d79a0232e5ebde`. The [roadmap](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/ROADMAP.md#L19-L39) holds A2-011. Selection, routing, economy, production and strategy remain planned, including classic and integrated RTS qualification at A2-020 and A2-030. The [Games2 assessment](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md) is read-only.

The [KINETIC accounting model](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/kinetic/machines.js) transfers charge between a hand, the world and sockets. Production queues and glass spending need their own accounting. The [BREACH director](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/breach/director.js) budgets encounters, whereas the rival must pay for its own frames. [VOID LANCER](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/lancer/formation.js) applies offsets to flight patterns. Island formations require connected destinations on the current grid.

## Executed checks

The Git blob audit matched all 168 files in the selected VANILLAJS export and all 314 files in the ARCADE2 archive. The following donor tests ran from the respective immutable revisions in Bash. Node 22.18.0 and Bun 1.4.5 each passed all 97 VANILLAJS tests.

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,navigation,navigation-pool,flow-fields,rts-lab,flow-lab,sensing,sensing-mission,tactics,world-vis}.test.js
bun test tests/{time,chip-audio,navigation,navigation-pool,flow-fields,rts-lab,flow-lab,sensing,sensing-mission,tactics,world-vis}.test.js
```

Bun passed 48 ARCADE2 comparison tests.

```sh
bun test tests/{breach-director,breach-economy,breach-adversarial,kinetic-conservation,kinetic-machines,lancer-flight,lancer-adversarial}.test.js
```

A separate synthetic check compared the shipped navigation copy with an independent breadth-first search over 1,000 edited 19 × 11 grids. It found 402 shortest routes, 495 blocked requests and 103 unreachable destinations. Reducing search budgets also produced 399 clean refusals. Node and Bun agreed on route, field and 12-slot formation results, SHA-256 `da4e55d8a77610ca6fa7578bf572c97c743299fe85435300b5c508c9e8361119`. These checks cover the donors. The [game guide](README.md) covers the playable cartridge.
